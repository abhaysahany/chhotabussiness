import React from 'react';
import {
  Code,
  Server,
  Megaphone,
  Plane,
  TrendingUp,
  Rocket,
  ArrowRight,
  Sparkles,
  CheckCircle,
} from 'lucide-react';

function CategoriesSection({ onCategorySelect }) {
  const categories = [
    {
      id: 'software-development',
      title: 'Business Network',
      description: 'Connect with business owners and service providers, build lasting business connections, expand your business network, and create new opportunities.',
      icon: <Code size={26} color="#0F4C81" />,
      bg: '#e8f1f8',
      popularTag: 'Core Pillar',
      partnersCount: 'Business Connections & Networking',
    },
    {
      id: 'it-solutions',
      title: 'Business Growth',
      description: 'Grow your business through digital marketing, expand your market reach, promote your services, products, and packages, and drive profit generation.',
      icon: <Server size={26} color="#059669" />,
      bg: '#ecfdf5',
      popularTag: 'Digital Reach',
      partnersCount: 'Marketing & Reach Expansion',
    },
    {
      id: 'digital-marketing',
      title: 'Partner Program',
      description: 'Join Vyapar AdNET as a business partner, connect businesses with our platform, bring projects and packages, and earn profit per business terms.',
      icon: <Megaphone size={26} color="#FF7A00" />,
      bg: '#fff3e6',
      popularTag: 'Partnership',
      partnersCount: 'Collaborative Profit Opportunities',
    },
    {
      id: 'tour-travel',
      title: 'Digital Marketing & Promotion',
      description: 'Targeted promotional campaigns, social visibility, and structured outreach helping business owners and service providers attract genuine customers.',
      icon: <Plane size={26} color="#0284c7" />,
      bg: '#f0f9ff',
      popularTag: 'Marketing',
      partnersCount: 'Multi-Channel Brand Promotion',
    },
    {
      id: 'business-consulting',
      title: 'Business Packages & Services',
      description: 'Showcase and promote commercial packages and specialized services coordinated smoothly through the Entity Panel with verified providers and freelancers.',
      icon: <TrendingUp size={26} color="#7c3aed" />,
      bg: '#f5f3ff',
      popularTag: 'Entity Support',
      partnersCount: 'Entity-Coordinated Delivery',
    },
    {
      id: 'startup-services',
      title: 'Network Marketing & Referrals',
      description: 'Strengthen market penetration through organized business networking where partners introduce enterprises, projects, and packages to the platform.',
      icon: <Rocket size={26} color="#db2777" />,
      bg: '#fdf2f8',
      popularTag: 'Networking',
      partnersCount: 'Structured Network Expansion',
    },
  ];

  return (
    <section id="categories" style={{ padding: '5.5rem 0', background: '#ffffff', borderTop: '1px solid var(--cb-border)', borderBottom: '1px solid var(--cb-border)' }}>
      <div className="cb-container">
        {/* Section Title Header */}
        <div className="cb-section-header">
          <div className="cb-badge cb-badge-primary">
            <Sparkles size={13} />
            <span>Core Platform Pillars</span>
          </div>
          <h2 className="cb-section-title">
            Business Network, Growth &amp; Promotion Categories
          </h2>
          <p className="cb-section-subtitle">
            Explore how Vyapar AdNET helps business owners, service providers, and package providers promote offerings and create new business opportunities.
          </p>
        </div>

        {/* Categories Grid */}
        <div className="cb-categories-grid">
          {categories.map((cat) => (
            <div key={cat.id} className="cb-category-card">
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <div className="cb-category-icon-box" style={{ background: cat.bg }}>
                    {cat.icon}
                  </div>
                  <span style={{ fontSize: '0.72rem', fontWeight: 800, background: '#f8fafc', color: '#475569', padding: '3px 8px', borderRadius: '6px', border: '1px solid #e2e8f0' }}>
                    {cat.popularTag}
                  </span>
                </div>

                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, margin: '0 0 0.5rem 0', color: 'var(--cb-text-dark)' }}>
                  {cat.title}
                </h3>
                <p style={{ fontSize: '0.88rem', color: 'var(--cb-text-muted)', lineHeight: 1.6, margin: '0 0 1.25rem 0' }}>
                  {cat.description}
                </p>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: '#16a34a', fontWeight: 700, marginBottom: '1rem' }}>
                  <CheckCircle size={14} />
                  <span>{cat.partnersCount}</span>
                </div>

                <button
                  type="button"
                  onClick={() => onCategorySelect && onCategorySelect(cat.id)}
                  className="cb-btn-outline"
                  style={{ width: '100%', padding: '0.65rem 1rem', fontSize: '0.85rem' }}
                >
                  <span>Explore How It Works</span>
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default CategoriesSection;
