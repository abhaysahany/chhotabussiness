import { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  ChevronRight,
  DollarSign,
  Filter,
  Home,
  Image as ImageIcon,
  Layers,
  Link2,
  MessageCircle,
  ShieldCheck,
  Target,
  Users,
  Wand2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';
import './StrategyManagement.css';
import './Dashboard.css';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const [metrics, setMetrics] = useState(null);
  const [followUps, setFollowUps] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/dashboard/overview')
      .then((res) => {
        setMetrics(res.metrics || {});
        setFollowUps(res.follow_ups_due || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const totalLeads = Number(metrics?.total_leads ?? 0);
  const dealsWon = Number(metrics?.deals_won ?? 0);
  const winRate = totalLeads > 0 ? Math.min(100, Math.round((dealsWon / totalLeads) * 100)) : 0;
  const pipelineVal = Number(metrics?.pipeline_value || 0);
  const wonVal = Number(metrics?.won_value || 0);
  const revenuePct = pipelineVal + wonVal > 0 ? Math.min(100, Math.round((wonVal / (pipelineVal + wonVal)) * 100)) : 0;

  const kpiCards = [
    {
      label: 'Total Contacts',
      val: metrics?.total_contacts ?? 0,
      sub: 'Ready for WhatsApp outreach',
      pct: (metrics?.total_contacts ?? 0) > 0 ? 100 : 8,
      color: '#2563eb',
      iconBg: '#eff6ff',
      border: '#bfdbfe',
      glow: 'rgba(37, 99, 235, 0.16)',
      path: '/contacts',
      Icon: Users,
    },
    {
      label: 'Leads & Pipeline',
      val: totalLeads,
      sub: `${metrics?.open_leads ?? 0} Open · ${dealsWon} Won`,
      pct: totalLeads > 0 ? winRate : 8,
      color: '#059669',
      iconBg: '#ecfdf5',
      border: '#a7f3d0',
      glow: 'rgba(16, 185, 129, 0.18)',
      path: '/lead-generation/submit',
      Icon: Filter,
    },
    {
      label: 'Pipeline Value (USD)',
      val: `$${pipelineVal.toLocaleString('en-US')}`,
      sub: `Won: $${wonVal.toLocaleString('en-US')}`,
      pct: revenuePct,
      color: '#d97706',
      iconBg: '#fffbeb',
      border: '#fde68a',
      glow: 'rgba(245, 158, 11, 0.18)',
      path: '/lead-generation/dashboard',
      Icon: DollarSign,
    },
    {
      label: 'Active Strategies',
      val: metrics?.active_strategies ?? 0,
      sub: `${metrics?.active_campaigns ?? 0} Active Campaigns`,
      pct: (metrics?.active_strategies ?? 0) > 0 ? 100 : 8,
      color: '#7c3aed',
      iconBg: '#f5f3ff',
      border: '#ddd6fe',
      glow: 'rgba(124, 58, 237, 0.16)',
      path: '/strategy/strategies',
      Icon: Target,
    },
    {
      label: 'Saved Creatives',
      val: metrics?.saved_templates ?? 0,
      sub: `${metrics?.saved_texts ?? 0} Saved Texts`,
      pct: (metrics?.saved_templates ?? 0) > 0 ? 100 : 8,
      color: '#0284c7',
      iconBg: '#f0f9ff',
      border: '#bae6fd',
      glow: 'rgba(2, 132, 199, 0.16)',
      path: '/marketing-tools/content-hub',
      Icon: ImageIcon,
    },
  ];

  const quickActions = [
    {
      title: 'Open Content Hub',
      desc: 'Create, upload, track approval & share templates',
      path: '/marketing-tools/content-hub',
      color: '#2563eb',
      bg: '#eff6ff',
      border: '#bfdbfe',
      icon: Layers,
    },
    {
      title: 'WhatsApp Broadcast',
      desc: 'Pick approved content & send to saved contacts',
      path: '/campaigns/whatsapp',
      color: '#059669',
      bg: '#ecfdf5',
      border: '#a7f3d0',
      icon: MessageCircle,
    },
    {
      title: 'Design Poster in Studio',
      desc: 'Open image editor with drag-and-drop library',
      path: '/marketing-tools/generate-image?editor=1',
      color: '#7c3aed',
      bg: '#f5f3ff',
      border: '#ddd6fe',
      icon: Wand2,
    },
    {
      title: 'UTM & QR Campaign Link',
      desc: 'Generate trackable links & QR codes for ads',
      path: '/digital-marketing/utm-qr',
      color: '#d97706',
      bg: '#fffbeb',
      border: '#fde68a',
      icon: Link2,
    },
  ];

  return (
    <AppLayout>
      <div className="md-root">
        <div className="breadcrumb-trail" style={{ marginBottom: 0 }}>
          <span className="breadcrumb-link">
            <Home size={12} />
            <span>Home</span>
          </span>
          <ChevronRight size={12} />
          <span className="breadcrumb-current">Dashboard</span>
        </div>

        {/* Executive Hero Welcome Banner */}
        <div className="md-hero">
          <div className="md-hero-left">
            <div className="md-avatar">{(user?.name || 'U')[0].toUpperCase()}</div>
            <div>
              <span className="md-role-badge">
                <ShieldCheck size={11} />
                {isAdmin ? 'Root Admin Workspace' : 'Marketing Workspace'}
              </span>
              <h1 className="md-hero-title">
                Hey {user?.name || 'Marketer'}, welcome to your Marketing Hub
              </h1>
              <p className="md-hero-sub">
                {isAdmin
                  ? 'Live analytics across contacts, leads, strategies, and approved content.'
                  : 'Track your contacts, lead submissions, strategies, and approved creatives.'}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-outline" onClick={() => navigate('/contacts')}>
              <Users size={15} />
              <span>Manage Contacts</span>
            </button>
            <button type="button" className="btn btn-primary" onClick={() => navigate('/marketing-tools/content-hub')}>
              <Layers size={15} />
              <span>Open Content Hub</span>
            </button>
          </div>
        </div>

        {/* 5 Premium Live KPI Widgets */}
        <div className="md-kpi-grid">
          {loading
            ? [1, 2, 3, 4, 5].map((n) => <div key={n} className="md-skeleton" />)
            : kpiCards.map((k) => {
                const Icon = k.Icon;
                return (
                  <div
                    key={k.label}
                    className="md-kpi-card"
                    style={{
                      '--md-color': k.color,
                      '--md-icon-bg': k.iconBg,
                      '--md-border': k.border,
                      '--md-glow': k.glow,
                    }}
                    onClick={() => navigate(k.path)}
                  >
                    <div className="md-kpi-top">
                      <div style={{ minWidth: 0 }}>
                        <div className="md-kpi-label">{k.label}</div>
                        <div className="md-kpi-val">{k.val}</div>
                      </div>
                      <div className="md-kpi-icon">
                        <Icon size={18} />
                      </div>
                    </div>
                    <div className="md-kpi-sub">{k.sub}</div>
                    <div className="md-kpi-track">
                      <div className="md-kpi-fill" style={{ width: `${k.pct}%` }} />
                    </div>
                  </div>
                );
              })}
        </div>

        {/* Bottom 2-Column Section */}
        <div className="md-two-col">
          <div className="md-panel">
            <div className="md-panel-head">
              <span className="md-panel-title">
                <CalendarClock size={16} color="#d97706" />
                <span>Follow-ups Due Today &amp; Overdue</span>
              </span>
              <button
                type="button"
                className="btn btn-outline"
                style={{ height: 29, padding: '0 11px', fontSize: 12 }}
                onClick={() => navigate('/lead-generation/dashboard')}
              >
                View All Leads
              </button>
            </div>

            {followUps.length === 0 ? (
              <div className="md-empty-state">
                <div className="md-empty-icon">
                  <CalendarClock size={22} />
                </div>
                <div style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>All caught up for today!</div>
                <div style={{ fontSize: 12.5, color: '#64748b', maxWidth: 340 }}>
                  No follow-ups are due right now. Submit new leads or check status updates in Lead Generation.
                </div>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ height: 33, fontSize: 12.5, marginTop: 4 }}
                  onClick={() => navigate('/lead-generation/submit')}
                >
                  <span>Submit &amp; Track Leads</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            ) : (
              <table className="strategy-table">
                <thead>
                  <tr>
                    <th>Lead</th>
                    <th>Status</th>
                    <th>Due Date</th>
                    <th>Value</th>
                  </tr>
                </thead>
                <tbody>
                  {followUps.map((lead) => (
                    <tr key={lead.id} style={{ cursor: 'pointer' }} onClick={() => navigate('/lead-generation/dashboard')}>
                      <td>
                        <span className="code-pill">{lead.lead_code}</span>{' '}
                        <span style={{ fontWeight: 600 }}>{lead.company_name}</span>
                      </td>
                      <td>
                        <span className="status-pill status-medium">{lead.lead_status}</span>
                      </td>
                      <td>{lead.next_follow_up_date}</td>
                      <td>${Number(lead.estimated_deal_value || 0).toLocaleString('en-US')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Quick Marketing Actions */}
          <div className="md-panel">
            <div className="md-panel-head">
              <span className="md-panel-title">
                <Wand2 size={16} color="#2563eb" />
                <span>Quick Marketing Actions</span>
              </span>
            </div>
            <div className="md-action-list">
              {quickActions.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.path}
                    type="button"
                    className="md-action-card"
                    style={{
                      '--act-color': item.color,
                      '--act-bg': item.bg,
                      '--act-border': item.border,
                    }}
                    onClick={() => navigate(item.path)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span className="md-action-icon">
                        <Icon size={17} />
                      </span>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 13.5, color: '#0f172a' }}>{item.title}</div>
                        <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 1 }}>{item.desc}</div>
                      </div>
                    </div>
                    <ArrowRight size={15} color="#64748b" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
