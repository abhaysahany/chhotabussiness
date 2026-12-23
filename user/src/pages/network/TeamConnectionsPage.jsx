import React, { useState, useEffect, useMemo } from 'react';
import { 
  Users, 
  Zap, 
  TrendingUp, 
  Award, 
  CheckCircle2, 
  RotateCcw, 
  Eye, 
  Phone, 
  Sparkles, 
  Network, 
  Layers, 
  GitFork,
  ArrowRight,
  Filter
} from 'lucide-react';
import { getTeamConnections } from '../../api/userNetworkService';
import { formatINR, formatNumberIN, formatBV } from '../../utils/formatters';
import { useBranding } from '../../utils/branding';
import DataTable from '../../components/common/DataTable';
import './network.css';

function TeamConnectionsPage({ user, onNavigate }) {
  const { appName } = useBranding();
  const [teamMembers, setTeamMembers] = useState([]);
  const [levelStats, setLevelStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState('all');
  const [rankFilter, setRankFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedMember, setSelectedMember] = useState(null);
  const [toastMessage, setToastMessage] = useState('');

  const fetchTeam = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getTeamConnections({ user_code: user?.user_code });
      if (res && res.status === 'success') {
        const twoLevelMembers = (res.teamMembers || []).filter((m) => Number(m.level) >= 1 && Number(m.level) <= 2);
        const twoLevelStats = (res.levelStats || []).filter((s) => Number(s.level) >= 1 && Number(s.level) <= 2);
        setTeamMembers(twoLevelMembers);
        setLevelStats(twoLevelStats);
      } else {
        setTeamMembers([]);
        setLevelStats([]);
      }
    } catch (err) {
      console.error('Error fetching team connections from database:', err);
      setError('Unable to load 2-level team connections from database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeam();
  }, [user]);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  // Level 1 & Level 2 Breakdown Summary (Max Level 2)
  const levelBreakdown = useMemo(() => {
    const counts = { 1: 0, 2: 0 };
    teamMembers.forEach((m) => {
      const lvl = Number(m.level);
      if (lvl === 1 || lvl === 2) counts[lvl] = (counts[lvl] || 0) + 1;
    });

    return [1, 2].map((lvl) => {
      const stat = levelStats.find((s) => Number(s.level) === lvl);
      const rateLabel = lvl === 1
        ? 'Direct'
        : (stat?.commissionRate && stat.commissionRate !== '0%' ? stat.commissionRate : 'Level 2');
      return {
        level: lvl,
        rate: rateLabel,
        count: counts[lvl] || 0,
      };
    });
  }, [teamMembers, levelStats]);

  // Overall Statistics
  const totalTeamSize = teamMembers.length;
  const activeMembersCount = useMemo(() => {
    return teamMembers.filter((m) => m.status === 'active').length;
  }, [teamMembers]);

  const totalGroupVolume = useMemo(() => {
    return teamMembers.reduce((sum, m) => sum + (Number(m.groupPv || m.groupBv) || 0), 0);
  }, [teamMembers]);

  // Filter Logic
  const filteredTeam = useMemo(() => {
    return teamMembers.filter((member) => {
      const matchesLevel =
        selectedLevel === 'all' || String(member.level) === String(selectedLevel);

      const matchesRank =
        rankFilter === 'all' ||
        member.rank?.toLowerCase().includes(rankFilter.toLowerCase());

      const matchesStatus =
        statusFilter === 'all' || member.status === statusFilter;

      return matchesLevel && matchesRank && matchesStatus;
    });
  }, [teamMembers, selectedLevel, rankFilter, statusFilter]);

  // DataTable Column Definitions
  const columns = [
    {
      header: 'Level',
      accessor: 'level',
      render: (val, row) => (
        <div className="gen-level-cell">
          <span className={`gen-level-badge level-${val}`}>
            Level {val}
          </span>
          <span className="rate-subtext">
            {Number(val) === 1
              ? 'Direct Commission'
              : `Level Commission${row.levelCommissionPct && row.levelCommissionPct !== '0%' ? ` (${row.levelCommissionPct})` : ''}`}
          </span>
        </div>
      ),
      width: '125px',
    },
    {
      header: 'Member Info',
      accessor: 'name',
      render: (val, row) => (
        <div className="user-profile-cell">
          {row.avatar && row.avatar !== '/logo.png' ? (
            <img
              src={row.avatar}
              alt={val}
              className="cell-avatar"
              onError={(e) => {
                e.target.style.display = 'none';
                if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
              }}
            />
          ) : null}
          <div
            className="cell-avatar"
            style={{
              display: (row.avatar && row.avatar !== '/logo.png') ? 'none' : 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
              color: '#ffffff',
              fontWeight: 800,
              fontSize: '0.85rem',
              boxShadow: '0 2px 6px rgba(37, 99, 235, 0.25)',
            }}
          >
            {val ? val.charAt(0).toUpperCase() : 'U'}
          </div>
          <div className="cell-user-meta">
            <strong className="user-fullname">{val}</strong>
            <span className="user-subcode">{row.id}</span>
            <span className="user-phone">{row.phone}</span>
          </div>
        </div>
      ),
    },
    {
      header: 'Immediate Sponsor',
      accessor: 'sponsorName',
      render: (val, row) => (
        <div className="sponsor-cell">
          <strong className="sponsor-name">{val}</strong>
          <span className="sponsor-id-code">{row.sponsorId}</span>
        </div>
      ),
    },
    {
      header: 'Rank & Status',
      accessor: 'rank',
      render: (val, row) => (
        <div className="rank-status-cell">
          <span className={`rank-pill ${row.rankBadgeClass || 'rank-bronze'}`}>
            {val}
          </span>
          <span className={`status-pill ${row.status}`}>
            {row.status === 'active' ? '● Active' : '○ Inactive'}
          </span>
        </div>
      ),
    },
    {
      header: 'Self BV',
      accessor: 'personalPv',
      align: 'right',
      render: (val, row) => (
        <div className="pv-cell">
          <strong>{formatBV(val || row.personalBv)}</strong>
          <span className="pv-sub">Personal BV</span>
        </div>
      ),
    },
    {
      header: 'Group BV (Turnover)',
      accessor: 'groupPv',
      align: 'right',
      render: (val, row) => (
        <div className="turnover-cell">
          <strong className="text-emerald">{row.groupBvFormatted || formatINR(val || row.groupBv || 0)}</strong>
          <span className="turnover-sub">Team Group BV</span>
        </div>
      ),
    },
    {
      header: 'Downlines',
      accessor: 'downlineCount',
      align: 'center',
      render: (val) => (
        <span className="l2-badge">
          👥 {val || 0} Downlines
        </span>
      ),
    },
    {
      header: 'Action',
      accessor: 'id',
      sortable: false,
      align: 'center',
      render: (val, row) => (
        <button
          type="button"
          className="van-btn-details-3d"
          style={{ height: '34px', padding: '0 0.85rem', fontSize: '0.8rem', borderRadius: '10px' }}
          title="Inspect Downline Connection"
          onClick={() => setSelectedMember(row)}
        >
          <Eye size={13} />
          <span>Dossier</span>
        </button>
      ),
    },
  ];

  return (
    <div className="page-container" style={{ maxWidth: '1400px', margin: '0 auto', paddingBottom: '3.5rem' }}>
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '24px',
            right: '24px',
            background: 'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
            color: '#FFFFFF',
            padding: '0.85rem 1.35rem',
            borderRadius: '8px',
            zIndex: 99999,
            boxShadow: '0 20px 35px -5px rgba(15, 23, 42, 0.35)',
            fontSize: '0.86rem',
            fontWeight: 600,
            border: '1px solid rgba(255, 255, 255, 0.12)',
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            animation: 'van-scale-pulse 0.25s ease-out',
          }}
        >
          <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: '#10B981', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle2 size={13} color="#FFFFFF" strokeWidth={3} />
          </div>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hero Header Banner (2-Color Gradient with 3D Depth) */}
      <div className="van-catalog-hero-3d">
        <div className="van-catalog-hero-content">
          <div className="van-catalog-hero-icon-orb">
            <Network size={30} strokeWidth={2.2} />
          </div>
          <div>
            <div className="van-catalog-hero-badge">
              <span className="van-live-pulse-dot" style={{ width: '7px', height: '7px', background: '#38BDF8', boxShadow: '0 0 8px #38BDF8' }} />
              <Sparkles size={13} />
              <span>2 Levels Structure • L1 Direct &amp; L2 Level Commission</span>
            </div>
            <h1 className="van-catalog-hero-title">
              Team Connections &amp; Downlines
            </h1>
            <p className="van-catalog-hero-desc">
              Complete network directory across Level 1 (Direct) and Level 2 (Level Commission). Filter by level, track personal/group volume, and inspect member dossiers.
            </p>
          </div>
        </div>

        {/* Right Action & Stats Area */}
        <div
          className="van-directs-hero-action-col"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: '1.4rem',
            flexShrink: 0,
          }}
        >
          {/* Top Row: Stats Chips */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <div className="van-catalog-stat-chip">
              <div className="van-catalog-stat-chip-val">{totalTeamSize}</div>
              <div className="van-catalog-stat-chip-lbl">2-Lvl Team</div>
            </div>
            <div className="van-catalog-stat-chip">
              <div className="van-catalog-stat-chip-val" style={{ color: '#34D399' }}>
                {totalTeamSize > 0 ? Math.round((activeMembersCount / totalTeamSize) * 100) : 0}%
              </div>
              <div className="van-catalog-stat-chip-lbl">Active Ratio</div>
            </div>
            <div className="van-catalog-stat-chip">
              <div className="van-catalog-stat-chip-val" style={{ color: '#FBBF24' }}>Level 1–2</div>
              <div className="van-catalog-stat-chip-lbl">Active Tiers</div>
            </div>
          </div>

          {/* Bottom Row: 3D Genealogy Tree Navigation Button */}
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('network-tree')}
            className="van-btn-share-3d"
            style={{
              padding: '0.75rem 1.65rem',
              height: 'auto',
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.65rem',
              fontSize: '0.88rem',
              fontWeight: 800,
              borderRadius: '8px',
              background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
              borderBottom: '3px solid #1E40AF',
              color: '#FFFFFF',
              boxShadow: '0 8px 24px -3px rgba(37, 99, 235, 0.45)',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
            title="Open Interactive Visual Genealogy Tree"
          >
            <GitFork size={16} strokeWidth={2.4} />
            <span>Open Genealogy Tree</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Level 1 & Level 2 Summary Cards (Full-Width 2-Column Grid) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
          gap: '1rem',
          marginBottom: '1.5rem',
        }}
      >
        {levelBreakdown.map((item) => {
          const isActive = selectedLevel === String(item.level);
          const isLevel1 = Number(item.level) === 1;
          return (
            <button
              key={item.level}
              type="button"
              onClick={() => setSelectedLevel(isActive ? 'all' : String(item.level))}
              style={{
                cursor: 'pointer',
                position: 'relative',
                overflow: 'hidden',
                background: isActive
                  ? 'linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%)'
                  : '#FFFFFF',
                border: isActive ? '1.5px solid #2563EB' : '1px solid #E2E8F0',
                borderRadius: '12px',
                padding: '1rem 1.35rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem',
                boxShadow: isActive
                  ? '0 6px 18px rgba(37, 99, 235, 0.16)'
                  : '0 4px 12px rgba(15, 23, 42, 0.04)',
                transition: 'all 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)',
                textAlign: 'left',
                outline: 'none',
                width: '100%',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: '3px',
                  background: isLevel1
                    ? 'linear-gradient(90deg, #2563EB, #38BDF8)'
                    : 'linear-gradient(90deg, #7C3AED, #6366F1)',
                }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
                  <span
                    style={{
                      fontSize: '0.82rem',
                      fontWeight: 800,
                      color: isActive ? '#1D4ED8' : '#334155',
                      textTransform: 'uppercase',
                      letterSpacing: '0.03em',
                    }}
                  >
                    Level {item.level}
                  </span>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      color: isLevel1 ? '#2563EB' : '#7C3AED',
                      background: isLevel1 ? 'rgba(37, 99, 235, 0.1)' : 'rgba(124, 58, 237, 0.1)',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '6px',
                    }}
                  >
                    {item.rate}
                  </span>
                </div>
                <span style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 600 }}>
                  {isLevel1 ? 'Direct Referral Tier • Click to filter' : 'Indirect Team Tier • Click to filter'}
                </span>
              </div>

              <div style={{ textAlign: 'right', flexShrink: 0 }}>
                <div style={{ fontSize: '1.35rem', fontWeight: 850, color: '#0F172A', lineHeight: 1.15 }}>
                  {item.count}
                </div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Partners
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* KPI Cards Grid (Strict 4 in 1 row on Desktop, 2x2 on Tablet, 1 col on Mobile) */}
      <div className="van-directs-kpi-grid">
        {/* Card 1: Total 2-Level Team */}
        <div className="van-stat-card-premium" style={{ position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3.5px', background: 'linear-gradient(90deg, #6366F1, #8B5CF6)' }} />
          <div className="van-stat-card-top" style={{ alignItems: 'flex-start' }}>
            <span
              className="van-stat-card-title"
              style={{
                color: '#6366F1',
                whiteSpace: 'normal',
                lineHeight: 1.3,
                fontSize: '0.78rem',
              }}
            >
              Total 2-Level Team
            </span>
            <div
              className="van-3d-kpi-icon van-3d-icon-purple"
              style={{ animationDelay: '0s' }}
              title="Full 2-Level Downline"
            >
              <Users size={22} strokeWidth={2.4} />
            </div>
          </div>
          <div className="van-stat-card-value">
            {totalTeamSize}
          </div>
          <div className="van-stat-card-bottom">
            <span style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 600 }}>Level 1 &amp; Level 2</span>
            <span className="van-card-badge-pill" style={{ background: '#EEF2FF', color: '#4F46E5', border: '1px solid #C7D2FE' }}>
              2 Levels
            </span>
          </div>
        </div>

        {/* Card 2: Active Paying Members */}
        <div className="van-stat-card-premium" style={{ position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3.5px', background: 'linear-gradient(90deg, #10B981, #059669)' }} />
          <div className="van-stat-card-top" style={{ alignItems: 'flex-start' }}>
            <span
              className="van-stat-card-title"
              style={{
                color: '#10B981',
                whiteSpace: 'normal',
                lineHeight: 1.3,
                fontSize: '0.78rem',
              }}
            >
              Active Paying Members
            </span>
            <div
              className="van-3d-kpi-icon van-3d-icon-emerald"
              style={{ animationDelay: '0.5s' }}
              title="Active Member Count"
            >
              <Zap size={22} strokeWidth={2.4} />
            </div>
          </div>
          <div className="van-stat-card-value">
            {activeMembersCount}
          </div>
          <div className="van-stat-card-bottom">
            <span style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 600 }}>
              {totalTeamSize > 0 ? Math.round((activeMembersCount / totalTeamSize) * 100) : 0}% Active Ratio
            </span>
            <span className="van-card-badge-pill" style={{ background: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0' }}>
              ⚡ Active
            </span>
          </div>
        </div>

        {/* Card 3: Active Level Plan */}
        <div className="van-stat-card-premium" style={{ position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3.5px', background: 'linear-gradient(90deg, #F59E0B, #D97706)' }} />
          <div className="van-stat-card-top" style={{ alignItems: 'flex-start' }}>
            <span
              className="van-stat-card-title"
              style={{
                color: '#D97706',
                whiteSpace: 'normal',
                lineHeight: 1.3,
                fontSize: '0.78rem',
              }}
            >
              Income Tier Structure
            </span>
            <div
              className="van-3d-kpi-icon van-3d-icon-amber"
              style={{ animationDelay: '1.0s' }}
              title="Level 1 Direct Commission & Level 2 Level Commission"
            >
              <Award size={22} strokeWidth={2.4} />
            </div>
          </div>
          <div className="van-stat-card-value">
            L1 &amp; L2
          </div>
          <div className="van-stat-card-bottom">
            <span style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 600 }}>L1 Direct • L2 Level Commission</span>
            <span className="van-card-badge-pill" style={{ background: '#FFFBEB', color: '#B45309', border: '1px solid #FDE68A' }}>
              Max Level 2
            </span>
          </div>
        </div>

        {/* Card 4: Total 2-Level Turnover (BV) */}
        <div className="van-stat-card-premium" style={{ position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3.5px', background: 'linear-gradient(90deg, #2563EB, #0284C7)' }} />
          <div className="van-stat-card-top" style={{ alignItems: 'flex-start' }}>
            <span
              className="van-stat-card-title"
              style={{
                color: '#2563EB',
                whiteSpace: 'normal',
                lineHeight: 1.3,
                fontSize: '0.78rem',
              }}
            >
              2-Level Turnover (BV)
            </span>
            <div
              className="van-3d-kpi-icon van-3d-icon-blue"
              style={{ animationDelay: '1.5s' }}
              title="Accumulated 2-Level Turnover"
            >
              <TrendingUp size={22} strokeWidth={2.4} />
            </div>
          </div>
          <div className="van-stat-card-value">
            {formatINR(totalGroupVolume)}
          </div>
          <div className="van-stat-card-bottom">
            <span style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 600 }}>Accumulated Network Volume</span>
            <span className="van-card-badge-pill" style={{ background: '#EFF6FF', color: '#1D4ED8', border: '1px solid #BFDBFE' }}>
              2-Level BV
            </span>
          </div>
        </div>
      </div>

      {/* Filter Command Strip (matching Business Reports design) */}
      <div className="van-dir-toolbar-3d" style={{ marginBottom: '1.5rem' }}>
        <div className="van-dir-toolbar-bottom">
          {/* Left: Filter Capsules Cluster */}
          <div className="van-dir-filters-cluster">
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                fontSize: '0.78rem',
                fontWeight: 850,
                color: '#64748B',
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                marginRight: '0.2rem',
              }}
            >
              <Filter size={14} color="#2563EB" strokeWidth={2.5} />
              <span>Filters</span>
            </div>

            {/* Generation Level Filter */}
            <div className={`van-dir-filter-capsule ${selectedLevel !== 'all' ? 'active' : ''}`}>
              <Layers size={15} color="#2563EB" strokeWidth={2.2} />
              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                aria-label="Filter by level"
              >
                <option value="all">All Levels (1 &amp; 2)</option>
                <option value="1">Level 1 (Direct Commission)</option>
                <option value="2">Level 2 (Level Commission)</option>
              </select>
            </div>

            {/* Rank Filter */}
            <div className={`van-dir-filter-capsule ${rankFilter !== 'all' ? 'active' : ''}`}>
              <Award size={15} color="#6366F1" strokeWidth={2.2} />
              <select
                value={rankFilter}
                onChange={(e) => setRankFilter(e.target.value)}
                aria-label="Filter by Rank"
              >
                <option value="all">All Ranks</option>
                <option value="diamond">Diamond Director</option>
                <option value="platinum">Platinum Pro</option>
                <option value="gold">Gold Executive</option>
                <option value="silver">Silver Leader</option>
                <option value="bronze">Bronze Starter</option>
              </select>
            </div>

            {/* Status Filter */}
            <div className={`van-dir-filter-capsule ${statusFilter !== 'all' ? 'active' : ''}`}>
              <CheckCircle2 size={15} color="#10B981" strokeWidth={2.2} />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by Status"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active Only</option>
                <option value="inactive">Inactive Only</option>
              </select>
            </div>
          </div>

          {/* Right: Actions Cluster (Reset & Count) */}
          <div className="van-dir-actions-cluster">
            {(selectedLevel !== 'all' || rankFilter !== 'all' || statusFilter !== 'all') && (
              <button
                type="button"
                className="van-dir-reset-btn"
                onClick={() => { setSelectedLevel('all'); setRankFilter('all'); setStatusFilter('all'); }}
                title="Reset all active filters"
              >
                <RotateCcw size={13} strokeWidth={2.4} />
                <span>Reset Filters</span>
              </button>
            )}

            <div className="van-dir-count-pill">
              <Users size={14} color="#2563EB" strokeWidth={2.3} />
              <span style={{ color: '#0F172A', fontWeight: 800 }}>{filteredTeam.length}</span>
              <span>of {totalTeamSize} Team Members</span>
            </div>
          </div>
        </div>
      </div>

      {/* Content Area: Standalone Full-Width 3D Empty Card (Zero Horizontal Overflow) OR Active DataTable */}
      {loading ? (
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '10px',
            border: '1px solid #E2E8F0',
            padding: '4rem 2rem',
            textAlign: 'center',
            boxShadow: '0 4px 16px -2px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '50%',
              border: '3.5px solid #E2E8F0',
              borderTopColor: '#2563EB',
              animation: 'spin 1s linear infinite',
              margin: '0 auto 1.25rem auto',
            }}
          />
          <h4 style={{ margin: '0 0 0.35rem 0', fontSize: 'var(--van-fs-h3)', fontWeight: 800, color: '#0F172A' }}>
            Loading 2-Level Team Data...
          </h4>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748B' }}>
            Fetching multi-generational genealogy downlines from database.
          </p>
        </div>
      ) : filteredTeam.length === 0 ? (
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '10px',
            border: '1px solid #E2E8F0',
            padding: '4.5rem 2rem',
            textAlign: 'center',
            boxShadow: '0 6px 24px -3px rgba(15, 23, 42, 0.05)',
            width: '100%',
            boxSizing: 'border-box',
          }}
        >
          <div
            className="van-3d-kpi-icon van-3d-icon-blue"
            style={{
              width: '68px',
              height: '68px',
              borderRadius: '10px',
              margin: '0 auto 1.5rem auto',
              boxShadow: '0 12px 30px -4px rgba(37, 99, 235, 0.42), inset 0 2px 2px rgba(255, 255, 255, 0.65)',
            }}
          >
            <Network size={32} strokeWidth={2.4} />
          </div>
          <h3 style={{ margin: '0 0 0.65rem 0', fontSize: 'var(--van-fs-h2)', fontWeight: 800, color: '#0F172A', letterSpacing: '-0.01em' }}>
            No Team Connections Found
          </h3>
          <p style={{ margin: '0 auto 1.85rem auto', maxWidth: '520px', fontSize: '0.92rem', color: '#64748B', lineHeight: 1.6 }}>
            {totalTeamSize === 0
              ? "Your 2-level downline team has not expanded yet. Sponsor direct partners to build your Level 1 and Level 2 network!"
              : "No team members matched your selected level or status filter. Try clearing your filters to view all team partners."}
          </p>
          {totalTeamSize === 0 ? (
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('network-tree')}
              className="van-btn-share-3d"
              style={{
                padding: '0.75rem 1.75rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.55rem',
                fontSize: '0.88rem',
                fontWeight: 800,
                borderRadius: '8px',
                background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                borderBottom: '3px solid #1E40AF',
                color: '#FFFFFF',
                boxShadow: '0 8px 20px -3px rgba(37, 99, 235, 0.45)',
                cursor: 'pointer',
                margin: '0 auto',
              }}
            >
              <GitFork size={16} />
              <span>Explore Genealogy Tree</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => { setSelectedLevel('all'); setRankFilter('all'); setStatusFilter('all'); }}
              className="van-btn-details-3d"
              style={{
                padding: '0.7rem 1.5rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.86rem',
                fontWeight: 700,
                borderRadius: '12px',
                margin: '0 auto',
              }}
            >
              <RotateCcw size={15} />
              <span>Reset All Filters</span>
            </button>
          )}
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={filteredTeam}
          defaultPageSize={10}
          searchPlaceholder="Search member name, ID, or sponsor..."
          loading={loading}
        />
      )}

      {/* Member Dossier Modal */}
      {selectedMember && (
        <div className="net-modal-backdrop" onClick={() => setSelectedMember(null)}>
          <div className="net-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-box">
                <h3>Level {selectedMember.level} Team Member</h3>
                <span>Network Level &amp; Income Details</span>
              </div>
              <button className="close-modal-btn" onClick={() => setSelectedMember(null)}>×</button>
            </div>

            <div className="modal-body">
              <div className="modal-profile-header">
                {selectedMember.avatar && selectedMember.avatar !== '/logo.png' ? (
                  <img
                    src={selectedMember.avatar}
                    alt={selectedMember.name}
                    className="modal-avatar-lg"
                    onError={(e) => {
                      e.target.style.display = 'none';
                      if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                    }}
                  />
                ) : null}
                <div
                  className="modal-avatar-lg"
                  style={{
                    display: (selectedMember.avatar && selectedMember.avatar !== '/logo.png') ? 'none' : 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: 'var(--van-fs-h2)',
                    boxShadow: '0 8px 18px -2px rgba(37, 99, 235, 0.35)',
                  }}
                >
                  {selectedMember.name ? selectedMember.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div className="modal-header-meta">
                  <h2>{selectedMember.name}</h2>
                  <span className="code-tag">{selectedMember.id}</span>
                  <div className="modal-pills-row">
                    <span className={`gen-level-badge level-${selectedMember.level}`}>
                      {Number(selectedMember.level) === 1
                        ? 'Level 1 (Direct Commission)'
                        : `Level ${selectedMember.level} (${selectedMember.levelCommissionPct && selectedMember.levelCommissionPct !== '0%' ? `${selectedMember.levelCommissionPct} Level Commission` : 'Level Commission'})`}
                    </span>
                    <span className={`rank-pill ${selectedMember.rankBadgeClass || 'rank-bronze'}`}>
                      {selectedMember.rank}
                    </span>
                    <span className={`status-pill ${selectedMember.status}`}>
                      {selectedMember.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              <div className="modal-specs-grid">
                <div className="spec-item">
                  <span className="spec-label">Immediate Sponsor</span>
                  <span className="spec-val">{selectedMember.sponsorName} ({selectedMember.sponsorId})</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Mobile Number</span>
                  <span className="spec-val">{selectedMember.phone || 'N/A'}</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Email Address</span>
                  <span className="spec-val">{selectedMember.email || 'N/A'}</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Enrolled Date</span>
                  <span className="spec-val">{selectedMember.joiningDate || 'N/A'}</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Personal Sales BV</span>
                  <span className="spec-val text-purple">{formatBV(selectedMember.personalPv || selectedMember.personalBv)}</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Team Group Turnover (BV)</span>
                  <span className="spec-val text-emerald">{selectedMember.groupBvFormatted || formatINR(selectedMember.groupPv || selectedMember.groupBv || 0)}</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Network Level</span>
                  <span className="spec-val text-blue">
                    Level {selectedMember.level} ({Number(selectedMember.level) === 1 ? 'Direct Commission' : 'Level Commission'})
                  </span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Total Downlines</span>
                  <span className="spec-val text-orange">{selectedMember.downlineCount || 0} Partners</span>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="net-btn btn-secondary"
                onClick={() => setSelectedMember(null)}
              >
                Close Dossier
              </button>
              {selectedMember.phone && (
                <a
                  href={`tel:${selectedMember.phone}`}
                  className="net-btn btn-primary"
                >
                  <Phone size={14} />
                  <span>Call Member</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default TeamConnectionsPage;