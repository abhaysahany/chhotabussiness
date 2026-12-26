import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Film,
  Home,
  Image as ImageIcon,
  Layers,
  Lock,
  MessageCircle,
  Plus,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  XCircle,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout';
import MultiChannelShareModal from '../../components/marketing/MultiChannelShareModal';
import { useAuth } from '../../context/AuthContext';
import { API_BASE, apiRequest, getStoredToken } from '../../services/api';
import '../StrategyManagement.css';
import './ContentHub.css';

const STATUS_BADGE = {
  approved: { bg: '#ecfdf5', color: '#047857', border: '#a7f3d0', label: 'Approved' },
  pending: { bg: '#fffbeb', color: '#b45309', border: '#fde68a', label: 'Pending Approval' },
  rejected: { bg: '#fef2f2', color: '#b91c1c', border: '#fecaca', label: 'Rejected' },
};

export default function ContentHub() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [tab, setTab] = useState('all'); // all | upload | submissions
  const [typeFilter, setTypeFilter] = useState('all'); // all | image | text | video
  const [searchQuery, setSearchQuery] = useState('');
  const [categories, setCategories] = useState([]);
  const [savedItems, setSavedItems] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [shareItem, setShareItem] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Quick Upload Form State
  const [contentType, setContentType] = useState('image');
  const [categoryId, setCategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [textBody, setTextBody] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [catRes, libRes, subRes] = await Promise.all([
        apiRequest('/mt/categories'),
        apiRequest('/mt/library'),
        apiRequest('/mt/my-submissions'),
      ]);
      setCategories(catRes.categories || []);
      setSavedItems(libRes.items || []);
      setSubmissions(subRes.submissions || []);
    } catch (err) {
      setError(err.message || 'Failed to load content hub.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleDeleteSaved = async (item) => {
    if (!window.confirm(`Delete "${item.title}"?`)) return;
    setError('');
    try {
      await apiRequest(`/mt/library/${item.id}`, { method: 'DELETE' });
      setNotice(`Deleted "${item.title}".`);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Could not delete item.');
    }
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const fd = new FormData();
      fd.append('category_id', categoryId);
      fd.append('content_type', contentType);
      fd.append('title', title.trim());
      if (caption.trim()) fd.append('default_caption', caption.trim());
      if (contentType === 'text') fd.append('text_body', textBody);
      if (contentType === 'image' && file) fd.append('image', file);
      if (contentType === 'video') {
        if (file) fd.append('video', file);
        else if (videoUrl.trim()) fd.append('video_url', videoUrl.trim());
      }

      const token = getStoredToken();
      const res = await fetch(`${API_BASE}/mt/submissions`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Upload failed.');

      setTitle('');
      setCaption('');
      setTextBody('');
      setVideoUrl('');
      setFile(null);
      setNotice(
        isAdmin
          ? 'Content uploaded & auto-approved! Ready to share anywhere.'
          : 'Content submitted for Admin Approval! Once approved, you can share it anywhere.'
      );
      setTab('submissions');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Could not upload content.');
    } finally {
      setUploading(false);
    }
  };

  // Merge Saved Designs + Submitted Uploads into one unified list
  const unifiedList = [
    ...savedItems.map((item) => ({
      uid: `saved-${item.id}`,
      id: item.id,
      source: 'Created Design',
      content_type: item.content_type,
      title: item.title,
      category_name: item.category?.name || 'Custom',
      image_path: item.image_path,
      text_body: item.text_body,
      approval_status: item.meta?.approval_status || 'approved',
      rejection_reason: item.meta?.rejection_reason || null,
      raw: item,
      canShareModal: true,
      created_at: item.created_at,
    })),
    ...submissions.map((item) => ({
      uid: `sub-${item.id}`,
      id: item.id,
      source: 'Uploaded Content',
      content_type: item.content_type,
      title: item.title,
      category_name: item.category?.name || 'General',
      image_path: item.image_path,
      text_body: item.text_body,
      approval_status: item.approval_status || 'pending',
      rejection_reason: item.rejection_reason || null,
      raw: item,
      canShareModal: false,
      created_at: item.created_at,
    })),
  ].sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));

  const approvedCount = unifiedList.filter((i) => i.approval_status === 'approved').length;
  const pendingCount = unifiedList.filter((i) => i.approval_status === 'pending').length;
  const rejectedCount = unifiedList.filter((i) => i.approval_status === 'rejected').length;

  const totalCount = unifiedList.length;
  const pctOf = (n) => (totalCount > 0 ? Math.min(100, Math.round((n / totalCount) * 100)) : 0);

  const visibleList = unifiedList.filter((i) => {
    if (tab === 'submissions' && i.source !== 'Uploaded Content') return false;
    if (typeFilter !== 'all' && i.content_type !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        String(i.title || '').toLowerCase().includes(q) ||
        String(i.category_name || '').toLowerCase().includes(q) ||
        String(i.source || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const kpiCards = [
    {
      label: 'Total Content',
      val: totalCount,
      meta: `${savedItems.length} created • ${submissions.length} uploaded`,
      pct: 100,
      color: '#2563eb',
      iconBg: '#eff6ff',
      border: '#bfdbfe',
      glow: 'rgba(37, 99, 235, 0.16)',
      Icon: Layers,
    },
    {
      label: 'Approved (Shareable)',
      val: approvedCount,
      meta: `${pctOf(approvedCount)}% ready to share`,
      pct: pctOf(approvedCount),
      color: '#059669',
      iconBg: '#ecfdf5',
      border: '#a7f3d0',
      glow: 'rgba(16, 185, 129, 0.18)',
      Icon: CheckCircle2,
    },
    {
      label: 'Pending Approval',
      val: pendingCount,
      meta: `${pctOf(pendingCount)}% awaiting admin review`,
      pct: pctOf(pendingCount),
      color: '#d97706',
      iconBg: '#fffbeb',
      border: '#fde68a',
      glow: 'rgba(245, 158, 11, 0.18)',
      Icon: Clock,
    },
    {
      label: 'Rejected',
      val: rejectedCount,
      meta: `${pctOf(rejectedCount)}% need revision`,
      pct: pctOf(rejectedCount),
      color: '#dc2626',
      iconBg: '#fef2f2',
      border: '#fecaca',
      glow: 'rgba(239, 68, 68, 0.16)',
      Icon: XCircle,
    },
  ];

  return (
    <AppLayout>
      <div className="ch-root">
      <div className="breadcrumb-trail" style={{ marginBottom: 0 }}>
        <button type="button" className="breadcrumb-link" onClick={() => navigate('/dashboard')}>
          <Home size={12} />
          <span>Home</span>
        </button>
        <ChevronRight size={12} />
        <span>Marketing Tools</span>
        <ChevronRight size={12} />
        <span className="breadcrumb-current">Content Hub</span>
      </div>

      {/* Premium Hero Header */}
      <div className="ch-hero">
        <div className="ch-hero-left">
          <div className="ch-hero-icon">
            <Layers size={22} />
          </div>
          <div>
            <span className="ch-hero-badge">
              <ShieldCheck size={11} /> Unified Content Studio
            </span>
            <h1 className="ch-hero-title">Content Hub (Create, Upload &amp; Track)</h1>
            <p className="ch-hero-sub">
              Manage all Image, Text &amp; Video templates in one place — Admin approval required before sharing.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={() => navigate('/marketing-tools/generate-image?editor=1')}>
            <Wand2 size={14} />
            <span>Create Image</span>
          </button>
          <button
            type="button"
            className="btn btn-outline"
            style={{ borderColor: '#86efac', color: '#15803d', backgroundColor: '#f0fdf4' }}
            onClick={() => navigate('/campaigns/whatsapp')}
          >
            <MessageCircle size={14} />
            <span>WhatsApp Share</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={() => setTab('upload')}>
            <Upload size={14} />
            <span>Upload Content</span>
          </button>
        </div>
      </div>

      {/* 3-Step Premium Connected Flow Widgets */}
      <div className="ch-flow-strip">
        <div className="ch-flow-card">
          <span className="ch-flow-num">1</span>
          <div>
            <div className="ch-flow-title">Create or Upload</div>
            <div className="ch-flow-desc">Design posters or upload images &amp; videos</div>
          </div>
        </div>
        <div className="ch-flow-card">
          <span className="ch-flow-num amber">2</span>
          <div>
            <div className="ch-flow-title">Admin Approval</div>
            <div className="ch-flow-desc">Locked from sharing until approved</div>
          </div>
        </div>
        <div className="ch-flow-card">
          <span className="ch-flow-num green">3</span>
          <div>
            <div className="ch-flow-title">WhatsApp &amp; Social</div>
            <div className="ch-flow-desc">Share approved content anywhere in 1 click</div>
          </div>
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}
      {notice && (
        <div
          style={{
            padding: '10px 14px',
            borderRadius: 10,
            background: '#ecfdf5',
            border: '1px solid #a7f3d0',
            color: '#047857',
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <CheckCircle2 size={16} />
          <span>{notice}</span>
        </div>
      )}

      {/* 4 Premium KPI Widgets */}
      <div className="ch-kpi-grid">
        {kpiCards.map((k) => {
          const Icon = k.Icon;
          return (
            <div
              key={k.label}
              className="ch-kpi-card"
              style={{
                '--ch-color': k.color,
                '--ch-icon-bg': k.iconBg,
                '--ch-border': k.border,
                '--ch-glow': k.glow,
              }}
            >
              <div className="ch-kpi-top">
                <div>
                  <div className="ch-kpi-label">{k.label}</div>
                  <div className="ch-kpi-val">{k.val}</div>
                </div>
                <div className="ch-kpi-icon">
                  <Icon size={19} />
                </div>
              </div>
              <div className="ch-kpi-meta">{k.meta}</div>
              <div className="ch-kpi-track">
                <div className="ch-kpi-fill" style={{ width: `${k.pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Tabs Toolbar */}
      <div className="ch-tabs-bar">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            { key: 'all', label: `All Content (${unifiedList.length})`, icon: Sparkles },
            { key: 'upload', label: 'Upload Content', icon: Upload },
            { key: 'submissions', label: `My Submissions (${submissions.length})`, icon: Clock },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                className={active ? 'btn btn-primary' : 'btn btn-ghost'}
                style={{ height: 34, padding: '0 14px', fontSize: 12.5 }}
                onClick={() => setTab(t.key)}
              >
                <Icon size={14} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
        <button type="button" className="btn btn-outline" style={{ height: 32, padding: '0 10px', fontSize: 12 }} onClick={loadAll}>
          <RefreshCw size={13} className={loading ? 'spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* ALL CONTENT GRID */}
      {(tab === 'all' || tab === 'submissions') && (
        <div className="ch-content-shell">
          <div className="ch-filter-row">
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { key: 'all', label: 'All Types' },
                { key: 'image', label: 'Image Templates' },
                { key: 'text', label: 'Text Templates' },
                { key: 'video', label: 'Video Library' },
              ].map((ft) => (
                <button
                  key={ft.key}
                  type="button"
                  className={typeFilter === ft.key ? 'btn btn-primary' : 'btn btn-outline'}
                  style={{ height: 30, padding: '0 12px', fontSize: 12 }}
                  onClick={() => setTypeFilter(ft.key)}
                >
                  {ft.label}
                </button>
              ))}
            </div>
            <div style={{ position: 'relative' }}>
              <Search size={13} style={{ position: 'absolute', left: 10, top: 10, color: '#64748b' }} />
              <input
                type="text"
                className="form-input"
                placeholder="Search title, category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ height: 33, paddingLeft: 30, width: 215, fontSize: 12.5 }}
              />
            </div>
          </div>

          {loading ? (
            <div className="ch-media-grid">
              {[1, 2, 3, 4].map((n) => <div key={n} className="ch-skeleton" />)}
            </div>
          ) : visibleList.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#64748b' }}>
              <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>No content found</div>
              <p style={{ fontSize: 13, marginBottom: 14 }}>Create an image design, write text content, or upload new media.</p>
              <button type="button" className="btn btn-primary" onClick={() => setTab('upload')}>
                <Plus size={14} />
                <span>Upload Content</span>
              </button>
            </div>
          ) : (
            <div className="ch-media-grid">
              {visibleList.map((item) => {
                const st = STATUS_BADGE[item.approval_status] || STATUS_BADGE.pending;
                const isApproved = item.approval_status === 'approved';
                return (
                  <div key={item.uid} className="ch-media-card">
                    {item.content_type === 'image' && item.image_path ? (
                      <img src={item.image_path} alt={item.title} style={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', display: 'block', background: '#f8fafc' }} />
                    ) : (
                      <div style={{ height: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 14, background: '#f8fafc', color: '#475569', fontSize: 12.5, textAlign: 'center' }}>
                        {item.content_type === 'video' ? (
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                            <Film size={28} color="#2563eb" />
                            <span>Video Content</span>
                          </div>
                        ) : (
                          <div style={{ overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 5, WebkitBoxOrient: 'vertical' }}>
                            {item.text_body || 'Text content'}
                          </div>
                        )}
                      </div>
                    )}
                    <div style={{ padding: 12, flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 6 }}>
                        <div style={{ fontWeight: 700, fontSize: 13 }}>{item.title}</div>
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 700,
                            padding: '2px 7px',
                            borderRadius: 999,
                            whiteSpace: 'nowrap',
                            background: st.bg,
                            color: st.color,
                            border: `1px solid ${st.border}`,
                          }}
                        >
                          {item.approval_status === 'rejected' && <XCircle size={10} style={{ verticalAlign: 'middle', marginRight: 2 }} />}
                          {st.label}
                        </span>
                      </div>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>
                        {item.source} • {item.category_name}
                      </div>
                      {item.approval_status === 'rejected' && item.rejection_reason && (
                        <div style={{ fontSize: 11, color: '#b91c1c' }}>Reason: {item.rejection_reason}</div>
                      )}
                      <div style={{ display: 'flex', gap: 6, marginTop: 'auto', paddingTop: 6 }}>
                        {item.content_type === 'image' && item.image_path && (
                          <a href={item.image_path} download={`${item.title}.png`} className="btn btn-outline" style={{ height: 29, padding: '0 9px', fontSize: 12, textDecoration: 'none' }}>
                            <Download size={12} />
                            <span>Save</span>
                          </a>
                        )}
                        {item.canShareModal && (
                          <>
                            <button
                              type="button"
                              className={isApproved ? 'btn btn-primary' : 'btn btn-outline'}
                              disabled={!isApproved}
                              style={{ height: 29, padding: '0 10px', fontSize: 12, opacity: isApproved ? 1 : 0.65, cursor: isApproved ? 'pointer' : 'not-allowed' }}
                              onClick={() => isApproved && setShareItem(item.raw)}
                              title={isApproved ? 'Share anywhere' : 'Waiting for Admin approval before sharing'}
                            >
                              {isApproved ? <Share2 size={12} /> : <Lock size={12} />}
                              <span>{isApproved ? 'Share' : 'Pending'}</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline"
                              style={{ height: 29, padding: '0 8px', color: '#dc2626', borderColor: '#fecaca' }}
                              onClick={() => handleDeleteSaved(item.raw)}
                              title="Delete content"
                            >
                              <Trash2 size={12} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* INLINE UPLOAD CONTENT TAB */}
      {tab === 'upload' && (
        <form className="surface-card" style={{ padding: 22, maxWidth: 680 }} onSubmit={handleUploadSubmit}>
          <h2 style={{ margin: '0 0 14px', fontSize: 15, fontWeight: 700 }}>
            Upload Content {!isAdmin && '(Sent for Admin Approval)'}
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Content Type *</label>
              <select className="form-select" value={contentType} onChange={(e) => { setContentType(e.target.value); setFile(null); }}>
                <option value="image">Image</option>
                <option value="text">Text</option>
                <option value="video">Video</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select className="form-select" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">Select category</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input className="form-input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Festive Offer Banner" />
          </div>
          {contentType === 'image' && (
            <div className="form-group">
              <label className="form-label">Image File *</label>
              <input type="file" accept="image/*" required className="form-input" style={{ paddingTop: 6 }} onChange={(e) => setFile(e.target.files?.[0] || null)} />
            </div>
          )}
          {contentType === 'text' && (
            <div className="form-group">
              <label className="form-label">Text Content *</label>
              <textarea className="form-textarea" rows={4} required value={textBody} onChange={(e) => setTextBody(e.target.value)} placeholder="Write your marketing text..." />
            </div>
          )}
          {contentType === 'video' && (
            <>
              <div className="form-group">
                <label className="form-label">Upload Video File (MP4/WebM)</label>
                <input type="file" accept="video/mp4,video/webm,video/quicktime" className="form-input" style={{ paddingTop: 6 }} onChange={(e) => setFile(e.target.files?.[0] || null)} />
              </div>
              <div className="form-group">
                <label className="form-label">Or YouTube Video URL</label>
                <input type="url" className="form-input" value={videoUrl} onChange={(e) => setVideoUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." />
              </div>
            </>
          )}
          <div className="form-group">
            <label className="form-label">Default Caption (optional)</label>
            <input className="form-input" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Caption for WhatsApp / Social share..." />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-outline" onClick={() => setTab('all')}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={uploading}>
              <Upload size={14} />
              <span>{uploading ? 'Submitting...' : isAdmin ? 'Upload & Publish' : 'Submit for Admin Approval'}</span>
            </button>
          </div>
        </form>
      )}

      </div>
      <MultiChannelShareModal item={shareItem} onClose={() => setShareItem(null)} />
    </AppLayout>
  );
}
