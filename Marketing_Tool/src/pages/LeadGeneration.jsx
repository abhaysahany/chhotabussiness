import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Columns3,
  DollarSign,
  Download,
  Edit2,
  Filter,
  Globe,
  Home,
  LayoutDashboard,
  List,
  MessageSquarePlus,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import './StrategyManagement.css';
import './LeadGenerationPremium.css';

function getStatusColor(label) {
  const s = String(label || '').toLowerCase();
  if (s.includes('won') || s.includes('interested') || s.includes('meeting')) return '#10b981';
  if (s.includes('lost') || s.includes('not interested')) return '#ef4444';
  if (s.includes('follow') || s.includes('due')) return '#f59e0b';
  if (s.includes('proposal') || s.includes('negotiation')) return '#7c3aed';
  if (s.includes('qualified') || s.includes('responded')) return '#0ea5e9';
  if (s.includes('contacted')) return '#6366f1';
  return '#2563eb';
}

const SOURCE_COLORS = ['#2563eb', '#10b981', '#7c3aed', '#f59e0b', '#0ea5e9', '#ec4899', '#14b8a6', '#6366f1'];

function statusBadgeClass(val) {
  const s = String(val || '').toLowerCase();
  if (s === 'won' || s === 'interested' || s === 'meeting booked') return 'status-completed';
  if (s === 'lost' || s === 'not interested') return 'status-blocked';
  if (s === 'follow-up due' || s === 'proposal sent' || s === 'negotiation') return 'status-medium';
  return 'status-planned';
}

