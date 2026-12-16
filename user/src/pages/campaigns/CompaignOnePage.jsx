import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  MapPin,
  Phone,
  Share2,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import { useBranding } from '../../utils/branding';
import { generateQRSvg } from '../../utils/qrCode';
import defaultBrandLogo from '../../assets/vyapar-adnet.png';

/**
 * Dedicated Page for `/compaignone/:username`
 * Customize this component independently for Campaign One's offer, UI, and layout.
 */
function CompaignOnePage({ profile, profilePath, campaign, currentUser, onNavigate }) {
  const navigate = useNavigate();
  const { appName, logoUrl } = useBranding();

  const [copiedKey, setCopiedKey] = useState('');
  const [avatarError, setAvatarError] = useState(false);

  const handleGo = (path) => {
    if (onNavigate) {
      onNavigate(path);
    } else {
      navigate(path);
    }
  };

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const shareUrl = `${origin}${profilePath}`;
  const referralUrl = `${origin}${profile.referral_path || `/register/${profile.user_code || ''}`}`;

  const qrSvgMarkup = useMemo(() => {
    return generateQRSvg(referralUrl, {
      size: 160,
      color: '#0F172A',
      bgColor: '#FFFFFF',
      margin: 2,
    });
  }, [referralUrl]);

  const handleCopy = async (text, key) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2200);
    } catch {
      // Ignore clipboard errors
    }
  };

  const initials = (profile.name || 'Partner')
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div
      style={{
        minHeight: '100vh',
        padding: '1.25rem 1rem 3.5rem',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div style={{ maxWidth: '1040px', margin: '0 auto' }}>
        {/* Header Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1.25rem',
            background: 'rgba(255, 255, 255, 0.94)',
            backdropFilter: 'blur(8px)',
            border: '1px solid #E2E8F0',
            borderRadius: '14px',
            padding: '0.75rem 1.15rem',
            boxShadow: '0 4px 16px rgba(15, 23, 42, 0.04)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleGo(currentUser ? '/dashboard' : '/')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                background: '#0F4C81',
                color: '#ffffff',
                border: 'none',
                padding: '0.55rem 1rem',
                borderRadius: '9px',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              <ArrowLeft size={15} />
              {currentUser ? 'Back to Dashboard' : 'Back to Homepage'}
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <img
                src={logoUrl || defaultBrandLogo}
                alt={appName}
                onError={(e) => {
                  if (e.currentTarget.src !== defaultBrandLogo) {
                    e.currentTarget.src = defaultBrandLogo;
                  }
                }}
                style={{ width: '28px', height: '28px', borderRadius: '6px', objectFit: 'contain' }}
              />
              <span
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  color: '#0F172A',
                }}
              >
                {appName}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleCopy(shareUrl, 'share')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: '#F8FAFC',
              color: '#334155',
              border: '1px solid #CBD5E1',
              padding: '0.55rem 0.95rem',
              borderRadius: '9px',
              fontWeight: 600,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            {copiedKey === 'share' ? <Check size={15} color="#10B981" /> : <Share2 size={15} />}
            {copiedKey === 'share' ? 'Campaign Link Copied!' : 'Share Campaign Link'}
          </button>
        </div>

        {/* Campaign Spotlight Banner */}
        <div
          style={{
            background: 'linear-gradient(125deg, #0B192C 0%, #0F4C81 55%, #D97706 135%)',
            borderRadius: '20px',
            padding: '2rem 1.75rem',
            color: '#ffffff',
            boxShadow: '0 18px 40px -12px rgba(15, 76, 129, 0.25)',
            marginBottom: '1.25rem',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1.5rem',
          }}
        >
          <div style={{ maxWidth: '620px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                background: 'rgba(255, 255, 255, 0.16)',
                border: '1px solid rgba(255, 255, 255, 0.24)',
                color: '#FDE68A',
                padding: '0.3rem 0.85rem',
                borderRadius: '999px',
                fontSize: '0.75rem',
                fontWeight: 800,
                letterSpacing: '0.04em',
                marginBottom: '0.85rem',
              }}
            >
              <Sparkles size={14} />
              {campaign?.badge || 'CAMPAIGN ONE'}
            </div>

            <h1
              style={{
                fontFamily: 'Poppins, Plus Jakarta Sans, sans-serif',
                fontSize: '1.75rem',
                fontWeight: 800,
                color: '#ffffff',
                margin: '0 0 0.5rem 0',
                letterSpacing: '-0.02em',
              }}
            >
              {campaign?.title || 'Campaign One'} — Hosted by {profile.name}
            </h1>

            <p style={{ color: '#E2E8F0', fontSize: '0.92rem', lineHeight: 1.6, margin: 0 }}>
              You are viewing the verified partner campaign page for <strong>{profile.name}</strong> (Partner ID:{' '}
              <strong>{profile.user_code}</strong>) on {appName}.
            </p>
          </div>

          {/* Mini Host Avatar Card */}
          <div
            style={{
              background: 'rgba(255, 255, 255, 0.12)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255, 255, 255, 0.22)',
              borderRadius: '16px',
              padding: '1rem 1.25rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.9rem',
              minWidth: '240px',
            }}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '14px',
                background: '#ffffff',
                color: '#0F4C81',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '1.35rem',
                overflow: 'hidden',
                flexShrink: 0,
              }}
            >
              {profile.avatar_url && !avatarError ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.name}
                  onError={() => setAvatarError(true)}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <span>{initials}</span>
              )}
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1rem', color: '#ffffff' }}>{profile.name}</div>
              <div style={{ fontSize: '0.78rem', color: '#CBD5E1', marginTop: '0.1rem' }}>
                @{profile.username} • {profile.user_code}
              </div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: '#34D399',
                  marginTop: '0.25rem',
                }}
              >
                <ShieldCheck size={13} />
                Verified Partner
              </div>
            </div>
          </div>
        </div>

        {/* Two-Column Campaign Content */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {/* Left: Registered User Details */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '18px',
              border: '1px solid #E2E8F0',
              padding: '1.5rem',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.03)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h2
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: '1.05rem',
                  fontWeight: 700,
                  color: '#0F172A',
                  margin: 0,
                }}
              >
                Partner Details
              </h2>
              {profile.kyc_verified && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    background: '#ECFDF5',
                    color: '#065F46',
                    border: '1px solid #A7F3D0',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '999px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                  }}
                >
                  <CheckCircle2 size={13} />
                  KYC Verified
                </span>
              )}
            </div>

            <p style={{ color: '#475569', fontSize: '0.88rem', lineHeight: 1.6, margin: '0 0 1.25rem 0' }}>
              {profile.bio && profile.bio.trim()
                ? profile.bio
                : `${profile.name} is leading ${campaign?.title || 'Campaign One'} on ${appName}. Connect below to join under their network.`}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <InfoRow icon={<Award size={16} color="#D97706" />} label="Partner Rank" value={profile.rank || 'Authorized Partner'} />
              <InfoRow icon={<MapPin size={16} color="#0F4C81" />} label="Location" value={profile.location || profile.country || 'India'} />
              <InfoRow icon={<Users size={16} color="#059669" />} label="Direct Connections" value={`${profile.direct_connections_count ?? 0} Partners`} />
              {profile.email_masked && (
                <InfoRow icon={<Mail size={16} color="#6366F1" />} label="Verified Email" value={profile.email_masked} />
              )}
              {profile.phone_masked && (
                <InfoRow icon={<Phone size={16} color="#0284C7" />} label="Verified Contact" value={profile.phone_masked} />
              )}
            </div>
          </div>

          {/* Right: Join Campaign CTA & QR */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '18px',
              border: '1px solid #E2E8F0',
              padding: '1.5rem',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.03)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '1.15rem',
            }}
          >
            <div>
              <h2
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: '1.05rem',
                  fontWeight: 800,
                  color: '#0F172A',
                  margin: '0 0 0.4rem 0',
                }}
              >
                Participate via {profile.name}
              </h2>
              <p style={{ color: '#64748B', fontSize: '0.86rem', lineHeight: 1.55, margin: 0 }}>
                Scan or copy the invite link below to register under Sponsor Code{' '}
                <strong>{profile.user_code}</strong>.
              </p>
            </div>

            {qrSvgMarkup && (
              <div
                style={{
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '14px',
                  padding: '1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.5rem',
                }}
              >
                <div
                  style={{
                    background: '#ffffff',
                    padding: '0.6rem',
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                  }}
                  dangerouslySetInnerHTML={{ __html: qrSvgMarkup }}
                />
                <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>
                  Sponsor ID: {profile.user_code}
                </span>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.5rem',
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '10px',
                  padding: '0.6rem 0.8rem',
                }}
              >
                <span
                  style={{
                    fontSize: '0.78rem',
                    color: '#334155',
                    fontWeight: 600,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {referralUrl}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(referralUrl, 'ref')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    background: '#0F4C81',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '7px',
                    padding: '0.35rem 0.65rem',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  {copiedKey === 'ref' ? <Check size={13} /> : <Copy size={13} />}
                  {copiedKey === 'ref' ? 'Copied' : 'Copy'}
                </button>
              </div>

              {!currentUser && (
                <button
                  type="button"
                  onClick={() => handleGo(profile.referral_path || `/register/${profile.user_code}`)}
                  style={{
                    width: '100%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    background: 'linear-gradient(105deg, #D97706 0%, #F59E0B 100%)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '0.82rem 1.2rem',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 8px 20px rgba(217, 119, 6, 0.25)',
                  }}
                >
                  <UserPlus size={17} />
                  Join Campaign with {profile.user_code}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoRow({ icon, label, value }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
        paddingBottom: '0.7rem',
        borderBottom: '1px solid #F1F5F9',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#64748B', fontSize: '0.85rem' }}>
        {icon}
        <span>{label}</span>
      </div>
      <span style={{ color: '#0F172A', fontWeight: 700, fontSize: '0.85rem', textAlign: 'right' }}>
        {value}
      </span>
    </div>
  );
}

export default CompaignOnePage;
