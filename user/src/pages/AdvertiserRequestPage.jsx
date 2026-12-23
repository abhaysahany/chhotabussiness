import React, { useState, useEffect, useCallback } from 'react';
import {
  Megaphone,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Send,
  Phone,
  FileText,
  Sparkles,
  BadgeCheck,
  RefreshCw,
} from 'lucide-react';
import { getAdvertiserRequestStatus, submitAdvertiserRequest } from '../api/userService';

const BUSINESS_CATEGORIES = [
  'Software & SaaS',
  'E-Commerce & Retail',
  'Education & Coaching',
  'Real Estate & Property',
  'Healthcare & Wellness',
  'Finance & Consulting',
  'Digital Marketing & Agency',
  'Local Business / Services',
  'Other',
];

function AdvertiserRequestPage({ user, onUpdateUser }) {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [advertiserStatus, setAdvertiserStatus] = useState(
    String(user?.advertiser_status || 'none').toLowerCase()
  );
  const [latestRequest, setLatestRequest] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const [formData, setFormData] = useState({
    business_category: '',
    message: '',
  });

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  const loadStatus = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await getAdvertiserRequestStatus();
      if (res && res.status === 'success') {
        const nextStatus = String(res.advertiser_status || 'none').toLowerCase();
        setAdvertiserStatus(nextStatus);
        setLatestRequest(res.latest_request || null);
        if (onUpdateUser && res.user) {
          onUpdateUser(res.user);
        }
      }
    } catch (err) {
      console.error('Failed to load advertiser request status:', err);
      setErrorMsg(
        err.response?.data?.message || 'Unable to load advertiser request status right now.'
      );
    } finally {
      setLoading(false);
    }
  }, [onUpdateUser]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: null }));
    setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!formData.business_category.trim()) {
      errs.business_category = 'Please select your business category.';
    }
    if (!formData.message.trim() || formData.message.trim().length < 10) {
      errs.message = 'Please enter at least 10 characters about your advertising goals.';
    }

    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setErrorMsg('Please fix the highlighted errors before submitting.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    setFieldErrors({});
    try {
      const res = await submitAdvertiserRequest(formData);
      if (res && res.status === 'success') {
        setAdvertiserStatus('pending');
        setLatestRequest(res.latest_request || null);
        if (onUpdateUser && res.user) {
          onUpdateUser(res.user);
        }
        setFormData({
          business_category: '',
          message: '',
        });
        showToast(res.message || 'Advertiser request sent to Admin!');
      } else {
        setErrorMsg(res?.message || 'Failed to send advertiser request.');
      }
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) {
        const mapped = {};
        Object.keys(data.errors).forEach((k) => {
          mapped[k] = Array.isArray(data.errors[k]) ? data.errors[k][0] : data.errors[k];
        });
        setFieldErrors(mapped);
      }
      setErrorMsg(data?.message || 'Failed to send advertiser request.');
    } finally {
      setSubmitting(false);
    }
  };

  const isApproved = advertiserStatus === 'approved';
  const isPending = advertiserStatus === 'pending';
  const isRejected = advertiserStatus === 'rejected';

  return (
    <div className="page-container van-profile-page-wrapper" style={{ maxWidth: '1280px', margin: '0 auto' }}>
      {toastMsg && (
        <div className="profile-toast-success" style={{ zIndex: 9999 }}>
          <CheckCircle2 size={18} />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Hero Header */}
      <div className="van-catalog-hero-3d" style={{ marginBottom: '1.5rem' }}>
        <div className="van-catalog-hero-content">
          <div className="van-catalog-hero-icon-orb">
            <Megaphone size={30} strokeWidth={2.2} />
          </div>
          <div>
            <div className="van-catalog-hero-badge">
              <Sparkles size={13} />
              <span>Account Upgrade • Advertiser Program</span>
            </div>
            <h1 className="van-catalog-hero-title">Advertiser Request</h1>
            <p className="van-catalog-hero-desc">
              Apply to upgrade your normal member account into a verified Advertiser account to promote products, offers, and business campaigns.
            </p>
          </div>
        </div>

        <div className="van-catalog-hero-stats">
          <div className="van-catalog-stat-chip">
            <div className="van-catalog-stat-chip-val" style={{ fontSize: '0.95rem', textTransform: 'capitalize' }}>
              {isApproved ? 'Advertiser ✓' : isPending ? 'Pending' : isRejected ? 'Rejected' : 'Normal User'}
            </div>
            <div className="van-catalog-stat-chip-lbl">Account Role</div>
          </div>
          <button
            type="button"
            onClick={loadStatus}
            disabled={loading}
            className="van-sn-refresh-btn"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.6rem 1rem',
              borderRadius: '10px',
              border: '1px solid rgba(255,255,255,0.28)',
              background: 'rgba(255,255,255,0.14)',
              color: '#ffffff',
              fontSize: '0.82rem',
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
            }}
          >
            <RefreshCw size={14} className={loading ? 'van-sn-spin' : ''} />
            <span>Refresh Status</span>
          </button>
        </div>
      </div>

      {/* Status Alert for Rejected */}
      {!loading && isRejected && (
        <div
          role="alert"
          style={{
            background: '#fff1f2',
            border: '1px solid #fecdd3',
            borderLeft: '4px solid #e11d48',
            borderRadius: '8px',
            padding: '0.9rem 1.2rem',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <AlertTriangle size={20} style={{ color: '#e11d48', flexShrink: 0 }} />
          <div style={{ fontSize: '0.86rem', color: '#9f1239', lineHeight: 1.45 }}>
            <strong>Advertiser Request Rejected</strong>
            {latestRequest?.admin_note && (
              <>
                <span style={{ margin: '0 0.45rem', color: '#fda4af' }}>•</span>
                <span style={{ color: '#881337' }}>
                  <strong>Reason:</strong> {latestRequest.admin_note}
                </span>
              </>
            )}
            <span style={{ margin: '0 0.45rem', color: '#fda4af' }}>•</span>
            <span>You can submit a new advertiser request below.</span>
          </div>
        </div>
      )}

      {loading ? (
        <div className="van-profile-info-card" style={{ padding: '3rem', textAlign: 'center', color: '#64748b' }}>
          Loading your advertiser account status...
        </div>
      ) : isApproved ? (
        /* APPROVED ADVERTISER VIEW */
        <div className="van-profile-info-card" style={{ maxWidth: '820px' }}>
          <div className="van-profile-card-header" style={{ background: 'linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%)' }}>
            <div className="van-profile-header-title-wrap">
              <div className="van-3d-kpi-icon van-3d-icon-emerald" style={{ width: '42px', height: '42px', borderRadius: '10px' }}>
                <BadgeCheck size={22} />
              </div>
              <div>
                <h3 className="van-profile-card-h3" style={{ color: '#065f46' }}>
                  Approved Advertiser Account
                </h3>
                <span style={{ fontSize: '0.78rem', color: '#047857' }}>
                  Your account has been upgraded from Normal User to Verified Advertiser
                </span>
              </div>
            </div>
            <span className="van-card-badge-pill green">✓ Advertiser Active</span>
          </div>

          <div className="van-profile-card-body">
            <div className="van-profile-field-list">
              <div className="van-profile-field-pod">
                <span className="van-profile-field-lbl">Contact Person</span>
                <span className="van-profile-field-val">{latestRequest?.contact_name || user?.name}</span>
              </div>
              <div className="van-profile-field-pod">
                <span className="van-profile-field-lbl">Category</span>
                <span className="van-profile-field-val">{latestRequest?.business_category || 'Business Advertiser'}</span>
              </div>
              <div className="van-profile-field-pod">
                <span className="van-profile-field-lbl">Mobile Number</span>
                <span className="van-profile-field-val">{latestRequest?.phone || user?.phone || 'Not Provided'}</span>
              </div>
              <div className="van-profile-field-pod">
                <span className="van-profile-field-lbl">Email</span>
                <span className="van-profile-field-val">{latestRequest?.email || user?.email}</span>
              </div>
            </div>
          </div>
        </div>
      ) : isPending ? (
        /* PENDING REVIEW VIEW */
        <div className="van-profile-info-card" style={{ maxWidth: '820px' }}>
          <div className="van-profile-card-header" style={{ background: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 100%)' }}>
            <div className="van-profile-header-title-wrap">
              <div className="van-3d-kpi-icon van-3d-icon-amber" style={{ width: '42px', height: '42px', borderRadius: '10px' }}>
                <Clock size={22} />
              </div>
              <div>
                <h3 className="van-profile-card-h3" style={{ color: '#92400e' }}>
                  Advertiser Request Under Review
                </h3>
                <span style={{ fontSize: '0.78rem', color: '#b45309' }}>
                  Your request has been sent to Admin. Once approved, your account will be upgraded to Advertiser.
                </span>
              </div>
            </div>
            <span className="van-card-badge-pill amber">⏳ Pending Approval</span>
          </div>

          <div className="van-profile-card-body">
            <div className="van-profile-field-list">
              <div className="van-profile-field-pod">
                <span className="van-profile-field-lbl">Contact Person</span>
                <span className="van-profile-field-val">{latestRequest?.contact_name || user?.name || '—'}</span>
              </div>
              <div className="van-profile-field-pod">
                <span className="van-profile-field-lbl">Business Category</span>
                <span className="van-profile-field-val">{latestRequest?.business_category || '—'}</span>
              </div>
              <div className="van-profile-field-pod">
                <span className="van-profile-field-lbl">Mobile Number</span>
                <span className="van-profile-field-val">{latestRequest?.phone || user?.phone || '—'}</span>
              </div>
              {latestRequest?.message && (
                <div className="van-profile-field-pod full-width">
                  <span className="van-profile-field-lbl">Campaign / Advertising Details</span>
                  <div className="van-profile-bio-box" style={{ marginTop: '0.35rem' }}>
                    {latestRequest.message}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      ) : (
        /* ADVERTISER REQUEST FORM */
        <div className="van-profile-info-card" style={{ maxWidth: '860px' }}>
          <div className="van-profile-card-header">
            <div className="van-profile-header-title-wrap">
              <div className="van-3d-kpi-icon van-3d-icon-blue" style={{ width: '40px', height: '40px', borderRadius: '10px' }}>
                <FileText size={20} />
              </div>
              <div>
                <h3 className="van-profile-card-h3">Apply for Advertiser Account</h3>
                <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  Fill your campaign details below and click Send Request
                </span>
              </div>
            </div>
            <span className="van-card-badge-pill blue">Admin Approval</span>
          </div>

          <form onSubmit={handleSubmit} className="van-profile-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {errorMsg && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <AlertTriangle size={16} />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="van-profile-form-grid-2col">
              <div className="van-profile-input-group">
                <label className="van-profile-input-label">
                  Contact Person Name <span style={{ fontSize: '0.7rem', color: '#64748b' }}>(Fixed)</span>
                </label>
                <input
                  type="text"
                  disabled
                  readOnly
                  className="form-input disabled-input"
                  value={user?.name || 'Member'}
                  style={{ background: '#f8fafc', color: '#475569', cursor: 'not-allowed', fontWeight: 600 }}
                />
              </div>

              <div className="van-profile-input-group">
                <label className="van-profile-input-label">
                  <Phone size={13} style={{ marginRight: '0.35rem', verticalAlign: '-2px' }} />
                  Contact Mobile Number <span style={{ fontSize: '0.7rem', color: '#64748b' }}>(Fixed)</span>
                </label>
                <input
                  type="tel"
                  disabled
                  readOnly
                  className="form-input disabled-input"
                  value={user?.phone || 'Not Provided'}
                  style={{ background: '#f8fafc', color: '#475569', cursor: 'not-allowed', fontWeight: 600 }}
                />
              </div>

              <div className="van-profile-input-group" style={{ gridColumn: '1 / -1' }}>
                <label className="van-profile-input-label">
                  Business Category <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <select
                  name="business_category"
                  className="form-select"
                  value={formData.business_category}
                  onChange={handleChange}
                >
                  <option value="">Select category...</option>
                  {BUSINESS_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                {fieldErrors.business_category && (
                  <span style={{ color: '#ef4444', fontSize: '0.75rem', fontWeight: 600 }}>{fieldErrors.business_category}</span>
                )}
              </div>

              <div className="van-profile-input-group" style={{ gridColumn: '1 / -1' }}>
                <label className="van-profile-input-label">
                  What do you want to advertise? / Campaign Details <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <textarea
                  name="message"
                  rows="4"
                  className="form-textarea"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="Describe your products, services, target audience, or promotional goals..."
                />
                {fieldErrors.message && (
                  <span style={{ color: '#ef4444', fontSize: '0.75rem', fontWeight: 600 }}>{fieldErrors.message}</span>
                )}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '0.5rem' }}>
              <button
                type="submit"
                disabled={submitting}
                className="van-btn-profile-primary"
                style={{ minWidth: '190px', justifyContent: 'center' }}
              >
                <Send size={15} />
                <span>{submitting ? 'Sending Request...' : 'Send Request'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default AdvertiserRequestPage;
