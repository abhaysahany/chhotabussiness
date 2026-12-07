import React, { useState, useEffect } from 'react';
import { getAdminNotifications, sendAdminNotification } from '../../api/adminNotificationService';
import {
  isRequired,
  isValidUrl,
  extractBackendErrors,
  FieldError,
  getInputErrorStyle,
} from '../../utils/validation';

function AdminSendNotificationPage() {
  const [notifications, setNotifications] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [toastMessage, setToastMessage] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Send Notification Form State
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'announcement',
    target_audience: 'all_users', // 'single_user' | 'active_users' | 'inactive_users' | 'all_users'
    target_user_code: '',
    action_url: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [bannerError, setBannerError] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getAdminNotifications();
      setNotifications(data.notifications || []);
      setStats(data.stats || {});
    } catch (err) {
      showToast('Failed to load notifications history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSendSubmit = async (e) => {
    e.preventDefault();
    const errs = {};

    const trimmedTitle = formData.title.trim();
    if (!trimmedTitle) {
      errs.title = 'Notification title is required.';
    } else if (trimmedTitle.length < 3) {
      errs.title = 'Title must be at least 3 characters.';
    } else if (trimmedTitle.length > 255) {
      errs.title = 'Title cannot exceed 255 characters.';
    }

    const trimmedMsg = formData.message.trim();
    if (!trimmedMsg) {
      errs.message = 'Notification message is required.';
    } else if (trimmedMsg.length < 5) {
      errs.message = 'Message must be at least 5 characters.';
    } else if (trimmedMsg.length > 2000) {
      errs.message = 'Message cannot exceed 2000 characters.';
    }

    if (formData.target_audience === 'single_user') {
      const trimmedCode = formData.target_user_code.trim();
      if (!trimmedCode) {
        errs.target_user_code = 'Target User Code or Email is required for single user delivery.';
      } else if (trimmedCode.length < 3) {
        errs.target_user_code = 'Target User Code/Email must be at least 3 characters.';
      }
    }

    if (formData.action_url && formData.action_url.trim()) {
      const trimmedUrl = formData.action_url.trim();
      const isRelative = trimmedUrl.startsWith('/');
      const isAbsolute = isValidUrl(trimmedUrl);
      if (!isRelative && !isAbsolute) {
        errs.action_url = 'Action URL must be a valid link (https://...) or a relative route (e.g. /payout-history).';
      }
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setBannerError('');
    setIsSending(true);
    try {
      const payload = {
        ...formData,
        title: trimmedTitle,
        message: trimmedMsg,
        target_user_code: formData.target_audience === 'single_user' ? formData.target_user_code.trim() : '',
        action_url: formData.action_url ? formData.action_url.trim() : '',
      };
      const res = await sendAdminNotification(payload);
      showToast(res.message || '✓ Notification dispatched successfully!');
      setFormData({
        title: '',
        message: '',
        type: 'announcement',
        target_audience: 'all_users',
        target_user_code: '',
        action_url: '',
      });
      await loadData();
    } catch (err) {
      const backendErr = extractBackendErrors(err);
      if (backendErr.errors && Object.keys(backendErr.errors).length > 0) {
        setFieldErrors(backendErr.errors);
      }
      setBannerError(backendErr.message || 'Failed to dispatch notification.');
      showToast(backendErr.message || 'Failed to dispatch notification.');
    } finally {
      setIsSending(false);
    }
  };

  const filteredNotifications = notifications.filter((n) => {
    const matchType = typeFilter === 'all' || n.type === typeFilter;
    const q = searchTerm.toLowerCase();
    const matchSearch =
      n.title.toLowerCase().includes(q) ||
      n.message.toLowerCase().includes(q) ||
      (n.target_user_code && n.target_user_code.toLowerCase().includes(q)) ||
      (n.target_user_name && n.target_user_name.toLowerCase().includes(q));

    return matchType && matchSearch;
  });

  return (
    <div className="pro-support-container">
      {/* Toast Alert */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '1.5rem',
            right: '1.5rem',
            backgroundColor: '#0f172a',
            color: '#fff',
            padding: '0.85rem 1.35rem',
            borderRadius: '10px',
            fontWeight: '700',
            boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)',
            zIndex: 99999,
            fontSize: '0.875rem',
            border: '1px solid #334155',
          }}
        >
          {toastMessage}
        </div>
      )}

      {/* Header Banner */}
      <div className="pro-support-banner">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.12)', padding: '0.25rem 0.85rem', borderRadius: '20px', fontSize: '0.78rem', fontWeight: '700', color: '#c7d2fe', marginBottom: '0.75rem' }}>
          <span>📢 Support System • User Notifications Broadcast Desk</span>
        </div>
        <h1>
          Send Notifications & Announcements
        </h1>
        <p>
          Broadcast high-priority announcements, alerts, and personalized messages to Single Users, Active KYC Verified Partners, Inactive Users, or the entire network.
        </p>
      </div>

      {/* KPI Stats */}
      <div className="pro-support-kpi-grid">
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Broadcasts Sent</span>
          <h2 style={{ fontSize: 'var(--adm-fs-kpi)', fontWeight: 800, color: '#0f172a', margin: '0.3rem 0 0 0' }}>
            {stats.total_broadcasts || notifications.length}
          </h2>
        </div>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Total Recipient Reach</span>
          <h2 style={{ fontSize: 'var(--adm-fs-kpi)', fontWeight: 800, color: '#2563eb', margin: '0.3rem 0 0 0' }}>
            {stats.total_impressions || 0}
          </h2>
        </div>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#16a34a', textTransform: 'uppercase' }}>Active Network Partners</span>
          <h2 style={{ fontSize: 'var(--adm-fs-kpi)', fontWeight: 800, color: '#15803d', margin: '0.3rem 0 0 0' }}>
            {stats.active_members || 0}
          </h2>
        </div>
        <div style={{ background: '#ffffff', borderRadius: '12px', padding: '1.25rem', border: '1px solid #e2e8f0' }}>
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#7c3aed', textTransform: 'uppercase' }}>Total Registered Base</span>
          <h2 style={{ fontSize: 'var(--adm-fs-kpi)', fontWeight: 800, color: '#6d28d9', margin: '0.3rem 0 0 0' }}>
            {stats.total_members || 0}
          </h2>
        </div>
      </div>

      {/* Main Two Column Layout: Compose Form & History Table */}
      <div className="pro-support-split-grid">
        {/* Left Column: Notification Composer */}
        <div className="pro-support-composer-card">
          <div style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '0.85rem', marginBottom: '1.25rem' }}>
            <h3 style={{ margin: 0, fontSize: 'var(--adm-fs-h2)', fontWeight: 800, color: '#0f172a' }}>
              ✍️ Compose Notification
            </h3>
            <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.8rem', color: '#64748b' }}>
              Select target audience and message details
            </p>
          </div>

          {bannerError && (
            <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', color: '#b91c1c', padding: '0.65rem 0.85rem', borderRadius: '8px', fontSize: '0.82rem', marginBottom: '1rem', fontWeight: 600 }}>
              ⚠️ {bannerError}
            </div>
          )}

          <form onSubmit={handleSendSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            {/* Target Audience Selector */}
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '0.4rem' }}>
                Target Audience Selection <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <div className="pro-support-audience-grid">
                <button
                  type="button"
                  onClick={() => {
                    setFormData({ ...formData, target_audience: 'all_users' });
                    if (fieldErrors.target_user_code) setFieldErrors({ ...fieldErrors, target_user_code: null });
                  }}
                  style={{
                    padding: '0.65rem 0.5rem',
                    borderRadius: '8px',
                    border: `1px solid ${formData.target_audience === 'all_users' ? '#2563eb' : '#cbd5e1'}`,
                    background: formData.target_audience === 'all_users' ? '#eff6ff' : '#ffffff',
                    color: formData.target_audience === 'all_users' ? '#1d4ed8' : '#475569',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  🌐 All Users ({stats.total_members || 0})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFormData({ ...formData, target_audience: 'active_users' });
                    if (fieldErrors.target_user_code) setFieldErrors({ ...fieldErrors, target_user_code: null });
                  }}
                  style={{
                    padding: '0.65rem 0.5rem',
                    borderRadius: '8px',
                    border: `1px solid ${formData.target_audience === 'active_users' ? '#16a34a' : '#cbd5e1'}`,
                    background: formData.target_audience === 'active_users' ? '#f0fdf4' : '#ffffff',
                    color: formData.target_audience === 'active_users' ? '#15803d' : '#475569',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  🟢 Active Users ({stats.active_members || 0})
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFormData({ ...formData, target_audience: 'inactive_users' });
                    if (fieldErrors.target_user_code) setFieldErrors({ ...fieldErrors, target_user_code: null });
                  }}
                  style={{
                    padding: '0.65rem 0.5rem',
                    borderRadius: '8px',
                    border: `1px solid ${formData.target_audience === 'inactive_users' ? '#d97706' : '#cbd5e1'}`,
                    background: formData.target_audience === 'inactive_users' ? '#fffbeb' : '#ffffff',
                    color: formData.target_audience === 'inactive_users' ? '#b45309' : '#475569',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  🟡 Deactive Users
                </button>

                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, target_audience: 'single_user' })}
                  style={{
                    padding: '0.65rem 0.5rem',
                    borderRadius: '8px',
                    border: `1px solid ${formData.target_audience === 'single_user' ? '#7c3aed' : '#cbd5e1'}`,
                    background: formData.target_audience === 'single_user' ? '#f5f3ff' : '#ffffff',
                    color: formData.target_audience === 'single_user' ? '#6d28d9' : '#475569',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  👤 Single User
                </button>
              </div>
            </div>

            {/* Single User Code Input */}
            {formData.target_audience === 'single_user' && (
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#6d28d9', marginBottom: '0.35rem' }}>
                  Target User Code / Email <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. VAN100001 or rahul@example.com"
                  value={formData.target_user_code}
                  onChange={(e) => {
                    setFormData({ ...formData, target_user_code: e.target.value });
                    if (fieldErrors.target_user_code) setFieldErrors({ ...fieldErrors, target_user_code: null });
                  }}
                  style={{
                    width: '100%',
                    padding: '0.6rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #7c3aed',
                    fontSize: '0.85rem',
                    ...getInputErrorStyle(fieldErrors.target_user_code),
                  }}
                />
                <FieldError error={fieldErrors.target_user_code} />
              </div>
            )}

            {/* Notification Type & Category */}
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                Notification Type
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                style={{ width: '100%', padding: '0.6rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.85rem', background: '#ffffff' }}
              >
                <option value="announcement">📢 Announcement / Broadcast</option>
                <option value="success">🎉 Success / Payout / Commission</option>
                <option value="info">ℹ️ Informational Update</option>
                <option value="warning">⚠️ Warning / KYC / Action Required</option>
              </select>
            </div>

            {/* Title */}
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                Notification Title <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Weekly Payout Batch Disbursed"
                value={formData.title}
                onChange={(e) => {
                  setFormData({ ...formData, title: e.target.value });
                  if (fieldErrors.title) setFieldErrors({ ...fieldErrors, title: null });
                }}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                  ...getInputErrorStyle(fieldErrors.title),
                }}
              />
              <FieldError error={fieldErrors.title} />
            </div>

            {/* Message Body */}
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                Message Content <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <textarea
                rows="4"
                placeholder="Enter detailed announcement message..."
                value={formData.message}
                onChange={(e) => {
                  setFormData({ ...formData, message: e.target.value });
                  if (fieldErrors.message) setFieldErrors({ ...fieldErrors, message: null });
                }}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                  ...getInputErrorStyle(fieldErrors.message),
                }}
              />
              <FieldError error={fieldErrors.message} />
            </div>

            {/* Action Link (Optional) */}
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                Action CTA URL / Internal Route (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. /payout-history or https://example.com/promo"
                value={formData.action_url}
                onChange={(e) => {
                  setFormData({ ...formData, action_url: e.target.value });
                  if (fieldErrors.action_url) setFieldErrors({ ...fieldErrors, action_url: null });
                }}
                style={{
                  width: '100%',
                  padding: '0.6rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                  ...getInputErrorStyle(fieldErrors.action_url),
                }}
              />
              <FieldError error={fieldErrors.action_url} />
            </div>

            {/* Dispatch Button */}
            <button
              type="submit"
              disabled={isSending}
              style={{
                padding: '0.8rem 1.25rem',
                background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                fontWeight: 800,
                fontSize: '0.9rem',
                cursor: isSending ? 'not-allowed' : 'pointer',
                opacity: isSending ? 0.7 : 1,
                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.5rem',
              }}
            >
              <span>🚀</span> {isSending ? 'Sending Broadcast...' : 'Dispatch Notification'}
            </button>
          </form>
        </div>

        {/* Right Column: Sent Notifications Logs Table */}
        <div className="pro-support-table-card">
          <div className="pro-support-table-header">
            <div>
              <h3 style={{ margin: 0, fontSize: 'var(--adm-fs-h2)', fontWeight: 800, color: '#0f172a' }}>
                📋 Broadcast History & Delivery Logs
              </h3>
              <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                {notifications.length} Sent Dispatches
              </span>
            </div>

            <div className="pro-support-table-controls">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                style={{ padding: '0.45rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.8rem', background: '#ffffff' }}
              >
                <option value="all">All Types</option>
                <option value="announcement">Announcements</option>
                <option value="success">Success</option>
                <option value="warning">Warnings</option>
                <option value="info">Info</option>
              </select>

              <button
                type="button"
                onClick={loadData}
                style={{ padding: '0.45rem 0.75rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#ffffff', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
              >
                🔄 Refresh
              </button>
            </div>
          </div>

          <div className="pro-support-search-wrap">
            <input
              type="text"
              placeholder="Search title, message, recipient code..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '100%', padding: '0.5rem 0.85rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem', boxSizing: 'border-box' }}
            />
          </div>

          <div className="pro-support-table-scroll">
            <table style={{ width: '100%', minWidth: '650px', borderCollapse: 'collapse', fontSize: '0.83rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  <th style={{ padding: '0.85rem 1.25rem' }}>Notification Title & Message</th>
                  <th style={{ padding: '0.85rem 1.25rem' }}>Audience</th>
                  <th style={{ padding: '0.85rem 1.25rem' }}>Reach</th>
                  <th style={{ padding: '0.85rem 1.25rem' }}>Type</th>
                  <th style={{ padding: '0.85rem 1.25rem' }}>Sent At</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
                      Loading broadcast records...
                    </td>
                  </tr>
                ) : filteredNotifications.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
                      No notification records found.
                    </td>
                  </tr>
                ) : (
                  filteredNotifications.map((n) => (
                    <tr key={n.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.9rem 1.25rem', maxWidth: '300px' }}>
                        <strong style={{ color: '#0f172a', display: 'block', fontSize: '0.86rem', marginBottom: '0.2rem' }}>
                          {n.title}
                        </strong>
                        <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b', lineHeight: 1.4 }}>
                          {n.message}
                        </p>
                        {n.action_url && (
                          <span style={{ fontSize: '0.72rem', color: '#2563eb', fontWeight: 600, display: 'inline-block', marginTop: '0.25rem' }}>
                            🔗 Link: {n.action_url}
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '0.9rem 1.25rem' }}>
                        {n.target_audience === 'all_users' && (
                          <span style={{ background: '#eff6ff', color: '#1d4ed8', padding: '0.2rem 0.55rem', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700 }}>
                            🌐 All Users
                          </span>
                        )}
                        {n.target_audience === 'active_users' && (
                          <span style={{ background: '#f0fdf4', color: '#15803d', padding: '0.2rem 0.55rem', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700 }}>
                            🟢 Active Users
                          </span>
                        )}
                        {n.target_audience === 'inactive_users' && (
                          <span style={{ background: '#fffbeb', color: '#b45309', padding: '0.2rem 0.55rem', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700 }}>
                            🟡 Deactive Users
                          </span>
                        )}
                        {n.target_audience === 'single_user' && (
                          <div>
                            <span style={{ background: '#f5f3ff', color: '#6d28d9', padding: '0.2rem 0.55rem', borderRadius: '12px', fontSize: '0.72rem', fontWeight: 700, display: 'inline-block' }}>
                              👤 Single User
                            </span>
                            <div style={{ fontSize: '0.72rem', color: '#0f172a', fontWeight: 600, marginTop: '0.2rem' }}>
                              {n.target_user_name || n.target_user_code}
                            </div>
                          </div>
                        )}
                      </td>

                      <td style={{ padding: '0.9rem 1.25rem' }}>
                        <span style={{ fontWeight: 800, color: '#0f172a' }}>{n.recipients_count}</span>
                        <span style={{ fontSize: '0.72rem', color: '#64748b' }}> users</span>
                      </td>

                      <td style={{ padding: '0.9rem 1.25rem' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '0.15rem 0.5rem',
                            borderRadius: '6px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            textTransform: 'uppercase',
                            background:
                              n.type === 'success' ? '#dcfce7' :
                              n.type === 'warning' ? '#fee2e2' :
                              n.type === 'info' ? '#e0f2fe' : '#f3e8ff',
                            color:
                              n.type === 'success' ? '#15803d' :
                              n.type === 'warning' ? '#b91c1c' :
                              n.type === 'info' ? '#0369a1' : '#7c3aed',
                          }}
                        >
                          {n.type}
                        </span>
                      </td>

                      <td style={{ padding: '0.9rem 1.25rem', whiteSpace: 'nowrap' }}>
                        <span style={{ fontSize: '0.78rem', color: '#475569' }}>
                          {n.created_at ? new Date(n.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                        </span>
                        <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                          by {n.created_by || 'Admin'}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminSendNotificationPage;
