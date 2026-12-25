import React, { useState, useEffect, useCallback } from 'react';
import {
  BarChart3,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  History,
  Inbox,
  IndianRupee,
  Layers,
  MessageSquarePlus,
  PauseCircle,
  PhoneCall,
  RefreshCw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  TrendingUp,
  User,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  getCentralLeadAnalytics,
  getCentralLeads,
  getCentralLeadDetail,
  approveCentralLead,
  rejectCentralLead,
  updateCentralLeadStatus,
  updateCentralLeadFinancials,
  addCentralLeadFollowUp,
  updateCentralLeadNotes,
  deleteCentralLead,
} from '../../api/adminCentralLeadService';
import './centralLeads.css';

const APPROVAL_BADGE = {
  pending: { bg: '#fffbeb', color: '#b45309', border: '#fde68a', label: 'Pending' },
  approved: { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0', label: 'Approved' },
  rejected: { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca', label: 'Rejected' },
};

const STATUS_BADGE = {
  New: { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  'Following Up': { bg: '#f5f3ff', color: '#6d28d9', border: '#ddd6fe' },
  Success: { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' },
  Cancelled: { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
  Hold: { bg: '#fffbeb', color: '#b45309', border: '#fde68a' },
};

const STATUS_OPTIONS = ['New', 'Following Up', 'Hold', 'Success', 'Cancelled'];
const ACTIVE_STATUS_ACTIONS = ['Following Up', 'Hold', 'Success', 'Cancelled'];
const CHANNELS = ['Call', 'WhatsApp', 'Email', 'Meeting', 'Site Visit', 'Other'];

export default function AdminCentralLeadsPage() {
  const [tab, setTab] = useState('analytics'); // analytics | new | active | all
  const [analytics, setAnalytics] = useState(null);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  // Shared Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Reject Modal
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  // Compact Workflow Lead Detail Modal
  const [detailLead, setDetailLead] = useState(null);
  const [detailTab, setDetailTab] = useState('overview'); // overview | status | followups | history
  const [statusForm, setStatusForm] = useState({
    lead_status: 'Following Up',
    reason: '',
    admin_public_remark: '',
    closure_summary: '',
  });
  const [followUpForm, setFollowUpForm] = useState({
    channel: 'Call',
    summary: '',
    notes: '',
    next_follow_up_date: '',
    next_follow_up_time: '',
    visible_to_marketing: false,
  });
  const [notesForm, setNotesForm] = useState({
    internal_admin_note: '',
    admin_public_remark: '',
    assigned_to_admin_name: '',
  });
  const [financialForm, setFinancialForm] = useState({
    quotation_amount: '',
    project_amount: '',
    deal_value: '',
    payment_status: 'Unpaid',
    payment_notes: '',
    interest_level: 'Warm',
    requirement_details: '',
  });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const syncFormsFromLead = (fresh) => {
    setStatusForm({
      lead_status: fresh.lead_status === 'New' ? 'Following Up' : (fresh.lead_status || 'Following Up'),
      reason: fresh.cancellation_reason || '',
      admin_public_remark: fresh.admin_public_remark || '',
      closure_summary: fresh.closure_summary || '',
    });
    setNotesForm({
      internal_admin_note: fresh.internal_admin_note || '',
      admin_public_remark: fresh.admin_public_remark || '',
      assigned_to_admin_name: fresh.assigned_to_admin_name || '',
    });
    setFinancialForm({
      quotation_amount: fresh.quotation_amount ?? '',
      project_amount: fresh.project_amount ?? '',
      deal_value: fresh.deal_value ?? '',
      payment_status: fresh.payment_status || 'Unpaid',
      payment_notes: fresh.payment_notes || '',
      interest_level: fresh.interest_level || 'Warm',
      requirement_details: fresh.requirement_details || '',
    });
  };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const common = {};
      if (categoryFilter) common.lead_category = categoryFilter;
      if (statusFilter) common.lead_status = statusFilter;
      if (userFilter) common.marketing_user_code = userFilter;
      if (dateFrom) common.date_from = dateFrom;
      if (dateTo) common.date_to = dateTo;

      const listParams = { ...common, tab: tab === 'analytics' ? 'all' : tab };
      if (search.trim()) listParams.search = search.trim();

      const [anaRes, listRes] = await Promise.all([
        getCentralLeadAnalytics(common),
        getCentralLeads(listParams),
      ]);

      setAnalytics(anaRes);
      setLeads(listRes.leads || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load centralized lead data.');
    } finally {
      setLoading(false);
    }
  }, [tab, search, categoryFilter, statusFilter, userFilter, dateFrom, dateTo]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const openDetail = async (lead, initialTab = 'overview') => {
    setDetailLead(lead);
    setDetailTab(lead.approval_status === 'approved' ? initialTab : 'overview');
    setError('');
    syncFormsFromLead(lead);
    try {
      const res = await getCentralLeadDetail(lead.id);
      const fresh = res.lead || lead;
      setDetailLead(fresh);
      syncFormsFromLead(fresh);
    } catch {
      setError('Failed to fetch full lead details.');
    }
  };

  const handleApprove = async (lead) => {
    setActionBusy(true);
    setError('');
    try {
      const res = await approveCentralLead(lead.id);
      showToast(res.message || 'Lead approved and moved to Active Lead Management!');
      if (detailLead?.id === lead.id && res.lead) {
        setDetailLead(res.lead);
        syncFormsFromLead(res.lead);
        setDetailTab('status'); // Immediately guide admin into active management
      }
      await fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to approve lead.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectReason.trim()) return;
    setActionBusy(true);
    setError('');
    try {
      const res = await rejectCentralLead(rejectTarget.id, rejectReason.trim());
      showToast(res.message || 'Lead rejected.');
      setRejectTarget(null);
      setRejectReason('');
      if (detailLead?.id === rejectTarget.id && res.lead) {
        setDetailLead(res.lead);
        setDetailTab('overview');
        syncFormsFromLead(res.lead);
      }
      await fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reject lead.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveStatus = async (e) => {
    e.preventDefault();
    if (!detailLead) return;
    if (statusForm.lead_status === 'Cancelled' && !statusForm.reason.trim()) {
      setError('Cancellation reason is mandatory.');
      return;
    }
    setActionBusy(true);
    setError('');
    try {
      const res = await updateCentralLeadStatus(detailLead.id, statusForm);
      setDetailLead(res.lead);
      syncFormsFromLead(res.lead);
      showToast(res.message || 'Status updated.');
      await fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update status.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAddFollowUp = async (e) => {
    e.preventDefault();
    if (!detailLead || !followUpForm.summary.trim()) return;
    setActionBusy(true);
    setError('');
    try {
      const res = await addCentralLeadFollowUp(detailLead.id, {
        ...followUpForm,
        next_follow_up_date: followUpForm.next_follow_up_date || null,
        next_follow_up_time: followUpForm.next_follow_up_time || null,
      });
      setDetailLead(res.lead);
      syncFormsFromLead(res.lead);
      setFollowUpForm({
        channel: 'Call',
        summary: '',
        notes: '',
        next_follow_up_date: '',
        next_follow_up_time: '',
        visible_to_marketing: false,
      });
      showToast(res.lead?.lead_status === 'Following Up'
        ? 'Follow-up saved! Lead moved to Following Up.'
        : 'Follow-up recorded!');
      await fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save follow-up.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveNotes = async (e) => {
    e.preventDefault();
    if (!detailLead) return;
    setActionBusy(true);
    setError('');
    try {
      const res = await updateCentralLeadNotes(detailLead.id, notesForm);
      setDetailLead(res.lead);
      syncFormsFromLead(res.lead);
      showToast('Private notes & assignment saved.');
      await fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save notes.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveFinancials = async (e) => {
    e.preventDefault();
    if (!detailLead) return;
    setActionBusy(true);
    setError('');
    try {
      const payload = {
        quotation_amount: financialForm.quotation_amount === '' ? null : Number(financialForm.quotation_amount),
        project_amount: financialForm.project_amount === '' ? null : Number(financialForm.project_amount),
        deal_value: financialForm.deal_value === '' ? null : Number(financialForm.deal_value),
        payment_status: financialForm.payment_status || 'Unpaid',
        payment_notes: financialForm.payment_notes || null,
        interest_level: financialForm.interest_level || null,
        requirement_details: financialForm.requirement_details || undefined,
      };
      const res = await updateCentralLeadFinancials(detailLead.id, payload);
      setDetailLead(res.lead);
      syncFormsFromLead(res.lead);
      showToast('Financial & deal details saved (Admin only).');
      await fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save financial details.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDelete = async (lead) => {
    if (!window.confirm(`Permanently delete lead ${lead.lead_code}?`)) return;
    try {
      await deleteCentralLead(lead.id);
      showToast(`Deleted ${lead.lead_code}.`);
      if (detailLead?.id === lead.id) setDetailLead(null);
      await fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete lead.');
    }
  };

  const sum = analytics?.summary || {};
  const totalLeads = Number(sum.total_leads ?? 0);
  const pctOfTotal = (n) => (totalLeads > 0 ? Math.min(100, Math.round((Number(n || 0) / totalLeads) * 100)) : 0);
  const convRate = Number(sum.conversion_rate ?? 0);

  const heroKpis = [
    {
      label: 'Total Leads',
      val: totalLeads,
      meta: 'All submitted requests',
      pct: 100,
      color: '#2563eb',
      iconBg: '#eff6ff',
      border: '#bfdbfe',
      glow: 'rgba(37, 99, 235, 0.16)',
      Icon: Users,
    },
    {
      label: 'Pending Approvals',
      val: sum.pending_approvals ?? 0,
      meta: `${pctOfTotal(sum.pending_approvals)}% awaiting review`,
      pct: pctOfTotal(sum.pending_approvals),
      color: '#d97706',
      iconBg: '#fffbeb',
      border: '#fde68a',
      glow: 'rgba(245, 158, 11, 0.18)',
      Icon: Clock,
    },
    {
      label: 'Successful',
      val: sum.success_leads ?? 0,
      meta: `${pctOfTotal(sum.success_leads)}% converted leads`,
      pct: pctOfTotal(sum.success_leads),
      color: '#059669',
      iconBg: '#ecfdf5',
      border: '#a7f3d0',
      glow: 'rgba(16, 185, 129, 0.18)',
      Icon: CheckCircle2,
    },
    {
      label: 'Conversion Rate',
      val: `${convRate}%`,
      meta: `${sum.success_leads ?? 0} of ${sum.approved_leads ?? 0} approved`,
      pct: Math.min(100, Math.max(0, convRate)),
      color: '#0d9488',
      iconBg: '#f0fdfa',
      border: '#99f6e4',
      glow: 'rgba(20, 184, 166, 0.18)',
      Icon: TrendingUp,
    },
  ];

  const miniKpis = [
    { label: 'New Leads', val: sum.new_leads ?? 0, color: '#2563eb', iconBg: '#eff6ff', border: '#bfdbfe', Icon: Sparkles },
    { label: 'Approved Leads', val: sum.approved_leads ?? 0, color: '#059669', iconBg: '#ecfdf5', border: '#a7f3d0', Icon: ShieldCheck },
    { label: 'Following Up', val: sum.following_up ?? 0, color: '#7c3aed', iconBg: '#f5f3ff', border: '#ddd6fe', Icon: PhoneCall },
    { label: 'Hold', val: sum.hold_leads ?? 0, color: '#d97706', iconBg: '#fffbeb', border: '#fde68a', Icon: PauseCircle },
    { label: 'Cancelled', val: sum.cancelled_leads ?? 0, color: '#dc2626', iconBg: '#fef2f2', border: '#fecaca', Icon: XCircle },
  ];

  const renderLeadTable = (showApprovalActions = false) => (
    <div className="table-responsive">
      {loading ? (
        <div style={{ padding: '2rem', textAlign: 'center', color: '#64748b' }}>Loading leads...</div>
      ) : leads.length === 0 ? (
        <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748b' }}>
          No leads found for this filter.
        </div>
      ) : (
        <table className="data-table" style={{ width: '100%' }}>
          <thead>
            <tr>
              <th>Lead ID</th>
              <th>Category</th>
              <th>Lead / Company</th>
              <th>Marketing User</th>
              <th>Contact</th>
              <th>Source</th>
              <th>Approval</th>
              <th>Status</th>
              <th>Submitted</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {leads.map((l) => {
              const ap = APPROVAL_BADGE[l.approval_status] || APPROVAL_BADGE.pending;
              const st = STATUS_BADGE[l.lead_status] || STATUS_BADGE.New;
              const title = l.lead_category === 'company' ? l.company_name : l.full_name;
              return (
                <tr key={l.id}>
                  <td><span className="adm-code-chip">{l.lead_code}</span></td>
                  <td>
                    <span className="acl-badge" style={{ background: l.lead_category === 'company' ? '#eff6ff' : '#f5f3ff', color: l.lead_category === 'company' ? '#1d4ed8' : '#6d28d9' }}>
                      {l.lead_category === 'company' ? <Building2 size={11} /> : <User size={11} />}
                      {l.lead_category === 'company' ? 'Company' : 'Individual'}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>{title || '—'}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{l.contact_person_name || l.city || '—'}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{l.marketing_user_name || '—'}</div>
                    <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{l.marketing_user_code}</div>
                  </td>
                  <td>
                    <div>{l.contact_number}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{l.email || '—'}</div>
                  </td>
                  <td>{l.lead_source || '—'}</td>
                  <td>
                    <span className="acl-badge" style={{ background: ap.bg, color: ap.color, border: `1px solid ${ap.border}` }}>
                      {ap.label}
                    </span>
                  </td>
                  <td>
                    <span className="acl-badge" style={{ background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>
                      {l.lead_status}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.75rem', color: '#64748b', whiteSpace: 'nowrap' }}>
                    {l.created_at ? new Date(l.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}>
                      {showApprovalActions && l.approval_status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => handleApprove(l)}
                            style={{ padding: '0.32rem 0.65rem', borderRadius: '8px', border: 'none', background: '#10b981', color: '#fff', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            Start Following Up
                          </button>
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => { setRejectTarget(l); setRejectReason(''); }}
                            style={{ padding: '0.32rem 0.65rem', borderRadius: '8px', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            Cancel Lead
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => openDetail(l)}
                        style={{ padding: '0.32rem 0.65rem', borderRadius: '8px', border: '1px solid #dbe4f2', background: '#fff', color: '#1d4ed8', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                      >
                        <Eye size={13} /> {l.approval_status === 'pending' ? 'Review' : 'Manage'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(l)}
                        title="Delete Lead"
                        style={{ padding: '0.32rem 0.45rem', borderRadius: '8px', border: '1px solid #fee2e2', background: '#fff', color: '#dc2626', cursor: 'pointer' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );

  // Derived workflow stage for the compact modal progress strip
  const isFinalOutcome = detailLead && ['Success', 'Cancelled'].includes(detailLead.lead_status);
  const step1State = !detailLead
    ? ''
    : detailLead.approval_status === 'pending'
      ? 'current'
      : detailLead.approval_status === 'rejected'
        ? 'rejected'
        : 'done';
  const step2State = !detailLead || detailLead.approval_status !== 'approved'
    ? ''
    : isFinalOutcome
      ? 'done'
      : 'current';
  const step3State = !detailLead || detailLead.approval_status !== 'approved'
    ? ''
    : isFinalOutcome
      ? (detailLead.lead_status === 'Cancelled' ? 'rejected' : 'done')
      : '';

  return (
    <div className="acl-root">
      {/* Header Hero */}
      <div className="acl-hero">
        <div className="acl-hero-left">
          <div className="acl-hero-icon"><ShieldCheck size={24} /></div>
          <div>
            <span className="acl-hero-badge">Centralized CRM &amp; Governance</span>
            <h1 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 800, color: '#0f172a' }}>
              Lead Verification, Management &amp; Analytics
            </h1>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.8rem', color: '#64748b' }}>
              Review marketing-submitted leads, approve or reject with reasons, log follow-ups, and track conversion performance.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={fetchAll}
          disabled={loading}
          className="acl-refresh-btn"
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh Data
        </button>
      </div>

      {error && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: '10px', background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '0.82rem', fontWeight: 600 }}>
          {error}
        </div>
      )}
      {toast && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: '10px', background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857', fontSize: '0.82rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <CheckCircle2 size={16} /> {toast}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="acl-tabs">
        {[
          { key: 'analytics', label: 'Analytics & Performance', icon: BarChart3, count: null },
          { key: 'new', label: 'New Leads (Verification)', icon: Inbox, count: sum.pending_approvals ?? 0 },
          { key: 'active', label: 'Active Lead Management', icon: Layers, count: sum.approved_leads ?? 0 },
          { key: 'all', label: 'All / Rejected Leads', icon: Users, count: sum.total_leads ?? 0 },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.key} type="button" className={`acl-tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
              <Icon size={15} />
              <span>{t.label}</span>
              {t.count !== null && <span className="acl-tab-count">{t.count}</span>}
            </button>
          );
        })}
      </div>

      {/* Balanced Premium KPI Cards: 4 Executive Hero Cards + 5 Compact Status Strip Cards */}
      <div className="acl-kpi-hero-grid">
        {heroKpis.map((k) => {
          const Icon = k.Icon;
          return (
            <div
              key={k.label}
              className="acl-kpi-card"
              style={{
                '--kpi-color': k.color,
                '--kpi-icon-bg': k.iconBg,
                '--kpi-border': k.border,
                '--kpi-glow': k.glow,
              }}
            >
              <div className="acl-kpi-card-top">
                <div>
                  <div className="acl-kpi-label">{k.label}</div>
                  <div className="acl-kpi-val">{k.val}</div>
                </div>
                <div className="acl-kpi-icon">
                  <Icon size={19} />
                </div>
              </div>
              <div className="acl-kpi-meta">
                <span>{k.meta}</span>
              </div>
              <div className="acl-kpi-track">
                <div className="acl-kpi-fill" style={{ width: `${k.pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="acl-kpi-mini-grid">
        {miniKpis.map((k) => {
          const Icon = k.Icon;
          return (
            <div
              key={k.label}
              className="acl-kpi-mini"
              style={{
                '--kpi-color': k.color,
                '--kpi-icon-bg': k.iconBg,
                '--kpi-border': k.border,
              }}
            >
              <div className="acl-kpi-mini-icon">
                <Icon size={16} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="acl-kpi-mini-label">{k.label}</div>
                <div className="acl-kpi-mini-val">{k.val}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Shared Filters Bar */}
      <div className="acl-card">
        <div className="acl-card-head">
          <div className="acl-filters">
            {tab !== 'analytics' && (
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: '0.7rem', top: '0.68rem', color: '#64748b' }} />
                <input
                  type="text"
                  placeholder="Search ID, company, phone..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="acl-filter-control"
                  style={{ paddingLeft: '2.1rem', width: '220px' }}
                />
              </div>
            )}
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="acl-filter-control">
              <option value="">All Categories</option>
              <option value="company">Company / Business</option>
              <option value="individual">Individual</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="acl-filter-control">
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select value={userFilter} onChange={(e) => setUserFilter(e.target.value)} className="acl-filter-control">
              <option value="">All Marketing Users</option>
              {(analytics?.marketing_users || []).map((u) => (
                <option key={u.marketing_user_code} value={u.marketing_user_code}>
                  {u.marketing_user_name} ({u.marketing_user_code})
                </option>
              ))}
            </select>
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} title="From date" className="acl-filter-control" />
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} title="To date" className="acl-filter-control" />
          </div>
          {(search || categoryFilter || statusFilter || userFilter || dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => { setSearch(''); setCategoryFilter(''); setStatusFilter(''); setUserFilter(''); setDateFrom(''); setDateTo(''); }}
              style={{ border: 'none', background: 'none', color: '#2563eb', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}
            >
              Reset Filters
            </button>
          )}
        </div>

        {/* Tab Views */}
        {tab === 'analytics' ? (
          <div style={{ padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div>
              <h3 style={{ margin: '0 0 0.65rem', fontSize: '0.92rem', fontWeight: 800, color: '#0f172a' }}>
                Marketing User Performance Leaderboard
              </h3>
              <div className="table-responsive">
                {(analytics?.user_performance || []).length === 0 ? (
                  <div style={{ padding: '1.5rem', textAlign: 'center', color: '#64748b', background: '#f8fafc', borderRadius: '10px' }}>
                    No marketing leads submitted yet. Once a user submits from the Marketing Panel, performance appears here live.
                  </div>
                ) : (
                  <table className="data-table" style={{ width: '100%' }}>
                    <thead>
                      <tr>
                        <th>Marketing User</th>
                        <th>Total</th>
                        <th>Pending</th>
                        <th>Approved</th>
                        <th>Rejected</th>
                        <th>Following Up</th>
                        <th>Success</th>
                        <th>Conversion Rate</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(analytics?.user_performance || []).map((u) => (
                        <tr key={u.marketing_user_code}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{u.marketing_user_name}</div>
                            <div style={{ fontSize: '0.7rem', color: '#64748b' }}>{u.marketing_user_code}</div>
                          </td>
                          <td style={{ fontWeight: 800 }}>{u.total_leads}</td>
                          <td style={{ color: '#b45309', fontWeight: 700 }}>{u.pending_leads}</td>
                          <td style={{ color: '#047857', fontWeight: 700 }}>{u.approved_leads}</td>
                          <td style={{ color: '#dc2626', fontWeight: 700 }}>{u.rejected_leads}</td>
                          <td style={{ color: '#6d28d9', fontWeight: 700 }}>{u.following_up}</td>
                          <td style={{ color: '#10b981', fontWeight: 800 }}>{u.success_leads}</td>
                          <td>
                            <span className="acl-badge" style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0' }}>
                              {u.conversion_rate}%
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            <div className="acl-two-col">
              <div className="acl-section">
                <div className="acl-section-title">Leads by Category</div>
                {(analytics?.by_category || []).map((c) => {
                  const pct = (sum.total_leads || 0) > 0 ? Math.round((c.count / sum.total_leads) * 100) : 0;
                  return (
                    <div key={c.key} style={{ marginBottom: '0.7rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600 }}>
                        <span>{c.label}</span>
                        <span>{c.count} ({pct}%)</span>
                      </div>
                      <div className="acl-bar-track"><div className="acl-bar-fill" style={{ width: `${pct}%` }} /></div>
                    </div>
                  );
                })}
              </div>
              <div className="acl-section">
                <div className="acl-section-title">Top Lead Sources</div>
                {(analytics?.by_source || []).length === 0 ? (
                  <div style={{ fontSize: '0.8rem', color: '#64748b' }}>No source data yet.</div>
                ) : (
                  (analytics?.by_source || []).slice(0, 6).map((s) => {
                    const pct = (sum.total_leads || 0) > 0 ? Math.round((s.count / sum.total_leads) * 100) : 0;
                    return (
                      <div key={s.label} style={{ marginBottom: '0.6rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', fontWeight: 600 }}>
                          <span>{s.label}</span>
                          <span>{s.count} ({pct}%)</span>
                        </div>
                        <div className="acl-bar-track"><div className="acl-bar-fill" style={{ width: `${pct}%`, background: 'linear-gradient(90deg, #7c3aed, #a78bfa)' }} /></div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : (
          renderLeadTable(tab === 'new' || tab === 'all')
        )}
      </div>

      {/* REJECT WITH MANDATORY REASON MODAL */}
      {rejectTarget && (
        <div className="acl-modal-bg" onClick={() => setRejectTarget(null)} style={{ zIndex: 1300 }}>
          <div className="acl-modal acl-modal-sm" onClick={(e) => e.stopPropagation()}>
            <div className="acl-modal-head">
              <strong style={{ color: '#b91c1c', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <XCircle size={18} /> Reject Lead ({rejectTarget.lead_code})
              </strong>
              <button type="button" onClick={() => setRejectTarget(null)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}><X size={16} /></button>
            </div>
            <form onSubmit={handleConfirmReject}>
              <div className="acl-modal-body">
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#475569' }}>
                  This rejection reason will be saved in the audit log and <strong>visible to the marketing user</strong>. Rejected leads cannot enter active follow-up.
                </p>
                <textarea
                  rows={3}
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="Enter mandatory rejection reason..."
                  className="acl-input"
                />
              </div>
              <div className="acl-modal-footer" style={{ justifyContent: 'flex-end' }}>
                <button type="button" onClick={() => setRejectTarget(null)} style={{ padding: '0.45rem 0.9rem', borderRadius: '9px', border: '1px solid #cbd5e1', background: '#fff', fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
                <button type="submit" disabled={actionBusy} style={{ padding: '0.45rem 1rem', borderRadius: '9px', border: 'none', background: '#dc2626', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
                  {actionBusy ? 'Rejecting...' : 'Confirm Reject'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COMPACT WORKFLOW-DRIVEN LEAD DETAIL MODAL */}
      {detailLead && (
        <div className="acl-modal-bg" onClick={() => setDetailLead(null)}>
          <div className="acl-modal" style={{ maxWidth: '820px' }} onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="acl-modal-head">
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                  <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                    {detailLead.lead_code} — {detailLead.lead_category === 'company' ? detailLead.company_name : detailLead.full_name}
                  </h2>
                  {(() => {
                    const ap = APPROVAL_BADGE[detailLead.approval_status] || APPROVAL_BADGE.pending;
                    const st = STATUS_BADGE[detailLead.lead_status] || STATUS_BADGE.New;
                    return (
                      <>
                        <span className="acl-badge" style={{ background: ap.bg, color: ap.color, border: `1px solid ${ap.border}` }}>
                          {ap.label}
                        </span>
                        <span className="acl-badge" style={{ background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>
                          {detailLead.lead_status}
                        </span>
                      </>
                    );
                  })()}
                </div>
                <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '0.15rem' }}>
                  Submitted by <strong>{detailLead.marketing_user_name}</strong> ({detailLead.marketing_user_code})
                  {detailLead.assigned_to_admin_name ? ` • Assigned to ${detailLead.assigned_to_admin_name}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetailLead(null)}
                style={{ border: '1px solid #cbd5e1', background: '#fff', borderRadius: '8px', width: '32px', height: '32px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              >
                <X size={16} />
              </button>
            </div>

            {/* 3-Step Visual Workflow Progress Strip */}
            <div className="acl-flow-strip">
              <div className={`acl-flow-step ${step1State}`}>
                <span className="acl-flow-dot">1</span>
                <span>{detailLead.approval_status === 'rejected' ? 'Rejected' : 'Verification'}</span>
              </div>
              <div className={`acl-flow-sep ${step1State === 'done' ? 'done' : ''}`} />
              <div className={`acl-flow-step ${step2State}`}>
                <span className="acl-flow-dot">2</span>
                <span>Active Follow-Up</span>
              </div>
              <div className={`acl-flow-sep ${step2State === 'done' ? 'done' : ''}`} />
              <div className={`acl-flow-step ${step3State}`}>
                <span className="acl-flow-dot">3</span>
                <span>{isFinalOutcome ? detailLead.lead_status : 'Final Outcome'}</span>
              </div>
            </div>

            {/* Tabs — Only shown for Approved leads to keep workflow short & focused */}
            {detailLead.approval_status === 'approved' && (
              <div className="acl-modal-tabs">
                {[
                  { key: 'overview', label: 'Overview', icon: FileText },
                  { key: 'followups', label: `Conversations (${(detailLead.follow_ups || []).length})`, icon: MessageSquarePlus },
                  { key: 'financials', label: 'Financials & Deal', icon: IndianRupee },
                  { key: 'status', label: 'Status & Outcome', icon: SlidersHorizontal },
                  { key: 'history', label: `Notes & History (${(detailLead.status_histories || []).length})`, icon: History },
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.key}
                      type="button"
                      className={`acl-modal-tab ${detailTab === t.key ? 'active' : ''}`}
                      onClick={() => setDetailTab(t.key)}
                    >
                      <Icon size={13} />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Modal Body */}
            <div className="acl-modal-body">
              {detailLead.approval_status === 'pending' && (
                <div className="acl-banner-pending">
                  Step 1 of 3 — Review this lead first. <strong>Approve</strong> to unlock follow-ups &amp; status tracking, or <strong>Reject</strong> with a mandatory reason.
                </div>
              )}

              {detailLead.approval_status === 'rejected' && (
                <div className="acl-banner-rejected">
                  This lead was rejected{detailLead.rejected_by_admin_name ? ` by ${detailLead.rejected_by_admin_name}` : ''}.
                  {detailLead.rejection_reason && (
                    <div style={{ marginTop: '0.25rem', fontWeight: 500 }}>Reason: {detailLead.rejection_reason}</div>
                  )}
                </div>
              )}

              {/* OVERVIEW (always shown for pending/rejected, or when overview tab active) */}
              {(detailLead.approval_status !== 'approved' || detailTab === 'overview') && (
                <>
                  <div className="acl-two-col">
                    <div className="acl-section">
                      <div className="acl-section-title">
                        {detailLead.lead_category === 'company' ? 'Company Details' : 'Individual Details'}
                      </div>
                      {detailLead.lead_category === 'company' ? (
                        <>
                          <div className="acl-kv"><strong>Company:</strong> {detailLead.company_name}</div>
                          <div className="acl-kv"><strong>Contact Person:</strong> {detailLead.contact_person_name}{detailLead.designation ? ` (${detailLead.designation})` : ''}</div>
                          <div className="acl-kv"><strong>Industry:</strong> {detailLead.industry || '—'}</div>
                          <div className="acl-kv"><strong>Website:</strong> {detailLead.website || '—'}</div>
                          <div className="acl-kv"><strong>Address:</strong> {detailLead.company_address || '—'}</div>
                        </>
                      ) : (
                        <div className="acl-kv"><strong>Full Name:</strong> {detailLead.full_name}</div>
                      )}
                      <div className="acl-kv"><strong>Lead Source:</strong> {detailLead.lead_source || '—'}</div>
                    </div>

                    <div className="acl-section">
                      <div className="acl-section-title">Contact &amp; Ownership</div>
                      <div className="acl-kv"><strong>Phone:</strong> {detailLead.contact_number}</div>
                      <div className="acl-kv"><strong>Alt Phone:</strong> {detailLead.alternate_contact_number || '—'}</div>
                      <div className="acl-kv"><strong>Email:</strong> {detailLead.email || '—'}</div>
                      <div className="acl-kv"><strong>Location:</strong> {[detailLead.city, detailLead.state, detailLead.country].filter(Boolean).join(', ') || '—'}</div>
                      <div className="acl-kv">
                        <strong>Estimated Budget:</strong>{' '}
                        {detailLead.estimated_budget ? `₹${Number(detailLead.estimated_budget).toLocaleString('en-IN')}` : 'Not specified'}
                      </div>
                    </div>
                  </div>

                  <div className="acl-section">
                    <div className="acl-section-title">Requirement Details</div>
                    <div className="acl-kv" style={{ whiteSpace: 'pre-wrap' }}>{detailLead.requirement_details}</div>
                    {detailLead.additional_notes && (
                      <div className="acl-kv" style={{ marginTop: '0.45rem', color: '#475569' }}>
                        <strong>Marketing User Notes:</strong> {detailLead.additional_notes}
                      </div>
                    )}
                    {detailLead.admin_public_remark && (
                      <div className="acl-kv" style={{ marginTop: '0.4rem', color: '#047857' }}>
                        <strong>Public Admin Remark:</strong> {detailLead.admin_public_remark}
                      </div>
                    )}
                  </div>

                  {detailLead.approval_status === 'rejected' && (detailLead.status_histories || []).length > 0 && (
                    <div className="acl-section">
                      <div className="acl-section-title">Audit History</div>
                      {(detailLead.status_histories || []).map((h) => (
                        <div key={h.id} className="acl-timeline" style={{ borderLeftColor: '#dc2626' }}>
                          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a' }}>
                            {h.previous_status ? `${h.previous_status} → ${h.new_status}` : h.new_status}{' '}
                            <span style={{ color: '#64748b', fontWeight: 600 }}>({h.action_type})</span>
                          </div>
                          {h.reason && <div style={{ fontSize: '0.75rem', color: '#475569' }}>{h.reason}</div>}
                          <div style={{ fontSize: '0.68rem', color: '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Clock size={11} /> {h.updated_by_name} • {new Date(h.created_at).toLocaleString('en-IN')}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* FINANCIALS & DEAL TAB (ADMIN-ONLY) */}
              {detailLead.approval_status === 'approved' && detailTab === 'financials' && (
                <form className="acl-section" onSubmit={handleSaveFinancials} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div className="acl-section-title">Admin-Only Financial &amp; Deal Management</div>
                  <div className="acl-hint">Strictly confidential — hidden from the Marketing Panel and API responses.</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.65rem' }}>
                    <div>
                      <label className="acl-field-label">Quotation Amount (₹)</label>
                      <input type="number" min="0" step="0.01" className="acl-input" placeholder="e.g. 120000" value={financialForm.quotation_amount} onChange={(e) => setFinancialForm({ ...financialForm, quotation_amount: e.target.value })} />
                    </div>
                    <div>
                      <label className="acl-field-label">Project Amount (₹)</label>
                      <input type="number" min="0" step="0.01" className="acl-input" placeholder="e.g. 100000" value={financialForm.project_amount} onChange={(e) => setFinancialForm({ ...financialForm, project_amount: e.target.value })} />
                    </div>
                    <div>
                      <label className="acl-field-label">Deal Value (₹)</label>
                      <input type="number" min="0" step="0.01" className="acl-input" placeholder="e.g. 100000" value={financialForm.deal_value} onChange={(e) => setFinancialForm({ ...financialForm, deal_value: e.target.value })} />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                    <div>
                      <label className="acl-field-label">Payment Status</label>
                      <select className="acl-input" value={financialForm.payment_status} onChange={(e) => setFinancialForm({ ...financialForm, payment_status: e.target.value })}>
                        {['Unpaid', 'Advance Paid', 'Partially Paid', 'Paid'].map((p) => <option key={p} value={p}>{p}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="acl-field-label">Client Interest Level</label>
                      <select className="acl-input" value={financialForm.interest_level} onChange={(e) => setFinancialForm({ ...financialForm, interest_level: e.target.value })}>
                        {['Hot', 'Warm', 'Cold'].map((lvl) => <option key={lvl} value={lvl}>{lvl}</option>)}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="acl-field-label">Payment Notes / Terms</label>
                    <textarea rows={2} className="acl-input" placeholder="Advance received, milestone schedule, invoice ref..." value={financialForm.payment_notes} onChange={(e) => setFinancialForm({ ...financialForm, payment_notes: e.target.value })} />
                  </div>
                  <div>
                    <label className="acl-field-label">Update Project Requirements</label>
                    <textarea rows={2} className="acl-input" placeholder="Updated scope after client discussion..." value={financialForm.requirement_details} onChange={(e) => setFinancialForm({ ...financialForm, requirement_details: e.target.value })} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <button type="submit" disabled={actionBusy} style={{ padding: '0.5rem 1.05rem', borderRadius: '9px', border: 'none', background: '#0f172a', color: '#fff', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}>
                      {actionBusy ? 'Saving...' : 'Save Financial Details'}
                    </button>
                  </div>
                </form>
              )}

              {/* STATUS & OUTCOME TAB (Approved only) */}
              {detailLead.approval_status === 'approved' && detailTab === 'status' && (
                <form className="acl-section" onSubmit={handleSaveStatus} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                  <div>
                    <div className="acl-section-title">Choose Next Status for This Lead</div>
                    <div className="acl-status-pills">
                      {ACTIVE_STATUS_ACTIONS.map((s) => {
                        const badge = STATUS_BADGE[s] || STATUS_BADGE.New;
                        const selected = statusForm.lead_status === s;
                        return (
                          <button
                            key={s}
                            type="button"
                            className={`acl-status-pill ${selected ? 'selected' : ''}`}
                            style={selected ? { background: badge.bg, color: badge.color, borderColor: badge.color } : undefined}
                            onClick={() => setStatusForm({ ...statusForm, lead_status: s })}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {statusForm.lead_status === 'Cancelled' && (
                    <div>
                      <label className="acl-field-label" style={{ color: '#b91c1c' }}>Cancellation Reason *</label>
                      <input
                        type="text"
                        required
                        className="acl-input"
                        style={{ borderColor: '#fecaca' }}
                        placeholder="Mandatory reason (visible to marketing user)..."
                        value={statusForm.reason}
                        onChange={(e) => setStatusForm({ ...statusForm, reason: e.target.value })}
                      />
                    </div>
                  )}

                  <div>
                    <label className="acl-field-label">Public Remark (visible to marketing user)</label>
                    <input
                      type="text"
                      className="acl-input"
                      placeholder="Short progress update for the marketing user..."
                      value={statusForm.admin_public_remark}
                      onChange={(e) => setStatusForm({ ...statusForm, admin_public_remark: e.target.value })}
                    />
                  </div>

                  {['Success', 'Cancelled'].includes(statusForm.lead_status) && (
                    <div>
                      <label className="acl-field-label">Final Conversion / Closure Summary</label>
                      <textarea
                        rows={2}
                        className="acl-input"
                        placeholder="Optional summary for records..."
                        value={statusForm.closure_summary}
                        onChange={(e) => setStatusForm({ ...statusForm, closure_summary: e.target.value })}
                      />
                    </div>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <span className="acl-hint">Changes sync immediately to both Admin &amp; Marketing Panels.</span>
                    <button
                      type="submit"
                      disabled={actionBusy}
                      style={{ padding: '0.5rem 1.05rem', borderRadius: '9px', border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                    >
                      {actionBusy ? 'Saving...' : `Update to ${statusForm.lead_status}`}
                    </button>
                  </div>
                </form>
              )}

              {/* FOLLOW-UPS TAB (Approved only) */}
              {detailLead.approval_status === 'approved' && detailTab === 'followups' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                  <form className="acl-section" onSubmit={handleAddFollowUp} style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    <div className="acl-section-title">Log Follow-Up</div>
                    <div style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: '0.55rem' }}>
                      <select className="acl-input" value={followUpForm.channel} onChange={(e) => setFollowUpForm({ ...followUpForm, channel: e.target.value })}>
                        {CHANNELS.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                      <input type="text" required className="acl-input" placeholder="Discussion summary *" value={followUpForm.summary} onChange={(e) => setFollowUpForm({ ...followUpForm, summary: e.target.value })} />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.55rem' }}>
                      <div>
                        <label className="acl-field-label">Next Follow-Up Date</label>
                        <input type="date" className="acl-input" value={followUpForm.next_follow_up_date} onChange={(e) => setFollowUpForm({ ...followUpForm, next_follow_up_date: e.target.value })} />
                      </div>
                      <div>
                        <label className="acl-field-label">Next Follow-Up Time</label>
                        <input type="time" className="acl-input" value={followUpForm.next_follow_up_time} onChange={(e) => setFollowUpForm({ ...followUpForm, next_follow_up_time: e.target.value })} />
                      </div>
                    </div>
                    <textarea rows={2} className="acl-input" placeholder="Detailed notes (optional)" value={followUpForm.notes} onChange={(e) => setFollowUpForm({ ...followUpForm, notes: e.target.value })} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.76rem', color: '#334155' }}>
                        <input type="checkbox" checked={followUpForm.visible_to_marketing} onChange={(e) => setFollowUpForm({ ...followUpForm, visible_to_marketing: e.target.checked })} />
                        Share summary with marketing user
                      </label>
                      <button
                        type="submit"
                        disabled={actionBusy}
                        style={{ padding: '0.48rem 1rem', borderRadius: '9px', border: 'none', background: '#10b981', color: '#fff', fontWeight: 700, fontSize: '0.79rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
                      >
                        <MessageSquarePlus size={14} /> Add Follow-Up
                      </button>
                    </div>
                    {detailLead.lead_status === 'New' && (
                      <div className="acl-hint">Note: Logging the first follow-up automatically moves this lead from <strong>New</strong> to <strong>Following Up</strong>.</div>
                    )}
                  </form>

                  <div className="acl-section">
                    <div className="acl-section-title">Timeline</div>
                    {(detailLead.follow_ups || []).length === 0 ? (
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>No follow-ups recorded yet.</div>
                    ) : (
                      (detailLead.follow_ups || []).map((f) => (
                        <div key={f.id} className="acl-timeline">
                          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>
                            [{f.channel}] {f.summary}{' '}
                            {f.visible_to_marketing && <span style={{ fontSize: '0.68rem', color: '#047857' }}>(Public)</span>}
                          </div>
                          {f.notes && <div style={{ fontSize: '0.76rem', color: '#475569' }}>{f.notes}</div>}
                          <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                            {f.admin_name || 'Admin'} • {new Date(f.created_at).toLocaleString('en-IN')}
                            {f.next_follow_up_date ? ` • Next: ${f.next_follow_up_date} ${f.next_follow_up_time || ''}` : ''}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* NOTES & HISTORY TAB (Approved only) */}
              {detailLead.approval_status === 'approved' && detailTab === 'history' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                  <form className="acl-section" onSubmit={handleSaveNotes} style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    <div className="acl-section-title">Private Internal Note &amp; Assignment</div>
                    <input type="text" className="acl-input" placeholder="Assign to admin / team member name" value={notesForm.assigned_to_admin_name} onChange={(e) => setNotesForm({ ...notesForm, assigned_to_admin_name: e.target.value })} />
                    <textarea rows={2} className="acl-input" placeholder="Private Admin Note (NEVER shown to marketing user)" value={notesForm.internal_admin_note} onChange={(e) => setNotesForm({ ...notesForm, internal_admin_note: e.target.value })} />
                    <button type="submit" disabled={actionBusy} style={{ padding: '0.45rem 0.9rem', borderRadius: '8px', border: 'none', background: '#0f172a', color: '#fff', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', alignSelf: 'flex-start' }}>
                      Save Note &amp; Assignee
                    </button>
                  </form>

                  <div className="acl-section">
                    <div className="acl-section-title">Status &amp; Audit History</div>
                    {(detailLead.status_histories || []).length === 0 ? (
                      <div style={{ fontSize: '0.78rem', color: '#64748b' }}>No history entries yet.</div>
                    ) : (
                      (detailLead.status_histories || []).map((h) => (
                        <div key={h.id} className="acl-timeline" style={{ borderLeftColor: '#7c3aed' }}>
                          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a' }}>
                            {h.previous_status ? `${h.previous_status} → ${h.new_status}` : h.new_status}{' '}
                            <span style={{ color: '#64748b', fontWeight: 600 }}>({h.action_type})</span>
                          </div>
                          {h.reason && <div style={{ fontSize: '0.75rem', color: '#475569' }}>{h.reason}</div>}
                          <div style={{ fontSize: '0.68rem', color: '#94a3b8', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Clock size={11} /> {h.updated_by_name} • {new Date(h.created_at).toLocaleString('en-IN')}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Clean Decision Footer for Pending Leads */}
            {detailLead.approval_status === 'pending' && (
              <div className="acl-modal-footer">
                <span className="acl-hint">Accepting moves this lead directly to <strong>Following Up</strong> &amp; unlocks conversations + financials.</span>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => { setRejectTarget(detailLead); setRejectReason(''); }}
                    style={{ padding: '0.5rem 1rem', borderRadius: '9px', border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                  >
                    Cancel Lead
                  </button>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleApprove(detailLead)}
                    style={{ padding: '0.5rem 1.15rem', borderRadius: '9px', border: 'none', background: '#10b981', color: '#fff', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer' }}
                  >
                    {actionBusy ? 'Starting...' : 'Start Following Up'}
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
