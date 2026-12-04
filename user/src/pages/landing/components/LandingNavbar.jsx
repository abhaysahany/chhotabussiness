import { useEffect, useState } from 'react';
import { Menu, X, ArrowRight, LogIn } from 'lucide-react';
import { useBranding } from '../../../utils/branding';
import BrandLogo from '../../../components/common/BrandLogo';
import vyaparLogo from '../../../assets/vyapar-logo.webp';

function LandingNavbar({ onLoginClick, onRegisterClick, onNavigateSection }) {
  const { appName } = useBranding();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const navItems = [
    { label: 'Home', target: 'hero' },
    { label: 'About Us', target: 'about-us' },
    { label: 'How It Works', target: 'how-it-works' },
    { label: 'Benefits', target: 'benefits' },
    { label: 'Business Opportunities', target: 'opportunities' },
    { label: 'Contact Us', target: 'contact' },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleScrollTo = (targetId) => {
    setMobileMenuOpen(false);
    if (onNavigateSection) {
      onNavigateSection(targetId);
    } else {
      const element = document.getElementById(targetId);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <header className={`va-navbar ${scrolled ? 'scrolled' : ''}`}>
      <div className="va-container va-nav-inner">
        <div
          className="va-nav-brand"
          onClick={() => handleScrollTo('hero')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && handleScrollTo('hero')}
          aria-label={`${appName || 'VYAPAR ADNET'} Home`}
        >
          <BrandLogo logoUrl={vyaparLogo} size={46} mobileSize={36} maxWidth={200} alt={appName || 'VYAPAR ADNET'} />
        </div>

        <nav aria-label="Main Navigation">
          <ul className="va-nav-links">
            {navItems.map((item) => (
              <li key={item.target}>
                <button
                  type="button"
                  onClick={() => handleScrollTo(item.target)}
                  className="va-nav-link"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        <div className="va-nav-actions va-nav-actions-desktop">
          <button
            type="button"
            onClick={onLoginClick}
            className="va-btn va-btn-outline"
            style={{ padding: '0.62rem 1.15rem', fontSize: '0.88rem' }}
          >
            <LogIn size={16} />
            <span>Login</span>
          </button>

          <button
            type="button"
            onClick={onRegisterClick}
            className="va-btn va-btn-orange"
            style={{ padding: '0.66rem 1.35rem', fontSize: '0.88rem' }}
          >
            <span>GET STARTED</span>
            <ArrowRight size={16} />
          </button>
        </div>

        <button
          type="button"
          className="va-mobile-toggle"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileMenuOpen}
        >
          {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="va-mobile-drawer">
          <nav aria-label="Mobile Navigation" style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
            {navItems.map((item) => (
              <button
                key={item.target}
                type="button"
                onClick={() => handleScrollTo(item.target)}
                style={{
                  textAlign: 'left',
                  background: 'none',
                  border: 'none',
                  borderBottom: '1px solid #f1f5f9',
                  padding: '0.75rem 0.25rem',
                  fontSize: '0.96rem',
                  fontWeight: 600,
                  color: '#1E293B',
                  cursor: 'pointer',
                }}
              >
                {item.label}
              </button>
            ))}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginTop: '1rem' }}>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onLoginClick();
                }}
                className="va-btn va-btn-outline"
                style={{ padding: '0.72rem 0.9rem', fontSize: '0.88rem' }}
              >
                <LogIn size={16} />
                <span>Login</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onRegisterClick();
                }}
                className="va-btn va-btn-orange"
                style={{ padding: '0.72rem 0.9rem', fontSize: '0.88rem' }}
              >
                <span>GET STARTED</span>
                <ArrowRight size={15} />
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

export default LandingNavbar;
