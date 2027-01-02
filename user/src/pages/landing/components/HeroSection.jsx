import {
  ArrowRight,
  CheckCircle2,
  PlayCircle,
  Sparkles,
  TrendingUp,
  Users,
  ShieldCheck,
} from 'lucide-react';
import heroPortraitWebp from '../../../assets/hero-entrepreneur-light.webp';
import heroPortraitJpg from '../../../assets/hero-entrepreneur-light.jpg';
import {
  WhatsAppIcon,
  FacebookIcon,
  InstagramIcon,
  YouTubeIcon,
  TelegramIcon,
} from './SocialBrandIcons';

function HeroSection({ onStartNetworkClick, onHowItWorksClick }) {
  return (
    <section id="hero" className="va-hero">
      <div className="va-hero-grid-bg" aria-hidden="true" />
      <div className="va-hero-particles" aria-hidden="true">
        <span className="va-particle" style={{ width: 10, height: 10, top: '16%', left: '8%', animationDelay: '0s' }} />
        <span className="va-particle va-particle--orange" style={{ width: 12, height: 12, top: '68%', left: '6%', animationDelay: '1.8s' }} />
        <span className="va-particle" style={{ width: 8, height: 8, top: '24%', left: '46%', animationDelay: '2.6s' }} />
        <span className="va-particle va-particle--orange" style={{ width: 14, height: 14, top: '74%', right: '10%', animationDelay: '1.1s' }} />
        <span className="va-particle" style={{ width: 9, height: 9, top: '14%', right: '18%', animationDelay: '3.2s' }} />
      </div>

      <div className="va-container">
        <div className="va-hero-grid">
          {/* Left Column: Core Message & CTAs */}
          <div className="va-hero-text-col">
            <div className="va-hero-banner-pill">
              <Sparkles size={14} />
              <span>NOW CREATE YOUR BUSINESS FROM YOUR WHATSAPP GROUP!</span>
            </div>

            <h1 className="va-hero-h1 va-hindi-text" lang="hi">
              आपका <span className="va-highlight-blue">WhatsApp Group</span> बन सकता है आपका{' '}
              <span className="va-highlight-orange">Business Network!</span>
            </h1>

            <p className="va-hero-support-headline">
              Turn Your Existing WhatsApp Network into a Business &amp; Earning Opportunity!
            </p>

            <p className="va-hero-desc">
              Transform your existing WhatsApp Groups and Social Media Communities into powerful business advertising networks. Promote real businesses, connect with customers, and earn performance-based commissions on eligible business generated.
            </p>

            <div className="va-hero-ctas">
              <button
                type="button"
                onClick={onStartNetworkClick}
                className="va-btn va-btn-orange"
                style={{ padding: '0.95rem 1.85rem', fontSize: '0.96rem' }}
              >
                <span>START YOUR BUSINESS NETWORK</span>
                <ArrowRight size={18} />
              </button>

              <button
                type="button"
                onClick={onHowItWorksClick}
                className="va-btn va-btn-outline"
                style={{ padding: '0.92rem 1.65rem', fontSize: '0.96rem' }}
              >
                <PlayCircle size={18} />
                <span>HOW IT WORKS</span>
              </button>
            </div>

            <div className="va-hero-trust-row">
              <span className="va-hero-trust-item">
                <CheckCircle2 size={16} color="#16A34A" />
                <span>Advertise. Connect. Earn.</span>
              </span>
              <span className="va-hero-trust-item">
                <Users size={16} color="#0F4C81" />
                <span>Use Existing Communities</span>
              </span>
              <span className="va-hero-trust-item">
                <ShieldCheck size={16} color="#FF7A00" />
                <span>Verified Business Conversions</span>
              </span>
            </div>
          </div>

          {/* Right Column: Entrepreneur + Smartphone WhatsApp Community & Network Nodes */}
          <div className="va-hero-visual">
            <div className="va-hero-glow-ring" aria-hidden="true" />

            {/* Animated SVG Connection Lines */}
            <svg className="va-hero-network-svg" viewBox="0 0 500 500" fill="none" aria-hidden="true">
              <path
                d="M250 250 L415 80 M250 250 L440 245 M250 250 L70 330 M250 250 L105 425 M250 250 L175 45"
                stroke="rgba(15, 76, 129, 0.28)"
                strokeWidth="2"
                className="va-hero-dash-line"
              />
              <circle cx="250" cy="250" r="190" stroke="rgba(255, 122, 0, 0.25)" strokeWidth="1.5" strokeDasharray="5 8" />
            </svg>

            {/* Floating Social Media Nodes */}
            <div className="va-floating-social-pill va-float-wa" title="WhatsApp Groups">
              <WhatsAppIcon size={22} />
            </div>
            <div className="va-floating-social-pill va-float-fb" title="Facebook Communities">
              <FacebookIcon size={20} />
            </div>
            <div className="va-floating-social-pill va-float-ig" title="Instagram">
              <InstagramIcon size={20} />
            </div>
            <div className="va-floating-social-pill va-float-yt" title="YouTube">
              <YouTubeIcon size={20} />
            </div>
            <div className="va-floating-social-pill va-float-tg" title="Telegram">
              <TelegramIcon size={20} />
            </div>

            {/* Business Growth Floating Chip */}
            <div className="va-hero-growth-chip">
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 10,
                  background: '#e8f1f8',
                  color: '#0F4C81',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <TrendingUp size={18} />
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>Community Reach</div>
                <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#1E293B' }}>Businesses &amp; Customers</div>
              </div>
            </div>

            {/* Confident Indian Entrepreneur Holding Smartphone */}
            <div className="va-hero-portrait-frame">
              <picture>
                <source srcSet={heroPortraitWebp} type="image/webp" />
                <img
                  src={heroPortraitJpg}
                  alt="Confident Indian entrepreneur holding a smartphone representing Vyapar Adnet WhatsApp business network"
                  className="va-hero-portrait-img"
                  loading="eager"
                  fetchPriority="high"
                  decoding="async"
                  width="960"
                  height="960"
                />
              </picture>
            </div>

            {/* WhatsApp-Style Business Community Interface Card */}
            <div className="va-hero-wa-card" aria-label="Illustrative WhatsApp Business Community Interface">
              <div className="va-hero-wa-header">
                <span
                  style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: '#16A34A',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <WhatsAppIcon size={14} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    Vyapar Business Group
                  </div>
                  <div style={{ fontSize: '0.64rem', opacity: 0.85 }}>Community Promotion • Active</div>
                </div>
              </div>

              <div className="va-hero-wa-body">
                <div className="va-hero-wa-msg">
                  <strong style={{ color: '#0F4C81', display: 'block', marginBottom: 2 }}>Verified Campaign</strong>
                  Website &amp; Digital Marketing service for local businesses. Share with interested contacts.
                </div>
                <div className="va-hero-wa-msg va-hero-wa-msg--out">
                  <strong style={{ color: '#075E54', display: 'block', marginBottom: 2 }}>Customer Enquiry</strong>
                  Genuine business lead connected via group community!
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
