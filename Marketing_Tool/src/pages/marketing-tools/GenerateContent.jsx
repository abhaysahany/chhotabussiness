import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  Copy,
  FileText,
  Home,
  Save,
  Search,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import AdvancedImageEditor from '../../components/editor/AdvancedImageEditor';
import AppLayout from '../../components/layout/AppLayout';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import '../WhatsappMarketing.css';
import './GenerateContent.css';

export default function GenerateContent({ modeFilter = '' }) {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [searchParams] = useSearchParams();
  const openEditorDirect = searchParams.get('editor') === '1' && modeFilter === 'image';
  const [autoOpened, setAutoOpened] = useState(false);

  // Save Details Modal state (opened when user clicks Save to Template Library in Image Editor)
  const [saveModal, setSaveModal] = useState(null); // { dataUrl, title, categoryId, subcategoryId, caption }

  const [categories, setCategories] = useState([]);
  const [contents, setContents] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [selectedSubcategoryId, setSelectedSubcategoryId] = useState('');
  const [contentTypeFilter, setContentTypeFilter] = useState(modeFilter);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Active editor item (null = browse mode)
  const [editingItem, setEditingItem] = useState(null);
  const [saving, setSaving] = useState(false);

  // Text editor state
  const [savedTitle, setSavedTitle] = useState('');
  const [editedTextBody, setEditedTextBody] = useState('');

  useEffect(() => {
    setContentTypeFilter(modeFilter);
    setEditingItem(null);
    setAutoOpened(false);
  }, [modeFilter]);

  const loadBrowseData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedCategoryId) params.set('category_id', selectedCategoryId);
      if (selectedSubcategoryId) params.set('subcategory_id', selectedSubcategoryId);
      if (contentTypeFilter) params.set('content_type', contentTypeFilter);
      if (search.trim()) params.set('search', search.trim());

      const [catRes, conRes] = await Promise.all([
        apiRequest('/mt/categories'),
        apiRequest(`/mt/contents${params.toString() ? `?${params.toString()}` : ''}`),
      ]);
      setCategories(catRes.categories || []);
      setContents(conRes.contents || []);
    } catch (err) {
      setError(err.message || 'Failed to load content templates.');
    } finally {
      setLoading(false);
    }
  }, [selectedCategoryId, selectedSubcategoryId, contentTypeFilter, search]);

  useEffect(() => {
    loadBrowseData();
  }, [loadBrowseData]);

  // Auto-open the image editor directly when coming from Template Library "Generate New Content"
  useEffect(() => {
    if (!openEditorDirect || loading || autoOpened || editingItem) return;
    const firstImage = contents.find((c) => c.content_type === 'image');
    const initial = firstImage || {
      id: null,
      category_id: categories[0]?.id ?? null,
      subcategory_id: null,
      content_type: 'image',
      title: 'New Design',
    };
    setEditingItem(initial);
    setSavedTitle(firstImage ? `${firstImage.title} (Custom)` : 'New Design');
    setAutoOpened(true);
  }, [openEditorDirect, loading, autoOpened, editingItem, contents, categories]);

  const activeCategory = categories.find((c) => String(c.id) === String(selectedCategoryId));
  const visibleSubcategories = activeCategory?.subcategories || [];

  const openEditor = (item) => {
    setEditingItem(item);
    setNotice('');
    setError('');
    setSavedTitle(`${item.title} (Custom)`);
    if (item.content_type === 'text') {
      setEditedTextBody(item.text_body || '');
    }
  };

  const handleSaveImageDesign = (title, dataUrl) => {
    if (!editingItem) return;
    setError('');
    setNotice('');
    setSaveModal({
      dataUrl,
      title: title || editingItem.title || 'New Design',
      categoryId: editingItem.category_id ? String(editingItem.category_id) : (categories[0]?.id ? String(categories[0].id) : ''),
      subcategoryId: editingItem.subcategory_id ? String(editingItem.subcategory_id) : '',
      caption: '',
    });
  };

  const handleConfirmSaveImage = async (e) => {
    e.preventDefault();
    if (!saveModal || !editingItem) return;
    if (!saveModal.title.trim()) {
      setError('Please enter a template title.');
      return;
    }
    if (!saveModal.categoryId) {
      setError('Please select a category.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await apiRequest('/mt/library', {
        method: 'POST',
        body: JSON.stringify({
          source_content_id: editingItem.id,
          category_id: Number(saveModal.categoryId),
          subcategory_id: saveModal.subcategoryId ? Number(saveModal.subcategoryId) : null,
          content_type: 'image',
          title: saveModal.title.trim(),
          text_body: saveModal.caption.trim() || null,
          image_data: saveModal.dataUrl,
          meta: saveModal.caption.trim() ? { share_caption: saveModal.caption.trim() } : {},
        }),
      });
      setSaveModal(null);
      setNotice(
        isAdmin
          ? 'Saved & Approved! Your template is live in Content Hub and ready to share.'
          : 'Submitted for Admin Approval! Once Root Admin approves it, you can share it anywhere.'
      );
    } catch (err) {
      setError(err.message || 'Could not save template.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveText = async (e) => {
    e.preventDefault();
    if (!editingItem) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await apiRequest('/mt/library', {
        method: 'POST',
        body: JSON.stringify({
          source_content_id: editingItem.id,
          category_id: editingItem.category_id,
          subcategory_id: editingItem.subcategory_id,
          content_type: 'text',
          title: savedTitle.trim() || editingItem.title,
          text_body: editedTextBody,
        }),
      });
      setNotice('Saved! Your modified text is now in your Text Library.');
    } catch (err) {
      setError(err.message || 'Could not save text.');
    } finally {
      setSaving(false);
    }
  };

  if (editingItem) {
    if (editingItem.content_type === 'image') {
      return (
        <AppLayout fullBleed>
          {error && (
            <div className="alert-error" style={{ margin: '8px 16px 0' }}>
              {error}
            </div>
          )}
          {notice && (
            <div
              className="alert-success"
              style={{
                margin: '8px 16px 0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>{notice}</span>
              <button
                type="button"
                className="btn btn-outline"
                style={{ height: 28, fontSize: 12 }}
                onClick={() => navigate('/library/templates')}
              >
                Open Template Library
              </button>
            </div>
          )}
          <AdvancedImageEditor
            initialTemplate={editingItem}
            templates={contents}
            onBack={() => {
              if (openEditorDirect) {
                navigate('/marketing-tools/content-hub');
              } else {
                setEditingItem(null);
              }
            }}
            onSaveToLibrary={handleSaveImageDesign}
            saving={saving}
          />

          {/* SAVE TEMPLATE DETAILS MODAL (Title, Category, Subcategory, Caption -> Approval) */}
          {saveModal && (
            <div className="modal-backdrop" onClick={() => !saving && setSaveModal(null)}>
              <div className="modal-card" style={{ maxWidth: 540, maxHeight: '92vh' }} onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                  <div>
                    <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>
                      {isAdmin ? 'Save & Publish Template' : 'Submit Template for Approval'}
                    </h2>
                    <p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>
                      {isAdmin
                        ? 'Add title, category & caption before saving to Content Hub.'
                        : 'Root Admin will review & approve before you can share this design.'}
                    </p>
                  </div>
                  <button type="button" className="header-icon-btn" onClick={() => !saving && setSaveModal(null)}>
                    <X size={16} />
                  </button>
                </div>

                <form onSubmit={handleConfirmSaveImage}>
                  <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto' }}>
                    <div style={{ display: 'flex', justifyContent: 'center', padding: 10, borderRadius: 10, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
                      <img
                        src={saveModal.dataUrl}
                        alt="Design preview"
                        style={{ maxHeight: 160, maxWidth: '100%', objectFit: 'contain', borderRadius: 6 }}
                      />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Template Title *</label>
                      <input
                        className="form-input"
                        required
                        value={saveModal.title}
                        onChange={(e) => setSaveModal({ ...saveModal, title: e.target.value })}
                        placeholder="e.g. Diwali Special Offer"
                        maxLength={180}
                      />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Category *</label>
                        <select
                          className="form-select"
                          required
                          value={saveModal.categoryId}
                          onChange={(e) => setSaveModal({ ...saveModal, categoryId: e.target.value, subcategoryId: '' })}
                        >
                          <option value="">Select category</option>
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>{c.name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Subcategory (Optional)</label>
                        <select
                          className="form-select"
                          value={saveModal.subcategoryId}
                          onChange={(e) => setSaveModal({ ...saveModal, subcategoryId: e.target.value })}
                        >
                          <option value="">None</option>
                          {(categories.find((c) => String(c.id) === String(saveModal.categoryId))?.subcategories || []).map((sc) => (
                            <option key={sc.id} value={sc.id}>{sc.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Caption / Description (Optional)</label>
                      <textarea
                        className="form-textarea"
                        rows={2}
                        value={saveModal.caption}
                        onChange={(e) => setSaveModal({ ...saveModal, caption: e.target.value })}
                        placeholder="Caption to use when sharing on WhatsApp or Social Media..."
                      />
                    </div>
                  </div>

                  <div className="modal-footer">
                    <button type="button" className="btn btn-outline" disabled={saving} onClick={() => setSaveModal(null)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary" disabled={saving}>
                      <Save size={14} />
                      <span>
                        {saving
                          ? 'Saving...'
                          : isAdmin
                            ? 'Save & Publish Template'
                            : 'Submit for Admin Approval'}
                      </span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </AppLayout>
      );
    }

    return (
      <AppLayout>
        <div className="breadcrumb-trail">
          <button type="button" className="breadcrumb-link" onClick={() => navigate('/dashboard')}>
            <Home size={12} />
            <span>Home</span>
          </button>
          <ChevronRight size={12} />
          <button type="button" className="breadcrumb-link" onClick={() => setEditingItem(null)}>
            <span>Generate Content</span>
          </button>
          <ChevronRight size={12} />
          <span className="breadcrumb-current">Text Editor</span>
        </div>

        {error && <div className="alert-error">{error}</div>}
        {notice && (
          <div className="alert-success" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{notice}</span>
            <button
              type="button"
              className="btn btn-outline"
              style={{ height: 30, fontSize: 12 }}
              onClick={() => navigate('/library/texts')}
            >
              Open Library
            </button>
          </div>
        )}

        <form onSubmit={handleSaveText} className="surface-card" style={{ padding: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 10 }}>
              <button type="button" className="btn btn-ghost" onClick={() => setEditingItem(null)}>
                <ArrowLeft size={15} />
                <span>Back to Templates</span>
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button type="button" className="btn btn-outline" onClick={() => navigator.clipboard?.writeText(editedTextBody)}>
                  <Copy size={14} />
                  <span>Copy Text</span>
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  <Save size={14} />
                  <span>{saving ? 'Saving...' : 'Save to Text Library'}</span>
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <div className="form-group">
                  <label className="form-label">Saved Title *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="Enter title for your modified text"
                    value={savedTitle}
                    onChange={(e) => setSavedTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Edit Text Content *</label>
                  <textarea
                    className="form-input"
                    style={{ height: 220, paddingTop: 10 }}
                    placeholder="Customize the message text..."
                    value={editedTextBody}
                    onChange={(e) => setEditedTextBody(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div style={{ background: 'var(--bg-canvas)', border: '1px solid var(--border-color)', borderRadius: 8, padding: 18 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 10 }}>
                  LIVE TEXT PREVIEW
                </div>
                <div style={{ background: '#fff', border: '1px solid var(--border-color)', borderRadius: 8, padding: 16, whiteSpace: 'pre-wrap', minHeight: 220, lineHeight: 1.6 }}>
                  {editedTextBody || 'Your modified text preview will appear here...'}
                </div>
              </div>
            </div>
          </form>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="breadcrumb-trail">
        <button type="button" className="breadcrumb-link" onClick={() => navigate('/dashboard')}>
          <Home size={12} />
          <span>Home</span>
        </button>
        <ChevronRight size={12} />
        <span>Marketing Tools</span>
        <ChevronRight size={12} />
        <span className="breadcrumb-current">
          {modeFilter === 'image' ? 'Image Content' : modeFilter === 'text' ? 'Text Content' : 'Generate Content'}
        </span>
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
            <Wand2 size={18} />
          </div>
          <h1 className="page-title">
            {modeFilter === 'image'
              ? 'Image Content Generation'
              : modeFilter === 'text'
              ? 'Text Content Generation'
              : 'Generate Content'}
          </h1>
        </div>

        {!modeFilter && (
          <select
            className="form-select"
            value={contentTypeFilter}
            onChange={(e) => setContentTypeFilter(e.target.value)}
            style={{ width: 175, height: 36 }}
          >
            <option value="">All Content Types</option>
            <option value="image">Image Templates</option>
            <option value="text">Text Content</option>
          </select>
        )}
      </div>

      {error && <div className="alert-error">{error}</div>}

      <div className="surface-card">
        <div className="wa-category-bar">
          <div className="wa-category-pills">
            <button
              type="button"
              className={`wa-cat-pill ${selectedCategoryId === '' ? 'active' : ''}`}
              onClick={() => {
                setSelectedCategoryId('');
                setSelectedSubcategoryId('');
              }}
            >
              <Sparkles size={14} />
              <span>All</span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`wa-cat-pill ${String(selectedCategoryId) === String(cat.id) ? 'active' : ''}`}
                onClick={() => {
                  setSelectedCategoryId(String(cat.id));
                  setSelectedSubcategoryId('');
                }}
              >
                <span>{cat.name}</span>
              </button>
            ))}
          </div>

          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 11, color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-input"
              placeholder="Search templates or text..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ height: 36, paddingLeft: 32, width: 220 }}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading uploaded content...
          </div>
        ) : contents.length === 0 ? (
          <div style={{ padding: 44, textAlign: 'center', color: 'var(--text-muted)' }}>
            No content uploaded in this category yet.
          </div>
        ) : (
          <div className="wa-grid">
            {contents.map((item) =>
              item.content_type === 'image' ? (
                <div
                  key={item.id}
                  className="wa-card"
                  onClick={() => openEditor(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && openEditor(item)}
                >
                  <div className="wa-card-img-wrap">
                    <img src={item.image_path} alt={item.title} className="wa-card-img" />
                    <span className="wa-card-cta">
                      <span>Edit</span>
                      <ArrowRight size={13} />
                    </span>
                  </div>
                  <div className="wa-card-meta">
                    <div style={{ minWidth: 0 }}>
                      <div className="wa-card-title">{item.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Image · {item.category?.name}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  key={item.id}
                  className="wa-card"
                  style={{ padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
                  onClick={() => openEditor(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === 'Enter' && openEditor(item)}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span className="status-pill status-active">Text</span>
                      <FileText size={15} color="var(--primary)" />
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 6 }}>{item.title}</div>
                    <p style={{ margin: 0, fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 4, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {item.text_body}
                    </p>
                  </div>
                  <div style={{ marginTop: 12, fontSize: 12, fontWeight: 600, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span>Edit in Studio</span>
                    <ArrowRight size={13} />
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
