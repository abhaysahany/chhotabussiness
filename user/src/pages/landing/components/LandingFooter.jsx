import { useBranding } from '../../../utils/branding';
import BrandLogo from '../../../components/common/BrandLogo';
import React from 'react';
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  Heart,
} from 'lucide-react';

function LandingFooter({ onLoginClick, onRegisterClick, onNavigateLegal, onScrollToSection }) {
  const { appName, logoUrl } = useBranding();
  return (
    <footer className="cb-footer">
      <div className="cb-container">
        <div className="cb-footer-grid">
          {/* Column 1: Company Brand */}
          <div className="cb-footer-brand-col">
            <div
              className="cb-footer-brand-logo-wrap"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-start',
                marginBottom: '1.25rem',
              }}
            >
              <BrandLogo
                size={54}
                mobileSize={42}
                maxWidth={240}
                alt={appName || 'Vyapar AdNET'}
                onClick={() => {
                  if (onScrollToSection) {
                    onScrollToSection('hero');
                  } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                style={{ cursor: 'pointer' }}
                className="cb-footer-brand-logo"
              />
            </div>

            <p style={{ fontSize: '0.85rem', color: '#64748b', lineHeight: 1.6, marginBottom: '1.25rem' }}>
              {appName || 'Vyapar AdNET'} is a Business Growth and Marketing Platform helping business owners, service providers, and package providers grow through network marketing and digital marketing.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.82rem', color: '#475569' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Mail size={15} color="#0F4C81" />
                <a
                  href="mailto:support@vyaparadnet.com"
                  style={{ color: 'inherit', textDecoration: 'none' }}
                >
                  support@vyaparadnet.com
                </a>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Phone size={15} color="#0F4C81" />
                <a
                  href="tel:+919897282660"
                  style={{ color: 'inherit', textDecoration: 'none' }}
                >
                  +91 9897282660
                </a>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MapPin size={15} color="#0F4C81" /> Subhash Nagar, Meerut, UP, India
              </span>
            </div>

            {/* Social Media Links */}
            <div className="cb-footer-social-links" aria-label="Official Social Media Links">
              <a
                href="https://www.youtube.com/@VyaparAdNET"
                target="_blank"
                rel="noopener noreferrer"
                className="cb-footer-social-link cb-footer-social-link--youtube"
                aria-label="Official YouTube Channel"
                title="Follow Vyapar AdNET on YouTube"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>

              <a
                href="https://www.instagram.com/vyaparadnet"
                target="_blank"
                rel="noopener noreferrer"
                className="cb-footer-social-link cb-footer-social-link--instagram"
                aria-label="Official Instagram Profile"
                title="Follow Vyapar AdNET on Instagram"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>

              <a
                href="https://www.facebook.com/profile.php?id=61597202660338"
                target="_blank"
                rel="noopener noreferrer"
                className="cb-footer-social-link cb-footer-social-link--facebook"
                aria-label="Official Facebook Profile"
                title="Follow Vyapar AdNET on Facebook"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Column 2: Key Focus Areas */}
          <div>
            <h4>Core Categories</h4>
            <ul className="cb-footer-links">
              <li><a href="#categories" onClick={() => onScrollToSection && onScrollToSection('categories')}>Business Network</a></li>
              <li><a href="#categories" onClick={() => onScrollToSection && onScrollToSection('categories')}>Business Growth</a></li>
              <li><a href="#categories" onClick={() => onScrollToSection && onScrollToSection('categories')}>Partner Program</a></li>
              <li><a href="#categories" onClick={() => onScrollToSection && onScrollToSection('categories')}>Digital Marketing &amp; Promotion</a></li>
              <li><a href="#categories" onClick={() => onScrollToSection && onScrollToSection('categories')}>Business Packages &amp; Services</a></li>
              <li><a href="#categories" onClick={() => onScrollToSection && onScrollToSection('categories')}>Network Marketing &amp; Referrals</a></li>
            </ul>
          </div>

          {/* Column 3: Quick Navigation */}
          <div>
            <h4>Platform &amp; Model</h4>
            <ul className="cb-footer-links">
              <li><a href="#how-it-works" onClick={() => onScrollToSection && onScrollToSection('how-it-works')}>How It Works</a></li>
              <li><a href="#infographic" onClick={() => onScrollToSection && onScrollToSection('infographic')}>Business Growth Model</a></li>
              <li><a href="#benefits" onClick={() => onScrollToSection && onScrollToSection('benefits')}>Network &amp; Partner Benefits</a></li>
              <li><a href="#why-us" onClick={() => onScrollToSection && onScrollToSection('why-us')}>Why Choose {appName || 'Vyapar AdNET'}</a></li>
              <li><a href="#pricing" onClick={() => onScrollToSection && onScrollToSection('pricing')}>Growth &amp; Partner Programs</a></li>
              <li><a href="#faq" onClick={() => onScrollToSection && onScrollToSection('faq')}>Frequently Asked Questions</a></li>
            </ul>
          </div>

          {/* Column 4: Account & Legal */}
          <div>
            <h4>Account &amp; Compliance</h4>
            <ul className="cb-footer-links">
              <li>
                <button
                  type="button"
                  onClick={onLoginClick}
                  style={{ background: 'none', border: 'none', padding: 0, color: 'var(--cb-primary)', fontWeight: 700, cursor: 'pointer', fontSize: '0.88rem' }}
                >
                  Partner Login ↗
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onRegisterClick}
                  style={{ background: 'none', border: 'none', padding: 0, color: '#FF7A00', fontWeight: 700, cursor: 'pointer', fontSize: '0.88rem' }}
                >
                  Become a Partner ↗
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateLegal && onNavigateLegal('terms')}
                  style={{ background: 'none', border: 'none', padding: 0, color: '#64748b', cursor: 'pointer', fontSize: '0.88rem' }}
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateLegal && onNavigateLegal('privacy')}
                  style={{ background: 'none', border: 'none', padding: 0, color: '#64748b', cursor: 'pointer', fontSize: '0.88rem' }}
                >
                  Privacy &amp; Data Policy
                </button>
              </li>
              <li>
                <span style={{ fontSize: '0.78rem', color: '#16a34a', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.3rem', marginTop: '0.5rem' }}>
                  <ShieldCheck size={14} /> KYC &amp; Business Terms Compliant
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="cb-footer-bottom">
          <div>
            © {new Date().getFullYear()} <strong>{appName || 'Vyapar AdNET'}</strong>. All rights reserved.
          </div>
          <div style={{ display: 'flex', gap: '1.5rem', color: '#64748b' }}>
            <span>Built for Business Growth &amp; Marketing Excellence</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default LandingFooter;
