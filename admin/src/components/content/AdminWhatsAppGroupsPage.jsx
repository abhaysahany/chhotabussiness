import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Users,
  MessageSquare,
  Search,
  Edit3,
  RefreshCw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  X,
  Save,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Layers,
  Clock,
  ShieldCheck,
  Check,
  Ban,
  Lock,
} from 'lucide-react';
import {
  getAdminWhatsAppGroups,
  updateAdminWhatsAppGroup,
} from '../../api/adminContentService';
import {
  isRequired,
  isValidNumber,
  extractBackendErrors,
  FieldError,
  getInputErrorStyle,
} from '../../utils/validation';
import { formatDateTime } from '../../utils/timezone';

const OFFICIAL_WHATSAPP_NUMBER = '+91 9897282660';

function normalizeStatusKey(rawStatus) {
  const s = String(rawStatus || 'pending').toLowerCase().trim();
  if (s === 'verified' || s === 'active') return 'verified';
  if (s === 'rejected' || s === 'inactive') return 'rejected';
  return 'pending';
}

function getStatusBadgeMeta(rawStatus) {
  const key = normalizeStatusKey(rawStatus);
  if (key === 'verified') {
    return {
      key: 'verified',
      label: 'Verified',
      bg: '#dcfce7',
      color: '#15803d',
      border: '#bbf7d0',
      dot: '#16a34a',
    };
  }
  if (key === 'rejected') {
    return {
      key: 'rejected',
      label: 'Rejected',
      bg: '#fef2f2',
      color: '#b91c1c',
      border: '#fecaca',
      dot: '#dc2626',
    };
  }
  return {
    key: 'pending',
    label: 'Pending',
    bg: '#fffbeb',
    color: '#b45309',
    border: '#fde68a',
    dot: '#d97706',
  };
}

