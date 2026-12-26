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
  User as UserIcon,
  Mail,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { getAdvertiserRequestStatus, submitAdvertiserRequest } from '../api/userService';

function AdvertiserStatusCard({ variant }) {
  const isApproved = variant === 'approved';
  const Icon = isApproved ? BadgeCheck : Clock;

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        padding: '0.5rem 0 1.5rem',
      }}
    >
      <div
        className="van-profile-info-card"
        style={{
          width: 'min(100%, 440px)',
          borderRadius: '14px',
          border: isApproved ? '1.5px solid #a7f3d0' : '1.5px solid #fde68a',
          background: '#ffffff',
          boxShadow: isApproved
            ? '0 16px 36px -10px rgba(16, 185, 129, 0.18), 0 4px 12px rgba(15, 23, 42, 0.04)'
            : '0 16px 36px -10px rgba(245, 158, 11, 0.18), 0 4px 12px rgba(15, 23, 42, 0.04)',
          overflow: 'hidden',
          textAlign: 'center',
        }}
      >
        {/* Top Accent Bar */}
        <div
          style={{
            height: '5px',
            background: isApproved
              ? 'linear-gradient(90deg, #059669 0%, #10b981 50%, #34d399 100%)'
              : 'linear-gradient(90deg, #d97706 0%, #f59e0b 50%, #fbbf24 100%)',
          }}
        />

        {/* Square-like Centered Main Body */}
        <div
          style={{
            padding: '2.25rem 1.75rem 1.75rem',
            background: isApproved
              ? 'linear-gradient(180deg, rgba(236, 253, 245, 0.65) 0%, #ffffff 65%)'
              : 'linear-gradient(180deg, rgba(255, 251, 235, 0.75) 0%, #ffffff 65%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          {/* 3D Icon Orb */}
          <div
            className={`van-3d-kpi-icon ${isApproved ? 'van-3d-icon-emerald' : 'van-3d-icon-amber'}`}
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '16px',
              boxShadow: isApproved
                ? '0 12px 24px -6px rgba(16, 185, 129, 0.35)'
                : '0 12px 24px -6px rgba(245, 158, 11, 0.35)',
            }}
          >
            <Icon size={36} strokeWidth={2.2} />
          </div>

          {/* Status Pill */}
          <span
            className={`van-card-badge-pill ${isApproved ? 'green' : 'amber'}`}
            style={{
              fontSize: '0.78rem',
              fontWeight: 800,
              padding: '0.35rem 0.95rem',
              letterSpacing: '0.03em',
            }}
          >
            {isApproved ? '✓ Advertiser Active' : '⏳ Pending Approval'}
          </span>

          {/* Title & Description */}
          <div>
            <h3
              style={{
                margin: '0 0 0.5rem 0',
                fontSize: '1.25rem',
                fontWeight: 850,
                color: isApproved ? '#065f46' : '#92400e',
                letterSpacing: '-0.02em',
              }}
            >
              {isApproved ? 'Approved Advertiser Account' : 'Advertiser Request Under Review'}
            </h3>
            <p
              style={{
                margin: 0,
                fontSize: '0.9rem',
                lineHeight: 1.55,
                color: isApproved ? '#047857' : '#b45309',
                fontWeight: 600,
                maxWidth: '340px',
              }}
            >
              {isApproved
                ? 'Your account has been upgraded from Associate to Verified Advertiser.'
                : 'Your request has been sent to Admin. Once approved, your account will be upgraded to Verified Advertiser.'}
            </p>
          </div>
        </div>

        {/* Bottom Highlight Footer */}
        <div
          style={{
            padding: '0.95rem 1.4rem',
            background: isApproved ? '#f0fdf4' : '#fffbeb',
            borderTop: isApproved ? '1px solid #dcfce7' : '1px solid #fef3c7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            fontSize: '0.8rem',
            fontWeight: 700,
            color: isApproved ? '#065f46' : '#92400e',
          }}
        >
          <span
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              background: isApproved ? '#10b981' : '#f59e0b',
              display: 'inline-block',
              flexShrink: 0,
            }}
          />
          <span>
            {isApproved
              ? 'Full Verified Advertiser privileges are active'
              : 'Admin review in progress — no further action needed'}
          </span>
        </div>
      </div>
    </div>
  );
}

