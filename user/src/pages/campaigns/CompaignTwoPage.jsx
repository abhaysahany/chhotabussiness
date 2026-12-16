import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Mail,
  MapPin,
  Phone,
  Rocket,
  Share2,
  ShieldCheck,
  TrendingUp,
  UserPlus,
  Users,
} from 'lucide-react';
import { useBranding } from '../../utils/branding';
import { generateQRSvg } from '../../utils/qrCode';
import defaultBrandLogo from '../../assets/vyapar-adnet.png';

/**
 * Dedicated Page for `/compaigntwo/:username`
 * Customize this component independently for Campaign Two's offer, UI, and layout.
 */
function CompaignTwoPage({ profile, profilePath, campaign, currentUser, onNavigate }) {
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
      size: 164,
      color: '#064E3B',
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

  const joinedFormatted = profile.joined_at
    ? new Date(profile.joined_at).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : 'Verified Member';

  return (
    <div
      style={{
        minHeight: '100vh',
        padding: '1.25rem 1rem 3.5rem',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div style={{ maxWidth: '1060px', margin: '0 auto' }}>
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
            border: '1px solid #D1FAE5',
            borderRadius: '14px',
            padding: '0.75rem 1.15rem',
            boxShadow: '0 4px 16px rgba(6, 95, 70, 0.06)',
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
                background: '#065F46',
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
              background: '#ECFDF5',
              color: '#065F46',
              border: '1px solid #A7F3D0',
              padding: '0.55rem 0.95rem',
              borderRadius: '9px',
              fontWeight: 700,
              fontSize: '0.82rem',
              cursor: 'pointer',
            }}
          >
            {copiedKey === 'share' ? <Check size={15} color="#059669" /> : <Share2 size={15} />}
            {copiedKey === 'share' ? 'Link Copied!' : 'Share Campaign Two'}
          </button>
        </div>

        {/* Campaign Two Hero Card (Emerald & Slate Gradient) */}
        <div
          style={{
            background: 'linear-gradient(130deg, #064E3B 0%, #047857 52%, #0F4C81 120%)',
            borderRadius: '22px',
            padding: '2rem 1.85rem',
            color: '#ffffff',
            boxShadow: '0 20px 45px -12px rgba(6, 78, 59, 0.28)',
            marginBottom: '1.25rem',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            alignItems: 'center',
            gap: '1.5rem',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.45rem',
                background: 'rgba(255, 255, 255, 0.16)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                color: '#A7F3D0',
                padding: '0.32rem 0.85rem',
                borderRadius: '999px',
                fontSize: '0.75rem',
                fontWeight: 800,
                letterSpacing: '0.05em',
                marginBottom: '0.9rem',
              }}
            >
              <Rocket size={14} />
              {campaign?.badge || 'CAMPAIGN TWO'}
            </div>

            <h1
              style={{
                fontFamily: 'Poppins, Plus Jakarta Sans, sans-serif',
                fontSize: '1.8rem',
                fontWeight: 800,
                color: '#ffffff',
                margin: '0 0 0.6rem 0',
                letterSpacing: '-0.02em',
              }}
            >
              {campaign?.title || 'Campaign Two'} • Partner Growth Drive
            </h1>

            <p style={{ color: '#D1FAE5', fontSize: '0.93rem', lineHeight: 1.6, margin: '0 0 1.25rem 0' }}>
              Explore {campaign?.title || 'Campaign Two'} presented by registered partner{' '}
              <strong>{profile.name}</strong> ({profile.user_code}) on {appName}.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: 'rgba(255, 255, 255, 0.14)',
                  borderRadius: '8px',
                  padding: '0.4rem 0.75rem',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                }}
              >
                <TrendingUp size={14} color="#6EE7B7" />
                {profile.direct_connections_count ?? 0} Active Team Connections
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  background: 'rgba(255, 255, 255, 0.14)',
                  borderRadius: '8px',
                  padding: '0.4rem 0.75rem',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                }}
              >
                <Award size={14} color="#FDE68A" />
                {profile.rank || 'Authorized Partner'}
              </span>
            </div>
          </div>

          {/* Partner Identity Box */}
          <div
            style={{
              background: '#ffffff',
              color: '#0F172A',
              borderRadius: '18px',
              padding: '1.35rem',
              boxShadow: '0 12px 28px rgba(0, 0, 0, 0.14)',
              display: 'flex',
              alignItems: 'center',
              gap: '1rem',
            }}
          >
            <div
              style={{
                width: '68px',
                height: '68px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #065F46 0%, #059669 100%)',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '1.55rem',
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

            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                <span style={{ fontFamily: 'Poppins, sans-serif', fontWeight: 800, fontSize: '1.12rem', color: '#0F172A' }}>
                  {profile.name}
                </span>
                {profile.kyc_verified && <CheckCircle2 size={16} color="#059669" title="KYC Verified" />}
              </div>
              <div style={{ fontSize: '0.82rem', color: '#047857', fontWeight: 600, marginTop: '0.15rem' }}>
                @{profile.username}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.45rem', flexWrap: 'wrap' }}>
                <span
                  style={{
                    background: '#ECFDF5',
                    color: '#065F46',
                    border: '1px solid #A7F3D0',
                    padding: '0.18rem 0.55rem',
                    borderRadius: '6px',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                  }}
                >
                  ID: {profile.user_code}
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.25rem',
                    color: '#059669',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                  }}
                >
                  <ShieldCheck size={13} />
                  Verified
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Lower Split Section */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {/* Left: Campaign Partner Overview */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '18px',
              border: '1px solid #E2E8F0',
              padding: '1.5rem',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.03)',
            }}
          >
            <h2
              style={{
                fontFamily: 'Poppins, sans-serif',
                fontSize: '1.05rem',
                fontWeight: 700,
                color: '#0F172A',
                margin: '0 0 0.65rem 0',
              }}
            >
              Partner Profile &amp; Campaign Overview
            </h2>

            <p style={{ color: '#475569', fontSize: '0.88rem', lineHeight: 1.65, margin: '0 0 1.25rem 0' }}>
              {profile.bio && profile.bio.trim()
                ? profile.bio
                : `${profile.name} is an authorized ${appName} partner managing ${campaign?.title || 'Campaign Two'}. Join directly under their sponsorship for verified onboarding and guidance.`}
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <DetailItem icon={<MapPin size={16} color="#059669" />} label="Location" value={profile.location || profile.country || 'India'} />
              <DetailItem icon={<Calendar size={16} color="#0F4C81" />} label="Partner Since" value={joinedFormatted} />
              <DetailItem icon={<Users size={16} color="#D97706" />} label="Direct Partners" value={`${profile.direct_connections_count ?? 0} Members`} />
              {profile.email_masked && (
                <DetailItem icon={<Mail size={16} color="#6366F1" />} label="Email" value={profile.email_masked} />
              )}
              {profile.phone_masked && (
                <DetailItem icon={<Phone size={16} color="#0284C7" />} label="Contact" value={profile.phone_masked} />
              )}
            </div>
          </div>

          {/* Right: Referral QR & Action */}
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
                  margin: '0 0 0.35rem 0',
                }}
              >
                Register with {profile.user_code}
              </h2>
              <p style={{ color: '#64748B', fontSize: '0.85rem', lineHeight: 1.55, margin: 0 }}>
                Scan the QR code or click below to register in {campaign?.title || 'Campaign Two'} with{' '}
                <strong>{profile.name}</strong> as your sponsor.
              </p>
            </div>

            {qrSvgMarkup && (
              <div
                style={{
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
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
                    border: '1px solid #D1FAE5',
                  }}
                  dangerouslySetInnerHTML={{ __html: qrSvgMarkup }}
                />
                <span style={{ fontSize: '0.75rem', color: '#065F46', fontWeight: 700 }}>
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
                    background: '#065F46',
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
                    background: 'linear-gradient(105deg, #064E3B 0%, #059669 100%)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '0.82rem 1.2rem',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 8px 20px rgba(5, 150, 105, 0.25)',
                  }}
                >
                  <UserPlus size={17} />
                  Join Campaign Two Now
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailItem({ icon, label, value }) {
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

export default CompaignTwoPage;