export default function AdminWhatsAppGroupsPage() {
  const [groups, setGroups] = useState([]);
  const [stats, setStats] = useState({
    total_groups: 0,
    pending_groups: 0,
    verified_groups: 0,
    rejected_groups: 0,
    total_members: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);
  const [processingAction, setProcessingAction] = useState({ id: null, status: null });

  // Filters & Pagination
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  // Edit Modal State
  const [editingGroup, setEditingGroup] = useState(null);
  const [formData, setFormData] = useState({
    group_name: '',
    member_count: '',
    status: 'pending',
  });
  const [formErrors, setFormErrors] = useState({});
  const [modalError, setModalError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3500);
  }, []);

  const applyGroupsResponse = useCallback((res) => {
    if (res && res.status === 'success') {
      setGroups(Array.isArray(res.groups) ? res.groups : []);
      if (res.stats) {
        setStats({
          total_groups: Number(res.stats.total_groups || 0),
          pending_groups: Number(res.stats.pending_groups || 0),
          verified_groups: Number(
            res.stats.verified_groups ?? res.stats.active_groups ?? 0
          ),
          rejected_groups: Number(
            res.stats.rejected_groups ?? res.stats.inactive_groups ?? 0
          ),
          total_members: Number(res.stats.total_members || 0),
        });
      }
    } else {
      setError(res?.message || 'Unable to load WhatsApp groups.');
    }
  }, []);

  const fetchGroups = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminWhatsAppGroups();
      applyGroupsResponse(res);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to load Social WhatsApp Group records from server.'
      );
    } finally {
      setLoading(false);
    }
  }, [applyGroupsResponse]);

  useEffect(() => {
    let active = true;
    getAdminWhatsAppGroups()
      .then((res) => {
        if (active) applyGroupsResponse(res);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err.response?.data?.message ||
            'Failed to load Social WhatsApp Group records from server.'
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applyGroupsResponse]);

  // Filter rows in real time from loaded dataset
  const filteredGroups = useMemo(() => {
    const query = search.trim().toLowerCase();
    return groups.filter((group) => {
      const normalizedStatus = normalizeStatusKey(group.status);
      if (statusFilter !== 'all' && normalizedStatus !== statusFilter) {
        return false;
      }
      if (!query) return true;
      const user = group.user || {};
      const haystack = [
        String(group.id || ''),
        group.group_name || '',
        String(group.member_count ?? ''),
        normalizedStatus,
        group.confirmed_official_number || OFFICIAL_WHATSAPP_NUMBER,
        user.name || '',
        user.user_code || '',
        user.email || '',
        user.phone || '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [groups, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredGroups.length / perPage));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedGroups = useMemo(() => {
    const startIdx = (safePage - 1) * perPage;
    return filteredGroups.slice(startIdx, startIdx + perPage);
  }, [filteredGroups, safePage, perPage]);

  const handleOpenEdit = (group) => {
    setEditingGroup(group);
    setFormData({
      group_name: group.group_name || '',
      member_count:
        group.member_count !== undefined && group.member_count !== null
          ? String(group.member_count)
          : '',
      status: normalizeStatusKey(group.status),
    });
    setFormErrors({});
    setModalError('');
  };

  const handleStatusDecision = async (group, nextStatus) => {
    if (!group?.id || processingAction.id === group.id) return;
    if (normalizeStatusKey(group.status) !== 'pending') {
      showToast('error', 'Status is locked once a request has been approved or rejected.');
      return;
    }
    setProcessingAction({ id: group.id, status: nextStatus });
    try {
      const res = await updateAdminWhatsAppGroup(group.id, { status: nextStatus });
      if (res && res.status === 'success') {
        await fetchGroups();
        const label = nextStatus === 'verified' ? 'Verified' : 'Rejected';
        showToast(
          'success',
          `WhatsApp Group "${group.group_name}" marked as ${label}.`
        );
      } else {
        showToast('error', res?.message || 'Unable to update WhatsApp Group status.');
      }
    } catch (err) {
      const extracted = extractBackendErrors(err);
      showToast('error', extracted.message || 'Failed to update status.');
    } finally {
      setProcessingAction({ id: null, status: null });
    }
  };

  const handleCloseEdit = () => {
    if (isSaving) return;
    setEditingGroup(null);
    setFormErrors({});
    setModalError('');
  };

  const validateForm = () => {
    const nextErrors = {};
    const trimmedName = formData.group_name.trim();

    if (!isRequired(trimmedName)) {
      nextErrors.group_name = 'Group name is required.';
    } else if (trimmedName.length < 2) {
      nextErrors.group_name = 'Group name must be at least 2 characters.';
    } else if (trimmedName.length > 180) {
      nextErrors.group_name = 'Group name cannot exceed 180 characters.';
    }

    if (!isRequired(formData.member_count)) {
      nextErrors.member_count = 'Group member count is required.';
    } else if (
      !isValidNumber(formData.member_count, {
        min: 1,
        max: 1000000,
        integerOnly: true,
      })
    ) {
      nextErrors.member_count =
        'Member count must be a whole number between 1 and 1,000,000.';
    }

    if (!['pending', 'verified', 'rejected'].includes(formData.status)) {
      nextErrors.status = 'Status must be Pending, Verified, or Rejected.';
    }

    setFormErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingGroup) return;
    setModalError('');

    if (!validateForm()) return;

    const isEditingStatusLocked = editingGroup
      ? normalizeStatusKey(editingGroup.status) !== 'pending'
      : false;

    setIsSaving(true);
    try {
      const payload = {
        group_name: formData.group_name.trim(),
        member_count: Number(formData.member_count),
      };
      if (!isEditingStatusLocked) {
        payload.status = formData.status;
      }
      const res = await updateAdminWhatsAppGroup(editingGroup.id, payload);
      if (res && res.status === 'success') {
        setEditingGroup(null);
        await fetchGroups();
        showToast(
          'success',
          `WhatsApp Group "${payload.group_name}" updated successfully.`
        );
      } else {
        setModalError(res?.message || 'Unable to update WhatsApp Group.');
      }
    } catch (err) {
      const extracted = extractBackendErrors(err);
      if (extracted.errors && Object.keys(extracted.errors).length > 0) {
        setFormErrors(extracted.errors);
      }
      setModalError(extracted.message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setCurrentPage(1);
  };

  const formatNumber = (val) =>
    Number(val || 0).toLocaleString('en-IN');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            top: '1.5rem',
            right: '1.5rem',
            zIndex: 2500,
            backgroundColor: toast.type === 'error' ? '#dc2626' : '#059669',
            color: '#ffffff',
            padding: '0.85rem 1.3rem',
            borderRadius: '12px',
            fontWeight: 700,
            fontSize: '0.86rem',
            boxShadow: '0 12px 28px -6px rgba(15, 23, 42, 0.35)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          {toast.type === 'error' ? <AlertTriangle size={17} /> : <CheckCircle2 size={17} />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Hero Header Banner */}
      <div className="adm-hero-banner">
        <div className="adm-hero-top-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem', flex: 1, minWidth: 'min(100%, 280px)' }}>
            <div
              className="adm-hero-pod-3d"
              style={{
                background: 'linear-gradient(135deg, #10b981 0%, #047857 100%)',
                color: '#ffffff',
              }}
            >
              <MessageSquare size={26} strokeWidth={2.3} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: '#059669',
                    background: 'rgba(16, 185, 129, 0.1)',
                    padding: '3px 10px',
                    borderRadius: '9999px',
                    border: '1px solid rgba(16, 185, 129, 0.25)',
                  }}
                >
                  ● CONTENT MANAGEMENT • SOCIAL WHATSAPP GROUP
                </span>
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    color: '#334155',
                    background: '#f1f5f9',
                    padding: '3px 10px',
                    borderRadius: '9999px',
                    border: '1px solid #cbd5e1',
                  }}
                >
                  {formatNumber(stats.total_groups)} Total Records
                </span>
              </div>

              <h1 style={{ margin: 0, fontSize: 'var(--adm-fs-hero)', fontWeight: 800, color: '#0f172a', letterSpacing: '-0.025em' }}>
                Social WhatsApp Group
              </h1>
              <p style={{ margin: '0.25rem 0 0 0', fontSize: 'var(--adm-fs-hero-sub)', color: '#64748b', maxWidth: '680px', lineHeight: 1.5 }}>
                Review member-submitted WhatsApp Groups, verify official number confirmation ({OFFICIAL_WHATSAPP_NUMBER}), and approve (Verify) or Reject submissions directly from the Admin Panel.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem', flexShrink: 0, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="adm-hero-btn-primary"
              onClick={fetchGroups}
              disabled={loading}
              style={{ padding: '0.75rem 1.35rem', fontSize: '0.84rem' }}
            >
              <RefreshCw size={15} strokeWidth={2.4} className={loading ? 'animate-spin' : ''} />
              <span>{loading ? 'Refreshing...' : 'Refresh List'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="adm-kpi-grid-4">
        <div className="adm-kpi-card adm-kpi-card-steel">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <span
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 800,
                  color: '#3b82f6',
                  background: 'rgba(59, 130, 246, 0.1)',
                  padding: '2.5px 8px',
                  borderRadius: '5px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  display: 'inline-block',
                  marginBottom: '0.35rem',
                }}
              >
                ● SUBMISSIONS
              </span>
              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#475569' }}>
                TOTAL WHATSAPP GROUPS
              </div>
            </div>
            <div className="adm-3d-pod adm-pod-indigo" style={{ width: '42px', height: '42px', borderRadius: '12px', flexShrink: 0 }}>
              <Layers size={19} strokeWidth={2.4} />
            </div>
          </div>
          <div style={{ margin: '0.65rem 0 0.35rem 0' }}>
            <div className="adm-kpi-val" style={{ color: '#0f172a' }}>
              {loading ? '—' : formatNumber(stats.total_groups)}
            </div>
          </div>
          <div className="adm-kpi-footer">
            <span style={{ fontWeight: 600, fontSize: '0.73rem', color: '#64748b' }}>
              {loading ? '—' : formatNumber(stats.total_members)} total group members
            </span>
          </div>
        </div>

        <div className="adm-kpi-card adm-kpi-card-amber">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <span
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 800,
                  color: '#d97706',
                  background: 'rgba(245, 158, 11, 0.1)',
                  padding: '2.5px 8px',
                  borderRadius: '5px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  display: 'inline-block',
                  marginBottom: '0.35rem',
                }}
              >
                ● AWAITING REVIEW
              </span>
              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#475569' }}>
                PENDING APPROVAL
              </div>
            </div>
            <div className="adm-3d-pod adm-pod-amber" style={{ width: '42px', height: '42px', borderRadius: '12px', flexShrink: 0 }}>
              <Clock size={19} strokeWidth={2.4} />
            </div>
          </div>
          <div style={{ margin: '0.65rem 0 0.35rem 0' }}>
            <div className="adm-kpi-val" style={{ color: '#d97706' }}>
              {loading ? '—' : formatNumber(stats.pending_groups)}
            </div>
          </div>
          <div className="adm-kpi-footer">
            <span style={{ fontWeight: 600, fontSize: '0.73rem', color: '#64748b' }}>
              Waiting for Admin review
            </span>
          </div>
        </div>

        <div className="adm-kpi-card adm-kpi-card-emerald">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <span
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 800,
                  color: '#059669',
                  background: 'rgba(16, 185, 129, 0.1)',
                  padding: '2.5px 8px',
                  borderRadius: '5px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  display: 'inline-block',
                  marginBottom: '0.35rem',
                }}
              >
                ● APPROVED STATUS
              </span>
              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#475569' }}>
                VERIFIED GROUPS
              </div>
            </div>
            <div className="adm-3d-pod adm-pod-emerald" style={{ width: '42px', height: '42px', borderRadius: '12px', flexShrink: 0 }}>
              <CheckCircle2 size={19} strokeWidth={2.4} />
            </div>
          </div>
          <div style={{ margin: '0.65rem 0 0.35rem 0' }}>
            <div className="adm-kpi-val" style={{ color: '#059669' }}>
              {loading ? '—' : formatNumber(stats.verified_groups)}
            </div>
          </div>
          <div className="adm-kpi-footer">
            <span style={{ fontWeight: 600, fontSize: '0.73rem', color: '#64748b' }}>
              Approved by Admin
            </span>
          </div>
        </div>

        <div className="adm-kpi-card adm-kpi-card-purple">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
            <div style={{ minWidth: 0, flex: 1 }}>
              <span
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 800,
                  color: '#dc2626',
                  background: 'rgba(220, 38, 38, 0.1)',
                  padding: '2.5px 8px',
                  borderRadius: '5px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  display: 'inline-block',
                  marginBottom: '0.35rem',
                }}
              >
                ● DECLINED STATUS
              </span>
              <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#475569' }}>
                REJECTED GROUPS
              </div>
            </div>
            <div className="adm-3d-pod adm-pod-purple" style={{ width: '42px', height: '42px', borderRadius: '12px', flexShrink: 0, background: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)', color: '#ffffff' }}>
              <XCircle size={19} strokeWidth={2.4} />
            </div>
          </div>
          <div style={{ margin: '0.65rem 0 0.35rem 0' }}>
            <div className="adm-kpi-val" style={{ color: '#dc2626' }}>
              {loading ? '—' : formatNumber(stats.rejected_groups)}
            </div>
          </div>
          <div className="adm-kpi-footer">
            <span style={{ fontWeight: 600, fontSize: '0.73rem', color: '#64748b' }}>
              Rejected submissions
            </span>
          </div>
        </div>
      </div>

      {/* Toolbar: Search, Status Filter, Per Page */}
      <div className="adm-toolbar-card">
        <div className="adm-toolbar-filters">
          <div style={{ position: 'relative', minWidth: 'min(100%, 280px)', flex: 1 }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94a3b8',
              }}
            />
            <input
              type="text"
              className="adm-toolbar-input"
              placeholder="Search by Group Name, Group ID, Member Name, User Code, or Email..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
              style={{ paddingLeft: '2.25rem', width: '100%' }}
            />
          </div>

          <select
            className="adm-toolbar-select"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
            }}
            aria-label="Filter by group status"
          >
            <option value="all">All Status</option>
            <option value="pending">Pending Only</option>
            <option value="verified">Verified Only</option>
            <option value="rejected">Rejected Only</option>
          </select>

          <select
            className="adm-toolbar-select"
            value={perPage}
            onChange={(e) => {
              setPerPage(Number(e.target.value));
              setCurrentPage(1);
            }}
            aria-label="Rows per page"
          >
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
          </select>

          {(search || statusFilter !== 'all') && (
            <button
              type="button"
              onClick={handleResetFilters}
              style={{
                padding: '0.48rem 0.85rem',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#475569',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
              }}
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="adm-toolbar-actions">
          <span
            style={{
              fontSize: '0.78rem',
              color: '#334155',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              padding: '0.45rem 0.9rem',
              borderRadius: '8px',
              fontWeight: 800,
              whiteSpace: 'nowrap',
            }}
          >
            Showing {filteredGroups.length} of {groups.length} groups
          </span>
        </div>
      </div>

      {/* Data Table Card */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '18px',
          border: '1px solid #e2e8f0',
          boxShadow: '0 8px 26px -6px rgba(15, 23, 42, 0.08)',
          overflow: 'hidden',
        }}
      >
        {error ? (
          <div style={{ padding: '2.75rem', textAlign: 'center', color: '#dc2626' }}>
            <AlertTriangle size={32} style={{ margin: '0 auto 0.65rem auto', display: 'block' }} />
            <div style={{ fontWeight: 800, fontSize: '0.98rem' }}>{error}</div>
            <button
              type="button"
              onClick={fetchGroups}
              style={{
                marginTop: '0.85rem',
                padding: '0.55rem 1.25rem',
                borderRadius: '8px',
                background: '#dc2626',
                color: '#ffffff',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
                fontSize: '0.82rem',
              }}
            >
              Retry
            </button>
          </div>
        ) : loading ? (
          <div style={{ padding: '3.25rem 1.5rem', textAlign: 'center', color: '#64748b' }}>
            <RefreshCw size={28} className="animate-spin" style={{ margin: '0 auto 0.65rem auto', display: 'block', color: '#059669' }} />
            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Loading WhatsApp Group submissions...</div>
          </div>
        ) : paginatedGroups.length === 0 ? (
          <div style={{ padding: '3.25rem 1.5rem', textAlign: 'center', color: '#64748b' }}>
            <MessageSquare size={32} style={{ margin: '0 auto 0.65rem auto', display: 'block', color: '#94a3b8' }} />
            <div style={{ fontWeight: 800, fontSize: '0.98rem', color: '#0f172a' }}>
              No WhatsApp Group Records Found
            </div>
            <div style={{ fontSize: '0.82rem', marginTop: '0.25rem' }}>
              {groups.length === 0
                ? 'Members have not submitted any WhatsApp Business Groups yet.'
                : 'No records match your current search or status filters.'}
            </div>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1020px' }}>
              <thead>
                <tr
                  style={{
                    background: 'linear-gradient(180deg, #1e293b 0%, #0f172a 100%)',
                    color: '#f8fafc',
                    textAlign: 'left',
                  }}
                >
                  <th style={{ padding: '0.95rem 1.05rem', fontSize: '0.73rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Group ID
                  </th>
                  <th style={{ padding: '0.95rem 1.05rem', fontSize: '0.73rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Submitted By (Member)
                  </th>
                  <th style={{ padding: '0.95rem 1.05rem', fontSize: '0.73rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    WhatsApp Group Name
                  </th>
                  <th style={{ padding: '0.95rem 1.05rem', fontSize: '0.73rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Member Count
                  </th>
                  <th style={{ padding: '0.95rem 1.05rem', fontSize: '0.73rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Number Confirmed
                  </th>
                  <th style={{ padding: '0.95rem 1.05rem', fontSize: '0.73rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Status
                  </th>
                  <th style={{ padding: '0.95rem 1.05rem', fontSize: '0.73rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    Submitted
                  </th>
                  <th style={{ padding: '0.95rem 1.05rem', fontSize: '0.73rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', textAlign: 'right' }}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {paginatedGroups.map((group) => {
                  const user = group.user || {};
                  const statusMeta = getStatusBadgeMeta(group.status);
                  const isConfirmed = Boolean(group.number_confirmed);
                  const isProcessingThis = processingAction.id === group.id;
                  return (
                    <tr key={group.id} className="adm-table-row" style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: '0.95rem 1.05rem', verticalAlign: 'middle' }}>
                        <span className="adm-code-chip">#{group.id}</span>
                      </td>

                      <td style={{ padding: '0.95rem 1.05rem', verticalAlign: 'middle' }}>
                        <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.86rem' }}>
                          {user.name || `User #${group.user_id}`}
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '0.2rem', fontSize: '0.74rem', color: '#64748b' }}>
                          {user.user_code && (
                            <span style={{ fontWeight: 700, color: '#4338ca' }}>
                              {user.user_code}
                            </span>
                          )}
                          {user.email && <span>{user.email}</span>}
                          {!user.email && user.phone && <span>{user.phone}</span>}
                        </div>
                      </td>

                      <td style={{ padding: '0.95rem 1.05rem', verticalAlign: 'middle' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span
                            style={{
                              width: '30px',
                              height: '30px',
                              borderRadius: '9px',
                              background: 'rgba(16, 185, 129, 0.1)',
                              color: '#059669',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            <MessageSquare size={15} />
                          </span>
                          <span style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.88rem' }}>
                            {group.group_name}
                          </span>
                        </div>
                      </td>

                      <td style={{ padding: '0.95rem 1.05rem', verticalAlign: 'middle' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            padding: '0.32rem 0.72rem',
                            borderRadius: '9999px',
                            backgroundColor: '#eff6ff',
                            color: '#1d4ed8',
                            border: '1px solid #bfdbfe',
                            fontWeight: 800,
                            fontSize: '0.8rem',
                          }}
                        >
                          <Users size={13} />
                          <span>{formatNumber(group.member_count)}</span>
                        </span>
                      </td>

                      <td style={{ padding: '0.95rem 1.05rem', verticalAlign: 'middle' }}>
                        {isConfirmed ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.18rem' }}>
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                                padding: '0.26rem 0.65rem',
                                borderRadius: '9999px',
                                backgroundColor: '#ecfdf5',
                                color: '#047857',
                                border: '1px solid #a7f3d0',
                                fontWeight: 800,
                                fontSize: '0.73rem',
                                width: 'fit-content',
                              }}
                            >
                              <ShieldCheck size={13} />
                              <span>Confirmed ({group.confirmed_official_number || OFFICIAL_WHATSAPP_NUMBER})</span>
                            </span>
                            {group.number_confirmed_at && (
                              <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                                {formatDateTime(group.number_confirmed_at)}
                              </span>
                            )}
                          </div>
                        ) : (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.28rem',
                              padding: '0.26rem 0.65rem',
                              borderRadius: '9999px',
                              backgroundColor: '#fef3c7',
                              color: '#b45309',
                              border: '1px solid #fde68a',
                              fontWeight: 700,
                              fontSize: '0.73rem',
                            }}
                          >
                            Not Confirmed
                          </span>
                        )}
                      </td>

                      <td style={{ padding: '0.95rem 1.05rem', verticalAlign: 'middle' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '0.3rem',
                            padding: '0.3rem 0.72rem',
                            borderRadius: '9999px',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            backgroundColor: statusMeta.bg,
                            color: statusMeta.color,
                            border: `1px solid ${statusMeta.border}`,
                          }}
                        >
                          <span
                            style={{
                              width: '6px',
                              height: '6px',
                              borderRadius: '50%',
                              backgroundColor: statusMeta.dot,
                            }}
                          />
                          {statusMeta.label}
                        </span>
                      </td>

                      <td style={{ padding: '0.95rem 1.05rem', verticalAlign: 'middle', fontSize: '0.78rem', color: '#475569', whiteSpace: 'nowrap' }}>
                        {formatDateTime(group.created_at)}
                      </td>

                      <td style={{ padding: '0.95rem 1.05rem', verticalAlign: 'middle', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                          {statusMeta.key === 'pending' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleStatusDecision(group, 'verified')}
                                disabled={isProcessingThis}
                                aria-label={`Approve group ${group.group_name}`}
                                title="Approve & Verify"
                                style={{
                                  padding: '0.42rem 0.78rem',
                                  borderRadius: '8px',
                                  border: '1.5px solid #86efac',
                                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                                  color: '#ffffff',
                                  fontSize: '0.76rem',
                                  fontWeight: 800,
                                  cursor: isProcessingThis ? 'not-allowed' : 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                }}
                              >
                                <Check size={13} />
                                <span>
                                  {isProcessingThis && processingAction.status === 'verified'
                                    ? 'Approving...'
                                    : 'Approve'}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleStatusDecision(group, 'rejected')}
                                disabled={isProcessingThis}
                                aria-label={`Reject group ${group.group_name}`}
                                title="Reject Group"
                                style={{
                                  padding: '0.42rem 0.78rem',
                                  borderRadius: '8px',
                                  border: '1.5px solid #fecaca',
                                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                                  color: '#ffffff',
                                  fontSize: '0.76rem',
                                  fontWeight: 800,
                                  cursor: isProcessingThis ? 'not-allowed' : 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '0.3rem',
                                }}
                              >
                                <Ban size={13} />
                                <span>
                                  {isProcessingThis && processingAction.status === 'rejected'
                                    ? 'Rejecting...'
                                    : 'Reject'}
                                </span>
                              </button>
                            </>
                          ) : (
                            <span
                              title="Decision finalized — status cannot be changed"
                              style={{
                                padding: '0.38rem 0.72rem',
                                borderRadius: '8px',
                                border: `1px solid ${statusMeta.border}`,
                                backgroundColor: statusMeta.bg,
                                color: statusMeta.color,
                                fontSize: '0.74rem',
                                fontWeight: 800,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '0.3rem',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              <Lock size={12} />
                              <span>{statusMeta.label} • Locked</span>
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => handleOpenEdit(group)}
                            disabled={isProcessingThis}
                            aria-label={`Edit group ${group.group_name}`}
                            style={{
                              padding: '0.42rem 0.78rem',
                              borderRadius: '8px',
                              border: '1.5px solid #c7d2fe',
                              background: 'linear-gradient(135deg, #eef2ff 0%, #e0e7ff 100%)',
                              color: '#3730a3',
                              fontSize: '0.76rem',
                              fontWeight: 800,
                              cursor: isProcessingThis ? 'not-allowed' : 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                            }}
                          >
                            <Edit3 size={13} />
                            <span>Edit</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {!loading && !error && filteredGroups.length > 0 && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.75rem',
              padding: '0.9rem 1.2rem',
              background: '#f8fafc',
              borderTop: '1px solid #e2e8f0',
            }}
          >
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569' }}>
              Page {safePage} of {totalPages} • {filteredGroups.length} matching records
            </span>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
                style={{
                  padding: '0.42rem 0.78rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: safePage <= 1 ? '#f1f5f9' : '#ffffff',
                  color: safePage <= 1 ? '#94a3b8' : '#334155',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: safePage <= 1 ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                }}
              >
                <ChevronLeft size={14} />
                <span>Prev</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
                style={{
                  padding: '0.42rem 0.78rem',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  background: safePage >= totalPages ? '#f1f5f9' : '#ffffff',
                  color: safePage >= totalPages ? '#94a3b8' : '#334155',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: safePage >= totalPages ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.25rem',
                }}
              >
                <span>Next</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Edit WhatsApp Group Modal */}
      {editingGroup && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-whatsapp-group-title"
          onClick={handleCloseEdit}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.58)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            zIndex: 2400,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '520px',
              backgroundColor: '#ffffff',
              borderRadius: '18px',
              overflow: 'hidden',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.35)',
              border: '1px solid #e2e8f0',
            }}
          >
            {/* Modal Header */}
            <div
              className="adm-modal-head"
              style={{
                background: 'linear-gradient(135deg, #312e81 0%, #4338ca 100%)',
                color: '#ffffff',
                padding: '1.15rem 1.4rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                <MessageSquare size={20} />
                <div>
                  <h2
                    id="edit-whatsapp-group-title"
                    style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#ffffff' }}
                  >
                    Edit WhatsApp Group
                  </h2>
                  <div style={{ fontSize: '0.74rem', color: '#c7d2fe', marginTop: '0.1rem' }}>
                    Record #{editingGroup.id}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseEdit}
                disabled={isSaving}
                aria-label="Close modal"
                style={{
                  background: 'rgba(255,255,255,0.14)',
                  border: 'none',
                  borderRadius: '8px',
                  width: '32px',
                  height: '32px',
                  color: '#ffffff',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={17} />
              </button>
            </div>

            {/* Modal Form Body */}
            <form onSubmit={handleSaveEdit} className="adm-modal-body" style={{ padding: '1.4rem' }}>
              {/* Member Info & Number Confirmation Summary */}
              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '0.8rem 1rem',
                  marginBottom: '1rem',
                  fontSize: '0.8rem',
                  color: '#334155',
                }}
              >
                <div style={{ fontWeight: 800, color: '#0f172a', marginBottom: '0.15rem' }}>
                  Member: {editingGroup.user?.name || `User #${editingGroup.user_id}`}
                </div>
                <div style={{ color: '#64748b', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginBottom: '0.45rem' }}>
                  {editingGroup.user?.user_code && <span>Code: {editingGroup.user.user_code}</span>}
                  {editingGroup.user?.email && <span>Email: {editingGroup.user.email}</span>}
                  {editingGroup.user?.phone && <span>Phone: {editingGroup.user.phone}</span>}
                </div>
                <div>
                  {editingGroup.number_confirmed ? (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        padding: '0.24rem 0.6rem',
                        borderRadius: '9999px',
                        backgroundColor: '#ecfdf5',
                        color: '#047857',
                        border: '1px solid #a7f3d0',
                        fontWeight: 800,
                        fontSize: '0.73rem',
                      }}
                    >
                      <ShieldCheck size={13} />
                      <span>
                        Official Number Confirmed ({editingGroup.confirmed_official_number || OFFICIAL_WHATSAPP_NUMBER})
                      </span>
                    </span>
                  ) : (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.3rem',
                        padding: '0.24rem 0.6rem',
                        borderRadius: '9999px',
                        backgroundColor: '#fef3c7',
                        color: '#b45309',
                        border: '1px solid #fde68a',
                        fontWeight: 700,
                        fontSize: '0.73rem',
                      }}
                    >
                      Number Not Confirmed Yet
                    </span>
                  )}
                </div>
              </div>

              {modalError && (
                <div
                  role="alert"
                  style={{
                    backgroundColor: '#fef2f2',
                    border: '1px solid #fecaca',
                    color: '#b91c1c',
                    padding: '0.72rem 0.9rem',
                    borderRadius: '10px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    marginBottom: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                  }}
                >
                  <AlertTriangle size={16} />
                  <span>{modalError}</span>
                </div>
              )}

              <div style={{ marginBottom: '1rem' }}>
                <label
                  htmlFor="admin-edit-group-name"
                  style={{
                    display: 'block',
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    color: '#334155',
                    marginBottom: '0.4rem',
                  }}
                >
                  WhatsApp Group Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <input
                  id="admin-edit-group-name"
                  name="group_name"
                  type="text"
                  value={formData.group_name}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, group_name: e.target.value }));
                    if (formErrors.group_name) {
                      setFormErrors((prev) => ({ ...prev, group_name: '' }));
                    }
                  }}
                  placeholder="Enter WhatsApp Group Name"
                  maxLength={180}
                  style={{
                    width: '100%',
                    padding: '0.62rem 0.85rem',
                    borderRadius: '10px',
                    border: '1.5px solid #cbd5e1',
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    outline: 'none',
                    boxSizing: 'border-box',
                    ...getInputErrorStyle(!!formErrors.group_name),
                  }}
                />
                <FieldError error={formErrors.group_name} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.9rem', marginBottom: '1.35rem' }}>
                <div>
                  <label
                    htmlFor="admin-edit-member-count"
                    style={{
                      display: 'block',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      color: '#334155',
                      marginBottom: '0.4rem',
                    }}
                  >
                    Group Member Count <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    id="admin-edit-member-count"
                    name="member_count"
                    type="number"
                    min={1}
                    max={1000000}
                    step={1}
                    value={formData.member_count}
                    onChange={(e) => {
                      setFormData((prev) => ({ ...prev, member_count: e.target.value }));
                      if (formErrors.member_count) {
                        setFormErrors((prev) => ({ ...prev, member_count: '' }));
                      }
                    }}
                    placeholder="e.g. 250"
                    style={{
                      width: '100%',
                      padding: '0.62rem 0.85rem',
                      borderRadius: '10px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '0.86rem',
                      fontWeight: 600,
                      outline: 'none',
                      boxSizing: 'border-box',
                      ...getInputErrorStyle(!!formErrors.member_count),
                    }}
                  />
                  <FieldError error={formErrors.member_count} />
                </div>

                <div>
                  <label
                    htmlFor="admin-edit-status"
                    style={{
                      display: 'block',
                      fontSize: '0.76rem',
                      fontWeight: 800,
                      color: '#334155',
                      marginBottom: '0.4rem',
                    }}
                  >
                    Status
                  </label>
                  <select
                    id="admin-edit-status"
                    name="status"
                    value={formData.status}
                    disabled={normalizeStatusKey(editingGroup.status) !== 'pending'}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, status: e.target.value }))
                    }
                    style={{
                      width: '100%',
                      padding: '0.62rem 0.85rem',
                      borderRadius: '10px',
                      border: '1.5px solid #cbd5e1',
                      fontSize: '0.86rem',
                      fontWeight: 700,
                      backgroundColor:
                        normalizeStatusKey(editingGroup.status) !== 'pending'
                          ? '#f1f5f9'
                          : '#ffffff',
                      color:
                        normalizeStatusKey(editingGroup.status) !== 'pending'
                          ? '#64748b'
                          : '#0f172a',
                      cursor:
                        normalizeStatusKey(editingGroup.status) !== 'pending'
                          ? 'not-allowed'
                          : 'pointer',
                      outline: 'none',
                      boxSizing: 'border-box',
                      ...getInputErrorStyle(!!formErrors.status),
                    }}
                  >
                    <option value="pending">Pending</option>
                    <option value="verified">Verified</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  {normalizeStatusKey(editingGroup.status) !== 'pending' && (
                    <div style={{ fontSize: '0.71rem', color: '#64748b', fontWeight: 600, marginTop: '0.3rem' }}>
                      Status locked once approved or rejected.
                    </div>
                  )}
                  <FieldError error={formErrors.status} />
                </div>
              </div>

              {/* Modal Footer Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button
                  type="button"
                  onClick={handleCloseEdit}
                  disabled={isSaving}
                  style={{
                    padding: '0.62rem 1.15rem',
                    borderRadius: '10px',
                    border: '1.5px solid #cbd5e1',
                    backgroundColor: '#ffffff',
                    color: '#475569',
                    fontWeight: 700,
                    fontSize: '0.84rem',
                    cursor: isSaving ? 'not-allowed' : 'pointer',
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  style={{
                    padding: '0.62rem 1.3rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #4f46e5 0%, #3730a3 100%)',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: '0.84rem',
                    cursor: isSaving ? 'not-allowed' : 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    boxShadow: '0 4px 12px rgba(79, 70, 229, 0.3)',
                  }}
                >
                  <Save size={15} />
                  <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
