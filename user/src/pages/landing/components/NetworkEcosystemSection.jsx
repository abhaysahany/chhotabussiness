import { Store, Briefcase, Users, Info } from 'lucide-react';
import useInView from '../hooks/useInView';
import { useBranding } from '../../../utils/branding';
import BrandLogo from '../../../components/common/BrandLogo';
import {
  WhatsAppIcon,
  FacebookIcon,
  InstagramIcon,
  YouTubeIcon,
  TelegramIcon,
} from './SocialBrandIcons';

function NetworkEcosystemSection() {
  const [sectionRef, isVisible] = useInView();
  const { appName, logoUrl } = useBranding();
  const hubLogoUrl =
    logoUrl && !logoUrl.includes('company_logo_vyapar') && !logoUrl.endsWith('/logo.png')
      ? logoUrl
      : '/logo/logo-stacked.png';

  const socialChannels = [
    { name: 'WhatsApp Groups', role: 'Community Broadcast & Sharing', Icon: WhatsAppIcon, color: '#13C66A' },
    { name: 'Facebook Communities', role: 'Local & Interest Groups', Icon: FacebookIcon, color: '#1877F2' },
    { name: 'Instagram', role: 'Reels, Stories & Discovery', Icon: InstagramIcon, color: '#E1306C' },
    { name: 'YouTube', role: 'Video Explainers & Reviews', Icon: YouTubeIcon, color: '#EF4444' },
    { name: 'Telegram', role: 'Channels & Member Communities', Icon: TelegramIcon, color: '#20B7FF' },
  ];

  const businessNodes = [
    {
      name: 'Local Businesses',
      role: 'Retailers, agencies, and service brands seeking genuine enquiries',
      Icon: Store,
      color: '#FF7A00',
    },
    {
      name: 'Service Providers',
      role: 'IT, marketing, travel, consultancy & professional service specialists',
      Icon: Briefcase,
      color: '#38bdf8',
    },
    {
      name: 'Potential Customers',
      role: 'Real buyers looking for trusted products and services in their network',
      Icon: Users,
      color: '#22c55e',
    },
  ];

  return (
    <section id="ecosystem" ref={sectionRef} className="va-section va-section-blue">
      <div className="va-container">
        <div className={`va-section-header va-reveal ${isVisible ? 'is-visible' : ''}`}>
          <span className="va-eyebrow va-eyebrow-dark">Your Social Network Is Your Business Network</span>
          <h2 className="va-section-title">One Network. Multiple Opportunities.</h2>
          <p className="va-section-subtitle">
            See how VYAPAR ADNET bridges community advertisers and social channels with genuine businesses, service providers, and potential customers.
          </p>
        </div>

        <div className={`va-ecosystem-shell va-reveal ${isVisible ? 'is-visible' : ''}`}>
          {/* Left Column: Social Communities */}
          <div className="va-ecosystem-col">
            <div style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#fed7aa', marginBottom: '0.25rem' }}>
              Your Existing Social Channels
            </div>
            {socialChannels.map((ch) => {
              const Icon = ch.Icon;
              return (
                <div key={ch.name} className="va-ecosystem-node">
                  <span
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: `${ch.color}22`,
                      color: ch.color,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={19} />
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{ch.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>{ch.role}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Center Hub: Official VYAPAR ADNET Branding */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.85rem' }}>
            <div className="va-ecosystem-hub">
              <BrandLogo logoUrl={hubLogoUrl} size={74} mobileSize={56} maxWidth={165} alt={`${appName || 'VYAPAR ADNET'} Hub`} />
              <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.06em', color: '#FF7A00', marginTop: '0.55rem' }}>
                Advertise. Connect. Earn.
              </div>
              <div style={{ fontSize: '0.73rem', color: '#64748B', marginTop: '0.2rem', lineHeight: 1.35 }}>
                Social Advertising Network Hub
              </div>
            </div>
          </div>

          {/* Right Column: Business & Customer Ecosystem */}
          <div className="va-ecosystem-col">
            <div style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#bbf7d0', marginBottom: '0.25rem' }}>
              Businesses &amp; Customer Demand
            </div>
            {businessNodes.map((node) => {
              const Icon = node.Icon;
              return (
                <div key={node.name} className="va-ecosystem-node" style={{ padding: '1.15rem 1.2rem' }}>
                  <span
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 12,
                      background: `${node.color}22`,
                      color: node.color,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={21} />
                  </span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{node.name}</div>
                    <div style={{ fontSize: '0.8rem', color: '#cbd5e1', lineHeight: 1.45 }}>{node.role}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Non-Affiliation Compliance Note */}
        <p
          style={{
            marginTop: '1.5rem',
            textAlign: 'center',
            fontSize: '0.8rem',
            color: '#cbd5e1',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.45rem',
            flexWrap: 'wrap',
          }}
        >
          <Info size={14} />
          <span>
            VYAPAR ADNET is an independent Social Advertising Network and is not affiliated with, sponsored by, or officially endorsed by WhatsApp, Meta, Google, YouTube, or Telegram.
          </span>
        </p>
      </div>
    </section>
  );
}

export default NetworkEcosystemSection;
