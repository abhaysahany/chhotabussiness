import React, { useState, useEffect, useRef } from 'react';
import { 
  GitFork, 
  Crown, 
  TrendingUp, 
  Layers, 
  Search, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Maximize2,
  CheckCircle2, 
  Award, 
  Eye, 
  Phone, 
  Sparkles, 
  X, 
  Users, 
  ArrowRight 
} from 'lucide-react';
import { getGenealogyTree } from '../../api/userNetworkService';
import { formatINR, formatNumberIN, formatBV } from '../../utils/formatters';
import { useBranding } from '../../utils/branding';
import './network.css';

function GenealogyTreePage({ user, onNavigate }) {
  const { appName } = useBranding();
  const [treeData, setTreeData] = useState(null);
  const [treeStats, setTreeStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [treeDepth, setTreeDepth] = useState(2);
  const [searchNodeQuery, setSearchNodeQuery] = useState('');
  const [activeNodeModal, setActiveNodeModal] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [isDraggingCanvas, setIsDraggingCanvas] = useState(false);

  const viewportRef = useRef(null);
  const canvasRef = useRef(null);
  const dragStateRef = useRef({ active: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0, moved: false });

  const fetchTree = async () => {
    try {
      setLoading(true);
      setError(null);
      const effectiveDepth = Math.min(2, Math.max(1, Number(treeDepth) || 2));
      const res = await getGenealogyTree({ user_code: user?.user_code, depth: effectiveDepth });
      if (res && res.status === 'success') {
        const rootNode = res.tree || res.treeData;
        setTreeData(rootNode || null);
        setTreeStats(res.stats || null);
      } else {
        setTreeData(null);
      }
    } catch (err) {
      console.error('Error loading genealogy tree from database:', err);
      setError('Unable to load genealogy tree from database.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTree();
  }, [user, treeDepth]);

  useEffect(() => {
    if (loading || !treeData || !viewportRef.current) return;
    const el = viewportRef.current;
    const raf = requestAnimationFrame(() => {
      if (el.scrollWidth > el.clientWidth) {
        el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [loading, treeData]);

  const handleFitTreeToViewport = () => {
    const viewport = viewportRef.current;
    const canvas = canvasRef.current;
    if (!viewport || !canvas) return;
    const currentFactor = Math.max(0.25, zoomLevel / 100);
    const naturalWidth = canvas.getBoundingClientRect().width / currentFactor;
    if (!naturalWidth) return;
    const availableWidth = Math.max(320, viewport.clientWidth - 48);
    const nextZoom = Math.max(25, Math.min(100, Math.floor((availableWidth / naturalWidth) * 100)));
    setZoomLevel(nextZoom);
  };

  const handleCanvasMouseDown = (e) => {
    if (e.button !== 0) return;
    const viewport = viewportRef.current;
    if (!viewport) return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: viewport.scrollLeft,
      scrollTop: viewport.scrollTop,
      moved: false,
    };
    setIsDraggingCanvas(true);
  };

  const handleCanvasMouseMove = (e) => {
    const drag = dragStateRef.current;
    const viewport = viewportRef.current;
    if (!drag.active || !viewport) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      drag.moved = true;
    }
    viewport.scrollLeft = drag.scrollLeft - dx;
    viewport.scrollTop = drag.scrollTop - dy;
  };

  const handleCanvasMouseUp = () => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDraggingCanvas(false);
    setTimeout(() => {
      dragStateRef.current.moved = false;
    }, 0);
  };

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3000);
  };

  // Render a Single Unilevel Node Recursively (Up to Level 2)
  const renderUnilevelNode = (node, depth = 0) => {
    if (!node || depth > 2) return null;

    const isMatchSearch =
      searchNodeQuery &&
      (node.name?.toLowerCase().includes(searchNodeQuery.toLowerCase()) ||
        node.id?.toLowerCase().includes(searchNodeQuery.toLowerCase()));

    const isChildrenArray = Array.isArray(node.children);
    const maxVisibleDepth = Math.min(2, Number(treeDepth) || 2);
    const hasChildren = isChildrenArray && node.children.length > 0 && depth < maxVisibleDepth;

    return (
      <div key={node.id} className={`tree-node-wrapper unilevel-node-lvl-${depth}`}>
        <div
          className={`tree-node-card ${node.status} ${isMatchSearch ? 'search-highlight' : ''}`}
          onClick={() => {
            if (dragStateRef.current.moved) return;
            setActiveNodeModal(node);
          }}
        >
          {/* Top accent tier bar */}
          <div className="node-top-shimmer" />

          {node.level > 0 && node.level <= 2 && (
            <span className={`gen-level-badge level-${node.level}`}>
              {Number(node.level) === 1
                ? 'L1 • Direct'
                : `L${node.level}${node.overridePct && node.overridePct !== '0%' ? ` (${node.overridePct})` : ' • Level Commission'}`}
            </span>
          )}

          {/* 3D Floating Avatar Pod with Smoother Animation */}
          <div className="node-avatar-container">
            <div className="node-avatar-orb-glow" />
            <div className="node-avatar-orb">
              {node.avatar && node.avatar !== '/logo.png' ? (
                <img
                  src={node.avatar}
                  alt={node.name}
                  className="node-avatar-img"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    if (e.target.nextSibling) e.target.nextSibling.style.display = 'flex';
                  }}
                />
              ) : null}
              <div
                className="node-avatar-img node-avatar-fallback"
                style={{
                  display: (node.avatar && node.avatar !== '/logo.png') ? 'none' : 'flex',
                }}
              >
                {node.name ? node.name.charAt(0).toUpperCase() : 'U'}
              </div>
            </div>
            <span className={`status-dot ${node.status}`} title={`Status: ${node.status}`}>
              {node.status === 'active' && <span className="status-dot-pulse" />}
            </span>
          </div>

          <div className="node-details">
            <span className={`rank-badge node-rank-badge ${node.rankClass || 'rank-bronze'}`}>
              <Award size={11} className="node-rank-icon" />
              {node.rank || 'Member'}
            </span>
            <strong className="node-user-name" title={node.name}>{node.name}</strong>
            <span className="node-user-id">{node.id}</span>
          </div>

          {/* Dual 3D Metric Capsules (Spacious & Khula-Khula) */}
          <div className="node-pv-row">
            <div className="node-metric-box left-pv-box" title="Personal Business Volume">
              <span className="node-metric-label">SELF BV</span>
              <span className="node-metric-val">{formatNumberIN(node.personalPv || node.personalBv || 0)}</span>
            </div>
            <div className="node-metric-box right-pv-box" title="Team Business Volume">
              <span className="node-metric-label">TEAM BV</span>
              <span className="node-metric-val">{formatINR(node.groupPv || node.groupBv || 0)}</span>
            </div>
          </div>

          {/* Subtle click indicator */}
          <div className="node-card-footer-cue">
            <span>View Dossier</span>
            <ArrowRight size={10} />
          </div>
        </div>

        {/* Children Row Connector */}
        {hasChildren && (
          <div className="tree-children-wrapper">
            <div className="tree-parent-stem"></div>
            <div className="tree-children-row">
              {node.children.map((childNode, index) => {
                const isFirst = index === 0;
                const isLast = index === node.children.length - 1;
                const isOnly = node.children.length === 1;

                return (
                  <div
                    key={childNode.id || index}
                    className={`tree-child-branch ${isFirst ? 'is-first-branch' : ''} ${isLast ? 'is-last-branch' : ''} ${isOnly ? 'is-only-branch' : ''}`}
                  >
                    <div className="tree-child-stem"></div>
                    {renderUnilevelNode(childNode, depth + 1)}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  };

  const totalMembersCount = treeStats ? treeStats.totalTeamCount : 0;
  const directCount = treeStats ? treeStats.directCount : 0;

  return (
    <div className="page-container" style={{ maxWidth: '1400px', margin: '0 auto', paddingBottom: '3.5rem' }}>
      {/* Toast Alert */}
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
            <GitFork size={30} strokeWidth={2.2} />
          </div>
          <div>
            <div className="van-catalog-hero-badge">
              <span className="van-live-pulse-dot" style={{ width: '7px', height: '7px', background: '#38BDF8', boxShadow: '0 0 8px #38BDF8' }} />
              <Sparkles size={13} />
              <span>2-Level Hierarchy Diagram • Visual Unilevel Matrix</span>
            </div>
            <h1 className="van-catalog-hero-title">
              2-Level Genealogy Tree
            </h1>
            <p className="van-catalog-hero-desc">
              Visual organizational map displaying your 2-level downline hierarchy (Level 1 Direct &amp; Level 2 Team) and real-time Business Volume (BV) network performance.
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
              <div className="van-catalog-stat-chip-val">{formatNumberIN(totalMembersCount)}</div>
              <div className="van-catalog-stat-chip-lbl">2-Lvl Members</div>
            </div>
            <div className="van-catalog-stat-chip">
              <div className="van-catalog-stat-chip-val" style={{ color: '#34D399' }}>
                {formatNumberIN(directCount)}
              </div>
              <div className="van-catalog-stat-chip-lbl">Direct Legs</div>
            </div>
            <div className="van-catalog-stat-chip">
              <div className="van-catalog-stat-chip-val" style={{ color: '#FBBF24' }}>Level 1–2</div>
              <div className="van-catalog-stat-chip-lbl">Active Tiers</div>
            </div>
          </div>

          {/* Bottom Row: 3D Direct List View Navigation Button */}
          <button
            type="button"
            onClick={() => onNavigate && onNavigate('network-direct')}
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
            title="Switch to Direct Connections List View"
          >
            <Users size={16} strokeWidth={2.4} />
            <span>Direct List View</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* 2-Level Network Generation Summary (Spacious 3-Card Grid) */}
      <div className="van-genealogy-summary-grid">
        {/* Card 1: Total 2-Level Network */}
        <div className="van-stat-card-premium" style={{ position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3.5px', background: 'linear-gradient(90deg, #F59E0B, #EA580C)' }} />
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
              Total 2-Level Network
            </span>
            <div
              className="van-3d-kpi-icon van-3d-icon-amber"
              style={{ animationDelay: '0s' }}
              title="2-Level Network Hierarchy"
            >
              <Crown size={22} strokeWidth={2.4} />
            </div>
          </div>
          <div className="van-stat-card-value">
            {formatNumberIN(totalMembersCount)}
            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#64748B', marginLeft: '0.4rem' }}>
              Members
            </span>
          </div>
          <div className="van-stat-card-bottom">
            <span style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 600 }}>
              {formatNumberIN(directCount)} Direct Sponsored Legs
            </span>
            <span className="van-card-badge-pill amber" style={{ background: '#FEF3C7', color: '#92400E', border: '1px solid #FDE68A' }}>
              2 Levels
            </span>
          </div>
        </div>

        {/* Card 2: Combined 2-Level Business Volume */}
        <div className="van-stat-card-premium" style={{ position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3.5px', background: 'linear-gradient(90deg, #06B6D4, #10B981)' }} />
          <div className="van-stat-card-top" style={{ alignItems: 'flex-start' }}>
            <span
              className="van-stat-card-title"
              style={{
                color: '#0D9488',
                whiteSpace: 'normal',
                lineHeight: 1.3,
                fontSize: '0.78rem',
              }}
            >
              Combined 2-Level Volume
            </span>
            <div
              className="van-3d-kpi-icon van-3d-icon-emerald"
              style={{ animationDelay: '0.4s' }}
              title="Combined Group Volume (BV)"
            >
              <Layers size={22} strokeWidth={2.4} />
            </div>
          </div>
          <div className="van-stat-card-value" style={{ color: '#047857' }}>
            {formatINR(treeData?.groupPv || treeData?.groupBv || 0)}
            <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#059669', marginLeft: '0.4rem' }}>
              Total BV
            </span>
          </div>
          <div style={{ margin: '0.15rem 0 0.55rem 0' }}>
            <div
              style={{
                width: '100%',
                height: '7px',
                background: '#E2E8F0',
                borderRadius: '9999px',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  width: '92%',
                  height: '100%',
                  background: 'linear-gradient(90deg, #06B6D4 0%, #10B981 100%)',
                  borderRadius: '9999px',
                  boxShadow: '0 0 8px rgba(16, 185, 129, 0.4)',
                }}
              />
            </div>
          </div>
          <div className="van-stat-card-bottom">
            <span style={{ fontSize: '0.76rem', color: '#64748B', fontWeight: 600 }}>
              Structure: <strong style={{ color: '#059669' }}>Level 1 Direct + Level 2</strong>
            </span>
            <span className="van-card-badge-pill emerald">
              Max Level 2
            </span>
          </div>
        </div>

        {/* Card 3: Active Level Commission Structure */}
        <div className="van-stat-card-premium" style={{ position: 'relative', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3.5px', background: 'linear-gradient(90deg, #3B82F6, #6366F1)' }} />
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
              Income Level Structure
            </span>
            <div
              className="van-3d-kpi-icon van-3d-icon-blue"
              style={{ animationDelay: '0.8s' }}
              title="Level 1 Direct Commission & Level 2 Level Commission"
            >
              <TrendingUp size={22} strokeWidth={2.4} />
            </div>
          </div>
          <div className="van-stat-card-value" style={{ color: '#1E40AF' }}>
            Level 1 &amp; 2
            <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#3B82F6', marginLeft: '0.4rem' }}>
              (Max 2 Levels)
            </span>
          </div>
          <div className="van-stat-card-bottom">
            <span style={{ fontSize: '0.78rem', color: '#2563EB', fontWeight: 700 }}>
              L1 Direct • L2 Level Commission
            </span>
            <span className="van-card-badge-pill blue">
              2-Level Plan
            </span>
          </div>
        </div>
      </div>

      {/* Control Bar: Depth, Search, Zoom (matching Business Reports strip) */}
      <div className="van-dir-toolbar-3d" style={{ marginBottom: '1.5rem' }}>
        <div className="van-dir-toolbar-bottom">
          {/* Left: Depth & Search Cluster */}
          <div className="van-dir-filters-cluster" style={{ flex: 1 }}>
            {/* Depth Selector */}
            <div className={`van-dir-filter-capsule ${treeDepth !== 2 ? 'active' : ''}`}>
              <Layers size={15} color="#2563EB" strokeWidth={2.2} />
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#475569', whiteSpace: 'nowrap' }}>View Depth:</span>
              <select
                value={treeDepth}
                onChange={(e) => setTreeDepth(Math.min(2, Math.max(1, parseInt(e.target.value, 10) || 2)))}
                aria-label="Tree Depth"
              >
                <option value={1}>1 Level (Direct Only)</option>
                <option value={2}>2 Levels (Full Tree)</option>
              </select>
            </div>

            {/* Search Node */}
            <div className="van-dir-search-wrap" style={{ minWidth: 'min(100%, 240px)', maxWidth: '380px', flex: '1 1 220px' }}>
              <div className="van-dir-search-icon-pod">
                <Search size={15} color="#2563EB" strokeWidth={2.4} />
              </div>
              <input
                type="text"
                className="van-dir-search-input"
                placeholder="Search Member in 2-Level Tree..."
                value={searchNodeQuery}
                onChange={(e) => setSearchNodeQuery(e.target.value)}
              />
              {searchNodeQuery && (
                <button
                  type="button"
                  className="van-dir-search-clear"
                  onClick={() => setSearchNodeQuery('')}
                  title="Clear search"
                >
                  <X size={14} strokeWidth={2.5} />
                </button>
              )}
            </div>
          </div>

          {/* Right: Zoom Controls */}
          <div className="van-dir-actions-cluster">
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                background: '#F8FAFC',
                border: '1.5px solid #E2E8F0',
                borderRadius: '12px',
                padding: '0.25rem 0.5rem',
                gap: '0.4rem',
              }}
            >
              <button
                type="button"
                disabled={zoomLevel <= 25}
                onClick={() => setZoomLevel((z) => Math.max(25, z - 10))}
                title="Zoom Out"
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  background: '#FFFFFF',
                  color: '#334155',
                  fontWeight: 800,
                  fontSize: '1rem',
                  cursor: zoomLevel <= 25 ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: zoomLevel <= 25 ? 0.5 : 1,
                }}
              >
                -
              </button>
              <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#1E293B', minWidth: '45px', textAlign: 'center' }}>
                {zoomLevel}%
              </span>
              <button
                type="button"
                disabled={zoomLevel >= 130}
                onClick={() => setZoomLevel((z) => Math.min(130, z + 10))}
                title="Zoom In"
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '8px',
                  border: '1px solid #E2E8F0',
                  background: '#FFFFFF',
                  color: '#334155',
                  fontWeight: 800,
                  fontSize: '1rem',
                  cursor: zoomLevel >= 130 ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: zoomLevel >= 130 ? 0.5 : 1,
                }}
              >
                +
              </button>
            </div>

            {treeData && (
              <button
                type="button"
                className="van-dir-reset-btn"
                onClick={handleFitTreeToViewport}
                title="Zoom out to fit all directs inside the viewport"
              >
                <Maximize2 size={13} strokeWidth={2.4} />
                <span>Fit All</span>
              </button>
            )}

            {zoomLevel !== 100 && (
              <button
                type="button"
                className="van-dir-reset-btn"
                onClick={() => setZoomLevel(100)}
              >
                <RotateCcw size={13} strokeWidth={2.4} />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Loading Indicator */}
      {loading && (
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
            Generating 2-Level Visual Genealogy Tree...
          </h4>
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#64748B' }}>
            Mapping organizational downline nodes and personal BV turnover directly from database.
          </p>
        </div>
      )}

      {/* Error Message */}
      {error && !loading && (
        <div
          style={{
            padding: '1.25rem 1.5rem',
            background: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#DC2626',
            borderRadius: '8px',
            marginBottom: '1.5rem',
            fontWeight: 600,
            fontSize: '0.88rem',
          }}
        >
          ⚠️ {error}
        </div>
      )}

      {/* Main Interactive Genealogy Canvas View OR Zero-Overflow Empty Card */}
      {!loading && !error && (
        treeData ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {directCount > 3 && (
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#64748B', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', padding: '0 0.25rem' }}>
                <span>Showing all {formatNumberIN(directCount)} direct legs — drag or scroll horizontally to view every node, or click <strong>Fit All</strong>.</span>
              </div>
            )}
            <div
              ref={viewportRef}
              className={`genealogy-tree-viewport-card ${isDraggingCanvas ? 'is-dragging' : ''}`}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              onMouseLeave={handleCanvasMouseUp}
            >
              <div
                ref={canvasRef}
                className="tree-canvas-inner"
                style={{
                  zoom: zoomLevel / 100,
                }}
              >
                {renderUnilevelNode(treeData, 0)}
              </div>
            </div>
          </div>
        ) : (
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
              <GitFork size={32} strokeWidth={2.4} />
            </div>
            <h3 style={{ margin: '0 0 0.65rem 0', fontSize: 'var(--van-fs-h2)', fontWeight: 800, color: '#0F172A', letterSpacing: '-0.01em' }}>
              No Genealogy Tree Data Available
            </h3>
            <p style={{ margin: '0 auto 1.85rem auto', maxWidth: '520px', fontSize: '0.92rem', color: '#64748B', lineHeight: 1.6 }}>
              Your visual genealogy tree currently has no downline network nodes. Directly sponsor team members to unlock visual multi-level generation maps and real-time business volume overrides.
            </p>
            <button
              type="button"
              onClick={() => onNavigate && onNavigate('network-direct')}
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
              <Users size={16} />
              <span>Go to Direct Connections</span>
            </button>
          </div>
        )
      )}

      {/* Node Quick Inspector Dossier Modal */}
      {activeNodeModal && (
        <div className="net-modal-backdrop" onClick={() => setActiveNodeModal(null)}>
          <div className="net-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title-box">
                <h3>Tree Node Details (MySQL)</h3>
                <span>Generational Placement & Stats</span>
              </div>
              <button className="close-modal-btn" onClick={() => setActiveNodeModal(null)}>×</button>
            </div>

            <div className="modal-body">
              <div className="modal-profile-header">
                {activeNodeModal.avatar && activeNodeModal.avatar !== '/logo.png' ? (
                  <img
                    src={activeNodeModal.avatar}
                    alt={activeNodeModal.name}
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
                    display: (activeNodeModal.avatar && activeNodeModal.avatar !== '/logo.png') ? 'none' : 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)',
                    color: '#ffffff',
                    fontWeight: 800,
                    fontSize: 'var(--van-fs-h2)',
                    boxShadow: '0 8px 18px -2px rgba(37, 99, 235, 0.35)',
                  }}
                >
                  {activeNodeModal.name ? activeNodeModal.name.charAt(0).toUpperCase() : 'U'}
                </div>
                <div className="modal-header-meta">
                  <h2>{activeNodeModal.name}</h2>
                  <span className="code-tag">{activeNodeModal.id}</span>
                  <div className="modal-pills-row">
                    {activeNodeModal.level > 0 && activeNodeModal.level <= 2 && (
                      <span className={`gen-level-badge level-${activeNodeModal.level}`}>
                        {Number(activeNodeModal.level) === 1
                          ? 'Level 1 (Direct Commission)'
                          : `Level ${activeNodeModal.level}${activeNodeModal.overridePct && activeNodeModal.overridePct !== '0%' ? ` (${activeNodeModal.overridePct})` : ' (Level Commission)'}`}
                      </span>
                    )}
                    <span className={`rank-pill ${activeNodeModal.rankClass || 'rank-bronze'}`}>
                      {activeNodeModal.rank || 'Member'}
                    </span>
                    <span className={`status-pill ${activeNodeModal.status}`}>
                      {activeNodeModal.status ? activeNodeModal.status.toUpperCase() : 'ACTIVE'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="modal-specs-grid">
                <div className="spec-item">
                  <span className="spec-label">Sponsor / Parent Node</span>
                  <span className="spec-val text-purple">{activeNodeModal.sponsor || activeNodeModal.sponsorName || 'N/A'}</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Direct Sponsored Legs</span>
                  <span className="spec-val text-blue">{activeNodeModal.children ? activeNodeModal.children.length : (activeNodeModal.directsCount || 0)} Directs</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Personal Business Volume (BV)</span>
                  <span className="spec-val text-emerald">{formatBV(activeNodeModal.personalPv || activeNodeModal.personalBv || 0)}</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Group Turnover (BV)</span>
                  <span className="spec-val text-orange">{activeNodeModal.groupBvFormatted || formatINR(activeNodeModal.groupPv || activeNodeModal.groupBv || 0)}</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Enrolled Date</span>
                  <span className="spec-val">{activeNodeModal.joiningDate || 'N/A'}</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Income Tier</span>
                  <span className="spec-val text-purple">
                    {activeNodeModal.level === 0
                      ? 'Root Account'
                      : Number(activeNodeModal.level) === 1
                      ? 'Level 1 • Direct Commission'
                      : `Level ${activeNodeModal.level} • Level Commission${activeNodeModal.overridePct && activeNodeModal.overridePct !== '0%' ? ` (${activeNodeModal.overridePct})` : ''}`}
                  </span>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="net-btn btn-secondary"
                onClick={() => setActiveNodeModal(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="net-btn btn-primary"
                onClick={() => {
                  setActiveNodeModal(null);
                  if (onNavigate) onNavigate('network-team');
                }}
              >
                View 2-Level Team Directory
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default GenealogyTreePage;