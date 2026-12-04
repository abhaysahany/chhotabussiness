import { Phone, Mail, Globe, MapPin, ShieldCheck } from 'lucide-react';
import { useBranding } from '../../../utils/branding';
import BrandLogo from '../../../components/common/BrandLogo';
import vyaparLogo from '../../../assets/vyapar-logo.webp';
import { YouTubeIcon, InstagramIcon, FacebookIcon } from './SocialBrandIcons';

function LandingFooter({ onLoginClick, onRegisterClick, onNavigateLegal, onScrollToSection }) {
  const { appName } = useBranding();

  const navLinks = [
    { label: 'Home', id: 'hero' },
    { label: 'About Us', id: 'about-us' },
    { label: 'How It Works', id: 'how-it-works' },
    { label: 'Benefits', id: 'benefits' },
    { label: 'Business Opportunities', id: 'opportunities' },
    { label: 'Contact Us', id: 'contact' },
  ];

  return (
    <footer className="va-footer">
      <div className="va-container">
        <div className="va-footer-grid">
          {/* Column 1: Brand & Official Socials */}
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                marginBottom: '0.85rem',
              }}
            >
              <BrandLogo
                logoUrl={vyaparLogo}
                size={48}
                mobileSize={38}
                maxWidth={220}
                alt={appName || 'VYAPAR ADNET'}
                onClick={() => onScrollToSection && onScrollToSection('hero')}
              />
            </div>

            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#FF7A00', letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
              Advertise. Connect. Earn.
            </div>

            <p style={{ fontSize: '0.87rem', color: '#64748B', lineHeight: 1.65, margin: '0 0 1.15rem 0' }}>
              VYAPAR ADNET is a Social Advertising Network connecting individuals, communities, businesses, and customers through responsible social media-based promotion.
            </p>

            {/* Official Verified Social Media Accounts Only */}
            <div className="va-footer-social-row" aria-label="Official Vyapar AdNET Social Media Links">
              <a
                href="https://www.youtube.com/@VyaparAdNET"
                target="_blank"
                rel="noopener noreferrer"
                className="va-footer-social-btn va-footer-social-btn--yt"
                aria-label="Official YouTube Channel"
                title="Vyapar AdNET on YouTube"
              >
                <YouTubeIcon size={18} />
              </a>
              <a
                href="https://www.instagram.com/vyaparadnet"
                target="_blank"
                rel="noopener noreferrer"
                className="va-footer-social-btn va-footer-social-btn--ig"
                aria-label="Official Instagram Profile"
                title="Vyapar AdNET on Instagram"
              >
                <InstagramIcon size={18} />
              </a>
              <a
                href="https://www.facebook.com/profile.php?id=61597202660338"
                target="_blank"
                rel="noopener noreferrer"
                className="va-footer-social-btn va-footer-social-btn--fb"
                aria-label="Official Facebook Profile"
                title="Vyapar AdNET on Facebook"
              >
                <FacebookIcon size={18} />
              </a>
            </div>
          </div>

          {/* Column 2: Navigation */}
          <div>
            <h4>Navigation</h4>
            <ul className="va-footer-list">
              {navLinks.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    className="va-footer-link"
                    onClick={() => onScrollToSection && onScrollToSection(link.id)}
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Legal & Account */}
          <div>
            <h4>Legal &amp; Account</h4>
            <ul className="va-footer-list">
              <li>
                <button
                  type="button"
                  className="va-footer-link"
                  style={{ color: '#0F4C81', fontWeight: 700 }}
                  onClick={onLoginClick}
                >
                  Partner Login ↗
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="va-footer-link"
                  style={{ color: '#FF7A00', fontWeight: 700 }}
                  onClick={onRegisterClick}
                >
                  Get Started ↗
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="va-footer-link"
                  onClick={() => onNavigateLegal && onNavigateLegal('privacy')}
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="va-footer-link"
                  onClick={() => onNavigateLegal && onNavigateLegal('terms')}
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="va-footer-link"
                  onClick={() => onNavigateLegal && onNavigateLegal('disclaimer')}
                >
                  Disclaimer
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact Info */}
          <div>
            <h4>Contact Information</h4>
            <ul className="va-footer-list">
              <li>
                <a
                  href="tel:+919897282660"
                  className="va-footer-link"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <Phone size={15} color="#0F4C81" />
                  <span>+91 9897282660</span>
                </a>
              </li>
              <li>
                <a
                  href="mailto:support@vyaparadnet.com"
                  className="va-footer-link"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <Mail size={15} color="#0F4C81" />
                  <span>support@vyaparadnet.com</span>
                </a>
              </li>
              <li>
                <a
                  href="https://www.vyaparadnet.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="va-footer-link"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}
                >
                  <Globe size={15} color="#FF7A00" />
                  <span>www.vyaparadnet.com</span>
                </a>
              </li>
              <li style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', fontSize: '0.86rem', color: '#64748B' }}>
                <MapPin size={15} color="#0F4C81" style={{ flexShrink: 0, marginTop: 3 }} />
                <span>Subhash Nagar, Meerut, UP, India</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Copyright & Compliance Bar */}
        <div
          style={{
            borderTop: '1px solid #E2E8F0',
            paddingTop: '1.5rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem',
            fontSize: '0.84rem',
            color: '#64748B',
          }}
        >
          <div>
            © {new Date().getFullYear()} <strong style={{ color: '#1E293B' }}>{appName || 'VYAPAR ADNET'}</strong>. All rights reserved.
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', color: '#16A34A', fontWeight: 600 }}>
            <ShieldCheck size={15} color="#16A34A" />
            <span>Performance-based Social Advertising Network • No guaranteed income claims</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default LandingFooter;
