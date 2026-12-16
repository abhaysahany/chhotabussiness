import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Mail,
  MapPin,
  Phone,
  Share2,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { getPublicUserProfile } from '../api/userService';
import { useBranding } from '../utils/branding';
import { generateQRSvg } from '../utils/qrCode';
import defaultBrandLogo from '../assets/vyapar-adnet.png';

const RESERVED_SLUGS = new Set([
  'admin',
  'entity',
  'api',
  'uploads',
  'storage',
  'assets',
  'favicon.ico',
  'robots.txt',
  '404',
]);

function PublicUserProfilePage({ currentUser, onNavigate, campaign = null }) {
  const { username } = useParams();
  const navigate = useNavigate();
  const { appName, logoUrl } = useBranding();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState('');
  const [avatarError, setAvatarError] = useState(false);

  const handleGo = (path) => {
    if (onNavigate) {
      onNavigate(path);
    } else {
      navigate(path);
    }
  };

  useEffect(() => {
    let active = true;
    const cleaned = (username || '').trim();

    if (!cleaned || RESERVED_SLUGS.has(cleaned.toLowerCase())) {
      navigate('/404', { replace: true });
      return () => {
        active = false;
      };
    }

    const fetchProfile = async () => {
      setLoading(true);
      setAvatarError(false);
      try {
        const res = await getPublicUserProfile(cleaned);
        if (!active) return;

        if (res?.status === 'success' && res?.found !== false && res?.user) {
          setProfile(res.user);
        } else {
          navigate('/404', { replace: true });
        }
      } catch {
        if (!active) return;
        // Redirect unregistered / non-existent users to /404
        navigate('/404', { replace: true });
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchProfile();

    return () => {
      active = false;
    };
  }, [username, navigate]);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const profilePath = profile
    ? `${campaign?.slug ? `/${campaign.slug}` : ''}/${profile.username || username}`
    : '';
  const profileUrl = profile ? `${origin}${profilePath}` : '';
  const referralUrl = profile
    ? `${origin}${profile.referral_path || `/register/${profile.user_code || ''}`}`
    : '';

  const qrSvgMarkup = useMemo(() => {
    if (!referralUrl) return '';
    return generateQRSvg(referralUrl, {
      size: 164,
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
      // Clipboard fallback not needed if unavailable
    }
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
        }}
      >
        <div
          style={{
            background: '#ffffff',
            borderRadius: '20px',
            padding: '2.25rem 2rem',
            textAlign: 'center',
            boxShadow: '0 20px 45px -10px rgba(15, 76, 129, 0.1)',
            border: '1px solid #E2E8F0',
            maxWidth: '380px',
            width: '100%',
            position: 'relative',
            zIndex: 2,
          }}
        >
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              background: 'linear-gradient(135deg, #0F4C81 0%, #1E40AF 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1rem',
            }}
          >
            <Building2 size={24} />
          </div>
          <h2
            style={{
              fontFamily: 'Poppins, sans-serif',
              fontSize: '1.1rem',
              fontWeight: 700,
              color: '#0F172A',
              margin: '0 0 0.35rem 0',
            }}
          >
            Verifying Partner Profile...
          </h2>
          <p style={{ color: '#64748B', fontSize: '0.86rem', margin: 0 }}>
            Checking registered user details on {appName}
          </p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return null;
  }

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

  const isActive = (profile.status || 'active').toLowerCase() === 'active';

  return (
    <div
      style={{
        minHeight: '100vh',
        padding: '1.25rem 1rem 3.5rem',
        position: 'relative',
        zIndex: 2,
      }}
    >
      <div style={{ maxWidth: '1020px', margin: '0 auto' }}>
        {/* Top Bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1.25rem',
            background: 'rgba(255, 255, 255, 0.92)',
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

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleCopy(profileUrl, 'profile')}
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
              {copiedKey === 'profile' ? <Check size={15} color="#10B981" /> : <Share2 size={15} />}
              {copiedKey === 'profile' ? 'Link Copied!' : 'Share Profile'}
            </button>

            {!currentUser && (
              <button
                type="button"
                onClick={() => handleGo(profile.referral_path || `/register/${profile.user_code}`)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  background: 'linear-gradient(105deg, #D97706 0%, #F59E0B 100%)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '0.55rem 1.05rem',
                  borderRadius: '9px',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                <UserPlus size={15} />
                Join as Partner
              </button>
            )}
          </div>
        </div>

        {/* Hero Profile Card */}
        <div
          style={{
            background: '#ffffff',
            borderRadius: '20px',
            border: '1px solid #E2E8F0',
            overflow: 'hidden',
            boxShadow: '0 16px 40px -12px rgba(15, 76, 129, 0.1)',
            marginBottom: '1.25rem',
          }}
        >
          {/* Gradient Banner */}
          <div
            style={{
              height: '132px',
              background: 'linear-gradient(125deg, #0B192C 0%, #0F4C81 55%, #1E40AF 100%)',
              position: 'relative',
              padding: '1rem 1.5rem',
              display: 'flex',
              justifyContent: campaign?.badge ? 'space-between' : 'flex-end',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: '0.5rem',
            }}
          >
            {campaign?.badge && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  background: 'rgba(245, 158, 11, 0.22)',
                  color: '#FDE68A',
                  border: '1px solid rgba(251, 191, 36, 0.35)',
                  padding: '0.3rem 0.75rem',
                  borderRadius: '999px',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  backdropFilter: 'blur(6px)',
                }}
              >
                {campaign.badge}
              </span>
            )}
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                background: 'rgba(255, 255, 255, 0.14)',
                color: '#E2E8F0',
                border: '1px solid rgba(255, 255, 255, 0.22)',
                padding: '0.3rem 0.75rem',
                borderRadius: '999px',
                fontSize: '0.74rem',
                fontWeight: 700,
                backdropFilter: 'blur(6px)',
              }}
            >
              <ShieldCheck size={14} color="#34D399" />
              Verified Registered Partner
            </span>
          </div>

          {/* Identity Bar */}
          <div style={{ padding: '0 1.75rem 1.75rem', position: 'relative' }}>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: '1.25rem',
                paddingTop: '14px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '1.15rem', flexWrap: 'wrap' }}>
                {/* Avatar */}
                <div
                  style={{
                    width: '96px',
                    height: '96px',
                    marginTop: '-62px',
                    borderRadius: '22px',
                    border: '4px solid #ffffff',
                    background: 'linear-gradient(135deg, #0F4C81 0%, #1E40AF 100%)',
                    color: '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '2rem',
                    fontWeight: 800,
                    boxShadow: '0 10px 25px rgba(15, 76, 129, 0.22)',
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

                {/* Name & Badges */}
                <div style={{ paddingBottom: '0.2rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                    <h1
                      style={{
                        fontFamily: 'Poppins, Plus Jakarta Sans, sans-serif',
                        fontSize: '1.55rem',
                        fontWeight: 800,
                        color: '#0F172A',
                        margin: 0,
                        letterSpacing: '-0.02em',
                      }}
                    >
                      {profile.name}
                    </h1>
                    {profile.kyc_verified && (
                      <span
                        title="KYC Verified"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '0.25rem',
                          background: '#ECFDF5',
                          color: '#065F46',
                          border: '1px solid #A7F3D0',
                          padding: '0.2rem 0.6rem',
                          borderRadius: '999px',
                          fontSize: '0.73rem',
                          fontWeight: 700,
                        }}
                      >
                        <CheckCircle2 size={13} />
                        KYC Verified
                      </span>
                    )}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.6rem',
                      flexWrap: 'wrap',
                      marginTop: '0.4rem',
                      color: '#64748B',
                      fontSize: '0.85rem',
                    }}
                  >
                    <span style={{ fontWeight: 600, color: '#1E40AF' }}>
                      @{profile.username}
                    </span>
                    <span>•</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(profile.user_code, 'code')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.35rem',
                        background: '#F1F5F9',
                        color: '#0F172A',
                        border: '1px solid #E2E8F0',
                        borderRadius: '6px',
                        padding: '0.18rem 0.55rem',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      ID: {profile.user_code}
                      {copiedKey === 'code' ? <Check size={12} color="#10B981" /> : <Copy size={12} color="#64748B" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Rank & Status Pills */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    background: '#FFFBEB',
                    color: '#92400E',
                    border: '1px solid #FDE68A',
                    padding: '0.4rem 0.8rem',
                    borderRadius: '10px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                  }}
                >
                  <Award size={15} color="#D97706" />
                  {profile.rank || 'Authorized Partner'}
                </span>

                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    background: isActive ? '#ECFDF5' : '#FEF2F2',
                    color: isActive ? '#065F46' : '#991B1B',
                    border: `1px solid ${isActive ? '#A7F3D0' : '#FECACA'}`,
                    padding: '0.4rem 0.8rem',
                    borderRadius: '10px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    textTransform: 'capitalize',
                  }}
                >
                  <UserCheck size={15} />
                  {profile.status || 'Active'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '1.25rem',
          }}
        >
          {/* Left Column: Member Details & Bio */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* About / Bio */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #E2E8F0',
                padding: '1.5rem',
                boxShadow: '0 4px 16px rgba(15, 23, 42, 0.03)',
              }}
            >
              <h2
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: '1.02rem',
                  fontWeight: 700,
                  color: '#0F172A',
                  margin: '0 0 0.75rem 0',
                }}
              >
                About Partner
              </h2>
              <p
                style={{
                  color: '#475569',
                  fontSize: '0.9rem',
                  lineHeight: 1.65,
                  margin: 0,
                  whiteSpace: 'pre-line',
                }}
              >
                {profile.bio && profile.bio.trim()
                  ? profile.bio
                  : `${profile.name} is an official registered business partner on ${appName}, helping businesses and community members connect through verified advertising campaigns.`}
              </p>
            </div>

            {/* Key Profile Information */}
            <div
              style={{
                background: '#ffffff',
                borderRadius: '16px',
                border: '1px solid #E2E8F0',
                padding: '1.5rem',
                boxShadow: '0 4px 16px rgba(15, 23, 42, 0.03)',
              }}
            >
              <h2
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: '1.02rem',
                  fontWeight: 700,
                  color: '#0F172A',
                  margin: '0 0 1rem 0',
                }}
              >
                Registered User Details
              </h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                <DetailRow
                  icon={<ShieldCheck size={17} color="#0F4C81" />}
                  label="Partner Code"
                  value={profile.user_code || 'N/A'}
                />
                <DetailRow
                  icon={<MapPin size={17} color="#D97706" />}
                  label="Location"
                  value={profile.location || profile.country || 'India'}
                />
                <DetailRow
                  icon={<Calendar size={17} color="#1E40AF" />}
                  label="Member Since"
                  value={joinedFormatted}
                />
                <DetailRow
                  icon={<Users size={17} color="#059669" />}
                  label="Direct Connections"
                  value={`${profile.direct_connections_count ?? 0} Registered Partners`}
                />
                {profile.email_masked && (
                  <DetailRow
                    icon={<Mail size={17} color="#6366F1" />}
                    label="Verified Email"
                    value={profile.email_masked}
                  />
                )}
                {profile.phone_masked && (
                  <DetailRow
                    icon={<Phone size={17} color="#0284C7" />}
                    label="Verified Contact"
                    value={profile.phone_masked}
                  />
                )}
                <DetailRow
                  icon={<Globe size={17} color="#64748B" />}
                  label="Profile URL"
                  value={profilePath || `/${profile.username}`}
                />
              </div>
            </div>
          </div>

          {/* Right Column: Referral Connect & QR */}
          <div
            style={{
              background: '#ffffff',
              borderRadius: '16px',
              border: '1px solid #E2E8F0',
              padding: '1.5rem',
              boxShadow: '0 4px 16px rgba(15, 23, 42, 0.03)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '1.25rem',
            }}
          >
            <div>
              <span
                style={{
                  display: 'inline-block',
                  background: '#F0F9FF',
                  color: '#075985',
                  border: '1px solid #BAE6FD',
                  borderRadius: '999px',
                  padding: '0.25rem 0.7rem',
                  fontSize: '0.73rem',
                  fontWeight: 700,
                  marginBottom: '0.65rem',
                }}
              >
                Partner Referral Invitation
              </span>
              <h2
                style={{
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: '1.08rem',
                  fontWeight: 800,
                  color: '#0F172A',
                  margin: '0 0 0.45rem 0',
                }}
              >
                Connect &amp; Join with {profile.name}
              </h2>
              <p
                style={{
                  color: '#64748B',
                  fontSize: '0.86rem',
                  lineHeight: 1.55,
                  margin: 0,
                }}
              >
                Scan the QR code or use the official referral link below to register under sponsor{' '}
                <strong>{profile.user_code}</strong>.
              </p>
            </div>

            {qrSvgMarkup && (
              <div
                style={{
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '14px',
                  padding: '1.1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '0.6rem',
                }}
              >
                <div
                  style={{
                    background: '#ffffff',
                    padding: '0.65rem',
                    borderRadius: '12px',
                    border: '1px solid #E2E8F0',
                  }}
                  dangerouslySetInnerHTML={{ __html: qrSvgMarkup }}
                />
                <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>
                  Sponsor ID: {profile.user_code}
                </span>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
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
                    background: 'linear-gradient(105deg, #0B192C 0%, #1E40AF 100%)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '10px',
                    padding: '0.8rem 1.2rem',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    boxShadow: '0 8px 20px rgba(15, 76, 129, 0.2)',
                  }}
                >
                  <UserPlus size={17} />
                  Register Using {profile.user_code}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ icon, label, value }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
        paddingBottom: '0.75rem',
        borderBottom: '1px solid #F1F5F9',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', color: '#64748B', fontSize: '0.85rem' }}>
        {icon}
        <span>{label}</span>
      </div>
      <span style={{ color: '#0F172A', fontWeight: 700, fontSize: '0.86rem', textAlign: 'right' }}>
        {value}
      </span>
    </div>
  );
}

export default PublicUserProfilePage;
