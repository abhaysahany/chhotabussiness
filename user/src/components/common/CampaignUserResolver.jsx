import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { getPublicUserProfile } from '../../api/userService';
import { useBranding } from '../../utils/branding';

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

/**
 * Resolves `:username` for any campaign route (`/:campaign/:username`).
 * - Redirects to `/404` if the user is not registered.
 * - Renders the campaign's dedicated `Component` with verified `profile` details.
 */
function CampaignUserResolver({ currentUser, onNavigate, campaign, Component }) {
  const { username } = useParams();
  const navigate = useNavigate();
  const { appName } = useBranding();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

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
            Loading {campaign?.title || 'Campaign'}...
          </h2>
          <p style={{ color: '#64748B', fontSize: '0.86rem', margin: 0 }}>
            Verifying partner on {appName}
          </p>
        </div>
      </div>
    );
  }

  if (!profile || !Component) {
    return null;
  }

  const profilePath = `/${campaign.slug}/${profile.username || username}`;

  return (
    <Component
      profile={profile}
      username={username}
      profilePath={profilePath}
      campaign={campaign}
      currentUser={currentUser}
      onNavigate={onNavigate}
    />
  );
}

export default CampaignUserResolver;