function AdvertiserRequestPage({ user, onUpdateUser }) {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [advertiserStatus, setAdvertiserStatus] = useState(
    String(user?.advertiser_status || 'none').toLowerCase()
  );
  const [latestRequest, setLatestRequest] = useState(null);
  const [toastMsg, setToastMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg('');
    try {
      const res = await submitAdvertiserRequest({});
      if (res && res.status === 'success') {
        setAdvertiserStatus('pending');
        setLatestRequest(res.latest_request || null);
        if (onUpdateUser && res.user) {
          onUpdateUser(res.user);
        }
        showToast(res.message || 'Advertiser request sent to Admin!');
      } else {
        setErrorMsg(res?.message || 'Failed to send advertiser request.');
      }
    } catch (err) {
      const data = err.response?.data;
      setErrorMsg(data?.message || 'Failed to send advertiser request.');
    } finally {
      setSubmitting(false);
    }
  };

  const isApproved = advertiserStatus === 'approved' || String(user?.user_type || '').toLowerCase() === 'advertiser';
  const isPending = !isApproved && advertiserStatus === 'pending';
  const isRejected = !isApproved && advertiserStatus === 'rejected';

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
              Apply to upgrade your Associate account into a verified Advertiser account to promote products, offers, and business campaigns.
            </p>
          </div>
        </div>

        <div className="van-catalog-hero-stats">
          <div className="van-catalog-stat-chip">
            <div className="van-catalog-stat-chip-val" style={{ fontSize: '0.95rem', textTransform: 'capitalize' }}>
              {isApproved ? 'Advertiser ✓' : isPending ? 'Pending' : isRejected ? 'Rejected' : 'Associate'}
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
        <AdvertiserStatusCard variant="approved" />
      ) : isPending ? (
        <AdvertiserStatusCard variant="pending" />
      ) : (
        /* ADVERTISER REQUEST APPLICATION CARD */
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            padding: '0.5rem 0 1.5rem',
          }}
        >
          <div
            className="van-profile-info-card"
            style={{
              width: 'min(100%, 520px)',
              borderRadius: '14px',
              border: '1.5px solid #bfdbfe',
              background: '#ffffff',
              boxShadow:
                '0 18px 40px -12px rgba(37, 99, 235, 0.18), 0 4px 12px rgba(15, 23, 42, 0.04)',
              overflow: 'hidden',
            }}
          >
            {/* Top Accent Bar */}
            <div
              style={{
                height: '5px',
                background: 'linear-gradient(90deg, #1d4ed8 0%, #2563eb 55%, #0ea5e9 100%)',
              }}
            />

            {/* Centered Hero Zone */}
            <div
              style={{
                padding: '1.9rem 1.75rem 1.35rem',
                background: 'linear-gradient(180deg, rgba(239, 246, 255, 0.85) 0%, #ffffff 78%)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: '0.8rem',
                borderBottom: '1px solid #f1f5f9',
              }}
            >
              <div
                className="van-3d-kpi-icon van-3d-icon-blue"
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '16px',
                  boxShadow: '0 12px 24px -6px rgba(37, 99, 235, 0.35)',
                }}
              >
                <Megaphone size={30} strokeWidth={2.2} />
              </div>

              <span
                className="van-card-badge-pill blue"
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  padding: '0.32rem 0.85rem',
                  letterSpacing: '0.03em',
                }}
              >
                Admin Approval Required
              </span>

              <div>
                <h3
                  style={{
                    margin: '0 0 0.35rem 0',
                    fontSize: '1.22rem',
                    fontWeight: 850,
                    color: '#0f172a',
                    letterSpacing: '-0.02em',
                  }}
                >
                  Apply for Advertiser Account
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: '0.86rem',
                    color: '#64748b',
                    fontWeight: 500,
                    lineHeight: 1.5,
                    maxWidth: '380px',
                  }}
                >
                  Review your locked account details below and submit your upgrade request to Admin.
                </p>
              </div>
            </div>

            {/* Form Body */}
            <form
              onSubmit={handleSubmit}
              style={{
                padding: '1.45rem 1.75rem 1.6rem',
                display: 'flex',
                flexDirection: 'column',
                gap: '1.1rem',
              }}
            >
              {errorMsg && (
                <div
                  style={{
                    background: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                    padding: '0.75rem 1rem',
                    borderRadius: '10px',
                    fontSize: '0.83rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                  }}
                >
                  <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Locked Profile Details Panel */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '0.95rem 1.05rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingBottom: '0.5rem',
                    borderBottom: '1px dashed #cbd5e1',
                  }}
                >
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      color: '#475569',
                    }}
                  >
                    Applicant Details
                  </span>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.28rem',
                      fontSize: '0.71rem',
                      fontWeight: 700,
                      color: '#2563eb',
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      padding: '0.16rem 0.55rem',
                      borderRadius: '9999px',
                    }}
                  >
                    <Lock size={11} />
                    <span>Fixed from Profile</span>
                  </span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: '0.75rem',
                  }}
                >
                  <div
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '0.7rem 0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.65rem',
                    }}
                  >
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '8px',
                        background: '#eff6ff',
                        color: '#2563eb',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <UserIcon size={16} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b' }}>
                        Contact Name
                      </div>
                      <div
                        style={{
                          fontSize: '0.88rem',
                          fontWeight: 800,
                          color: '#0f172a',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {user?.name || 'Member'}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '0.7rem 0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.65rem',
                    }}
                  >
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '8px',
                        background: '#ecfdf5',
                        color: '#059669',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Phone size={16} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748b' }}>
                        Mobile Number
                      </div>
                      <div
                        style={{
                          fontSize: '0.88rem',
                          fontWeight: 800,
                          color: '#0f172a',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {user?.phone || 'Not Provided'}
                      </div>
                    </div>
                  </div>
                </div>

                {user?.email && (
                  <div
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '10px',
                      padding: '0.65rem 0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.65rem',
                    }}
                  >
                    <div
                      style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '8px',
                        background: '#f5f3ff',
                        color: '#6d28d9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Mail size={15} />
                    </div>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ fontSize: '0.69rem', fontWeight: 700, color: '#64748b' }}>
                        Registered Email
                      </div>
                      <div
                        style={{
                          fontSize: '0.84rem',
                          fontWeight: 700,
                          color: '#1e293b',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {user.email}
                      </div>
                    </div>
                    {user?.user_code && (
                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          color: '#1d4ed8',
                          background: '#eff6ff',
                          border: '1px solid #dbeafe',
                          padding: '0.2rem 0.55rem',
                          borderRadius: '6px',
                          flexShrink: 0,
                        }}
                      >
                        {user.user_code}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Compact Process Info */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.55rem',
                  padding: '0.7rem 0.9rem',
                  borderRadius: '10px',
                  background: '#eff6ff',
                  border: '1px solid #dbeafe',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  color: '#1e40af',
                  lineHeight: 1.45,
                }}
              >
                <ShieldCheck size={16} style={{ flexShrink: 0, marginTop: '1px', color: '#2563eb' }} />
                <span>
                  Once submitted, Admin will review your request and upgrade your role from <strong>Associate</strong> to <strong>Verified Advertiser</strong>.
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="van-btn-profile-primary"
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  padding: '0.85rem 1.25rem',
                  fontSize: '0.92rem',
                  fontWeight: 800,
                  borderRadius: '10px',
                  boxShadow: '0 10px 22px -6px rgba(37, 99, 235, 0.45)',
                }}
              >
                <Send size={16} />
                <span>{submitting ? 'Sending Request...' : 'Send Advertiser Request'}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdvertiserRequestPage;
