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
              <span>Pay ONLY When You Get Business Through Us • Zero Upfront Cost</span>
            </div>

            {/* Headline */}
            <h1 className="cb-hero-headline">
              Grow Your Business With <span className="highlight-blue">Quality</span> <span className="highlight-orange">Customers</span>
            </h1>

            {/* Subheadline */}
            <p className="cb-hero-subheadline">
              We help Software Developers, IT Companies, Tour Operators, Agencies, and Service Providers get genuine customers through our nationwide advertising network. <strong>You only pay a small commission when you get business through AddNet.</strong>
            </p>

            {/* Primary Action Buttons */}
            <div className="cb-hero-cta-group">
              <button
                type="button"
                onClick={onBecomePartnerClick}
                className="cb-btn-secondary"
                style={{ padding: '0.9rem 2rem', fontSize: '1.05rem' }}
              >
                <span>Become a Partner (Free)</span>
                <ArrowRight size={18} />
              </button>

              <button
                type="button"
                onClick={onFindServicesClick}
                className="cb-btn-outline"
                style={{ padding: '0.9rem 1.8rem', fontSize: '1.05rem' }}
              >
                <Search size={18} />
                <span>Find Services</span>
              </button>
            </div>

            {/* Trust Proof Chips */}
            <div className="cb-hero-trust-chips">
              <div className="cb-trust-chip">
                <CheckCircle2 size={16} color="#16A34A" />
                <span>Pay Only When You Close Deals</span>
              </div>
              <div className="cb-trust-chip">
                <CheckCircle2 size={16} color="#16A34A" />
                <span>100% Direct Customer Payments</span>
              </div>
              <div className="cb-trust-chip">
                <ShieldCheck size={16} color="#0F4C81" />
                <span>Zero Business = ₹0 Fee</span>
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
