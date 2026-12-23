import React, { useState, useEffect, useMemo } from 'react';
import { getTeamConnections } from '../../api/userNetworkService';
import { formatINR, formatNumberIN } from '../../utils/formatters';
import DataTable from '../common/DataTable';

function TeamCommission({ user }) {
  const [teamMembers, setTeamMembers] = useState([]);
  const [levelStats, setLevelStats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLevel, setSelectedLevel] = useState('all');

  const userCode = user?.user_code || '';

  const fetchTeam = async () => {
    if (!userCode) {
      setTeamMembers([]);
      setLevelStats([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await getTeamConnections({ user_code: userCode });
      if (res && res.status === 'success') {
        const twoLevelMembers = (res.teamMembers || []).filter((m) => Number(m.level) >= 1 && Number(m.level) <= 2);
        const twoLevelStats = (res.levelStats || []).filter((s) => Number(s.level) >= 1 && Number(s.level) <= 2);
        setTeamMembers(twoLevelMembers);
        setLevelStats(twoLevelStats);
      }
    } catch (err) {
      console.error('Error fetching database team commissions:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTeam();
  }, [user]);

  // Aggregate Level 1 & Level 2 breakdown from database records & configured rates (Max Level 2)
  const levelLogs = useMemo(() => {
    return [1, 2].map((lvl) => {
      const stat = levelStats.find((s) => Number(s.level) === lvl);
      const rateStr = stat?.commissionRate || '0%';
      const rate = parseFloat(String(rateStr).replace('%', '')) || 0;
      const membersInLevel = teamMembers.filter((m) => Number(m.level) === lvl);
      const volume = membersInLevel.reduce(
        (sum, m) => sum + (Number(m.groupPv || m.groupBv || m.personalPv) || 0),
        0
      );
      const earned = Math.round((volume * rate) / 100);
      return {
        id: `LVL-${lvl}`,
        level: lvl,
        tierName: lvl === 1 ? 'Level 1 (Direct Team)' : 'Level 2 (Level Commission Team)',
        membersCount: membersInLevel.length,
        rate: lvl === 1 ? 'Direct Commission' : `${rate}%`,
        volume: volume,
        earned: earned,
        status: membersInLevel.length > 0 ? 'Credited' : 'Active',
      };
    });
  }, [teamMembers, levelStats]);

  const level2CommissionRate = useMemo(() => {
    const stat2 = levelStats.find((s) => Number(s.level) === 2);
    return stat2?.commissionRate || null;
  }, [levelStats]);

  const totalTeamEarned = useMemo(() => {
    return levelLogs.reduce((acc, curr) => acc + curr.earned, 0);
  }, [levelLogs]);

  const totalTeamMembers = useMemo(() => {
    return teamMembers.length;
  }, [teamMembers]);

  const filteredLogs = useMemo(() => {
    return selectedLevel === 'all'
      ? levelLogs
      : levelLogs.filter((l) => l.level === Number(selectedLevel));
  }, [levelLogs, selectedLevel]);

  // DataTable Column Definitions
  const columns = [
    {
      header: 'Level',
      accessor: 'level',
      render: (val) => <span style={{ fontWeight: 800, color: '#7c3aed' }}>L{val}</span>,
      width: '80px',
    },
    {
      header: 'Generation Tier',
      accessor: 'tierName',
      render: (val) => <span style={{ fontWeight: 700, color: '#0f172a' }}>{val}</span>,
    },
    {
      header: 'Active Partners',
      accessor: 'membersCount',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 600, color: '#334155' }}>{val} Members</span>,
    },
    {
      header: 'Override Rate',
      accessor: 'rate',
      align: 'center',
      render: (val) => <span style={{ fontWeight: 800, color: '#2563eb' }}>{val}</span>,
    },
    {
      header: 'Team Turnover (BV)',
      accessor: 'volume',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 700, color: '#059669' }}>{formatINR(val)}</span>,
    },
    {
      header: 'Earned Team Income',
      accessor: 'earned',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 800, color: '#0f172a' }}>{formatINR(val)}</span>,
    },
    {
      header: 'Status',
      accessor: 'status',
      align: 'right',
      render: (val, row) => (
        <span
          style={{
            background: row.membersCount > 0 ? '#dcfce7' : '#f1f5f9',
            color: row.membersCount > 0 ? '#15803d' : '#64748b',
            padding: '0.2rem 0.55rem',
            borderRadius: '12px',
            fontSize: '0.72rem',
            fontWeight: 800,
          }}
        >
          ✓ {val}
        </span>
      ),
    },
  ];

  return (
    <div className="page-container">
      {/* Page Header */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h1 style={{ fontSize: 'var(--van-fs-hero)', fontWeight: '800', color: '#0f172a', margin: '0 0 0.3rem 0' }}>
          Team Commission (Level 1 &amp; Level 2)
        </h1>
        <p style={{ color: '#64748b', fontSize: '0.9rem', margin: 0 }}>
          Team commission overview calculated live from MySQL database across Level 1 (Direct) and Level 2 (Level Commission).
        </p>
      </div>

      {/* Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
        <div style={{ background: '#ffffff', borderRadius: '8px', padding: '1.25rem 1.5rem', border: '1px solid #e2e8f0', borderTop: '4px solid #3569a7' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>TOTAL TEAM COMMISSION</div>
          <div style={{ fontSize: 'var(--van-fs-kpi)', fontWeight: 800, color: '#3569a7', margin: '0.3rem 0' }}>{formatINR(totalTeamEarned)}</div>
          <div style={{ fontSize: '0.75rem', color: '#16a34a', fontWeight: 600 }}>Max Level 2 Active in Database</div>
        </div>

        <div style={{ background: '#ffffff', borderRadius: '8px', padding: '1.25rem 1.5rem', border: '1px solid #e2e8f0', borderTop: '4px solid #10b981' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>TOTAL NETWORK MEMBERS</div>
          <div style={{ fontSize: 'var(--van-fs-kpi)', fontWeight: 800, color: '#0f172a', margin: '0.3rem 0' }}>{totalTeamMembers} Partners</div>
          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Across Level 1 &amp; Level 2</div>
        </div>

        <div style={{ background: '#ffffff', borderRadius: '8px', padding: '1.25rem 1.5rem', border: '1px solid #e2e8f0', borderTop: '4px solid #8b5cf6' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>LEVEL 2 COMMISSION RATE</div>
          <div style={{ fontSize: 'var(--van-fs-kpi)', fontWeight: 800, color: '#7c3aed', margin: '0.3rem 0' }}>{level2CommissionRate || '—'}</div>
          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>L1 Direct Commission • L2 Level Commission</div>
        </div>
      </div>

      {/* DataTable */}
      <DataTable
        columns={columns}
        data={filteredLogs}
        defaultPageSize={10}
        searchPlaceholder="Search level or tier..."
        loading={loading}
        actions={
          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            style={{ padding: '0.45rem 0.85rem', borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '0.84rem', cursor: 'pointer', background: '#fff' }}
            aria-label="Filter by level"
          >
            <option value="all">All Levels (1 &amp; 2)</option>
            {[1, 2].map((l) => (
              <option key={l} value={String(l)}>
                {l === 1
                  ? 'Level 1 (Direct Team)'
                  : level2CommissionRate
                  ? `Level 2 (${level2CommissionRate} Level Commission)`
                  : 'Level 2 (Level Commission)'}
              </option>
            ))}
          </select>
        }
      />
    </div>
  );
}

export default TeamCommission;
