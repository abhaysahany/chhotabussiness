import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  Home,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import { apiRequest } from '../services/api';
import './StrategyManagement.css';
import './CentralLeads.css';

const APPROVAL_STYLES = {
  pending: { bg: '#fffbeb', color: '#b45309', border: '#fde68a', label: 'Pending Approval' },
  approved: { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0', label: 'Approved' },
  rejected: { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca', label: 'Rejected' },
};

const STATUS_STYLES = {
  New: { bg: '#eff6ff', color: '#1d4ed8', border: '#bfdbfe' },
  'Following Up': { bg: '#f5f3ff', color: '#6d28d9', border: '#ddd6fe' },
  Success: { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0' },
  Cancelled: { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca' },
  Hold: { bg: '#fffbeb', color: '#b45309', border: '#fde68a' },
};

const DEFAULT_SOURCES = [
  'LinkedIn', 'WhatsApp', 'Facebook', 'Instagram', 'Google Search / Maps',
  'Google Ads', 'Meta Ads', 'Cold Email', 'Cold Call', 'Referral', 'Website Form', 'Walk-in / Event', 'Other',
];

const INITIAL_FORM = {
  lead_category: 'company',
  company_name: '',
  contact_person_name: '',
  designation: '',
  website: '',
  industry: '',
  company_address: '',
  full_name: '',
  email: '',
  contact_number: '',
  alternate_contact_number: '',
  city: '',
  state: '',
  country: 'India',
  requirement_details: '',
  lead_source: 'WhatsApp',
  additional_notes: '',
};

export default function CentralLeadsPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState({});
  const [leads, setLeads] = useState([]);
  const [sources, setSources] = useState(DEFAULT_SOURCES);
  const [statuses, setStatuses] = useState(['New', 'Following Up', 'Success', 'Cancelled', 'Hold']);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [approvalFilter, setApprovalFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals (step 0 = category picker, steps 1..3 = dynamic wizard)
  const [showCreate, setShowCreate] = useState(false);
  const [wizardStep, setWizardStep] = useState(0);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const openCreateWizard = () => {
    setFormError('');
    setForm(INITIAL_FORM);
    setWizardStep(0);
    setShowCreate(true);
  };

  const selectLeadCategory = (cat) => {
    setFormError('');
    setForm({ ...INITIAL_FORM, lead_category: cat });
    setWizardStep(1);
  };

  const handleWizardNext = () => {
    setFormError('');
    const isCompany = form.lead_category === 'company';
    if (wizardStep === 1) {
      if (isCompany && !form.company_name.trim()) {
        setFormError('Please enter Company / Business Name.');
        return;
      }
      if (!isCompany && !form.full_name.trim()) {
        setFormError('Please enter Full Name.');
        return;
      }
      if (!isCompany && !form.contact_number.trim()) {
        setFormError('Please enter Contact Number.');
        return;
      }
    }
    if (wizardStep === 2 && isCompany) {
      if (!form.contact_person_name.trim()) {
        setFormError('Please enter Contact Person Name.');
        return;
      }
      if (!form.contact_number.trim()) {
        setFormError('Please enter Contact Number.');
        return;
      }
    }
    setWizardStep((prev) => Math.min(3, prev + 1));
  };

  const [detailLead, setDetailLead] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4500);
  };

  const loadLeads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (categoryFilter) params.set('lead_category', categoryFilter);
      if (approvalFilter) params.set('approval_status', approvalFilter);
      if (statusFilter) params.set('lead_status', statusFilter);

      const res = await apiRequest(`/central-leads${params.toString() ? `?${params.toString()}` : ''}`);
      setSummary(res.summary || {});
      setLeads(res.leads || []);
      if (res.sources?.length) setSources(res.sources);
      if (res.statuses?.length) setStatuses(res.statuses);
    } catch (err) {
      setError(err.message || 'Failed to load submitted leads.');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, approvalFilter, statusFilter]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const handleOpenDetail = async (lead) => {
    setDetailLead(lead);
    setDetailLoading(true);
    try {
      const res = await apiRequest(`/central-leads/${lead.id}`);
      if (res.lead) setDetailLead(res.lead);
    } catch {
      // keep summary copy
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setFormError('');
    if (!form.requirement_details.trim()) {
      setFormError('Please enter Requirement / Project Details.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest('/central-leads', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setShowCreate(false);
      setWizardStep(0);
      setForm(INITIAL_FORM);
      showToast(res.message || 'Lead submitted to Admin Panel for verification!');
      await loadLeads();
    } catch (err) {
      setFormError(err.message || 'Failed to submit lead.');
    } finally {
      setSubmitting(false);
    }
  };

  const kpis = [
    { label: 'Total Leads Generated', val: summary.total_leads ?? 0, color: '#2563eb' },
    { label: 'New', val: summary.new_leads ?? 0, color: '#3b82f6' },
    { label: 'Following Up', val: summary.following_up ?? 0, color: '#7c3aed' },
    { label: 'Success', val: summary.success_leads ?? 0, color: '#10b981' },
    { label: 'Cancelled', val: summary.cancelled_leads ?? 0, color: '#dc2626' },
    { label: 'Hold', val: summary.hold_leads ?? 0, color: '#f59e0b' },
  ];

  return (
    <AppLayout>
      <div className="breadcrumb-trail">
        <button type="button" className="breadcrumb-link" onClick={() => navigate('/dashboard')}>
          <Home size={12} />
          <span>Home</span>
        </button>
        <ChevronRight size={12} />
        <span>Lead Generation</span>
        <ChevronRight size={12} />
        <span className="breadcrumb-current">Submit &amp; Track Leads</span>
      </div>

      <div className="cl-hero">
        <div className="cl-hero-left">
          <div className="cl-hero-icon"><ShieldCheck size={24} /></div>
          <div>
            <span className="cl-hero-badge">Admin Verification Workflow</span>
            <h1 className="cl-hero-title">Lead Generation &amp; Status Tracking</h1>
            <p className="cl-hero-sub">
              Submit Company or Individual lead requests to the Admin Panel and track their live status updates.
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={loadLeads} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={openCreateWizard}
          >
            <Plus size={15} />
            <span>Submit New Lead</span>
          </button>
        </div>
      </div>

      {error && <div className="alert-error" style={{ marginBottom: 14 }}>{error}</div>}
      {toast && (
        <div
          style={{
            marginBottom: 14, padding: '11px 16px', borderRadius: 11,
            background: '#ecfdf5', border: '1px solid #a7f3d0', color: '#047857',
            fontSize: 13.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8,
          }}
        >
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      {/* 9 Real-Time Status KPIs */}
      <div className="cl-kpi-grid">
        {kpis.map((k) => (
          <div key={k.label} className="cl-kpi-card" style={{ borderTopColor: k.color }}>
            <div className="cl-kpi-label">{k.label}</div>
            <div className="cl-kpi-val" style={{ color: k.color }}>{k.val}</div>
          </div>
        ))}
      </div>

      {/* Filters & Tracking Table */}
      <div className="cl-shell">
        <div className="cl-toolbar">
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: '#64748b' }} />
              <input
                type="text"
                className="form-input"
                placeholder="Search Lead ID, name, phone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ height: 36, paddingLeft: 32, width: 240 }}
              />
            </div>
            <select className="form-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={{ height: 36, width: 150 }}>
              <option value="">All Categories</option>
              <option value="company">Company / Business</option>
              <option value="individual">Individual Person</option>
            </select>
            <select className="form-select" value={approvalFilter} onChange={(e) => setApprovalFilter(e.target.value)} style={{ height: 36, width: 160 }}>
              <option value="">All Approvals</option>
              <option value="pending">Pending Approval</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
            <select className="form-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={{ height: 36, width: 155 }}>
              <option value="">All Statuses</option>
              {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#64748b' }}>
            {leads.length} lead(s)
          </span>
        </div>

        <div className="strategy-table-wrap">
          {loading ? (
            <div style={{ padding: 36, textAlign: 'center', color: '#64748b' }}>Loading your submitted leads...</div>
          ) : leads.length === 0 ? (
            <div style={{ padding: 44, textAlign: 'center', color: '#64748b' }}>
              <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>No leads submitted yet</div>
              <div style={{ fontSize: 13, marginBottom: 14 }}>Click <strong>Submit New Lead</strong> to send a Company or Individual lead for Admin verification.</div>
              <button type="button" className="btn btn-primary" onClick={openCreateWizard}>
                <Plus size={14} />
                <span>Submit New Lead</span>
              </button>
            </div>
          ) : (
            <table className="strategy-table">
              <thead>
                <tr>
                  <th>Lead ID</th>
                  <th>Company / Individual Name</th>
                  <th>Lead Category</th>
                  <th>Submission Date</th>
                  <th>Current Status</th>
                  <th>Last Status Update</th>
                  <th style={{ textAlign: 'right' }}>View</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((l) => {
                  const st = STATUS_STYLES[l.lead_status] || STATUS_STYLES.New;
                  const title = l.lead_category === 'company' ? l.company_name : l.full_name;
                  const sub = l.lead_category === 'company' ? l.contact_person_name : l.city;
                  return (
                    <tr key={l.id}>
                      <td><span className="code-pill">{l.lead_code}</span></td>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0f172a' }}>{title || '—'}</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>{sub || l.contact_number || '—'}</div>
                      </td>
                      <td>
                        <span className="cl-badge" style={{ background: l.lead_category === 'company' ? '#eff6ff' : '#f5f3ff', color: l.lead_category === 'company' ? '#1d4ed8' : '#6d28d9' }}>
                          {l.lead_category === 'company' ? <Building2 size={11} /> : <User size={11} />}
                          {l.lead_category === 'company' ? 'Company' : 'Individual'}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>
                        {l.created_at ? new Date(l.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td>
                        <span className="cl-badge" style={{ background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>
                          {l.lead_status}
                        </span>
                      </td>
                      <td style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>
                        {l.updated_at ? new Date(l.updated_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—'}
                        {l.lead_status === 'Cancelled' && (l.cancellation_reason || l.rejection_reason) && (
                          <div style={{ color: '#b91c1c', fontWeight: 600, maxWidth: 200, whiteSpace: 'normal', marginTop: 2 }}>
                            Reason: {l.cancellation_reason || l.rejection_reason}
                          </div>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button type="button" className="btn btn-outline" style={{ height: 28, padding: '0 9px', fontSize: 12 }} onClick={() => handleOpenDetail(l)}>
                          <Eye size={13} />
                          <span>Details</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* SUBMIT NEW LEAD — STEP 0 CATEGORY PICKER -> 3-STEP DYNAMIC WIZARD */}
      {showCreate && (
        <div className="modal-backdrop">
          <div className="modal-card" style={{ maxWidth: wizardStep === 0 ? 580 : 660, maxHeight: '92vh' }}>
            <div className="modal-header">
              <div>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
                  {wizardStep === 0
                    ? 'Select Lead Category'
                    : form.lead_category === 'company'
                      ? 'Company / Business Lead'
                      : 'Individual Person Lead'}
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                  {wizardStep === 0
                    ? 'Choose who this lead belongs to before filling the form.'
                    : `Step ${wizardStep} of 3 — Fill details & submit for Admin approval`}
                </p>
              </div>
              <button type="button" className="header-icon-btn" onClick={() => setShowCreate(false)} aria-label="Close"><X size={16} /></button>
            </div>

            {wizardStep === 0 ? (
              <>
                <div className="modal-body">
                  <div className="cl-picker-grid">
                    <button type="button" className="cl-picker-card" onClick={() => selectLeadCategory('company')}>
                      <span className="cl-picker-icon cl-picker-icon-company"><Building2 size={24} /></span>
                      <span className="cl-picker-title">1. Company / Business</span>
                      <span className="cl-picker-desc">B2B companies, agencies, corporates, and enterprise project leads.</span>
                      <span className="cl-picker-cta">Continue with Company <ArrowRight size={14} /></span>
                    </button>

                    <button type="button" className="cl-picker-card" onClick={() => selectLeadCategory('individual')}>
                      <span className="cl-picker-icon cl-picker-icon-individual"><User size={24} /></span>
                      <span className="cl-picker-title">2. Individual Person</span>
                      <span className="cl-picker-desc">Personal inquiries, freelancers, and direct individual prospects.</span>
                      <span className="cl-picker-cta" style={{ color: '#6d28d9' }}>Continue with Individual <ArrowRight size={14} /></span>
                    </button>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>Cancel</button>
                </div>
              </>
            ) : (
              <>
                <div className="cl-wizard-steps">
                  {(form.lead_category === 'company'
                    ? [
                        { num: 1, label: 'Company Info' },
                        { num: 2, label: 'Contact & Location' },
                        { num: 3, label: 'Project & Submit' },
                      ]
                    : [
                        { num: 1, label: 'Personal Info' },
                        { num: 2, label: 'Location' },
                        { num: 3, label: 'Project & Submit' },
                      ]
                  ).map((st) => (
                    <div key={st.num} className={`cl-wizard-step ${wizardStep === st.num ? 'active' : wizardStep > st.num ? 'done' : ''}`}>
                      <span className="cl-wizard-dot">{wizardStep > st.num ? <Check size={13} strokeWidth={2.8} /> : st.num}</span>
                      <span>{st.label}</span>
                    </div>
                  ))}
                </div>
                <div className="cl-wizard-progress">
                  <div className="cl-wizard-progress-bar" style={{ width: `${(wizardStep / 3) * 100}%` }} />
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (wizardStep < 3) handleWizardNext();
                    else handleSubmit(e);
                  }}
                  style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}
                >
                  <div className="modal-body" style={{ overflowY: 'auto' }}>
                    {formError && (
                      <div className="alert-error" style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <AlertCircle size={15} />
                        <span>{formError}</span>
                      </div>
                    )}

                    {/* COMPANY STEPS */}
                    {form.lead_category === 'company' && wizardStep === 1 && (
                      <>
                        <div className="form-group">
                          <label className="form-label">Company / Business Name *</label>
                          <input className="form-input" autoFocus required value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} placeholder="e.g. Acme Tech Pvt Ltd" />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                          <div className="form-group">
                            <label className="form-label">Industry / Business Category</label>
                            <input className="form-input" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="e.g. Healthcare / IT" />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Company Website</label>
                            <input className="form-input" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://example.com" />
                          </div>
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Company Address</label>
                          <input className="form-input" value={form.company_address} onChange={(e) => setForm({ ...form, company_address: e.target.value })} placeholder="Street / Building / Area" />
                        </div>
                      </>
                    )}

                    {form.lead_category === 'company' && wizardStep === 2 && (
                      <>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                          <div className="form-group">
                            <label className="form-label">Contact Person Name *</label>
                            <input className="form-input" autoFocus required value={form.contact_person_name} onChange={(e) => setForm({ ...form, contact_person_name: e.target.value })} placeholder="e.g. Rahul Sharma" />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Designation</label>
                            <input className="form-input" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} placeholder="e.g. Director / Manager" />
                          </div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                          <div className="form-group">
                            <label className="form-label">Official Email</label>
                            <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@company.com" />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Contact Number *</label>
                            <input className="form-input" required value={form.contact_number} onChange={(e) => setForm({ ...form, contact_number: e.target.value })} placeholder="+91 98765 43210" />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Alternate Number</label>
                            <input className="form-input" value={form.alternate_contact_number} onChange={(e) => setForm({ ...form, alternate_contact_number: e.target.value })} placeholder="Optional" />
                          </div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">City</label>
                            <input className="form-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="e.g. Mumbai" />
                          </div>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">State</label>
                            <input className="form-input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="e.g. Maharashtra" />
                          </div>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Country</label>
                            <input className="form-input" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} placeholder="India" />
                          </div>
                        </div>
                      </>
                    )}

                    {/* INDIVIDUAL STEPS */}
                    {form.lead_category === 'individual' && wizardStep === 1 && (
                      <>
                        <div className="form-group">
                          <label className="form-label">Full Name *</label>
                          <input className="form-input" autoFocus required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="e.g. Amit Verma" />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                          <div className="form-group">
                            <label className="form-label">Contact Number *</label>
                            <input className="form-input" required value={form.contact_number} onChange={(e) => setForm({ ...form, contact_number: e.target.value })} placeholder="+91 98765 43210" />
                          </div>
                          <div className="form-group">
                            <label className="form-label">Alternate Number</label>
                            <input className="form-input" value={form.alternate_contact_number} onChange={(e) => setForm({ ...form, alternate_contact_number: e.target.value })} placeholder="Optional" />
                          </div>
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Email Address</label>
                          <input type="email" className="form-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="amit@example.com" />
                        </div>
                      </>
                    )}

                    {form.lead_category === 'individual' && wizardStep === 2 && (
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">City</label>
                          <input className="form-input" autoFocus value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="e.g. Delhi" />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">State</label>
                          <input className="form-input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} placeholder="e.g. Delhi" />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Country</label>
                          <input className="form-input" value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} placeholder="India" />
                        </div>
                      </div>
                    )}

                    {/* SHARED STEP 3: PROJECT DETAILS & SUBMIT */}
                    {wizardStep === 3 && (
                      <>
                        <div className="cl-section-box" style={{ padding: '10px 12px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                          <span style={{ fontSize: 12.5, color: '#334155' }}>
                            <strong>{form.lead_category === 'company' ? 'Company:' : 'Name:'}</strong> {form.lead_category === 'company' ? form.company_name : form.full_name}
                          </span>
                          <span style={{ fontSize: 12.5, color: '#64748b' }}>
                            <strong>Phone:</strong> {form.contact_number}
                          </span>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Lead Source *</label>
                          <select className="form-select" required value={form.lead_source} onChange={(e) => setForm({ ...form, lead_source: e.target.value })}>
                            {sources.map((src) => <option key={src} value={src}>{src}</option>)}
                          </select>
                        </div>
                        <div className="form-group">
                          <label className="form-label">Requirement / Project Details *</label>
                          <textarea className="form-input" autoFocus rows={3} required value={form.requirement_details} onChange={(e) => setForm({ ...form, requirement_details: e.target.value })} placeholder="Describe what the client needs..." />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Additional Notes</label>
                          <textarea className="form-input" rows={2} value={form.additional_notes} onChange={(e) => setForm({ ...form, additional_notes: e.target.value })} placeholder="Any helpful context for the Admin team..." />
                        </div>
                      </>
                    )}
                  </div>

                  <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        setFormError('');
                        setWizardStep((prev) => prev - 1);
                      }}
                    >
                      <ArrowLeft size={14} />
                      <span>{wizardStep === 1 ? 'Change Type' : 'Back'}</span>
                    </button>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className="btn btn-outline" onClick={() => setShowCreate(false)}>Cancel</button>
                      {wizardStep < 3 ? (
                        <button
                          key="cl-wizard-next"
                          type="button"
                          className="btn btn-primary"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleWizardNext();
                          }}
                        >
                          <span>Next Step</span>
                          <ArrowRight size={14} />
                        </button>
                      ) : (
                        <button
                          key="cl-wizard-submit"
                          type="button"
                          className="btn btn-primary"
                          disabled={submitting}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            handleSubmit(e);
                          }}
                        >
                          <Send size={14} />
                          <span>{submitting ? 'Submitting...' : 'Submit for Admin Approval'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* READ-ONLY LEAD DETAILS MODAL (NO INTERNAL ADMIN NOTES) */}
      {detailLead && (
        <div className="modal-backdrop" onClick={() => setDetailLead(null)}>
          <div className="modal-card" style={{ maxWidth: 720, maxHeight: '92vh' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
                  {detailLead.lead_code} — {detailLead.lead_category === 'company' ? detailLead.company_name : detailLead.full_name}
                </h2>
                <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                  Read-only live tracking view (Admin controls approval &amp; status)
                </p>
              </div>
              <button type="button" className="header-icon-btn" onClick={() => setDetailLead(null)}><X size={16} /></button>
            </div>
            <div className="modal-body" style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {(detailLead.approval_status === 'rejected' || detailLead.lead_status === 'Cancelled') && (detailLead.cancellation_reason || detailLead.rejection_reason) && (
                <div style={{ padding: 12, borderRadius: 10, background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: 13 }}>
                  <strong>Cancellation Reason:</strong> {detailLead.cancellation_reason || detailLead.rejection_reason}
                </div>
              )}

              <div className="cl-detail-grid">
                <div className="cl-section-box">
                  <div className="cl-section-title">Lead &amp; Status Info</div>
                  <div className="cl-kv"><strong>Category:</strong> {detailLead.lead_category === 'company' ? 'Company / Business' : 'Individual'}</div>
                  <div className="cl-kv"><strong>Current Status:</strong> {detailLead.lead_status}</div>
                  <div className="cl-kv"><strong>Source:</strong> {detailLead.lead_source || '—'}</div>
                  <div className="cl-kv"><strong>Submitted:</strong> {detailLead.created_at ? new Date(detailLead.created_at).toLocaleString('en-IN') : '—'}</div>
                </div>
                <div className="cl-section-box">
                  <div className="cl-section-title">Contact Details</div>
                  {detailLead.lead_category === 'company' && (
                    <>
                      <div className="cl-kv"><strong>Contact Person:</strong> {detailLead.contact_person_name || '—'} {detailLead.designation ? `(${detailLead.designation})` : ''}</div>
                      <div className="cl-kv"><strong>Website:</strong> {detailLead.website || '—'}</div>
                    </>
                  )}
                  <div className="cl-kv"><strong>Phone:</strong> {detailLead.contact_number}</div>
                  <div className="cl-kv"><strong>Email:</strong> {detailLead.email || '—'}</div>
                  <div className="cl-kv"><strong>Location:</strong> {[detailLead.city, detailLead.state, detailLead.country].filter(Boolean).join(', ') || '—'}</div>
                </div>
              </div>

              <div className="cl-section-box">
                <div className="cl-section-title">Requirement Details</div>
                <div className="cl-kv" style={{ whiteSpace: 'pre-wrap' }}>{detailLead.requirement_details}</div>
                {detailLead.additional_notes && (
                  <div className="cl-kv" style={{ marginTop: 8, color: '#64748b' }}><strong>Your Notes:</strong> {detailLead.additional_notes}</div>
                )}
              </div>

              {detailLead.admin_public_remark && (
                <div className="cl-section-box" style={{ background: '#eff6ff', borderColor: '#bfdbfe' }}>
                  <div className="cl-section-title">Admin Public Remark</div>
                  <div className="cl-kv">{detailLead.admin_public_remark}</div>
                </div>
              )}

              <div className="cl-section-box">
                <div className="cl-section-title">Status History &amp; Updates</div>
                {detailLoading ? (
                  <div style={{ fontSize: 12, color: '#64748b' }}>Loading history...</div>
                ) : (detailLead.status_histories || []).length === 0 ? (
                  <div style={{ fontSize: 12, color: '#94a3b8' }}>No updates yet.</div>
                ) : (
                  (detailLead.status_histories || []).map((h) => (
                    <div key={h.id} className="cl-timeline-item">
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: '#0f172a' }}>
                        {h.previous_status ? `${h.previous_status} → ${h.new_status}` : h.new_status}
                      </div>
                      {h.reason && <div style={{ fontSize: 12, color: '#475569' }}>{h.reason}</div>}
                      <div style={{ fontSize: 11, color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
                        <Clock size={11} />
                        {h.created_at ? new Date(h.created_at).toLocaleString('en-IN') : ''} • {h.updated_by_name}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-primary" onClick={() => setDetailLead(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
