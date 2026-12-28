import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Users,
  Search,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  MessageSquare,
} from 'lucide-react';
import { getAdminWhatsAppGroups } from '../../api/adminContentService';
import { formatDateTime } from '../../utils/timezone';

function AdminAssociateGroupsPage() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchAssociateGroups = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getAdminWhatsAppGroups({
        status: 'verified',
        user_type: 'Associate',
      });
      const rawGroups = Array.isArray(res?.groups) ? res.groups : [];
      // Live client-side safety guard: only approved/verified groups whose user_type is Associate
      const verifiedAssociateGroups = rawGroups.filter((g) => {
        const status = String(g.status || '').toLowerCase().trim();
        const isApproved = status === 'verified' || status === 'active' || status === 'approved';
        const userType = String(g.user?.user_type || 'Associate').toLowerCase().trim();
        return isApproved && userType === 'associate';
      });
      setGroups(verifiedAssociateGroups);
    } catch (err) {
      setError(
        err?.response?.data?.message || 'Unable to load Associate Groups. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAssociateGroups();
  }, [fetchAssociateGroups]);

  const filteredGroups = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter((g) => {
      return (
        (g.group_name || '').toLowerCase().includes(q) ||
        (g.user?.name || '').toLowerCase().includes(q) ||
        (g.user?.user_code || '').toLowerCase().includes(q) ||
        (g.user?.email || '').toLowerCase().includes(q) ||
        (g.user?.phone || '').toLowerCase().includes(q)
      );
    });
  }, [groups, searchTerm]);

  const totalMembers = useMemo(
    () => filteredGroups.reduce((sum, g) => sum + (Number(g.member_count) || 0), 0),
    [filteredGroups]
  );

  return (
    <div className="admin-page-container pro-users-container" style={{ backgroundColor: '#f8fafc', minHeight: '100vh' }}>
      {/* Hero Banner */}
      <div
        className="pro-users-banner"
        style={{
          background: 'linear-gradient(135deg, #064e3b 0%, #047857 50%, #0d9488 100%)',
          marginBottom: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.25rem' }}>
          <div style={{ flex: '1 1 320px', minWidth: 0 }}>
            <span
              style={{
                background: 'rgba(255,255,255,0.16)',
                padding: '0.28rem 0.8rem',
                borderRadius: '20px',
                fontSize: '0.74rem',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: '#d1fae5',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                marginBottom: '0.75rem',
              }}
            >
              <ShieldCheck size={13} />
              <span>Approved WhatsApp Groups • Associate Only</span>
            </span>
            <h1 style={{ fontWeight: '800', margin: '0 0 0.45rem 0', color: '#fff' }}>
              Associate Groups
            </h1>
            <p style={{ color: '#d1fae5', margin: 0, maxWidth: '640px', fontSize: '0.92rem' }}>
              Live directory of approved WhatsApp groups belonging strictly to members whose current account type is Associate.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap', flexShrink: 0 }}>
            <div
              style={{
                background: 'rgba(255,255,255,0.12)',
                backdropFilter: 'blur(10px)',
                padding: '0.75rem 1.2rem',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.18)',
                textAlign: 'right',
              }}
            >
              <div style={{ fontSize: '0.72rem', color: '#d1fae5', fontWeight: '600', textTransform: 'uppercase' }}>
                Approved Groups
              </div>
              <div style={{ fontSize: '1.35rem', fontWeight: '800', color: '#ffffff' }}>
                {groups.length}
              </div>
            </div>

            <button
              type="button"
              onClick={fetchAssociateGroups}
              disabled={loading}
              style={{
                padding: '0.75rem 1.15rem',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.28)',
                background: 'rgba(255,255,255,0.14)',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.85rem',
                cursor: loading ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
              }}
            >
              <RefreshCw size={15} />
              <span>Refresh</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '1rem',
          marginBottom: '1.25rem',
        }}
      >
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '1.1rem 1.35rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              Associate Approved Groups
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#047857', marginTop: '0.2rem' }}>
              {filteredGroups.length}
            </div>
          </div>
          <MessageSquare size={26} color="#10b981" />
        </div>

        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '1.1rem 1.35rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              Total Group Members
            </div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0f172a', marginTop: '0.2rem' }}>
              {totalMembers.toLocaleString('en-IN')}
            </div>
          </div>
          <Users size={26} color="#2563eb" />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="pro-users-filter-bar" style={{ marginBottom: '1.25rem' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '220px', maxWidth: '460px' }}>
          <Search size={16} color="#64748b" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search group name, member name, ID, email or phone..."
            style={{
              width: '100%',
              padding: '0.6rem 0.9rem 0.6rem 2.35rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              fontSize: '0.875rem',
              outline: 'none',
              boxSizing: 'border-box',
            }}
          />
        </div>
        <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#64748b' }}>
          Showing {filteredGroups.length} of {groups.length} Associate Groups
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div
          style={{
            background: '#fef2f2',
            border: '1px solid #fecaca',
            borderRadius: '10px',
            padding: '0.9rem 1.15rem',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            color: '#b91c1c',
            fontWeight: 600,
            fontSize: '0.88rem',
          }}
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Groups Table */}
      <div className="pro-users-table-card">
        <div className="pro-users-table-scroll table-responsive-inner" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem', minWidth: '880px' }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#475569', fontSize: '0.76rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'center', width: '60px' }}>S.No</th>
                <th style={{ padding: '0.85rem 1rem' }}>Group Name</th>
                <th style={{ padding: '0.85rem 1rem' }}>Associate Member</th>
                <th style={{ padding: '0.85rem 1rem' }}>Contact Details</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>User Type</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'right' }}>Members</th>
                <th style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>Group Status</th>
                <th style={{ padding: '0.85rem 1rem' }}>Verified / Updated</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} style={{ padding: '3.5rem 1rem', textAlign: 'center', color: '#64748b' }}>
                    <Loader2 size={24} className="spin" style={{ margin: '0 auto 0.5rem auto', display: 'block' }} />
                    Loading Associate Groups...
                  </td>
                </tr>
              ) : filteredGroups.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '3.5rem 1rem', textAlign: 'center', color: '#64748b' }}>
                    <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0f172a', marginBottom: '0.35rem' }}>
                      No Approved Associate Groups Found
                    </div>
                    <div style={{ fontSize: '0.84rem' }}>
                      Only approved WhatsApp groups owned by Associate users appear here.
                    </div>
                  </td>
                </tr>
              ) : (
                filteredGroups.map((group, idx) => (
                  <tr key={group.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'center', fontWeight: 700, color: '#64748b' }}>
                      {idx + 1}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', fontWeight: 800, color: '#0f172a' }}>
                      {group.group_name}
                    </td>
                    <td style={{ padding: '0.85rem 1rem' }}>
                      <div style={{ fontWeight: 700, color: '#0f172a' }}>
                        {group.user?.name || 'Member'}
                      </div>
                      <code style={{ fontSize: '0.75rem', color: '#4338ca', background: '#eef2ff', padding: '0.12rem 0.45rem', borderRadius: '4px', fontWeight: 700 }}>
                        {group.user?.user_code || `USR-${group.user_id}`}
                      </code>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', color: '#334155' }}>
                      {group.user?.email && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                          <Mail size={13} color="#64748b" />
                          <span>{group.user.email}</span>
                        </div>
                      )}
                      {group.user?.phone && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: '#64748b', marginTop: '0.15rem' }}>
                          <Phone size={12} />
                          <span>{group.user.phone}</span>
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                      <span
                        style={{
                          background: '#eff6ff',
                          color: '#1d4ed8',
                          border: '1px solid #bfdbfe',
                          padding: '0.2rem 0.6rem',
                          borderRadius: '9999px',
                          fontWeight: 700,
                          fontSize: '0.75rem',
                        }}
                      >
                        Associate
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'right', fontWeight: 800, color: '#0f172a' }}>
                      {Number(group.member_count || 0).toLocaleString('en-IN')}
                    </td>
                    <td style={{ padding: '0.85rem 1rem', textAlign: 'center' }}>
                      <span
                        style={{
                          background: '#dcfce7',
                          color: '#15803d',
                          border: '1px solid #bbf7d0',
                          padding: '0.2rem 0.6rem',
                          borderRadius: '9999px',
                          fontWeight: 700,
                          fontSize: '0.75rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.3rem',
                        }}
                      >
                        <CheckCircle2 size={12} />
                        <span>Approved</span>
                      </span>
                    </td>
                    <td style={{ padding: '0.85rem 1rem', color: '#64748b', whiteSpace: 'nowrap' }}>
                      {group.verified_at || group.updated_at ? formatDateTime(group.verified_at || group.updated_at) : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminAssociateGroupsPage;

