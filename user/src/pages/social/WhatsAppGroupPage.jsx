import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Users,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Save,
  Loader2,
  Clock,
  Eye,
  Pencil,
  X,
  PlusCircle,
  Copy,
  Check,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import {
  getUserWhatsAppGroup,
  getUserWhatsAppGroupById,
  saveUserWhatsAppGroup,
} from '../../api/userSocialNetworkService';
import DataTable from '../../components/common/DataTable';
import { formatDateTime } from '../../utils/timezone';
import './SocialNetworks.css';

const OFFICIAL_WHATSAPP_NUMBER = '+91 9897282660';

const INITIAL_FORM = {
  group_name: '',
  member_count: '',
  number_confirmed: false,
};

function getGroupStatusMeta(rawStatus) {
  const normalized = String(rawStatus || 'pending').toLowerCase().trim();
  if (normalized === 'verified' || normalized === 'active') {
    return {
      key: 'verified',
      label: 'Verified',
      pillClass: 'is-verified',
    };
  }
  if (normalized === 'rejected' || normalized === 'inactive') {
    return {
      key: 'rejected',
      label: 'Rejected',
      pillClass: 'is-rejected',
    };
  }
  return {
    key: 'pending',
    label: 'Pending',
    pillClass: 'is-pending',
  };
}

