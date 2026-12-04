import { useState, useEffect } from 'react';
import {
  Users,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Save,
  Loader2,
  Clock,
} from 'lucide-react';
import {
  getUserWhatsAppGroup,
  saveUserWhatsAppGroup,
} from '../../api/userSocialNetworkService';
import { formatDateTime } from '../../utils/timezone';
import './SocialNetworks.css';

const INITIAL_FORM = {
  group_name: '',
  member_count: '',
};

function WhatsAppGroupPage({ user }) {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [savedGroup, setSavedGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [bannerError, setBannerError] = useState('');
  const [bannerSuccess, setBannerSuccess] = useState('');

  useEffect(() => {
    let active = true;

    const loadInitialData = async () => {
      try {
        const res = await getUserWhatsAppGroup();
        if (!active) return;

        const existing = res?.business_group || null;
        setSavedGroup(existing);
        if (existing) {
          setFormData({
            group_name: existing.group_name || '',
            member_count:
              existing.member_count !== null && existing.member_count !== undefined
                ? String(existing.member_count)
                : '',
          });
        }
        setBannerError('');
      } catch (err) {
        if (!active) return;
        console.error('Error loading WhatsApp group:', err);
        setBannerError(
          err.response?.data?.message ||
            'Failed to load your saved WhatsApp group details.'
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadInitialData();

    return () => {
      active = false;
    };
  }, [user?.id]);

  const updateField = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (bannerError) setBannerError('');
    if (bannerSuccess) setBannerSuccess('');
  };

  const validateForm = () => {
    const errors = {};
    const groupName = formData.group_name.trim();
    const rawCount = String(formData.member_count).trim();

    if (!groupName) {
      errors.group_name = 'Group name is required.';
    } else if (groupName.length < 2) {
      errors.group_name = 'Group name must be at least 2 characters.';
    } else if (groupName.length > 180) {
      errors.group_name = 'Group name cannot exceed 180 characters.';
    }

    if (!rawCount) {
      errors.member_count = 'Group member count is required.';
    } else if (!/^\d+$/.test(rawCount)) {
      errors.member_count = 'Group member count must be a whole number.';
    } else {
      const countNum = Number(rawCount);
      if (countNum < 1) {
        errors.member_count = 'Group member count must be at least 1.';
      } else if (countNum > 1000000) {
        errors.member_count = 'Group member count cannot exceed 1,000,000.';
      }
    }

    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBannerError('');
    setBannerSuccess('');

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setBannerError('Please correct the highlighted fields before submitting.');
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const payload = {
        group_name: formData.group_name.trim(),
        member_count: parseInt(String(formData.member_count).trim(), 10),
      };

      const res = await saveUserWhatsAppGroup(payload);
      if (res?.status === 'success' && res.business_group) {
        const saved = res.business_group;
        setSavedGroup(saved);
        setFormData({
          group_name: saved.group_name || payload.group_name,
          member_count:
            saved.member_count !== null && saved.member_count !== undefined
              ? String(saved.member_count)
              : String(payload.member_count),
        });
        setBannerSuccess(
          res.message || 'WhatsApp group details saved successfully!'
        );
      } else {
        setBannerError(res?.message || 'Unable to save WhatsApp group.');
      }
    } catch (err) {
      console.error('Error submitting WhatsApp group:', err);
      const data = err.response?.data;
      if (data?.errors && typeof data.errors === 'object') {
        const normalizedErrors = {};
        Object.keys(data.errors).forEach((key) => {
          const val = data.errors[key];
          normalizedErrors[key] = Array.isArray(val) ? val[0] : val;
        });
        setFieldErrors(normalizedErrors);
      }
      setBannerError(
        data?.message || 'Failed to submit WhatsApp group. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-container van-sn-page">
      {/* Hero Banner */}
      <div className="van-catalog-hero-3d van-sn-hero">
        <div className="van-catalog-hero-content">
          <div className="van-catalog-hero-icon-orb" aria-hidden="true">
            <Users size={30} strokeWidth={2.2} />
          </div>
          <div>
            <div className="van-catalog-hero-badge">
              <span className="van-sn-hero-dot" aria-hidden="true" />
              <Sparkles size={13} aria-hidden="true" />
              <span>Social Networks • WhatsApp Group</span>
            </div>
            <h1 className="van-catalog-hero-title">WhatsApp Group</h1>
            <p className="van-catalog-hero-desc">
              Submit or update your WhatsApp group details linked to your member account ({user?.user_code || user?.email || 'Member'}).
            </p>
          </div>
        </div>

        <div className="van-catalog-hero-stats">
          <div className="van-catalog-stat-chip">
            <div className="van-catalog-stat-chip-val">
              {savedGroup ? 'Submitted' : 'Pending'}
            </div>
            <div className="van-catalog-stat-chip-lbl">Group Status</div>
          </div>
          <div className="van-catalog-stat-chip">
            <div className="van-catalog-stat-chip-val">
              {savedGroup?.member_count !== undefined && savedGroup?.member_count !== null
                ? savedGroup.member_count
                : '—'}
            </div>
            <div className="van-catalog-stat-chip-lbl">Members</div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="van-sn-group-layout">
        {/* Form Card */}
        <section className="van-sn-card" aria-label="WhatsApp Group Form">
          <div className="van-sn-card-accent" aria-hidden="true" />
          <div className="van-sn-card-header">
            <div className="van-sn-card-title-wrap">
              <div>
                <h2 className="van-sn-card-title">
                  {savedGroup
                    ? 'Update WhatsApp Group'
                    : 'Submit WhatsApp Group'}
                </h2>
                <p className="van-sn-card-subtitle">
                  Enter your WhatsApp Group Name and Group Member Count.
                </p>
              </div>
            </div>
            <span
              className={`van-sn-status-pill ${
                savedGroup ? 'is-active' : 'is-pending'
              }`}
            >
              {savedGroup ? '✓ Linked to Your Account' : 'Required Fields (*)'}
            </span>
          </div>

          <div className="van-sn-card-body">
            {bannerSuccess && (
              <div className="van-sn-alert van-sn-alert--success" role="status">
                <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
                <span>{bannerSuccess}</span>
              </div>
            )}

            {bannerError && (
              <div className="van-sn-alert van-sn-alert--error" role="alert">
                <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
                <span>{bannerError}</span>
              </div>
            )}

            {loading ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', padding: '2rem 0', color: '#64748b', fontWeight: 600 }}>
                <Loader2 size={18} className="van-sn-spin" />
                <span>Loading your WhatsApp group information...</span>
              </div>
            ) : (
              <form className="van-sn-form" onSubmit={handleSubmit} noValidate>
                <div className="van-sn-field">
                  <label htmlFor="wg-group-name" className="van-sn-label">
                    <span>
                      Group Name <span className="van-sn-required">*</span>
                    </span>
                  </label>
                  <input
                    id="wg-group-name"
                    name="group_name"
                    type="text"
                    value={formData.group_name}
                    onChange={(e) => updateField('group_name', e.target.value)}
                    placeholder="e.g. Meerut Business Network Group"
                    maxLength={180}
                    className={`van-sn-input ${fieldErrors.group_name ? 'is-error' : ''}`}
                    required
                  />
                  {fieldErrors.group_name && (
                    <span className="van-sn-field-error">{fieldErrors.group_name}</span>
                  )}
                </div>

                <div className="van-sn-field">
                  <label htmlFor="wg-member-count" className="van-sn-label">
                    <span>
                      Group Member Count <span className="van-sn-required">*</span>
                    </span>
                  </label>
                  <input
                    id="wg-member-count"
                    name="member_count"
                    type="number"
                    min={1}
                    max={1000000}
                    step={1}
                    value={formData.member_count}
                    onChange={(e) => updateField('member_count', e.target.value)}
                    placeholder="e.g. 250"
                    className={`van-sn-input ${fieldErrors.member_count ? 'is-error' : ''}`}
                    required
                  />
                  {fieldErrors.member_count && (
                    <span className="van-sn-field-error">{fieldErrors.member_count}</span>
                  )}
                </div>

                <div className="van-sn-form-actions">
                  <span className="van-sn-owner-note">
                    Submitted as: <strong>{user?.name || 'Member'}</strong>
                    {user?.user_code ? ` (${user.user_code})` : ''}
                  </span>
                  <button
                    type="submit"
                    className="van-sn-submit-btn"
                    disabled={saving}
                  >
                    {saving ? (
                      <>
                        <Loader2 size={16} className="van-sn-spin" />
                        <span>Saving...</span>
                      </>
                    ) : (
                      <>
                        <Save size={16} />
                        <span>
                          {savedGroup
                            ? 'Update WhatsApp Group'
                            : 'Submit WhatsApp Group'}
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>

        {/* Previously Submitted Record Summary */}
        <aside className="van-sn-card" aria-label="Submitted WhatsApp Group Summary">
          <div className="van-sn-card-accent" aria-hidden="true" />
          <div className="van-sn-card-header">
            <div>
              <h2 className="van-sn-card-title">Your Submitted WhatsApp Group</h2>
              <p className="van-sn-card-subtitle">
                Saved record associated with your logged-in account
              </p>
            </div>
            <span
              className={`van-sn-status-pill ${
                savedGroup ? 'is-active' : 'is-pending'
              }`}
            >
              {savedGroup ? savedGroup.status || 'Active' : 'Not Submitted'}
            </span>
          </div>

          <div className="van-sn-card-body">
            {loading ? (
              <div style={{ color: '#64748b', fontSize: '0.86rem' }}>
                Checking saved submission...
              </div>
            ) : !savedGroup ? (
              <div style={{ textAlign: 'center', padding: '1.25rem 0.5rem' }}>
                <div className="van-sn-state-icon" aria-hidden="true">
                  <Users size={26} />
                </div>
                <h3 className="van-sn-state-title" style={{ fontSize: '1rem' }}>
                  No WhatsApp Group Saved Yet
                </h3>
                <p className="van-sn-state-text">
                  Enter your Group Name and Group Member Count to save your WhatsApp group details to your account.
                </p>
              </div>
            ) : (
              <div className="van-sn-summary-list">
                <div className="van-sn-summary-item">
                  <span className="van-sn-summary-label">Group Name</span>
                  <div className="van-sn-summary-value">{savedGroup.group_name}</div>
                </div>

                <div className="van-sn-summary-item">
                  <span className="van-sn-summary-label">Group Member Count</span>
                  <div className="van-sn-summary-value">{savedGroup.member_count}</div>
                </div>

                {savedGroup.updated_at && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.45rem',
                      fontSize: '0.78rem',
                      color: '#64748b',
                      paddingTop: '0.15rem',
                    }}
                  >
                    <Clock size={14} />
                    <span>Last updated: {formatDateTime(savedGroup.updated_at)}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default WhatsAppGroupPage;
