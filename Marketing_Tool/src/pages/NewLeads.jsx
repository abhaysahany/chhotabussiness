import { useCallback, useEffect, useState } from 'react';
import {
  ChevronRight,
  Eye,
  Home,
  Inbox,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import './StrategyManagement.css';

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
        <span>Lead Generation</span>
        <ChevronRight size={12} />
        <span className="breadcrumb-current">New Leads</span>
      </div>

      <div className="page-header">
        <div className="page-header-left">
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 8,
              backgroundColor: 'var(--primary-soft)',
              border: '1px solid #c7d2fe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--primary)',
            }}
          >
            <Inbox size={18} />
          </div>
          <div>
            <h1 className="page-title">New Leads ({leads.length})</h1>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'var(--text-muted)' }}>
              {isAdmin
                ? 'All inbound leads received from external websites (matched by User ID).'
                : 'Inbound leads assigned to your User ID from connected websites.'}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={loadLeads}>
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && <div className="alert-error" style={{ marginBottom: 14 }}>{error}</div>}

      <div className="surface-card">
        <div style={{ display: 'flex', gap: 10, padding: '14px 18px', borderBottom: '1px solid var(--border-color)', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 12, color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-input"
              placeholder="Search name, mobile, email, city, requirement..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 32, width: 280, height: 38 }}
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
                          className="btn btn-ghost"
                          style={{ height: 28, padding: '0 8px' }}
                          title="View Details"
                          onClick={() => setSelectedLead(lead)}
                        >
                          <Eye size={14} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          title="Delete Lead"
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
              <button type="button" className="btn btn-primary" onClick={() => setSelectedLead(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
