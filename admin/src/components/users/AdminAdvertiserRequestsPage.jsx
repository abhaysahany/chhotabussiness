import React, { useState, useEffect, useCallback } from 'react';
import api from '../../api/axios';
import { extractBackendErrors, FieldError, getInputErrorStyle } from '../../utils/validation';

function AdminAdvertiserRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0, all: 0 });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [selectedReq, setSelectedReq] = useState(null);
  const [isRejectingMode, setIsRejectingMode] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [bannerError, setBannerError] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [trainingCheckedMap, setTrainingCheckedMap] = useState({});

  const isTrainingChecked = (rowId) => Boolean(trainingCheckedMap[rowId]);
  const setTrainingChecked = (rowId, checked) => {
    setTrainingCheckedMap((prev) => ({ ...prev, [rowId]: Boolean(checked) }));
    if (bannerError) setBannerError('');
  };

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const fetchRequests = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/admin/advertiser-requests', {
        params: {
          status: statusFilter,
          search: searchTerm || undefined,
        },
      });
      if (res.data && res.data.status === 'success') {
        setRequests(res.data.requests || []);
        if (res.data.counts) {
          setCounts(res.data.counts);
        }
      }
    } catch (err) {
      console.error('Error loading advertiser requests:', err);
      showToast('Failed to load advertiser requests.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchTerm]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleOpenModal = (row) => {
    setSelectedReq(row);
    setIsRejectingMode(false);
    setRejectReason('');
    setFormErrors({});
    setBannerError('');
  };

  const handleCloseModal = () => {
    setSelectedReq(null);
    setIsRejectingMode(false);
    setRejectReason('');
    setFormErrors({});
    setBannerError('');
  };

  const handleApprove = async (row) => {
    if (!isTrainingChecked(row.id)) {
      const msg = 'Please tick the "Training Completed" checkbox before approving.';
      setBannerError(msg);
      showToast(msg);
      return;
    }

    setActionLoading(true);
    setBannerError('');
    try {
      const res = await api.post(`/admin/advertiser-requests/${row.id}/approve`, {
        training_completed: true,
      });
      if (res.data && res.data.status === 'success') {
        showToast(res.data.message || `✓ ${row.contact_name} is now an approved Advertiser!`);
        handleCloseModal();
        fetchRequests();
      }
    } catch (err) {
      const parsed = extractBackendErrors(err);
      setBannerError(parsed.message || 'Failed to approve advertiser request.');
      showToast(parsed.message || 'Failed to approve advertiser request.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (row) => {
    const trimmed = rejectReason.trim();
    if (!trimmed || trimmed.length < 3) {
      setFormErrors({ reason: 'Rejection reason must be at least 3 characters.' });
      return;
    }

    setActionLoading(true);
    setFormErrors({});
    setBannerError('');
    try {
      const res = await api.post(`/admin/advertiser-requests/${row.id}/reject`, {
        reason: trimmed,
      });
      if (res.data && res.data.status === 'success') {
        showToast(res.data.message || 'Advertiser request rejected.');
        handleCloseModal();
        fetchRequests();
      }
    } catch (err) {
      const parsed = extractBackendErrors(err);
      setBannerError(parsed.message || 'Failed to reject advertiser request.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="admin-page-container pro-users-container" style={{ backgroundColor: '#f8fafc', minHeight: '100vh' }}>
      {toastMsg && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '20px',
            background: '#0f172a',
            color: '#ffffff',
            padding: '0.85rem 1.35rem',
            borderRadius: '10px',
            zIndex: 99999,
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)',
            fontSize: '0.875rem',
            fontWeight: 700,
            border: '1px solid #334155',
          }}
        >
          {toastMsg}
        </div>
      )}

      {/* Banner */}
      <div className="pro-users-banner" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #0284c7 100%)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.14)', padding: '0.25rem 0.85rem', borderRadius: '20px', fontSize: '0.78rem', fontWeight: 700, color: '#bae6fd', marginBottom: '0.75rem' }}>
              <span>📢 Advertiser Onboarding & Role Approval</span>
            </div>
            <h1 style={{ fontWeight: 800, margin: '0 0 0.4rem 0', color: '#ffffff' }}>
              Advertiser Requests
            </h1>
            <p style={{ color: '#e2e8f0', maxWidth: '720px', margin: 0 }}>
              Review member requests to become an Advertiser. Approving a request upgrades their account role from Associate to Verified Advertiser.
            </p>
          </div>

          <button
            type="button"
            onClick={fetchRequests}
            disabled={loading}
            style={{
              background: 'rgba(255,255,255,0.16)',
              color: '#ffffff',
              border: '1px solid rgba(255,255,255,0.3)',
              padding: '0.55rem 1.15rem',
              borderRadius: '8px',
              fontWeight: 700,
              fontSize: '0.85rem',
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            🔄 {loading ? 'Loading...' : 'Refresh List'}
          </button>
        </div>
      </div>

      {/* KPI Summary */}
      <div className="pro-users-kpi-grid">
        <div
          className="pro-users-kpi-card"
          onClick={() => setStatusFilter('pending')}
          style={{ borderLeft: '4px solid #f59e0b', cursor: 'pointer', outline: statusFilter === 'pending' ? '2px solid #f59e0b' : 'none' }}
        >
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Pending Requests</div>
          <div style={{ fontSize: 'var(--adm-fs-kpi)', fontWeight: 800, color: '#d97706', marginTop: '0.35rem' }}>
            {counts.pending} Pending
          </div>
          <div style={{ fontSize: '0.72rem', color: '#64748b' }}>Awaiting Admin Approval</div>
        </div>

        <div
          className="pro-users-kpi-card"
          onClick={() => setStatusFilter('approved')}
          style={{ borderLeft: '4px solid #16a34a', cursor: 'pointer', outline: statusFilter === 'approved' ? '2px solid #16a34a' : 'none' }}
        >
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Approved Advertisers</div>
          <div style={{ fontSize: 'var(--adm-fs-kpi)', fontWeight: 800, color: '#15803d', marginTop: '0.35rem' }}>
            {counts.approved} Approved
          </div>
          <div style={{ fontSize: '0.72rem', color: '#16a34a' }}>Upgraded to Advertiser</div>
        </div>

        <div
          className="pro-users-kpi-card"
          onClick={() => setStatusFilter('rejected')}
          style={{ borderLeft: '4px solid #dc2626', cursor: 'pointer', outline: statusFilter === 'rejected' ? '2px solid #dc2626' : 'none' }}
        >
          <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Rejected Requests</div>
          <div style={{ fontSize: 'var(--adm-fs-kpi)', fontWeight: 800, color: '#dc2626', marginTop: '0.35rem' }}>
            {counts.rejected} Rejected
          </div>
          <div style={{ fontSize: '0.72rem', color: '#dc2626' }}>Can Reapply</div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="pro-users-filter-bar">
        <div style={{ flex: 1, minWidth: '220px' }}>
          <input
            type="text"
            placeholder="Search by User Code, Name, Email, Business Name, or Category..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{ width: '100%', padding: '0.6rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ padding: '0.6rem 0.9rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.82rem', background: '#ffffff', fontWeight: 600 }}
        >
          <option value="all">All Requests ({counts.all})</option>
          <option value="pending">Pending ({counts.pending})</option>
          <option value="approved">Approved Advertisers ({counts.approved})</option>
          <option value="rejected">Rejected ({counts.rejected})</option>
        </select>
      </div>

      {/* Table */}
      <div className="pro-users-table-card">
        <div className="pro-users-table-scroll table-responsive-inner" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem', minWidth: '880px' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', textAlign: 'left', color: '#475569' }}>
                <th style={{ padding: '0.85rem 1rem' }}>User Info</th>
                <th style={{ padding: '0.85rem 1rem' }}>Business Category</th>
                <th style={{ padding: '0.85rem 1rem' }}>Request Message</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>Status</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {requests.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>
                    {loading ? 'Loading advertiser requests...' : 'No advertiser requests found.'}
                  </td>
                </tr>
              ) : (
                requests.map((r) => {
                  const s = (r.status || 'pending').toLowerCase();
                  const isApproved = s === 'approved';
                  const isPending = s === 'pending';

                  return (
                    <tr key={r.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <strong style={{ color: '#0f172a', display: 'block' }}>{r.contact_name}</strong>
                        <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                          {r.user_code || `ID-${r.user_id}`} • {r.phone}
                        </span>
                        <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{r.email}</div>
                      </td>
                      <td style={{ padding: '0.85rem 1rem' }}>
                        <span style={{ fontSize: '0.8rem', color: '#2563eb', fontWeight: 700 }}>{r.business_category || '—'}</span>
                      </td>
                      <td style={{ padding: '0.85rem 1rem', maxWidth: '240px' }}>
                        <div style={{ fontSize: '0.8rem', color: '#475569', lineHeight: 1.4, whiteSpace: 'normal' }}>
                          {r.message || '—'}
                        </div>
                        {r.status === 'rejected' && r.admin_note && (
                          <div style={{ fontSize: '0.74rem', color: '#b91c1c', marginTop: '0.25rem', fontWeight: 600 }}>
                            Reason: {r.admin_note}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '0.22rem 0.65rem',
                            borderRadius: '12px',
                            fontSize: '0.74rem',
                            fontWeight: 800,
                            textTransform: 'uppercase',
                            background: isApproved ? '#dcfce7' : isPending ? '#fef3c7' : '#fee2e2',
                            color: isApproved ? '#15803d' : isPending ? '#b45309' : '#b91c1c',
                          }}
                        >
                          ● {isApproved ? 'Advertiser' : isPending ? 'Pending' : 'Rejected'}
                        </span>
                      </td>
                      <td style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end', alignItems: 'center' }}>
                          {isPending && (
                            <>
                              <label
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.35rem',
                                  fontSize: '0.75rem',
                                  fontWeight: 700,
                                  color: isTrainingChecked(r.id) ? '#047857' : '#475569',
                                  background: isTrainingChecked(r.id) ? '#ecfdf5' : '#f8fafc',
                                  border: `1px solid ${isTrainingChecked(r.id) ? '#a7f3d0' : '#cbd5e1'}`,
                                  padding: '0.3rem 0.6rem',
                                  borderRadius: '6px',
                                  cursor: 'pointer',
                                  userSelect: 'none',
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={isTrainingChecked(r.id)}
                                  onChange={(e) => setTrainingChecked(r.id, e.target.checked)}
                                  disabled={actionLoading}
                                  style={{ cursor: 'pointer', accentColor: '#16a34a' }}
                                />
                                <span>Training Completed</span>
                              </label>
                              <button
                                type="button"
                                onClick={() => handleApprove(r)}
                                disabled={actionLoading || !isTrainingChecked(r.id)}
                                title={!isTrainingChecked(r.id) ? 'Tick Training Completed checkbox first' : 'Approve as Advertiser'}
                                style={{
                                  background: '#16a34a',
                                  color: '#ffffff',
                                  border: 'none',
                                  padding: '0.35rem 0.75rem',
                                  borderRadius: '6px',
                                  fontSize: '0.76rem',
                                  fontWeight: 700,
                                  opacity: actionLoading || !isTrainingChecked(r.id) ? 0.5 : 1,
                                  cursor: actionLoading || !isTrainingChecked(r.id) ? 'not-allowed' : 'pointer',
                                }}
                              >
                                ✓ Approve
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenModal(r)}
                            style={{
                              background: '#0f172a',
                              color: '#ffffff',
                              border: 'none',
                              padding: '0.35rem 0.75rem',
                              borderRadius: '6px',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {isPending ? 'Review' : 'View'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Review / Approve / Reject Modal */}
      {selectedReq && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.78)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999999,
            padding: '1rem',
          }}
        >
          <div style={{ background: '#ffffff', borderRadius: '14px', width: 'min(100%, 500px)', padding: '1.35rem', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', boxSizing: 'border-box' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
              <div>
                <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#2563eb', textTransform: 'uppercase' }}>Advertiser Request Review</span>
                <h3 style={{ margin: '0.15rem 0 0', fontSize: 'var(--adm-fs-h2)', fontWeight: 800, color: '#0f172a' }}>{selectedReq.contact_name}</h3>
                <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                  {selectedReq.user_code} • {selectedReq.email}
                </span>
              </div>
              <button type="button" onClick={handleCloseModal} style={{ background: 'none', border: 'none', fontSize: '1.3rem', color: '#64748b', cursor: 'pointer' }}>×</button>
            </div>

            {bannerError && (
              <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', color: '#b91c1c', padding: '0.6rem 0.85rem', borderRadius: '8px', fontSize: '0.82rem', marginBottom: '1rem', fontWeight: 600 }}>
                ⚠️ {bannerError}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.85rem', marginBottom: '1.25rem' }}>
              {selectedReq.business_category && (
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e2e8f0', paddingBottom: '0.35rem' }}>
                  <span style={{ color: '#64748b' }}>Category:</span>
                  <strong>{selectedReq.business_category}</strong>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px dashed #e2e8f0', paddingBottom: '0.35rem' }}>
                <span style={{ color: '#64748b' }}>Phone:</span>
                <strong>{selectedReq.phone}</strong>
              </div>
              {selectedReq.message && (
                <div>
                  <span style={{ color: '#64748b', display: 'block', marginBottom: '0.25rem' }}>Message / Advertising Goal:</span>
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.75rem', color: '#334155', lineHeight: 1.45 }}>
                    {selectedReq.message}
                  </div>
                </div>
              )}
            </div>

            {(selectedReq.status || 'pending').toLowerCase() !== 'pending' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: '10px',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    background: selectedReq.status === 'approved' ? '#ecfdf5' : '#fef2f2',
                    border: `1px solid ${selectedReq.status === 'approved' ? '#a7f3d0' : '#fecaca'}`,
                    color: selectedReq.status === 'approved' ? '#047857' : '#b91c1c',
                  }}
                >
                  <div>
                    {selectedReq.status === 'approved'
                      ? '✓ This request has already been approved (User is now Advertiser).'
                      : '✕ This request has already been rejected.'}
                  </div>
                  {selectedReq.status === 'rejected' && selectedReq.admin_note && (
                    <div style={{ marginTop: '0.35rem', fontWeight: 600, fontSize: '0.8rem' }}>
                      Reason: {selectedReq.admin_note}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  style={{ width: '100%', padding: '0.7rem', background: '#0f172a', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Close
                </button>
              </div>
            ) : isRejectingMode ? (
              <div style={{ background: '#fff1f2', border: '1px solid #fecdd3', borderRadius: '10px', padding: '1rem' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#991b1b', marginBottom: '0.4rem' }}>
                  Rejection Reason *
                </label>
                <textarea
                  rows="3"
                  value={rejectReason}
                  onChange={(e) => {
                    setRejectReason(e.target.value);
                    setFormErrors({});
                  }}
                  placeholder="Explain why this advertiser request is rejected..."
                  style={{
                    width: '100%',
                    padding: '0.6rem',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '0.84rem',
                    ...getInputErrorStyle(formErrors.reason),
                  }}
                />
                <FieldError error={formErrors.reason} />
                <div style={{ display: 'flex', gap: '0.65rem', marginTop: '0.85rem' }}>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => {
                      setIsRejectingMode(false);
                      setBannerError('');
                      setFormErrors({});
                    }}
                    style={{ flex: 1, padding: '0.6rem', background: '#ffffff', color: '#475569', border: '1px solid #cbd5e1', borderRadius: '8px', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleReject(selectedReq)}
                    style={{ flex: 1.4, padding: '0.6rem', background: '#dc2626', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: 800, cursor: 'pointer' }}
                  >
                    {actionLoading ? 'Rejecting...' : 'Confirm Reject'}
                  </button>
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.6rem',
                    padding: '0.75rem 0.95rem',
                    borderRadius: '10px',
                    background: isTrainingChecked(selectedReq.id) ? '#ecfdf5' : '#fffbeb',
                    border: `1.5px solid ${isTrainingChecked(selectedReq.id) ? '#a7f3d0' : '#fde68a'}`,
                    color: isTrainingChecked(selectedReq.id) ? '#047857' : '#92400e',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    userSelect: 'none',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isTrainingChecked(selectedReq.id)}
                    onChange={(e) => setTrainingChecked(selectedReq.id, e.target.checked)}
                    disabled={actionLoading}
                    style={{ width: '16px', height: '16px', cursor: 'pointer', accentColor: '#16a34a' }}
                  />
                  <span>Training Completed (Required before approval)</span>
                </label>

                <div style={{ display: 'flex', gap: '0.75rem' }}>
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => {
                      setIsRejectingMode(true);
                      setBannerError('');
                      setFormErrors({});
                    }}
                    style={{ flex: 1, padding: '0.72rem', background: '#fee2e2', color: '#b91c1c', border: '1px solid #fecdd3', borderRadius: '8px', fontWeight: 800, cursor: 'pointer' }}
                  >
                    ❌ Reject
                  </button>
                  <button
                    type="button"
                    disabled={actionLoading || !isTrainingChecked(selectedReq.id)}
                    title={!isTrainingChecked(selectedReq.id) ? 'Tick Training Completed checkbox first' : 'Approve as Advertiser'}
                    onClick={() => handleApprove(selectedReq)}
                    style={{
                      flex: 1.2,
                      padding: '0.72rem',
                      background: 'linear-gradient(135deg, #16a34a 0%, #15803d 100%)',
                      color: '#ffffff',
                      border: 'none',
                      borderRadius: '8px',
                      fontWeight: 800,
                      opacity: actionLoading || !isTrainingChecked(selectedReq.id) ? 0.55 : 1,
                      cursor: actionLoading || !isTrainingChecked(selectedReq.id) ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {actionLoading ? 'Approving...' : '✓ Approve as Advertiser'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminAdvertiserRequestsPage;
