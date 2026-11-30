import { useBranding } from '../../../utils/branding';
import React from 'react';
import {
  ArrowRight,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Search,
} from 'lucide-react';
import heroIllustration from '../../../assets/vyapar-adnet-3d-hero-trimmed.png';

function HeroSection({ onFindServicesClick, onBecomePartnerClick }) {
  const { appName } = useBranding();
  return (
    <section id="hero" className="cb-hero-section">
      <div className="cb-container">
        <div className="cb-hero-grid">
          {/* Left Column: Hero Content & CTAs */}
          <div>
            {/* Top Announcement Pill */}
            <div className="cb-badge cb-badge-orange" style={{ marginBottom: '1.25rem' }}>
              <Sparkles size={14} />
              <span>Your Business, Our Marketing! • Business Growth &amp; Marketing Platform</span>
            </div>

            {/* Headline */}
            <h1 className="cb-hero-headline">
              Grow Your <span className="highlight-blue">Network,</span> Grow Your <span className="highlight-orange">Business!</span>
            </h1>

            {/* Subheadline */}
            <p className="cb-hero-subheadline">
              A new beginning of business growth through digital marketing and network marketing. {appName || 'Vyapar AdNET'} helps business owners, service providers, and package providers promote their services, products, and packages. <strong>Join {appName || 'Vyapar AdNET'} and create new business opportunities for sustainable profit generation.</strong>
            </p>

            {/* Primary Action Buttons */}
            <div className="cb-hero-cta-group">
              <button
                type="button"
                onClick={onBecomePartnerClick}
                className="cb-btn-secondary"
                style={{ padding: '0.9rem 2rem', fontSize: '1.05rem' }}
              >
                <span>Join Partner Program</span>
                <ArrowRight size={18} />
              </button>

              <button
                type="button"
                onClick={onFindServicesClick}
                className="cb-btn-outline"
                style={{ padding: '0.9rem 1.8rem', fontSize: '1.05rem' }}
              >
                <Search size={18} />
                <span>Explore Categories</span>
              </button>
            </div>

            {/* Trust Proof Chips */}
            <div className="cb-hero-trust-chips">
              <div className="cb-trust-chip">
                <CheckCircle2 size={16} color="#16A34A" />
                <span>Digital &amp; Network Marketing</span>
              </div>
              <div className="cb-trust-chip">
                <CheckCircle2 size={16} color="#16A34A" />
                <span>Entity-Coordinated Execution</span>
              </div>
              <div className="cb-trust-chip">
                <ShieldCheck size={16} color="#0F4C81" />
                <span>Transparent Business Profit Terms</span>
              </div>
            </div>
          </div>

          {/* Right Column: Vyapar AdNET 3D PNG Illustration */}
          <div className="cb-hero-media-wrap">
            <img
              src={heroIllustration}
              alt={appName ? `${appName} 3D Illustration` : 'Vyapar AdNET 3D Illustration'}
              className="cb-hero-illustration-img"
              loading="eager"
              decoding="async"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
