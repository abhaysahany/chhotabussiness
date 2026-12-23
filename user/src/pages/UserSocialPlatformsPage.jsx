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
  Search,
  PlayCircle,
} from 'lucide-react';
import { useBranding } from '../utils/branding';
import { getBusinessLinks } from '../api/userSocialNetworkService';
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

const getPlatformTheme = (platformName = '', url = '') => {
  const key = `${platformName} ${url}`.toLowerCase();
  if (key.includes('youtube') || key.includes('youtu.be')) {
    return {
      variant: 'youtube',
      label: platformName || 'YouTube',
      cta: 'Visit Channel',
      icon: (
        <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.54 12 3.54 12 3.54s-7.5 0-9.38.51A3.02 3.02 0 0 0 .5 6.19 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.81 3.02 3.02 0 0 0 2.12 2.14c1.88.51 9.38.51 9.38.51s7.5 0 9.38-.51a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.81zM9.6 15.6V8.4l6.24 3.6-6.24 3.6z" />
        </svg>
      ),
    };
  }
  if (key.includes('instagram')) {
    return {
      variant: 'instagram',
      label: platformName || 'Instagram',
      cta: 'Visit Profile',
      icon: (
        <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      ),
    };
  }
  if (key.includes('facebook') || key.includes('fb.com')) {
    return {
      variant: 'facebook',
      label: platformName || 'Facebook',
      cta: 'Visit Community',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M15.12 5.32H17V2.14A26.11 26.11 0 0 0 14.26 2c-2.72 0-4.58 1.66-4.58 4.7v2.62H6.61v3.56h3.07V22h3.68v-9.12h3.06l.46-3.56h-3.52V7.05c0-1.05.28-1.73 1.76-1.73z" />
        </svg>
      ),
    };
  }
  if (key.includes('whatsapp') || key.includes('wa.me')) {
    return {
      variant: 'whatsapp',
      label: platformName || 'WhatsApp',
      cta: 'Open WhatsApp',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      ),
    };
  }
  if (key.includes('linkedin')) {
    return {
      variant: 'linkedin',
      label: platformName || 'LinkedIn',
      cta: 'Visit LinkedIn',
      icon: (
        <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
        </svg>
      ),
    };
  }
  if (key.includes('telegram') || key.includes('t.me')) {
    return {
      variant: 'telegram',
      label: platformName || 'Telegram',
      cta: 'Join Telegram',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <line x1="22" y1="2" x2="11" y2="13" />
          <polygon points="22 2 15 22 11 13 2 9 22 2" />
        </svg>
      ),
    };
  }
  return {
    variant: 'default',
    label: platformName || 'Official Link',
    cta: 'Visit Link',
    icon: <Globe size={23} strokeWidth={2.1} aria-hidden="true" />,
  };
};

const formatCompactUrl = (safeUrl) => {
  try {
    const u = new URL(safeUrl);
    const host = u.hostname.replace(/^www\./i, '');
    const path = `${u.pathname}${u.search}`.replace(/\/$/, '');
    return `${host}${path}`;
  } catch {
    return safeUrl;
  }
};

