import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Globe,
  Copy,
  Check,
  ExternalLink,
  Sparkles,
  CheckCircle2,
  Link2,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';
import { useBranding } from '../utils/branding';
import { getBusinessLinks } from '../api/userSocialNetworkService';
import DataTable from '../components/common/DataTable';
import './social/SocialNetworks.css';
import './UserSocialPlatformsPage.css';

const sanitizeSafeHttpUrl = (value) => {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
};

function UserSocialPlatformsPage() {
  const { appName } = useBranding();
  const [platforms, setPlatforms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toastMessage, setToastMessage] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const toastTimerRef = useRef(null);
  const copiedTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 2800);
  };

  const loadPlatforms = useCallback(async (showSpinner = true) => {
    try {
      if (showSpinner) setLoading(true);
      setError('');
      const res = await getBusinessLinks();
      if (res?.status === 'success') {
        const fetched = Array.isArray(res.links) ? res.links : [];
        setPlatforms(
          fetched.filter((item) => Boolean(sanitizeSafeHttpUrl(item?.url)))
        );
      } else {
        setError(res?.message || 'Could not load social platform records.');
      }
    } catch (err) {
      console.error('Error fetching social platform records:', err);
      setError(
        err.response?.data?.message ||
          'Unable to load social platform links right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const initPlatforms = async () => {
      try {
        const res = await getBusinessLinks();
        if (!active) return;
        if (res?.status === 'success') {
          const fetched = Array.isArray(res.links) ? res.links : [];
          setPlatforms(
            fetched.filter((item) => Boolean(sanitizeSafeHttpUrl(item?.url)))
          );
          setError('');
        } else {
          setError(res?.message || 'Could not load social platform records.');
        }
      } catch (err) {
        if (!active) return;
        console.error('Error fetching social platform records:', err);
        setError(
          err.response?.data?.message ||
            'Unable to load social platform links right now. Please try again.'
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    initPlatforms();

    return () => {
      active = false;
    };
  }, []);

  const fallbackCopy = useCallback((text, name) => {
    try {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-9999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      showToast(`Copied ${name} link to clipboard!`);
    } catch {
      showToast(`Link: ${text}`);
    }
  }, []);

  const copyPlatformLink = useCallback(
    (item) => {
      const safeUrl = sanitizeSafeHttpUrl(item?.url);
      if (!safeUrl) return;
      setCopiedId(item.id);
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopiedId(null), 2400);

      const label = item.platform || item.title || 'Social Platform';
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard
          .writeText(safeUrl)
          .then(() => showToast(`Copied ${label} link to clipboard!`))
          .catch(() => fallbackCopy(safeUrl, label));
      } else {
        fallbackCopy(safeUrl, label);
      }
    },
    [fallbackCopy]
  );

  const columns = useMemo(
    () => [
      {
        header: '#',
        accessor: 'id',
        width: '56px',
        align: 'center',
        sortable: false,
        render: (_, __, rowIndex) => (
          <span style={{ fontWeight: 700, color: '#64748b' }}>
            {rowIndex + 1}
          </span>
        ),
      },
      {
        header: 'Platform',
        accessor: (row) => row.platform || 'Business Link',
        render: (val) => (
          <span className="van-sn-platform-pill">
            <Globe size={13} style={{ marginRight: '0.35rem' }} aria-hidden="true" />
            <span>{val}</span>
          </span>
        ),
      },
      {
        header: 'Title & Handle',
        accessor: (row) =>
          [row.title, row.handle, row.followers].filter(Boolean).join(' '),
        render: (_, row) => (
          <div style={{ minWidth: '170px' }}>
            <div style={{ fontWeight: 700, color: '#0b192c', lineHeight: 1.35 }}>
              {row.title || row.platform || 'Social Channel'}
            </div>
            {(row.handle || row.followers) && (
              <div className="van-sn-link-meta" style={{ marginTop: '0.25rem' }}>
                {row.handle && (
                  <span>
                    {row.handle_label || 'Handle'}:{' '}
                    <strong>{row.handle}</strong>
                  </span>
                )}
                {row.followers && (
                  <span>
                    {row.followers_label || 'Audience'}:{' '}
                    <strong>{row.followers}</strong>
                  </span>
                )}
              </div>
            )}
          </div>
        ),
      },
      {
        header: 'Description',
        accessor: 'description',
        render: (val) => (
          <div
            style={{
              maxWidth: '280px',
              minWidth: '180px',
              fontSize: '0.83rem',
              color: '#475569',
              lineHeight: 1.45,
              whiteSpace: 'normal',
            }}
          >
            {val || '—'}
          </div>
        ),
      },
      {
        header: 'URL',
        accessor: 'url',
        render: (val) => {
          const safeUrl = sanitizeSafeHttpUrl(val);
          if (!safeUrl) return '—';
          return (
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="van-sn-link-anchor"
              style={{ maxWidth: '260px', whiteSpace: 'normal', wordBreak: 'break-all' }}
            >
              <Link2 size={13} style={{ flexShrink: 0 }} aria-hidden="true" />
              <span>{safeUrl}</span>
            </a>
          );
        },
      },
      {
        header: 'Status',
        accessor: 'status',
        align: 'center',
        render: (val) => {
          const statusText = val ? String(val) : 'active';
          const isActive =
            statusText.toLowerCase() === 'active' ||
            statusText.toLowerCase() === 'published';
          return (
            <span
              className={`van-sn-status-pill ${isActive ? 'is-active' : 'is-pending'}`}
              style={{ textTransform: 'capitalize' }}
            >
              <CheckCircle2 size={12} aria-hidden="true" />
              <span>{statusText}</span>
            </span>
          );
        },
      },
      {
        header: 'Actions',
        accessor: 'actions',
        sortable: false,
        align: 'center',
        render: (_, row) => {
          const safeUrl = sanitizeSafeHttpUrl(row.url);
          const safeEmbedUrl = sanitizeSafeHttpUrl(row.embed_url);
          const isCopied = copiedId === row.id;

          return (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                flexWrap: 'wrap',
                justifyContent: 'center',
              }}
            >
              <button
                type="button"
                onClick={() => copyPlatformLink(row)}
                className={`van-sn-copy-btn ${isCopied ? 'is-copied' : ''}`}
                style={{ padding: '0.4rem 0.72rem', fontSize: '0.76rem' }}
                aria-label={`Copy URL for ${row.title || row.platform}`}
              >
                {isCopied ? <Check size={13} /> : <Copy size={13} />}
                <span>{isCopied ? 'Copied' : 'Copy'}</span>
              </button>

              {safeEmbedUrl && (
                <a
                  href={safeEmbedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="van-sn-copy-btn"
                  style={{
                    padding: '0.4rem 0.72rem',
                    fontSize: '0.76rem',
                    textDecoration: 'none',
                  }}
                  aria-label={`Watch video for ${row.title || row.platform} in a new tab`}
                >
                  <span>Video</span>
                  <ExternalLink size={12} />
                </a>
              )}

              {safeUrl && (
                <a
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="van-sn-visit-anchor"
                  style={{
                    padding: '0.42rem 0.85rem',
                    fontSize: '0.76rem',
                    flex: '0 0 auto',
                  }}
                  aria-label={`Visit ${row.title || row.platform} in a new tab`}
                >
                  <span>Visit Link</span>
                  <ExternalLink size={13} />
                </a>
              )}
            </div>
          );
        },
      },
    ],
    [copiedId, copyPlatformLink]
  );

  const activeCount = platforms.filter((item) => {
    const s = String(item.status || 'active').toLowerCase();
    return s === 'active' || s === 'published';
  }).length;

  return (
    <div className="page-container van-social-page">
      {toastMessage && (
        <div className="van-social-toast" role="status" aria-live="polite">
          <span className="van-social-toast-icon" aria-hidden="true">
            <Check size={13} strokeWidth={3} />
          </span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hero Header Banner */}
      <div className="van-catalog-hero-3d van-social-hero">
        <div className="van-catalog-hero-content">
          <div className="van-catalog-hero-icon-orb" aria-hidden="true">
            <Globe size={30} strokeWidth={2.2} />
          </div>
          <div>
            <div className="van-catalog-hero-badge">
              <span className="van-social-hero-dot" aria-hidden="true" />
              <Sparkles size={13} aria-hidden="true" />
              <span>Social Networks • Social Platform</span>
            </div>
            <h1 className="van-catalog-hero-title">Social Platform</h1>
            <p className="van-catalog-hero-desc">
              Verified official social media channels and business links configured for{' '}
              {appName || 'Vyapar AdNET'}.
            </p>
          </div>
        </div>

        <div className="van-catalog-hero-stats">
          <div className="van-catalog-stat-chip">
            <div className="van-catalog-stat-chip-val">{platforms.length}</div>
            <div className="van-catalog-stat-chip-lbl">Platforms</div>
          </div>
          <div className="van-catalog-stat-chip">
            <div className="van-catalog-stat-chip-val van-social-stat-cyan">
              {activeCount}
            </div>
            <div className="van-catalog-stat-chip-lbl">Active Links</div>
          </div>
          <button
            type="button"
            onClick={() => loadPlatforms(true)}
            disabled={loading}
            className="van-sn-refresh-btn"
            aria-label="Refresh social platforms"
          >
            <RefreshCw size={15} className={loading ? 'van-sn-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="van-sn-alert van-sn-alert--error" role="alert">
          <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
          <div style={{ flex: 1 }}>
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => loadPlatforms(true)}
            className="van-sn-copy-btn"
            style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
          >
            Try Again
          </button>
        </div>
      )}

      {/* Structured DataTable View */}
      <section className="van-sn-card" aria-label="Social Platforms Table">
        <div className="van-sn-card-accent" aria-hidden="true" />
        <div className="van-sn-card-header">
          <div>
            <h2 className="van-sn-card-title">Official Social Platform Links</h2>
            <p className="van-sn-card-subtitle">
              Live channels and verified URLs fetched from platform master settings
            </p>
          </div>
          <span className="van-sn-status-pill is-active">
            {platforms.length} Record{platforms.length === 1 ? '' : 's'}
          </span>
        </div>

        <DataTable
          columns={columns}
          data={platforms}
          loading={loading}
          defaultPageSize={10}
          pageSizeOptions={[5, 10, 25, 50]}
          searchPlaceholder="Search platform, title, handle, description, or URL..."
          emptyMessage="No active social platform links have been configured yet."
        />
      </section>
    </div>
  );
}

export default UserSocialPlatformsPage;
