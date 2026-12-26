import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRightCircle,
  CheckCircle2,
  ChevronRight,
  Eye,
  Home,
  Inbox,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import './StrategyManagement.css';
import './LeadGenerationPremium.css';

const STATUS_OPTIONS = ['New', 'Contacted', 'Qualified', 'Converted', 'Closed'];

function statusBadgeClass(val) {
  const s = String(val || '').toLowerCase();
  if (s === 'converted' || s === 'qualified') return 'status-completed';
  if (s === 'closed') return 'status-blocked';
  if (s === 'contacted') return 'status-medium';
  return 'status-planned';
}

export default function NewLeads() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [leads, setLeads] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [selectedLead, setSelectedLead] = useState(null);
  const [movingId, setMovingId] = useState(null);
  const [toast, setToast] = useState('');

  const handleMoveToPipeline = async (lead) => {
    setMovingId(lead.id);
    setError('');
    try {
      await apiRequest('/leads', {
        method: 'POST',
        body: JSON.stringify({
          company_name: lead.name || 'Inbound Lead',
          contact_name: lead.name || '',
          mobile_whatsapp: lead.mobile || '',
          email: lead.email || '',
          city: lead.city || '',
          state: lead.state || '',
          country: lead.country || '',
          source_type: 'Inbound Lead',
          lead_status: 'New',
          estimated_deal_value: 0,
        }),
      });
      await apiRequest(`/new-leads/${lead.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'Qualified' }),
      });
      setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, status: 'Qualified' } : l)));
      setSelectedLead(null);
      setToast(`${lead.name} moved to Leads Pipeline! Check Leads Register.`);
      setTimeout(() => setToast(''), 4500);
    } catch (err) {
      setError(err.message || 'Could not move lead to pipeline.');
    } finally {
      setMovingId(null);
    }
  };

  const loadLeads = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (isAdmin && userFilter) params.set('user_id', userFilter);

      const res = await apiRequest(`/new-leads${params.toString() ? `?${params.toString()}` : ''}`);
      setLeads(res.leads || []);
      if (res.users) setUsers(res.users);
    } catch (err) {
      setError(err.message || 'Failed to load new leads.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, userFilter, isAdmin]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const handleStatusChange = async (lead, nextStatus) => {
    try {
      await apiRequest(`/new-leads/${lead.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setLeads((prev) => prev.map((l) => (l.id === lead.id ? { ...l, status: nextStatus } : l)));
    } catch (err) {
      setError(err.message || 'Could not update status.');
    }
  };

  const handleDelete = async (lead) => {
    if (!window.confirm(`Delete lead from ${lead.name}?`)) return;
    try {
      await apiRequest(`/new-leads/${lead.id}`, { method: 'DELETE' });
      setLeads((prev) => prev.filter((l) => l.id !== lead.id));
    } catch (err) {
      setError(err.message || 'Failed to delete lead.');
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
        <span>Lead Generation</span>
        <ChevronRight size={12} />
        <span className="breadcrumb-current">Leads Details</span>
      </div>

      <div className="lg-hero-card">
        <div className="lg-hero-left">
          <div className="lg-hero-icon" style={{ background: 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)' }}>
            <Inbox size={22} />
          </div>
          <div>
            <span className="lg-hero-badge">
              <Sparkles size={11} />
              Inbound Website Leads
            </span>
            <h1 className="lg-hero-title">Leads Details ({leads.length})</h1>
            <p className="lg-hero-sub">
              {isAdmin
                ? 'All inbound leads received from external websites (matched by User ID).'
                : 'Inbound leads assigned to your User ID from connected websites.'}
            </p>
          </div>
        </div>

        <div className="lg-hero-actions">
          <button type="button" className="btn btn-outline" onClick={() => navigate('/lead-generation/dashboard')}>
            Back to Dashboard
          </button>
          <button type="button" className="btn btn-primary" onClick={loadLeads}>
            <RefreshCw size={14} className={loading ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && <div className="alert-error" style={{ marginBottom: 14 }}>{error}</div>}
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
            justifyContent: 'space-between',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} />
            {toast}
          </span>
          <button
            type="button"
            className="btn btn-outline"
            style={{ height: 28, padding: '0 10px', fontSize: 12 }}
            onClick={() => navigate('/lead-generation/leads')}
          >
            Open Leads Register →
          </button>
        </div>
      )}

      <div className="lg-tabs-shell">
        <div style={{ display: 'flex', gap: 10, padding: '14px 18px', borderBottom: '1px solid #e6ecf5', background: '#f8fafd', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 12, color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-input"
              placeholder="Search name, mobile, email, city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 32, width: 310, height: 38 }}
            />
          </div>

          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{ width: 170, height: 38 }}
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>

          {isAdmin && (
            <select
              className="form-select"
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              style={{ width: 210, height: 38 }}
            >
              <option value="">All Users</option>
              {users.map((u) => (
                <option key={u.id} value={u.main_panel_user_id || u.id}>
                  {u.name} ({u.main_panel_user_id || `#${u.id}`})
                </option>
              ))}
            </select>
          )}

          {(statusFilter || userFilter || search) && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setUserFilter('');
              }}
            >
              Clear Filters
            </button>
          )}
        </div>

        <div className="strategy-table-wrap">
          {loading ? (
            <div style={{ padding: 36, textAlign: 'center', color: 'var(--text-muted)' }}>
              Loading new leads...
            </div>
          ) : leads.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
              No inbound leads found yet.
            </div>
          ) : (
            <table className="strategy-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>User ID</th>
                  <th>Name</th>
                  <th>Mobile</th>
                  <th>Email</th>
                  <th>City</th>
                  <th>State</th>
                  <th>Country</th>
                  <th>Requirement</th>
                  <th>Status</th>
                  <th>Received</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead, idx) => (
                  <tr key={lead.id}>
                    <td style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{idx + 1}</td>
                    <td>
                      <span className="code-pill">{lead.external_user_id || '—'}</span>
                      {lead.matched_user && (
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
                          {lead.matched_user.name}
                        </div>
                      )}
                    </td>
                    <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{lead.name}</td>
                    <td style={{ fontWeight: 500, whiteSpace: 'nowrap' }}>{lead.mobile}</td>
                    <td>{lead.email || '—'}</td>
                    <td>{lead.city || '—'}</td>
                    <td>{lead.state || '—'}</td>
                    <td>{lead.country || '—'}</td>
                    <td style={{ maxWidth: 240 }}>
                      <div
                        title={lead.requirement || ''}
                        style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                      >
                        {lead.requirement || '—'}
                      </div>
                    </td>
                    <td>
                      <select
                        className={`status-pill ${statusBadgeClass(lead.status)}`}
                        value={lead.status}
                        onChange={(e) => handleStatusChange(lead, e.target.value)}
                        style={{ border: 'none', cursor: 'pointer', fontSize: 11.5, padding: '4px 10px' }}
                      >
                        <option value="" disabled>Select status</option>
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                    <td style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {lead.created_at ? new Date(lead.created_at).toLocaleDateString() : '—'}
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ height: 28, padding: '0 10px', fontSize: 11.5 }}
                          title="Move to Sales Pipeline (Leads Register)"
                          disabled={movingId === lead.id}
                          onClick={() => handleMoveToPipeline(lead)}
                        >
                          <ArrowRightCircle size={13} />
                          <span>{movingId === lead.id ? 'Moving...' : 'To Pipeline'}</span>
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ height: 28, padding: '0 8px' }}
                          title="View Details"
                          aria-label="View Details"
                          onClick={() => setSelectedLead(lead)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          title="Delete Lead"
                          aria-label="Delete Lead"
                          style={{ height: 28, padding: '0 8px', color: 'var(--danger, #dc2626)' }}
                          onClick={() => handleDelete(lead)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {selectedLead && (
        <div className="modal-backdrop" onClick={() => setSelectedLead(null)}>
          <div className="modal-card" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 style={{ margin: 0, fontSize: 16 }}>Lead Details — {selectedLead.name}</h3>
              <button type="button" className="icon-btn" onClick={() => setSelectedLead(null)}>
                <X size={16} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'grid', gap: 10, fontSize: 13 }}>
              <div><strong>User ID:</strong> {selectedLead.external_user_id} {selectedLead.matched_user ? `(${selectedLead.matched_user.name})` : ''}</div>
              <div><strong>Mobile:</strong> {selectedLead.mobile}</div>
              <div><strong>Email:</strong> {selectedLead.email || '—'}</div>
              <div><strong>Location:</strong> {[selectedLead.city, selectedLead.state, selectedLead.country].filter(Boolean).join(', ') || '—'}</div>
              <div><strong>Status:</strong> {selectedLead.status}</div>
              <div>
                <strong>Requirement:</strong>
                <div style={{ marginTop: 6, padding: 10, borderRadius: 8, background: '#f8fafc', border: '1px solid var(--border-color)', whiteSpace: 'pre-wrap' }}>
                  {selectedLead.requirement || 'No requirement text provided.'}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-outline" onClick={() => setSelectedLead(null)}>Close</button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={movingId === selectedLead.id}
                onClick={() => handleMoveToPipeline(selectedLead)}
              >
                <ArrowRightCircle size={14} />
                <span>{movingId === selectedLead.id ? 'Moving...' : 'Move to Pipeline'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