function UserSocialPlatformsPage() {
  const { appName } = useBranding();
  const [platforms, setPlatforms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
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

  const filteredPlatforms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return platforms;
    return platforms.filter((item) =>
      [
        item.platform,
        item.title,
        item.handle,
        item.followers,
        item.description,
        item.url,
      ]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q))
    );
  }, [platforms, searchQuery]);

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

      {/* Toolbar */}
      <div className="van-social-toolbar">
        <div>
          <h2 className="van-social-toolbar-title">Official Social Channels</h2>
          <p className="van-social-toolbar-sub">
            Click any card to open the verified channel or copy its link in one click
          </p>
        </div>

        <div className="van-social-toolbar-right">
          {platforms.length > 0 && (
            <div className="van-social-search-wrap">
              <Search size={15} className="van-social-search-icon" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter channels..."
                className="van-social-search-input"
                aria-label="Filter social channels"
              />
            </div>
          )}
          <span className="van-sn-status-pill is-active">
            {filteredPlatforms.length} Channel{filteredPlatforms.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {/* Loading Skeletons */}
      {loading ? (
        <div className="van-social-grid" aria-busy="true" aria-label="Loading social platforms">
          {[1, 2, 3].map((n) => (
            <div key={n} className="van-social-card van-social-card--skeleton">
              <div className="van-social-card-accent" />
              <div className="van-social-skeleton-row">
                <div className="van-social-skeleton-icon" />
                <div className="van-social-skeleton-pill" />
              </div>
              <div className="van-social-skeleton-line lg" />
              <div className="van-social-skeleton-line md" />
              <div className="van-social-skeleton-box" />
              <div className="van-social-skeleton-btn" />
            </div>
          ))}
        </div>
      ) : filteredPlatforms.length === 0 ? (
        <div className="van-social-empty">
          <div className="van-social-empty-icon" aria-hidden="true">
            <Globe size={28} />
          </div>
          <h3 className="van-social-empty-title">
            {searchQuery.trim()
              ? 'No matching social channels found'
              : 'No active social platform links configured yet'}
          </h3>
          <p className="van-social-empty-desc">
            {searchQuery.trim()
              ? 'Try clearing your search filter to view all verified channels.'
              : 'Once configured by the administrator, official channels will appear here.'}
          </p>
          {searchQuery.trim() && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="van-social-copy-btn"
              style={{ marginTop: '0.5rem' }}
            >
              Clear Filter
            </button>
          )}
        </div>
      ) : (
        <div className="van-social-grid" role="list" aria-label="Official Social Platforms">
          {filteredPlatforms.map((item) => {
            const safeUrl = sanitizeSafeHttpUrl(item.url);
            const safeEmbedUrl = sanitizeSafeHttpUrl(item.embed_url);
            const theme = getPlatformTheme(item.platform, safeUrl);
            const isCopied = copiedId === item.id;
            const statusText = item.status ? String(item.status) : 'Active';
            const isActive =
              statusText.toLowerCase() === 'active' ||
              statusText.toLowerCase() === 'published';

            return (
              <article key={item.id || safeUrl} className="van-social-card" role="listitem">
                <div
                  className={`van-social-card-accent van-social-card-accent--${theme.variant}`}
                  aria-hidden="true"
                />

                {/* Top Row: Brand Icon + Platform Label & Status */}
                <div className="van-social-card-top">
                  <div className="van-social-brand-wrap">
                    <div
                      className={`van-social-icon-box van-social-icon-box--${theme.variant}`}
                      aria-hidden="true"
                    >
                      {theme.icon}
                    </div>
                    <span className="van-social-platform-tag">{theme.label}</span>
                  </div>

                  <span
                    className={`van-sn-status-pill ${isActive ? 'is-active' : 'is-pending'}`}
                    style={{ textTransform: 'capitalize' }}
                  >
                    <CheckCircle2 size={12} aria-hidden="true" />
                    <span>{statusText}</span>
                  </span>
                </div>

                {/* Title, Handle & Audience */}
                <div className="van-social-card-identity">
                  <h3 className="van-social-card-name">
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="van-social-card-link"
                    >
                      {item.title || theme.label}
                    </a>
                  </h3>

                  {(item.handle || item.followers) && (
                    <div className="van-social-meta-chips">
                      {item.handle && (
                        <span className="van-social-meta-chip">
                          <span className="van-social-meta-key">
                            {item.handle_label || 'Handle'}:
                          </span>
                          <span className="van-social-meta-val">{item.handle}</span>
                        </span>
                      )}
                      {item.followers && (
                        <span className="van-social-meta-chip van-social-meta-chip--stat">
                          <span className="van-social-meta-key">
                            {item.followers_label || 'Audience'}:
                          </span>
                          <span className="van-social-meta-val">{item.followers}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Description */}
                {item.description && (
                  <p className="van-social-card-desc">{item.description}</p>
                )}

                {/* Single-line Clean URL Pill */}
                <div className="van-social-url-box" title={safeUrl}>
                  <Link2 size={14} className="van-social-url-icon" aria-hidden="true" />
                  <span className="van-social-url-text">{formatCompactUrl(safeUrl)}</span>
                </div>

                {/* Footer Actions */}
                <div className="van-social-card-actions">
                  <button
                    type="button"
                    onClick={() => copyPlatformLink(item)}
                    className={`van-social-copy-btn ${isCopied ? 'is-copied' : ''}`}
                    aria-label={`Copy URL for ${item.title || theme.label}`}
                  >
                    {isCopied ? <Check size={14} /> : <Copy size={14} />}
                    <span>{isCopied ? 'Copied' : 'Copy'}</span>
                  </button>

                  {safeEmbedUrl && (
                    <a
                      href={safeEmbedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="van-social-copy-btn van-social-video-btn"
                      aria-label={`Watch video for ${item.title || theme.label}`}
                    >
                      <PlayCircle size={14} />
                      <span>Video</span>
                    </a>
                  )}

                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="van-social-visit-btn"
                    aria-label={`Visit ${item.title || theme.label} in a new tab`}
                  >
                    <span>{theme.cta}</span>
                    <ExternalLink size={14} />
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default UserSocialPlatformsPage;