function WhatsAppGroupPage({ user }) {
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [groups, setGroups] = useState([]);
  const [editingGroupId, setEditingGroupId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [bannerError, setBannerError] = useState('');
  const [bannerSuccess, setBannerSuccess] = useState('');
  const [copiedNumber, setCopiedNumber] = useState(false);

  // View Modal state
  const [viewGroup, setViewGroup] = useState(null);
  const [viewLoading, setViewLoading] = useState(false);
  const [viewError, setViewError] = useState('');

  const formCardRef = useRef(null);

  const loadGroups = useCallback(async ({ silent = false } = {}) => {
    try {
      if (!silent) {
        setLoading(true);
      }
      const res = await getUserWhatsAppGroup();
      if (res?.status === 'success') {
        const list = Array.isArray(res.business_groups)
          ? res.business_groups
          : res.business_group
          ? [res.business_group]
          : [];
        setGroups(list);
      } else if (!silent) {
        setGroups([]);
      }
      if (!silent) {
        setBannerError('');
      }
    } catch (err) {
      console.error('Error loading WhatsApp groups:', err);
      if (!silent) {
        setBannerError(
          err.response?.data?.message ||
            'Failed to load your saved WhatsApp groups.'
        );
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;

    const initGroups = async () => {
      try {
        const res = await getUserWhatsAppGroup();
        if (!active) return;
        if (res?.status === 'success') {
          const list = Array.isArray(res.business_groups)
            ? res.business_groups
            : res.business_group
            ? [res.business_group]
            : [];
          setGroups(list);
        } else {
          setGroups([]);
        }
        setBannerError('');
      } catch (err) {
        if (!active) return;
        console.error('Error loading WhatsApp groups:', err);
        setBannerError(
          err.response?.data?.message ||
            'Failed to load your saved WhatsApp groups.'
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    initGroups();

    const handleVisibleRefresh = () => {
      if (document.visibilityState === 'visible') {
        loadGroups({ silent: true });
      }
    };

    const pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        loadGroups({ silent: true });
      }
    }, 10000);

    window.addEventListener('focus', handleVisibleRefresh);
    document.addEventListener('visibilitychange', handleVisibleRefresh);

    return () => {
      active = false;
      window.clearInterval(pollTimer);
      window.removeEventListener('focus', handleVisibleRefresh);
      document.removeEventListener('visibilitychange', handleVisibleRefresh);
    };
  }, [user?.id, loadGroups]);

  // Close View modal on Escape
  useEffect(() => {
    if (!viewGroup && !viewLoading && !viewError) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setViewGroup(null);
        setViewError('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewGroup, viewLoading, viewError]);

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

    if (!formData.number_confirmed) {
      errors.number_confirmed = `Please confirm that you have added ${OFFICIAL_WHATSAPP_NUMBER} to your WhatsApp Group before submitting.`;
    }

    return errors;
  };

  const handleCopyOfficialNumber = async () => {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(OFFICIAL_WHATSAPP_NUMBER);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = OFFICIAL_WHATSAPP_NUMBER;
        textArea.setAttribute('readonly', '');
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopiedNumber(true);
      window.setTimeout(() => setCopiedNumber(false), 2500);
    } catch (err) {
      console.error('Copy failed:', err);
    }
  };

  const handleStartEdit = useCallback((group) => {
    if (!group) return;
    setEditingGroupId(group.id);
    setFormData({
      group_name: group.group_name || '',
      member_count:
        group.member_count !== null && group.member_count !== undefined
          ? String(group.member_count)
          : '',
      number_confirmed: Boolean(group.number_confirmed),
    });
    setFieldErrors({});
    setBannerError('');
    setBannerSuccess('');
    setViewGroup(null);
    setViewError('');

    if (formCardRef.current?.scrollIntoView) {
      formCardRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleCancelEdit = () => {
    setEditingGroupId(null);
    setFormData(INITIAL_FORM);
    setFieldErrors({});
    setBannerError('');
  };

  const handleViewGroup = useCallback(async (group) => {
    if (!group?.id) return;
    setViewGroup(group);
    setViewLoading(true);
    setViewError('');
    try {
      const res = await getUserWhatsAppGroupById(group.id);
      if (res?.status === 'success' && res.business_group) {
        setViewGroup(res.business_group);
      }
    } catch (err) {
      console.error('Error loading WhatsApp group details:', err);
      setViewError(
        err.response?.data?.message ||
          'Unable to load complete details for this WhatsApp group.'
      );
    } finally {
      setViewLoading(false);
    }
  }, []);

  const handleCloseView = () => {
    setViewGroup(null);
    setViewError('');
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
        number_confirmed: Boolean(formData.number_confirmed),
      };

      const isEditing = editingGroupId !== null && editingGroupId !== undefined;
      const res = await saveUserWhatsAppGroup(payload, isEditing ? editingGroupId : null);

      if (res?.status === 'success' && res.business_group) {
        setBannerSuccess(
          res.message ||
            (isEditing
              ? 'WhatsApp group details updated successfully!'
              : 'WhatsApp group submitted for verification (Status: Pending).')
        );
        setEditingGroupId(null);
        setFormData(INITIAL_FORM);
        await loadGroups();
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

  const totalMembersCount = useMemo(
    () =>
      groups.reduce(
        (sum, g) => sum + (Number(g.member_count) || 0),
        0
      ),
    [groups]
  );

  const columns = useMemo(
    () => [
      {
        header: '#',
        accessor: 'id',
        width: '56px',
        align: 'center',
        sortable: false,
        render: (_, __, rowIndex) => (
          <span style={{ fontWeight: 700, color: '#64748b' }}>
            {rowIndex + 1}
          </span>
        ),
      },
      {
        header: 'Group Name',
        accessor: 'group_name',
        render: (val, row) => {
          const isEditingThis = editingGroupId === row.id;
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 700, color: '#0b192c' }}>
                {val}
              </span>
              {isEditingThis && (
                <span
                  className="van-sn-status-pill is-pending"
                  style={{ fontSize: '0.68rem', padding: '0.15rem 0.5rem' }}
                >
                  Editing
                </span>
              )}
            </div>
          );
        },
      },
      {
        header: 'Group Member Count',
        accessor: 'member_count',
        align: 'right',
        render: (val) => (
          <span style={{ fontWeight: 700, color: '#1e40af' }}>
            {Number(val || 0).toLocaleString('en-IN')}
          </span>
        ),
      },
      {
        header: 'Status',
        accessor: 'status',
        align: 'center',
        render: (val) => {
          const statusMeta = getGroupStatusMeta(val);
          return (
            <span className={`van-sn-status-pill ${statusMeta.pillClass}`}>
              {statusMeta.label}
            </span>
          );
        },
      },
      {
        header: 'Submitted On',
        accessor: 'created_at',
        render: (val) => (
          <span style={{ fontSize: '0.8rem', color: '#475569' }}>
            {val ? formatDateTime(val) : '—'}
          </span>
        ),
      },
      {
        header: 'Last Updated',
        accessor: 'updated_at',
        render: (val) => (
          <span style={{ fontSize: '0.8rem', color: '#475569' }}>
            {val ? formatDateTime(val) : '—'}
          </span>
        ),
      },
      {
        header: 'Actions',
        accessor: 'actions',
        sortable: false,
        align: 'center',
        render: (_, row) => {
          const isEditingThis = editingGroupId === row.id;
          return (
            <div className="van-sn-tbl-actions">
              <button
                type="button"
                onClick={() => handleViewGroup(row)}
                className="van-sn-row-btn van-sn-row-btn--view"
                aria-label={`View group ${row.group_name}`}
              >
                <Eye size={13} aria-hidden="true" />
                <span>View</span>
              </button>
              <button
                type="button"
                onClick={() => handleStartEdit(row)}
                className={`van-sn-row-btn ${
                  isEditingThis ? 'van-sn-row-btn--active' : 'van-sn-row-btn--edit'
                }`}
                aria-label={`Edit group ${row.group_name}`}
              >
                <Pencil size={13} aria-hidden="true" />
                <span>Edit</span>
              </button>
            </div>
          );
        },
      },
    ],
    [editingGroupId, handleStartEdit, handleViewGroup]
  );

  const isEditing = editingGroupId !== null && editingGroupId !== undefined;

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
              Submit and manage your WhatsApp groups linked to your member account (
              {user?.user_code || user?.email || 'Member'}).
            </p>
          </div>
        </div>

        <div className="van-catalog-hero-stats">
          <div className="van-catalog-stat-chip">
            <div className="van-catalog-stat-chip-val">{groups.length}</div>
            <div className="van-catalog-stat-chip-lbl">Submitted Groups</div>
          </div>
          <div className="van-catalog-stat-chip">
            <div className="van-catalog-stat-chip-val">
              {groups.length > 0
                ? totalMembersCount.toLocaleString('en-IN')
                : '—'}
            </div>
            <div className="van-catalog-stat-chip-lbl">Total Members</div>
          </div>
        </div>
      </div>

      {/* Stacked Sections: Form followed immediately by User's Groups Table */}
      <div className="van-sn-stack-gap">
        {/* Form Card */}
        <section
          ref={formCardRef}
          className="van-sn-card"
          aria-label="WhatsApp Group Form"
        >
          <div className="van-sn-card-accent" aria-hidden="true" />
          <div className="van-sn-card-header">
            <div className="van-sn-card-title-wrap">
              <div>
                <h2 className="van-sn-card-title">
                  {isEditing
                    ? `Edit WhatsApp Group (#${editingGroupId})`
                    : 'Submit WhatsApp Group'}
                </h2>
                <p className="van-sn-card-subtitle">
                  {isEditing
                    ? 'Update Group Name or Group Member Count for this selected group.'
                    : 'Enter your WhatsApp Group Name and Group Member Count. You can add multiple groups.'}
                </p>
              </div>
            </div>
            <span
              className={`van-sn-status-pill ${
                isEditing ? 'is-pending' : groups.length > 0 ? 'is-active' : 'is-pending'
              }`}
            >
              {isEditing
                ? `Editing Record #${editingGroupId}`
                : groups.length > 0
                ? `${groups.length} Group${groups.length === 1 ? '' : 's'} Saved`
                : 'Required Fields (*)'}
            </span>
          </div>

          <div className="van-sn-card-body">
            {/* Prominent Official WhatsApp Number & Instructions */}
            <div
              className="van-sn-verify-notice"
              role="region"
              aria-label="Official WhatsApp Number Verification Instructions"
            >
              <div className="van-sn-verify-number-row">
                <div className="van-sn-official-number-badge">
                  <Phone size={16} aria-hidden="true" />
                  <span>Official WhatsApp Number: {OFFICIAL_WHATSAPP_NUMBER}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyOfficialNumber}
                  className={`van-sn-copy-btn ${copiedNumber ? 'is-copied' : ''}`}
                  aria-label="Copy official WhatsApp number"
                >
                  {copiedNumber ? (
                    <>
                      <Check size={14} aria-hidden="true" />
                      <span>Copied Number</span>
                    </>
                  ) : (
                    <>
                      <Copy size={14} aria-hidden="true" />
                      <span>Copy Number</span>
                    </>
                  )}
                </button>
              </div>
              <p className="van-sn-verify-instruction">
                Please add our official WhatsApp number ({OFFICIAL_WHATSAPP_NUMBER}) to your WhatsApp Group first. After adding the number, confirm the checkbox below and submit your WhatsApp Group for verification.
              </p>
            </div>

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

            <form className="van-sn-form" onSubmit={handleSubmit} noValidate>
              <div className="van-sn-form-row">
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
              </div>

              {/* Mandatory Official Number Confirmation Checkbox */}
              <div
                className={`van-sn-checkbox-card ${
                  formData.number_confirmed ? 'is-checked' : ''
                } ${fieldErrors.number_confirmed ? 'is-error' : ''}`}
              >
                <label htmlFor="wg-number-confirmed" className="van-sn-checkbox-label">
                  <input
                    id="wg-number-confirmed"
                    name="number_confirmed"
                    type="checkbox"
                    checked={Boolean(formData.number_confirmed)}
                    onChange={(e) => updateField('number_confirmed', e.target.checked)}
                    className="van-sn-checkbox-input"
                  />
                  <span>
                    I have added {OFFICIAL_WHATSAPP_NUMBER} to my WhatsApp Group.{' '}
                    <span className="van-sn-required">*</span>
                  </span>
                </label>
                {fieldErrors.number_confirmed && (
                  <span className="van-sn-field-error" role="alert">
                    {fieldErrors.number_confirmed}
                  </span>
                )}
              </div>

              <div className="van-sn-form-actions">
                <span className="van-sn-owner-note">
                  Submitted as: <strong>{user?.name || 'Member'}</strong>
                  {user?.user_code ? ` (${user.user_code})` : ''}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                  {isEditing && (
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="van-sn-cancel-btn"
                      disabled={saving}
                    >
                      <X size={15} />
                      <span>Cancel Edit</span>
                    </button>
                  )}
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
                    ) : isEditing ? (
                      <>
                        <Save size={16} />
                        <span>Update WhatsApp Group</span>
                      </>
                    ) : (
                      <>
                        <PlusCircle size={16} />
                        <span>Submit WhatsApp Group</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </section>

        {/* Submitted Groups Table Immediately Below Form */}
        <section className="van-sn-card" aria-label="Submitted WhatsApp Groups Table">
          <div className="van-sn-card-accent" aria-hidden="true" />
          <div className="van-sn-card-header">
            <div>
              <h2 className="van-sn-card-title">Your Submitted WhatsApp Groups</h2>
              <p className="van-sn-card-subtitle">
                All WhatsApp group records linked to your logged-in member account
              </p>
            </div>
            <span
              className={`van-sn-status-pill ${
                groups.length > 0 ? 'is-active' : 'is-pending'
              }`}
            >
              {groups.length} Record{groups.length === 1 ? '' : 's'}
            </span>
          </div>

          <DataTable
            columns={columns}
            data={groups}
            loading={loading}
            defaultPageSize={10}
            pageSizeOptions={[5, 10, 25, 50]}
            searchPlaceholder="Search your groups by name, count, or status..."
            emptyMessage="No WhatsApp groups submitted yet. Fill the form above to add your first group."
          />
        </section>
      </div>

      {/* View Group Details Modal */}
      {viewGroup && (
        <div
          className="van-sn-modal-backdrop"
          onClick={handleCloseView}
          role="dialog"
          aria-modal="true"
          aria-labelledby="wg-view-modal-title"
        >
          <div
            className="van-sn-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="van-sn-card-accent" aria-hidden="true" />
            <div className="van-sn-card-header">
              <div>
                <h2 id="wg-view-modal-title" className="van-sn-card-title">
                  WhatsApp Group Details
                </h2>
                <p className="van-sn-card-subtitle">
                  Record #{viewGroup.id}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseView}
                className="van-sn-modal-close"
                aria-label="Close group details modal"
              >
                <X size={16} />
              </button>
            </div>

            <div className="van-sn-modal-body">
              {viewLoading && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#64748b', fontSize: '0.84rem', marginBottom: '0.85rem' }}>
                  <Loader2 size={15} className="van-sn-spin" />
                  <span>Refreshing group record...</span>
                </div>
              )}

              {viewError && (
                <div className="van-sn-alert van-sn-alert--error" role="alert">
                  <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                  <span>{viewError}</span>
                </div>
              )}

              <div className="van-sn-summary-list">
                <div className="van-sn-summary-item">
                  <span className="van-sn-summary-label">Group Name</span>
                  <div className="van-sn-summary-value">{viewGroup.group_name}</div>
                </div>

                <div className="van-sn-summary-item">
                  <span className="van-sn-summary-label">Group Member Count</span>
                  <div className="van-sn-summary-value">
                    {Number(viewGroup.member_count || 0).toLocaleString('en-IN')} Members
                  </div>
                </div>

                <div className="van-sn-summary-item">
                  <span className="van-sn-summary-label">Verification Status &amp; Owner</span>
                  <div className="van-sn-summary-value" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {(() => {
                      const statusMeta = getGroupStatusMeta(viewGroup.status);
                      return (
                        <span className={`van-sn-status-pill ${statusMeta.pillClass}`}>
                          {statusMeta.label}
                        </span>
                      );
                    })()}
                    <span style={{ fontSize: '0.82rem', color: '#475569' }}>
                      {user?.name || 'Member'}
                      {user?.user_code ? ` (${user.user_code})` : ''}
                    </span>
                  </div>
                </div>

                <div className="van-sn-summary-item">
                  <span className="van-sn-summary-label">Official Number Confirmation</span>
                  <div className="van-sn-summary-value" style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    {viewGroup.number_confirmed ? (
                      <span className="van-sn-status-pill is-verified">
                        <ShieldCheck size={14} aria-hidden="true" />
                        <span>
                          Added {viewGroup.confirmed_official_number || OFFICIAL_WHATSAPP_NUMBER} Confirmed
                        </span>
                      </span>
                    ) : (
                      <span className="van-sn-status-pill is-pending">Not Confirmed Yet</span>
                    )}
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.35rem',
                    fontSize: '0.8rem',
                    color: '#64748b',
                    paddingTop: '0.25rem',
                  }}
                >
                  {viewGroup.created_at && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <Clock size={14} />
                      <span>Submitted: {formatDateTime(viewGroup.created_at)}</span>
                    </div>
                  )}
                  {viewGroup.updated_at && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <Clock size={14} />
                      <span>Last updated: {formatDateTime(viewGroup.updated_at)}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="van-sn-modal-footer">
              <button
                type="button"
                onClick={handleCloseView}
                className="van-sn-cancel-btn"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleStartEdit(viewGroup)}
                className="van-sn-submit-btn"
                style={{ padding: '0.68rem 1.25rem' }}
              >
                <Pencil size={15} />
                <span>Edit This Group</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default WhatsAppGroupPage;