export default function LeadGeneration({ initialTab = 'dashboard' }) {
  const navigate = useNavigate();
  const { isAdmin, user } = useAuth();

  const [tab, setTab] = useState(initialTab); // dashboard | leads | activities | tracker

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);
  const [summary, setSummary] = useState(null);
  const [byStatus, setByStatus] = useState([]);
  const [bySource, setBySource] = useState([]);
  const [lists, setLists] = useState({});
  const [teamUsers, setTeamUsers] = useState([]);

  const [leads, setLeads] = useState([]);
  const [activities, setActivities] = useState([]);
  const [trackers, setTrackers] = useState([]);

  const [selectedUserId, setSelectedUserId] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [leadsView, setLeadsView] = useState('table'); // table | board
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Modals
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [leadStep, setLeadStep] = useState(1); // 1: Company, 2: Contact, 3: Deal & Follow-up
  const [leadStepError, setLeadStepError] = useState('');
  const [editingLead, setEditingLead] = useState(null);
  const [leadForm, setLeadForm] = useState({});

  const [activityModalOpen, setActivityModalOpen] = useState(false);
  const [activityForm, setActivityForm] = useState({});

  const [trackerModalOpen, setTrackerModalOpen] = useState(false);
  const [trackerForm, setTrackerForm] = useState({});

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const userParam = isAdmin && selectedUserId ? `user_id=${selectedUserId}` : '';
      const leadParams = new URLSearchParams();
      if (userParam) leadParams.set('user_id', selectedUserId);
      if (statusFilter) leadParams.set('status', statusFilter);
      if (search.trim()) leadParams.set('search', search.trim());

      const [dashRes, leadsRes, actRes, trkRes] = await Promise.all([
        apiRequest(`/leads/dashboard${userParam ? `?${userParam}` : ''}`),
        apiRequest(`/leads${leadParams.toString() ? `?${leadParams.toString()}` : ''}`),
        apiRequest(`/leads/activities${userParam ? `?${userParam}` : ''}`),
        apiRequest(`/leads/trackers${userParam ? `?${userParam}` : ''}`),
      ]);

      setSummary(dashRes.summary);
      setByStatus(dashRes.by_status || []);
      setBySource(dashRes.by_source || []);
      setLists(dashRes.lists || {});
      setTeamUsers(dashRes.users || []);
      setLeads(leadsRes.leads || []);
      setActivities(actRes.activities || []);
      setTrackers(trkRes.trackers || []);
    } catch (err) {
      setError(err.message || 'Failed to load lead generation data.');
    } finally {
      setLoading(false);
    }
  }, [isAdmin, selectedUserId, statusFilter, search]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openNewLead = () => {
    setEditingLead(null);
    setLeadStep(1);
    setLeadStepError('');
    setLeadForm({
      company_name: '',
      country: '',
      state: '',
      city: '',
      lead_type: '',
      industry: '',
      contact_name: '',
      email: '',
      mobile_whatsapp: '',
      estimated_deal_value: '',
      source_type: '',
      lead_status: 'New',
      next_follow_up_date: '',
    });
    setLeadModalOpen(true);
  };

  const openEditLead = (lead) => {
    setEditingLead(lead);
    setLeadStep(1);
    setLeadStepError('');
    setLeadForm({
      ...lead,
      estimated_deal_value: lead.estimated_deal_value ?? '',
      next_follow_up_date: lead.next_follow_up_date || '',
    });
    setLeadModalOpen(true);
  };

  const handleLeadNext = () => {
    setLeadStepError('');
    if (leadStep === 1 && !(leadForm.company_name || '').trim()) {
      setLeadStepError('Please enter Company Name before moving to the next step.');
      return;
    }
    setLeadStep((prev) => Math.min(3, prev + 1));
  };

  const handleLeadBack = () => {
    setLeadStepError('');
    setLeadStep((prev) => Math.max(1, prev - 1));
  };

  const handleSaveLead = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        ...leadForm,
        estimated_deal_value: leadForm.estimated_deal_value === '' ? 0 : Number(leadForm.estimated_deal_value),
        next_follow_up_date: leadForm.next_follow_up_date || null,
      };
      if (editingLead) {
        await apiRequest(`/leads/${editingLead.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/leads', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      setLeadModalOpen(false);
      showToast(editingLead ? 'Lead updated successfully.' : 'New lead added to Leads Register.');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to save lead.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (lead, nextStatus) => {
    try {
      await apiRequest(`/leads/${lead.id}`, {
        method: 'PUT',
        body: JSON.stringify({ lead_status: nextStatus }),
      });
      showToast(`${lead.lead_code} marked as ${nextStatus}! Dashboard updated.`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Could not update lead status.');
    }
  };

  const handleExportCsv = () => {
    if (leads.length === 0) return;
    const headers = ['Lead ID', 'Company', 'Contact', 'Email', 'Mobile', 'Source', 'Deal (USD)', 'Follow-up Date', 'Status'];
    const rows = leads.map((l) => [
      l.lead_code || '',
      l.company_name || '',
      l.contact_name || '',
      l.email || '',
      l.mobile_whatsapp || '',
      l.source_type || '',
      Number(l.estimated_deal_value || 0).toFixed(2),
      l.next_follow_up_date || '',
      l.lead_status || '',
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leads-pipeline-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${leads.length} lead(s) to CSV.`);
  };

  const handleDeleteLead = async (lead) => {
    if (!window.confirm(`Delete lead ${lead.lead_code} (${lead.company_name})?`)) return;
    try {
      await apiRequest(`/leads/${lead.id}`, { method: 'DELETE' });
      showToast(`Lead ${lead.lead_code} deleted.`);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to delete lead.');
    }
  };

  const openNewActivity = (preselectedLeadId = '') => {
    setActivityForm({
      lead_id: preselectedLeadId || '',
      activity_date: new Date().toISOString().slice(0, 10),
      activity_type: '',
      outcome: '',
      next_follow_up_date: '',
      notes: '',
    });
    setActivityModalOpen(true);
  };

  const handleSaveActivity = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiRequest('/leads/activities', {
        method: 'POST',
        body: JSON.stringify({
          ...activityForm,
          next_follow_up_date: activityForm.next_follow_up_date || null,
        }),
      });
      setActivityModalOpen(false);
      showToast('Follow-up logged! Added to Activities tab.');
      setTab('activities');
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to log activity.');
    } finally {
      setSaving(false);
    }
  };

  const openNewTracker = () => {
    setTrackerForm({
      track_date: new Date().toISOString().slice(0, 10),
      team_member: user?.name || '',
      new_leads: '',
      calls_made: '',
      emails_messages: '',
      follow_ups: '',
      meetings: '',
      deals_won: '',
      notes: '',
    });
    setTrackerModalOpen(true);
  };

  const handleSaveTracker = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await apiRequest('/leads/trackers', {
        method: 'POST',
        body: JSON.stringify({
          ...trackerForm,
          new_leads: Number(trackerForm.new_leads || 0),
          calls_made: Number(trackerForm.calls_made || 0),
          emails_messages: Number(trackerForm.emails_messages || 0),
          follow_ups: Number(trackerForm.follow_ups || 0),
          meetings: Number(trackerForm.meetings || 0),
          deals_won: Number(trackerForm.deals_won || 0),
        }),
      });
      setTrackerModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.message || 'Failed to save daily tracker.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppLayout>
      <div className="breadcrumb-trail">
        <button type="button" className="breadcrumb-link" onClick={() => navigate('/dashboard')}>
          <Home size={12} />
          <span>Home</span>
        </button>
        <ChevronRight size={12} />
        <span>Workspace</span>
        <ChevronRight size={12} />
        <span className="breadcrumb-current">Lead Generation</span>
      </div>

      <div className="lg-hero-card">
        <div className="lg-hero-left">
          <div className="lg-hero-icon">
            <Filter size={22} />
          </div>
          <div>
            <span className="lg-hero-badge">
              <Sparkles size={11} />
              {isAdmin ? 'Team Pipeline Hub' : 'Live Sales Pipeline'}
            </span>
            <h1 className="lg-hero-title">
              Lead Generation {isAdmin ? '(All Team Leads)' : '(My Leads)'}
            </h1>
            <p className="lg-hero-sub">
              Track pipeline value, follow-up velocity, lead sources, and closed deals in real time.
            </p>
          </div>
        </div>

        <div className="lg-hero-actions">
          {isAdmin && teamUsers.length > 0 && (
            <select
              className="form-select"
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              style={{ width: 190, height: 38 }}
            >
              <option value="">All Team Members</option>
              {teamUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          )}

          <button type="button" className="btn btn-outline" onClick={loadData} disabled={loading} title="Refresh Data">
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>

          <button type="button" className="btn btn-outline" onClick={() => openNewActivity('')}>
            <MessageSquarePlus size={15} />
            <span>Log Follow-up</span>
          </button>

          <button type="button" className="btn btn-primary" onClick={openNewLead}>
            <Plus size={15} />
            <span>Add Lead</span>
          </button>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {toast && (
        <div
          style={{
            marginBottom: 14,
            padding: '10px 16px',
            borderRadius: 11,
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#047857',
            fontSize: 13.5,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <CheckCircle2 size={16} />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Tabs */}
      <div className="lg-tabs-shell">
        <div className="lg-tabs-bar">
          <div className="lg-tabs-list">
            {[
              { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, count: null },
              { key: 'leads', label: 'Leads Register', icon: Users, count: leads.length },
              { key: 'activities', label: 'Activities', icon: Activity, count: activities.length },
              { key: 'tracker', label: 'Daily Tracker', icon: CalendarClock, count: trackers.length },
            ].map((t) => {
              const TabIcon = t.icon;
              return (
                <button
                  key={t.key}
                  type="button"
                  className={`lg-tab-btn ${tab === t.key ? 'active' : ''}`}
                  onClick={() => {
                    const routeByTab = {
                      dashboard: '/lead-generation/dashboard',
                      leads: '/lead-generation/leads',
                      activities: '/lead-generation/activities',
                      tracker: '/lead-generation/tracker',
                    };
                    setTab(t.key);
                    if (routeByTab[t.key]) navigate(routeByTab[t.key], { replace: true });
                  }}
                >
                  <TabIcon size={15} />
                  <span>{t.label}</span>
                  {t.count !== null && <span className="lg-tab-count">{t.count}</span>}
                </button>
              );
            })}
          </div>

          {tab === 'leads' && (
            <div style={{ display: 'flex', gap: 8, padding: '4px 0', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Search company, contact, ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ height: 34, paddingLeft: 30, width: 225 }}
                />
              </div>
              <select
                className="form-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                style={{ height: 34, width: 178 }}
              >
                <option value="">All Lead Statuses</option>
                {(lists.lead_statuses || []).map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
              <div className="lg-view-toggle" role="group" aria-label="View mode">
                <button type="button" className={leadsView === 'table' ? 'active' : ''} onClick={() => setLeadsView('table')}>
                  <List size={13} />
                  <span>Table</span>
                </button>
                <button type="button" className={leadsView === 'board' ? 'active' : ''} onClick={() => setLeadsView('board')}>
                  <Columns3 size={13} />
                  <span>Pipeline</span>
                </button>
              </div>
              <button
                type="button"
                className="btn btn-outline"
                style={{ height: 34, padding: '0 11px', fontSize: 12 }}
                onClick={handleExportCsv}
                disabled={leads.length === 0}
                title="Export leads as CSV"
              >
                <Download size={13} />
                <span>CSV</span>
              </button>
            </div>
          )}

          {tab === 'tracker' && (
            <button type="button" className="btn btn-outline" style={{ height: 34 }} onClick={openNewTracker}>
              <Plus size={14} />
              <span>Add Daily Entry</span>
            </button>
          )}
        </div>

        {/* TAB 1: DASHBOARD */}
        {tab === 'dashboard' && (() => {
          const totalLeadsCount = Number(summary?.total_leads || 0);
          const openLeadsCount = Number(summary?.open_leads || 0);
          const followUpsDueCount = Number(summary?.follow_ups_due || 0);
          const dealsWonCount = Number(summary?.deals_won || 0);
          const pipelineVal = Number(summary?.pipeline_value || 0);
          const wonVal = Number(summary?.won_value || 0);
          const winRate = totalLeadsCount > 0 ? ((dealsWonCount / totalLeadsCount) * 100).toFixed(1) : '0.0';
          const totalVal = pipelineVal + wonVal;
          const valueRealized = totalVal > 0 ? ((wonVal / totalVal) * 100).toFixed(1) : '0.0';
          const maxStatusCount = Math.max(1, ...byStatus.map((r) => Number(r.count || 0)));
          const totalStatusCount = byStatus.reduce((acc, r) => acc + Number(r.count || 0), 0);
          const maxSourceCount = Math.max(1, ...bySource.map((r) => Number(r.count || 0)));
          const totalSourceCount = bySource.reduce((acc, r) => acc + Number(r.count || 0), 0);

          return (
            <div className="lg-dash-body">
              {/* 6 Premium Category-Coded KPI Widgets */}
              <div className="lg-kpi-grid">
                <div className="lg-kpi-card lg-kpi-blue">
                  <div className="lg-kpi-top">
                    <span className="lg-kpi-label">Total Leads</span>
                    <span className="lg-kpi-icon"><Users size={18} /></span>
                  </div>
                  <div className="lg-kpi-value">{totalLeadsCount}</div>
                  <div className="lg-kpi-foot">
                    <span>Captured records</span>
                    <span className="lg-kpi-chip">{openLeadsCount} open</span>
                  </div>
                </div>

                <div className="lg-kpi-card lg-kpi-indigo">
                  <div className="lg-kpi-top">
                    <span className="lg-kpi-label">Open Leads</span>
                    <span className="lg-kpi-icon"><Target size={18} /></span>
                  </div>
                  <div className="lg-kpi-value">{openLeadsCount}</div>
                  <div className="lg-kpi-foot">
                    <span>Active in pipeline</span>
                    <span className="lg-kpi-chip">
                      {totalLeadsCount > 0 ? `${((openLeadsCount / totalLeadsCount) * 100).toFixed(0)}% active` : '0% active'}
                    </span>
                  </div>
                </div>

                <div className="lg-kpi-card lg-kpi-amber">
                  <div className="lg-kpi-top">
                    <span className="lg-kpi-label">Follow-ups Due</span>
                    <span className="lg-kpi-icon"><Clock size={18} /></span>
                  </div>
                  <div className="lg-kpi-value">{followUpsDueCount}</div>
                  <div className="lg-kpi-foot">
                    <span>Needs outreach</span>
                    <span className="lg-kpi-chip">{followUpsDueCount > 0 ? 'Action due' : 'All clear'}</span>
                  </div>
                </div>

                <div className="lg-kpi-card lg-kpi-emerald">
                  <div className="lg-kpi-top">
                    <span className="lg-kpi-label">Deals Won</span>
                    <span className="lg-kpi-icon"><Award size={18} /></span>
                  </div>
                  <div className="lg-kpi-value">{dealsWonCount}</div>
                  <div className="lg-kpi-foot">
                    <span>Closed successfully</span>
                    <span className="lg-kpi-chip">{winRate}% win rate</span>
                  </div>
                </div>

                <div className="lg-kpi-card lg-kpi-violet">
                  <div className="lg-kpi-top">
                    <span className="lg-kpi-label">Pipeline Value (USD)</span>
                    <span className="lg-kpi-icon"><TrendingUp size={18} /></span>
                  </div>
                  <div className="lg-kpi-value">
                    ${pipelineVal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="lg-kpi-foot">
                    <span>Estimated deal total</span>
                    <span className="lg-kpi-chip">USD</span>
                  </div>
                </div>

                <div className="lg-kpi-card lg-kpi-teal">
                  <div className="lg-kpi-top">
                    <span className="lg-kpi-label">Won Value (USD)</span>
                    <span className="lg-kpi-icon"><DollarSign size={18} /></span>
                  </div>
                  <div className="lg-kpi-value">
                    ${wonVal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="lg-kpi-foot">
                    <span>Realized revenue</span>
                    <span className="lg-kpi-chip">{valueRealized}% of total value</span>
                  </div>
                </div>
              </div>

              {/* Pipeline Quick Activity Snapshot */}
              <div className="lg-snapshot-strip">
                <div className="lg-snapshot-metrics">
                  <div className="lg-snapshot-item">
                    <div className="lg-snapshot-dot"><Activity size={16} /></div>
                    <div>
                      <div className="lg-snapshot-label">Activities Logged</div>
                      <div className="lg-snapshot-val">{activities.length}</div>
                    </div>
                  </div>
                  <div className="lg-snapshot-item">
                    <div className="lg-snapshot-dot"><CalendarClock size={16} /></div>
                    <div>
                      <div className="lg-snapshot-label">Daily Tracker Entries</div>
                      <div className="lg-snapshot-val">{trackers.length}</div>
                    </div>
                  </div>
                  <div className="lg-snapshot-item">
                    <div className="lg-snapshot-dot"><CheckCircle2 size={16} /></div>
                    <div>
                      <div className="lg-snapshot-label">Conversion Rate</div>
                      <div className="lg-snapshot-val">{winRate}%</div>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="btn btn-outline" style={{ height: 34 }} onClick={() => setTab('leads')}>
                    View Leads Register
                  </button>
                  <button type="button" className="btn btn-primary" style={{ height: 34 }} onClick={openNewLead}>
                    <Plus size={14} />
                    <span>Quick Add Lead</span>
                  </button>
                </div>
              </div>

              {/* Interactive Progress Breakdown Widgets */}
              <div className="lg-breakdown-grid">
                <div className="lg-widget-card">
                  <div className="lg-widget-header">
                    <div className="lg-widget-title-wrap">
                      <div className="lg-widget-icon"><BarChart3 size={16} /></div>
                      <div>
                        <h3 className="lg-widget-title">Leads by Status</h3>
                        <p className="lg-widget-sub">Click any stage to filter your Leads Register</p>
                      </div>
                    </div>
                    <span className="lg-widget-pill">{totalStatusCount} Total</span>
                  </div>

                  <div className="lg-widget-list">
                    {byStatus.length === 0 ? (
                      <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '20px 0', fontSize: 13 }}>
                        {loading ? 'Loading status breakdown...' : 'No status data yet.'}
                      </div>
                    ) : (
                      byStatus.map((row) => {
                        const count = Number(row.count || 0);
                        const pct = totalStatusCount > 0 ? Math.round((count / totalStatusCount) * 100) : 0;
                        const barWidth = count > 0 ? Math.max(4, Math.round((count / maxStatusCount) * 100)) : 0;
                        const color = getStatusColor(row.label);
                        return (
                          <div
                            key={row.label}
                            className="lg-bar-row is-clickable"
                            onClick={() => {
                              setStatusFilter(row.label);
                              setTab('leads');
                            }}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                setStatusFilter(row.label);
                                setTab('leads');
                              }
                            }}
                          >
                            <div className="lg-bar-meta">
                              <span className="lg-bar-label">
                                <span className="lg-bar-dot" style={{ backgroundColor: color }} />
                                {row.label}
                              </span>
                              <span className="lg-bar-numbers">
                                <span className="lg-bar-count">{count}</span>
                                <span className="lg-bar-pct">{pct}%</span>
                              </span>
                            </div>
                            <div className="lg-bar-track">
                              <div className="lg-bar-fill" style={{ width: `${barWidth}%`, backgroundColor: color }} />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="lg-widget-card">
                  <div className="lg-widget-header">
                    <div className="lg-widget-title-wrap">
                      <div className="lg-widget-icon" style={{ background: '#ede9fe', color: '#6d28d9' }}>
                        <Globe size={16} />
                      </div>
                      <div>
                        <h3 className="lg-widget-title">Leads by Source</h3>
                        <p className="lg-widget-sub">Channel distribution across your pipeline</p>
                      </div>
                    </div>
                    <span className="lg-widget-pill" style={{ background: '#f5f3ff', color: '#6d28d9', borderColor: '#ddd6fe' }}>
                      {bySource.length} Channels
                    </span>
                  </div>

                  <div className="lg-widget-list">
                    {bySource.length === 0 ? (
                      <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '20px 0', fontSize: 13 }}>
                        {loading ? 'Loading source breakdown...' : 'No source data yet.'}
                      </div>
                    ) : (
                      bySource.map((row, idx) => {
                        const count = Number(row.count || 0);
                        const pct = totalSourceCount > 0 ? Math.round((count / totalSourceCount) * 100) : 0;
                        const barWidth = count > 0 ? Math.max(4, Math.round((count / maxSourceCount) * 100)) : 0;
                        const color = SOURCE_COLORS[idx % SOURCE_COLORS.length];
                        return (
                          <div key={row.label} className="lg-bar-row">
                            <div className="lg-bar-meta">
                              <span className="lg-bar-label">
                                <span className="lg-bar-dot" style={{ backgroundColor: color }} />
                                {row.label}
                              </span>
                              <span className="lg-bar-numbers">
                                <span className="lg-bar-count">{count}</span>
                                <span className="lg-bar-pct">{pct}%</span>
                              </span>
                            </div>
                            <div className="lg-bar-track">
                              <div className="lg-bar-fill" style={{ width: `${barWidth}%`, backgroundColor: color }} />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* TAB 2: LEADS REGISTER (TABLE OR KANBAN PIPELINE BOARD) */}
        {tab === 'leads' && leadsView === 'board' && (() => {
          const stages = ['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Won'];
          return (
            <div className="lg-kanban-wrap">
              {stages.map((stage) => {
                const colLeads = leads.filter((l) => String(l.lead_status || '').toLowerCase() === stage.toLowerCase());
                const colSum = colLeads.reduce((acc, l) => acc + Number(l.estimated_deal_value || 0), 0);
                const stageColor = getStatusColor(stage);
                return (
                  <div key={stage} className="lg-kanban-col">
                    <div className="lg-kanban-col-head" style={{ borderBottomColor: stageColor }}>
                      <span className="lg-kanban-col-title">
                        <span className="lg-bar-dot" style={{ backgroundColor: stageColor }} />
                        {stage}
                      </span>
                      <span className="lg-kanban-col-count">{colLeads.length}</span>
                    </div>
                    <div className="lg-kanban-col-sum">
                      ${colSum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    {colLeads.length === 0 ? (
                      <div style={{ fontSize: 12, color: '#94a3b8', textAlign: 'center', padding: '18px 6px' }}>
                        No leads in {stage}
                      </div>
                    ) : (
                      colLeads.map((lead) => (
                        <div key={lead.id} className="lg-kanban-card">
                          <div className="lg-kanban-card-top">
                            <span className="code-pill">{lead.lead_code}</span>
                            <span className="lg-kanban-value">
                              ${Number(lead.estimated_deal_value || 0).toLocaleString('en-US')}
                            </span>
                          </div>
                          <div className="lg-kanban-company">{lead.company_name}</div>
                          <div className="lg-kanban-contact">
                            {lead.contact_name || lead.email || lead.mobile_whatsapp || 'No contact'}
                          </div>
                          <div className="lg-kanban-actions">
                            <button
                              type="button"
                              className="btn btn-outline"
                              style={{ height: 26, padding: '0 8px', fontSize: 11 }}
                              onClick={() => openNewActivity(lead.id)}
                            >
                              Follow-up
                            </button>
                            <div style={{ display: 'inline-flex', gap: 4 }}>
                              {stage !== 'Won' && (
                                <button
                                  type="button"
                                  className="btn btn-ghost"
                                  style={{ height: 26, padding: '0 6px', fontSize: 11, color: '#059669' }}
                                  title="Mark Won"
                                  onClick={() => handleQuickStatus(lead, 'Won')}
                                >
                                  <CheckCircle2 size={13} />
                                </button>
                              )}
                              <button
                                type="button"
                                className="btn btn-ghost"
                                style={{ height: 26, padding: '0 6px' }}
                                title="Edit Lead"
                                onClick={() => openEditLead(lead)}
                              >
                                <Edit2 size={12} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                );
              })}
            </div>
          );
        })()}

        {tab === 'leads' && leadsView === 'table' && (
          <div className="strategy-table-wrap">
            {loading ? (
              <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-muted)' }}>Loading leads...</div>
            ) : leads.length === 0 ? (
              <div style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}>
                No leads found. Click <strong>Add Lead</strong> to create your first lead.
              </div>
            ) : (
              <table className="strategy-table">
                <thead>
                  <tr>
                    <th>Lead ID</th>
                    <th>Company</th>
                    <th>Contact</th>
                    <th>Source / Type</th>
                    <th>Deal (USD)</th>
                    <th>Follow-up</th>
                    <th>Status</th>
                    {isAdmin && <th>Owner</th>}
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead) => {
                    const todayIso = new Date().toISOString().slice(0, 10);
                    const isClosed = ['Won', 'Lost'].includes(lead.lead_status);
                    const dueState = !isClosed && lead.next_follow_up_date
                      ? lead.next_follow_up_date < todayIso
                        ? 'overdue'
                        : lead.next_follow_up_date === todayIso
                          ? 'today'
                          : null
                      : null;
                    return (
                    <tr key={lead.id}>
                      <td><span className="code-pill">{lead.lead_code}</span></td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{lead.company_name}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {[lead.city, lead.state, lead.country].filter(Boolean).join(', ') || lead.industry || '—'}
                        </div>
                      </td>
                      <td>
                        <div>{lead.contact_name || '—'}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {lead.email || lead.mobile_whatsapp || '—'}
                        </div>
                      </td>
                      <td>
                        <div>{lead.source_type || '—'}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)' }}>{lead.lead_type || ''}</div>
                      </td>
                      <td style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
                        ${Number(lead.estimated_deal_value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'flex-start' }}>
                          <span>{lead.next_follow_up_date || '—'}</span>
                          {dueState === 'overdue' && <span className="lg-followup-badge lg-followup-overdue">Overdue</span>}
                          {dueState === 'today' && <span className="lg-followup-badge lg-followup-today">Due Today</span>}
                        </div>
                      </td>
                      <td>
                        <span className={`status-pill ${statusBadgeClass(lead.lead_status)}`}>
                          {lead.lead_status}
                        </span>
                      </td>
                      {isAdmin && <td>{lead.user?.name || '—'}</td>}
                      <td>
                        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-outline"
                            style={{ height: 28, padding: '0 8px', fontSize: 11.5 }}
                            onClick={() => openNewActivity(lead.id)}
                            title="Log Follow-up"
                          >
                            Follow-up
                          </button>
                          {lead.lead_status !== 'Won' && (
                            <button
                              type="button"
                              className="btn btn-ghost"
                              style={{ height: 28, padding: '0 8px', fontSize: 11.5, color: '#059669' }}
                              onClick={() => handleQuickStatus(lead, 'Won')}
                              title="Mark Deal Won"
                            >
                              <CheckCircle2 size={13} />
                              <span>Won</span>
                            </button>
                          )}
                          <button type="button" className="btn btn-ghost" style={{ height: 28, padding: '0 8px' }} onClick={() => openEditLead(lead)} title="Edit Lead" aria-label="Edit Lead">
                            <Edit2 size={13} />
                          </button>
                          <button type="button" className="btn btn-ghost" style={{ height: 28, padding: '0 8px', color: 'var(--danger)' }} onClick={() => handleDeleteLead(lead)} title="Delete Lead" aria-label="Delete Lead">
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
        )}

        {/* TAB 3: ACTIVITIES */}
        {tab === 'activities' && (
          <div className="strategy-table-wrap">
            {activities.length === 0 ? (
              <div style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}>
                No activities logged yet. Click <strong>Log Follow-up</strong> to record calls, emails, or meetings.
              </div>
            ) : (
              <table className="strategy-table">
                <thead>
                  <tr>
                    <th>Activity ID</th>
                    <th>Date</th>
                    <th>Lead</th>
                    <th>Type</th>
                    <th>Notes / Discussion</th>
                    <th>Outcome</th>
                    <th>Next Follow-up</th>
                    {isAdmin && <th>User</th>}
                  </tr>
                </thead>
                <tbody>
                  {activities.map((act) => (
                    <tr key={act.id}>
                      <td><span className="code-pill">{act.activity_code}</span></td>
                      <td>{act.activity_date}</td>
                      <td>
                        <span className="code-pill">{act.lead?.lead_code}</span>{' '}
                        <span style={{ fontWeight: 500 }}>{act.lead?.company_name}</span>
                      </td>
                      <td>{act.activity_type}</td>
                      <td>{act.notes || '—'}</td>
                      <td>
                        {act.outcome ? (
                          <span className={`status-pill ${statusBadgeClass(act.outcome)}`}>{act.outcome}</span>
                        ) : '—'}
                      </td>
                      <td>{act.next_follow_up_date || '—'}</td>
                      {isAdmin && <td>{act.user?.name || '—'}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* TAB 4: DAILY TRACKER */}
        {tab === 'tracker' && (
          <div className="strategy-table-wrap">
            {trackers.length === 0 ? (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
                <div style={{ width: 48, height: 48, borderRadius: 14, background: '#eff6ff', color: '#2563eb', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 10 }}>
                  <CalendarClock size={22} />
                </div>
                <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>No daily tracker entries yet</div>
                <div style={{ fontSize: 13, marginBottom: 14 }}>Log your daily calls, messages, follow-ups, and closed deals.</div>
                <button type="button" className="btn btn-primary" style={{ height: 34 }} onClick={openNewTracker}>
                  <Plus size={14} />
                  <span>Add Daily Entry</span>
                </button>
              </div>
            ) : (
              <table className="strategy-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Team Member</th>
                    <th>New Leads</th>
                    <th>Calls</th>
                    <th>Emails / Msg</th>
                    <th>Follow-ups</th>
                    <th>Meetings</th>
                    <th>Deals Won</th>
                    <th>Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {trackers.map((tr) => (
                    <tr key={tr.id}>
                      <td>{tr.track_date}</td>
                      <td style={{ fontWeight: 600 }}>{tr.team_member}</td>
                      <td>{tr.new_leads}</td>
                      <td>{tr.calls_made}</td>
                      <td>{tr.emails_messages}</td>
                      <td>{tr.follow_ups}</td>
                      <td>{tr.meetings}</td>
                      <td style={{ fontWeight: 600, color: 'var(--success)' }}>{tr.deals_won}</td>
                      <td>{tr.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* ADD / EDIT LEAD — PREMIUM 3-STEP WIZARD MODAL */}
      {leadModalOpen && (
        <div className="lg-wizard-backdrop">
          <div className="lg-wizard-card" role="dialog" aria-modal="true" aria-labelledby="lg-lead-modal-title">
            <div className="lg-wizard-header">
              <div className="lg-wizard-header-left">
                <div className="lg-wizard-header-icon">
                  {leadStep === 1 ? <Building2 size={20} /> : leadStep === 2 ? <UserCheck size={20} /> : <DollarSign size={20} />}
                </div>
                <div>
                  <h2 id="lg-lead-modal-title" className="lg-wizard-title">
                    {editingLead ? `Edit Lead (${editingLead.lead_code})` : 'Add New Lead'}
                  </h2>
                  <p className="lg-wizard-sub">
                    Step {leadStep} of 3 — {leadStep === 1 ? 'Company & location details' : leadStep === 2 ? 'Primary contact information' : 'Deal value, source & follow-up'}
                  </p>
                </div>
              </div>
              <button type="button" className="lg-wizard-close" onClick={() => setLeadModalOpen(false)} aria-label="Close modal">
                <X size={16} />
              </button>
            </div>

            {/* Interactive Stepper */}
            <div className="lg-stepper">
              {[
                { num: 1, title: 'Company', sub: 'Step 1' },
                { num: 2, title: 'Contact', sub: 'Step 2' },
                { num: 3, title: 'Deal & Schedule', sub: 'Step 3' },
              ].map((st) => {
                const isActive = leadStep === st.num;
                const isDone = leadStep > st.num;
                return (
                  <button
                    key={st.num}
                    type="button"
                    className={`lg-step-item ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
                    onClick={() => {
                      if (st.num > 1 && !(leadForm.company_name || '').trim()) {
                        setLeadStepError('Please enter Company Name before moving ahead.');
                        return;
                      }
                      setLeadStepError('');
                      setLeadStep(st.num);
                    }}
                  >
                    <span className="lg-step-circle">
                      {isDone ? <Check size={14} strokeWidth={2.8} /> : st.num}
                    </span>
                    <span className="lg-step-meta">
                      <span className="lg-step-num" style={{ display: 'block' }}>{st.sub}</span>
                      <span className="lg-step-label" style={{ display: 'block' }}>{st.title}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="lg-wizard-progress-track">
              <div className="lg-wizard-progress-fill" style={{ width: `${(leadStep / 3) * 100}%` }} />
            </div>

            <form
              onSubmit={(e) => {
                if (leadStep < 3) {
                  e.preventDefault();
                  handleLeadNext();
                  return;
                }
                handleSaveLead(e);
              }}
              style={{ display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1 }}
            >
              <div key={leadStep} className="lg-wizard-body">
                {leadStepError && <div className="lg-wizard-error">{leadStepError}</div>}

                {leadStep === 1 && (
                  <>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Company Name <span style={{ color: '#dc2626' }}>*</span></label>
                      <input
                        className="form-input"
                        placeholder="e.g. Acme Healthcare Tech"
                        value={leadForm.company_name || ''}
                        onChange={(e) => {
                          setLeadStepError('');
                          setLeadForm({ ...leadForm, company_name: e.target.value });
                        }}
                        autoFocus
                        required
                      />
                    </div>

                    <div className="lg-wizard-grid-2">
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">City</label>
                        <input
                          className="form-input"
                          placeholder="e.g. Mumbai / Austin"
                          value={leadForm.city || ''}
                          onChange={(e) => setLeadForm({ ...leadForm, city: e.target.value })}
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Lead Type</label>
                        <select className="form-select" value={leadForm.lead_type || ''} onChange={(e) => setLeadForm({ ...leadForm, lead_type: e.target.value })}>
                          <option value="">Select lead type (optional)</option>
                          {(lists.lead_types || []).map((lt) => (
                            <option key={lt} value={lt}>{lt}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </>
                )}

                {leadStep === 2 && (
                  <>
                    <div className="lg-wizard-preview">
                      <span><strong>Company:</strong> {leadForm.company_name || '—'}</span>
                      <span>{[leadForm.city, leadForm.state, leadForm.country].filter(Boolean).join(', ') || leadForm.industry || 'No location yet'}</span>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Contact Name</label>
                      <input
                        className="form-input"
                        placeholder="e.g. John Carter"
                        value={leadForm.contact_name || ''}
                        onChange={(e) => setLeadForm({ ...leadForm, contact_name: e.target.value })}
                        autoFocus
                      />
                    </div>

                    <div className="lg-wizard-grid-2">
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Email Address</label>
                        <input
                          type="email"
                          className="form-input"
                          placeholder="e.g. john@acme.com"
                          value={leadForm.email || ''}
                          onChange={(e) => setLeadForm({ ...leadForm, email: e.target.value })}
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Mobile / WhatsApp</label>
                        <input
                          className="form-input"
                          placeholder="e.g. +1 555 234 5678"
                          value={leadForm.mobile_whatsapp || ''}
                          onChange={(e) => setLeadForm({ ...leadForm, mobile_whatsapp: e.target.value })}
                        />
                      </div>
                    </div>
                  </>
                )}

                {leadStep === 3 && (
                  <>
                    <div className="lg-wizard-preview">
                      <span><strong>Company:</strong> {leadForm.company_name || '—'}</span>
                      <span><strong>Contact:</strong> {leadForm.contact_name || leadForm.email || leadForm.mobile_whatsapp || 'Not added'}</span>
                    </div>

                    <div className="lg-wizard-grid-2">
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Source Type</label>
                        <select className="form-select" value={leadForm.source_type || ''} onChange={(e) => setLeadForm({ ...leadForm, source_type: e.target.value })}>
                          <option value="" disabled>Select lead source</option>
                          {(lists.source_types || []).map((src) => (
                            <option key={src} value={src}>{src}</option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Lead Status <span style={{ color: '#dc2626' }}>*</span></label>
                        <select className="form-select" value={leadForm.lead_status || ''} onChange={(e) => setLeadForm({ ...leadForm, lead_status: e.target.value })} required>
                          <option value="" disabled>Select lead status</option>
                          {(lists.lead_statuses || []).map((st) => (
                            <option key={st} value={st}>{st}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="lg-wizard-grid-2">
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Estimated Deal Value (USD)</label>
                        <input
                          type="number"
                          step="0.01"
                          className="form-input"
                          placeholder="e.g. 2500"
                          value={leadForm.estimated_deal_value ?? ''}
                          onChange={(e) => setLeadForm({ ...leadForm, estimated_deal_value: e.target.value })}
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Next Follow-up Date</label>
                        <input
                          type="date"
                          className="form-input"
                          placeholder="Select follow-up date"
                          value={leadForm.next_follow_up_date || ''}
                          onChange={(e) => setLeadForm({ ...leadForm, next_follow_up_date: e.target.value })}
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="lg-wizard-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setLeadModalOpen(false)}>
                  Cancel
                </button>
                <div className="lg-wizard-footer-right">
                  {leadStep > 1 && (
                    <button type="button" className="btn btn-outline" onClick={handleLeadBack}>
                      <ArrowLeft size={14} />
                      <span>Back</span>
                    </button>
                  )}
                  {leadStep < 3 ? (
                    <button
                      key="lead-wizard-next"
                      type="button"
                      className="btn btn-primary"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleLeadNext();
                      }}
                    >
                      <span>Next Step</span>
                      <ArrowRight size={14} />
                    </button>
                  ) : (
                    <button
                      key="lead-wizard-save"
                      type="button"
                      className="btn btn-primary"
                      disabled={saving}
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleSaveLead(e);
                      }}
                    >
                      <Check size={14} />
                      <span>{saving ? 'Saving...' : (editingLead ? 'Update Lead' : 'Save Lead')}</span>
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LOG ACTIVITY / FOLLOW-UP MODAL */}
      {activityModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Log Follow-up / Activity</h2>
              <button type="button" className="header-icon-btn" onClick={() => setActivityModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveActivity} style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Select Lead</label>
                  <select className="form-select" value={activityForm.lead_id || ''} onChange={(e) => setActivityForm({ ...activityForm, lead_id: e.target.value })} required>
                    <option value="" disabled>Select lead to log activity</option>
                    {leads.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.lead_code} — {l.company_name}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Activity Type</label>
                    <select className="form-select" value={activityForm.activity_type || ''} onChange={(e) => setActivityForm({ ...activityForm, activity_type: e.target.value })} required>
                      <option value="" disabled>Select activity type</option>
                      {(lists.activity_types || []).map((at) => (
                        <option key={at} value={at}>{at}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Outcome</label>
                    <select className="form-select" value={activityForm.outcome || ''} onChange={(e) => setActivityForm({ ...activityForm, outcome: e.target.value })}>
                      <option value="" disabled>Select outcome</option>
                      {(lists.outcomes || []).map((oc) => (
                        <option key={oc} value={oc}>{oc}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Activity Date</label>
                    <input type="date" className="form-input" placeholder="Select date" value={activityForm.activity_date || ''} onChange={(e) => setActivityForm({ ...activityForm, activity_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Next Follow-up Date</label>
                    <input type="date" className="form-input" placeholder="Select next follow-up" value={activityForm.next_follow_up_date || ''} onChange={(e) => setActivityForm({ ...activityForm, next_follow_up_date: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes / Discussion</label>
                  <textarea
                    className="form-input"
                    style={{ height: 84, paddingTop: 10 }}
                    placeholder="Write call notes, email summary, or next steps..."
                    value={activityForm.notes || ''}
                    onChange={(e) => setActivityForm({ ...activityForm, notes: e.target.value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setActivityModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Activity'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DAILY TRACKER MODAL */}
      {trackerModalOpen && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <div className="modal-header">
              <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Add Daily Tracker Entry</h2>
              <button type="button" className="header-icon-btn" onClick={() => setTrackerModalOpen(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSaveTracker} style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <div className="modal-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Date</label>
                    <input type="date" className="form-input" placeholder="Select date" value={trackerForm.track_date || ''} onChange={(e) => setTrackerForm({ ...trackerForm, track_date: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Team Member</label>
                    <input className="form-input" placeholder="e.g. Abhay" value={trackerForm.team_member || ''} onChange={(e) => setTrackerForm({ ...trackerForm, team_member: e.target.value })} required />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">New Leads</label>
                    <input type="number" className="form-input" placeholder="e.g. 10" value={trackerForm.new_leads} onChange={(e) => setTrackerForm({ ...trackerForm, new_leads: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Calls Made</label>
                    <input type="number" className="form-input" placeholder="e.g. 15" value={trackerForm.calls_made} onChange={(e) => setTrackerForm({ ...trackerForm, calls_made: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Emails / Messages</label>
                    <input type="number" className="form-input" placeholder="e.g. 25" value={trackerForm.emails_messages} onChange={(e) => setTrackerForm({ ...trackerForm, emails_messages: e.target.value })} />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label">Follow-ups</label>
                    <input type="number" className="form-input" placeholder="e.g. 8" value={trackerForm.follow_ups} onChange={(e) => setTrackerForm({ ...trackerForm, follow_ups: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Meetings</label>
                    <input type="number" className="form-input" placeholder="e.g. 2" value={trackerForm.meetings} onChange={(e) => setTrackerForm({ ...trackerForm, meetings: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Deals Won</label>
                    <input type="number" className="form-input" placeholder="e.g. 1" value={trackerForm.deals_won} onChange={(e) => setTrackerForm({ ...trackerForm, deals_won: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <input className="form-input" placeholder="Optional daily summary notes" value={trackerForm.notes || ''} onChange={(e) => setTrackerForm({ ...trackerForm, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setTrackerModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Entry'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
