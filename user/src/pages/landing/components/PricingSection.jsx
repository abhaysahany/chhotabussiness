import { useBranding } from '../../../utils/branding';
import React from 'react';
import {
  Check,
  Zap,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Briefcase,
  Megaphone,
  Users,
  CheckCircle2,
} from 'lucide-react';

function PricingSection({ onSelectPlan }) {
  const { appName } = useBranding();
  const plans = [
    {
      id: 'provider',
      name: 'Business Network',
      subtitle: 'Business Owners, Service & Package Providers',
      badge: 'Build Connections',
      price: '₹0',
      period: 'User Registration • Network Access',
      description: 'Connect with business owners and service providers to expand your business network and create new opportunities.',
      icon: <Briefcase size={22} color="#0F4C81" />,
      iconBg: '#e8f1f8',
      features: [
        'Connect with Business Owners & Service Providers',
        'Build Verified Business Connections Across Regions',
        'Expand Your Business Network Organically',
        'Request Packages & Services via Entity Panel',
        'Entity Coordinates with Relevant Providers & Freelancers',
        'Create Collaborative Business Opportunities',
      ],
      featured: false,
      ctaText: 'Join Business Network',
      ctaStyle: 'cb-btn-outline',

    },
    {
      id: 'promoter',
      name: 'Partner Program',
      subtitle: 'Business Partners & Growth Associates',
      badge: 'Core Partner Program',
      price: '₹0',
      period: 'Partner Onboarding • Profit Opportunities',
      description: 'Join Vyapar AdNET as a business partner, bring projects, services, and packages, and earn profit per business terms.',
      icon: <Megaphone size={22} color="#FF7A00" />,
      iconBg: '#fff3e6',
      features: [
        'Join Vyapar AdNET as a Business Partner',
        'Connect Businesses Directly with the Platform',
        'Bring Business Projects, Services & Packages',
        'Participate in Business Growth Opportunities',
        'Coordinated Delivery via Entity Panel',
        'Admin Calculates & Processes Profit per Business Terms',
      ],
      featured: true,
      ctaText: 'Join Partner Program',
      ctaStyle: 'cb-btn-secondary',
    },
    {
      id: 'customer',
      name: 'Business Growth',
      subtitle: 'Marketing, Promotion & Reach Expansion',
      badge: 'Digital Marketing',
      price: '₹0',
      period: 'Marketing Promotion • Growth Focus',
      description: 'Grow your business through digital marketing and promote your services, products, and packages effectively.',
      icon: <Users size={22} color="#16A34A" />,
      iconBg: '#dcfce7',
      features: [
        'Grow Your Business Through Digital Marketing',
        'Expand Your Business Reach & Brand Visibility',
        'Promote Your Services, Products & Packages',
        'Generate Customer Inquiries & Business Opportunities',
        'Structured Profit Generation from Real Business',
        'Dedicated Platform & Entity Panel Support',
      ],
      featured: false,
      ctaText: 'Start Business Growth',
      ctaStyle: 'cb-btn-outline',
    },
  ];

  return (
    <section id="pricing" style={{ padding: '5.5rem 0', background: '#F8FAFC', borderBottom: '1px solid var(--cb-border)' }}>
      <div className="cb-container">
        {/* Section Header */}
        <div className="cb-section-header">
          <div className="cb-badge cb-badge-orange">
            <Sparkles size={13} />
            <span>Business Network • Business Growth • Partner Program</span>
          </div>
          <h2 className="cb-section-title">
            Grow Together with {appName || 'Vyapar AdNET'}
          </h2>
          <p className="cb-section-subtitle">
            Register on {appName || 'Vyapar AdNET'} to access our Business Network, promote offerings through Business Growth campaigns, or participate in our Partner Program according to platform business terms.
          </p>
        </div>

        {/* 3 Free Role Cards Grid */}
        <div className="cb-pricing-grid">
          {plans.map((p) => (
            <div key={p.id} className={`cb-pricing-card ${p.featured ? 'featured' : ''}`}>
              {p.featured && (
                <span className="cb-pricing-badge">
                  {p.badge}
                </span>
              )}

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.5rem' }}>
                  <div style={{ width: '38px', height: '38px', borderRadius: '10px', background: p.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {p.icon}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--cb-text-dark)', margin: 0 }}>
                      {p.name}
                    </h3>
                    <span style={{ fontSize: '0.74rem', color: '#64748b' }}>{p.subtitle}</span>
                  </div>
                </div>

                <p style={{ fontSize: '0.82rem', color: 'var(--cb-text-muted)', minHeight: '38px', margin: '0.75rem 0 1.25rem 0', lineHeight: 1.5 }}>
                  {p.description}
                </p>

                <div style={{ marginBottom: '1.5rem', borderBottom: '1px solid var(--cb-border)', paddingBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.35rem' }}>
                    <span style={{ fontSize: '2.5rem', fontWeight: 900, color: '#0F4C81', fontFamily: 'Poppins, sans-serif' }}>
                      {p.price}
                    </span>
                    <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#16A34A', background: '#dcfce7', padding: '2px 8px', borderRadius: '6px' }}>
                      User Onboarding
                    </span>
                  </div>
                  <span style={{ fontSize: '0.76rem', color: '#64748b', display: 'block', marginTop: '0.2rem' }}>
                    {p.period}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '2rem' }}>
                  {p.features.map((feat, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem', fontSize: '0.85rem' }}>
                      <div style={{ width: '18px', height: '18px', borderRadius: '50%', background: '#dcfce7', color: '#16a34a', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: '2px' }}>
                        <Check size={12} strokeWidth={3} />
                      </div>
                      <span style={{ color: 'var(--cb-text-dark)' }}>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => onSelectPlan && onSelectPlan(p.id)}
                  className={p.ctaStyle}
                  style={{ width: '100%', padding: '0.85rem' }}
                >
                  <span>{p.ctaText}</span>
                  <ArrowRight size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom Assurance Strip */}
        <div style={{ marginTop: '3rem', background: '#ffffff', border: '1px solid var(--cb-border)', borderRadius: '16px', padding: '1.5rem 2rem', display: 'flex', justifyContent: 'space-around', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem', textAlign: 'center' }}>
          <div>
            <strong style={{ fontSize: '1.1rem', color: '#0F4C81', display: 'block' }}>Business Networking</strong>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Connect owners, providers &amp; partners</span>
          </div>
          <div className="cb-pricing-divider" style={{ width: '1px', height: '35px', background: '#e2e8f0' }} />
          <div>
            <strong style={{ fontSize: '1.1rem', color: '#16A34A', display: 'block' }}>Entity Coordination</strong>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Coordinated service &amp; package delivery</span>
          </div>
          <div className="cb-pricing-divider" style={{ width: '1px', height: '35px', background: '#e2e8f0' }} />
          <div>
            <strong style={{ fontSize: '1.1rem', color: '#FF7A00', display: 'block' }}>Admin Profit Processing</strong>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Calculated per applicable business terms</span>
          </div>
        </div>
      </div>
    </section>
  );
}

export default PricingSection;
