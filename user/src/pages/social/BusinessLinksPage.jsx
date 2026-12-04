import { useState, useEffect, useRef } from 'react';
import {
  Link2,
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
  AlertTriangle,
  Globe,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { getBusinessLinks } from '../../api/userSocialNetworkService';
import './SocialNetworks.css';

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

function BusinessLinksPage() {
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const toastTimerRef = useRef(null);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const showToast = (msg) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMessage(''), 2600);
  };

  const fetchLinks = async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const res = await getBusinessLinks();
      if (res?.status === 'success') {
        const fetched = Array.isArray(res.links) ? res.links : [];
        setLinks(
          fetched.filter((item) => Boolean(sanitizeSafeHttpUrl(item?.url)))
        );
      } else {
        setError(res?.message || 'Could not load business links.');
      }
    } catch (err) {
      console.error('Error fetching business links:', err);
      setError(
        err.response?.data?.message ||
          'Unable to load business links right now. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const loadLinks = async () => {
      try {
        const res = await getBusinessLinks();
        if (!active) return;
        if (res?.status === 'success') {
          const fetched = Array.isArray(res.links) ? res.links : [];
          setLinks(
            fetched.filter((item) => Boolean(sanitizeSafeHttpUrl(item?.url)))
          );
          setError('');
        } else {
          setError(res?.message || 'Could not load business links.');
        }
      } catch (err) {
        if (!active) return;
        console.error('Error fetching business links:', err);
        setError(
          err.response?.data?.message ||
            'Unable to load business links right now. Please try again.'
        );
      } finally {
        if (active) setLoading(false);
      }
    };

    loadLinks();

    return () => {
      active = false;
    };
  }, []);

  const handleCopyUrl = async (item) => {
    const safeUrl = sanitizeSafeHttpUrl(item?.url);
    if (!safeUrl) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(safeUrl);
      }
      setCopiedId(item.id);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedId(null), 2400);
      showToast(`Copied "${item.title}" link to clipboard!`);
    } catch {
      showToast(`Link: ${safeUrl}`);
    }
  };

  return (
    <div className="page-container van-sn-page">
      {toastMessage && (
        <div className="van-sn-toast" role="status" aria-live="polite">
          <Check size={15} strokeWidth={2.8} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Hero Banner */}
      <div className="van-catalog-hero-3d van-sn-hero">
        <div className="van-catalog-hero-content">
          <div className="van-catalog-hero-icon-orb" aria-hidden="true">
            <Globe size={30} strokeWidth={2.2} />
          </div>
          <div>
            <div className="van-catalog-hero-badge">
              <span className="van-sn-hero-dot" aria-hidden="true" />
              <Sparkles size={13} aria-hidden="true" />
              <span>Social Networks • Business Links</span>
            </div>
            <h1 className="van-catalog-hero-title">Business Links</h1>
            <p className="van-catalog-hero-desc">
              Access verified business and social channel links configured in Admin Platform Master Settings.
            </p>
          </div>
        </div>

        <div className="van-catalog-hero-stats">
          <div className="van-catalog-stat-chip">
            <div className="van-catalog-stat-chip-val">{links.length}</div>
            <div className="van-catalog-stat-chip-lbl">Available Links</div>
          </div>
          <button
            type="button"
            onClick={() => fetchLinks(true)}
            disabled={loading}
            className="van-sn-refresh-btn"
            aria-label="Refresh business links"
          >
            <RefreshCw size={15} className={loading ? 'van-sn-spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Loading / Error / Empty / Links Grid */}
      {loading ? (
        <div className="van-sn-state-box" role="status">
          <div className="van-sn-state-icon" aria-hidden="true">
            <Loader2 size={26} className="van-sn-spin" />
          </div>
          <h2 className="van-sn-state-title">Loading Business Links</h2>
          <p className="van-sn-state-text">
            Fetching published business links from the server...
          </p>
        </div>
      ) : error ? (
        <div className="van-sn-state-box" role="alert">
          <div
            className="van-sn-state-icon"
            style={{ background: '#fef2f2', color: '#dc2626' }}
            aria-hidden="true"
          >
            <AlertTriangle size={26} />
          </div>
          <h2 className="van-sn-state-title">Unable to Load Business Links</h2>
          <p className="van-sn-state-text" style={{ marginBottom: '1.15rem' }}>
            {error}
          </p>
          <button
            type="button"
            onClick={() => fetchLinks(true)}
            className="van-sn-submit-btn"
          >
            <RefreshCw size={15} />
            <span>Try Again</span>
          </button>
        </div>
      ) : links.length === 0 ? (
        <div className="van-sn-state-box">
          <div className="van-sn-state-icon" aria-hidden="true">
            <Link2 size={26} />
          </div>
          <h2 className="van-sn-state-title">No Business Links Available</h2>
          <p className="van-sn-state-text">
            No links have been configured in Admin Platform Master Settings yet. Once added and saved there, they will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="van-sn-links-grid">
          {links.map((item) => {
            const safeUrl = sanitizeSafeHttpUrl(item.url);
            if (!safeUrl) return null;
            const safeEmbedUrl = sanitizeSafeHttpUrl(item.embed_url);
            const isCopied = copiedId === item.id;

            return (
              <article key={item.id} className="van-sn-link-card">
                <div className="van-sn-card-accent" aria-hidden="true" />

                <div className="van-sn-link-card-top">
                  <div className="van-sn-link-icon" aria-hidden="true">
                    <Link2 size={22} />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                    {item.platform && (
                      <span className="van-sn-platform-pill">{item.platform}</span>
                    )}
                    <span className="van-sn-status-pill is-active">
                      <CheckCircle2 size={13} />
                      <span>Active</span>
                    </span>
                  </div>
                </div>

                <div>
                  <h2 className="van-sn-link-title">{item.title}</h2>
                  {(item.handle || item.followers) && (
                    <div className="van-sn-link-meta">
                      {item.handle && (
                        <span>
                          {item.handle_label || 'Handle'}: <strong>{item.handle}</strong>
                        </span>
                      )}
                      {item.followers && (
                        <span>
                          {item.followers_label || 'Audience'}: <strong>{item.followers}</strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {item.description && (
                  <p className="van-sn-link-desc">{item.description}</p>
                )}

                <div className="van-sn-url-box">
                  <Link2
                    size={14}
                    style={{ color: '#0284c7', flexShrink: 0 }}
                    aria-hidden="true"
                  />
                  <span className="van-sn-url-text">{safeUrl}</span>
                </div>

                <div className="van-sn-link-actions">
                  <button
                    type="button"
                    onClick={() => handleCopyUrl(item)}
                    className={`van-sn-copy-btn ${isCopied ? 'is-copied' : ''}`}
                    aria-label={`Copy URL for ${item.title}`}
                  >
                    {isCopied ? <Check size={14} /> : <Copy size={14} />}
                    <span>{isCopied ? 'Copied' : 'Copy Link'}</span>
                  </button>

                  {safeEmbedUrl && (
                    <a
                      href={safeEmbedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="van-sn-copy-btn"
                      style={{ textDecoration: 'none' }}
                      aria-label={`Open featured video for ${item.title} in a new tab`}
                    >
                      <span>Video</span>
                      <ExternalLink size={13} />
                    </a>
                  )}

                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="van-sn-visit-anchor"
                    aria-label={`Open ${item.title} in a new tab`}
                  >
                    <span>Visit Link</span>
                    <ExternalLink size={15} />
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

export default BusinessLinksPage;
