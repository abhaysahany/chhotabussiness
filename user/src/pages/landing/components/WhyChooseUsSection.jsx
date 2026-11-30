import { useBranding } from '../../../utils/branding';
import React from 'react';
import {
  Target,
  TrendingUp,
  Share2,
  ShieldCheck,
  CreditCard,
  Percent,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';

function WhyChooseUsSection() {
  const { appName } = useBranding();
  const features = [
    {
      title: 'Strong Business Network',
      desc: 'Connect with verified business owners, service providers, and package providers to expand your network and create opportunities.',
      icon: <Target size={24} color="#0F4C81" />,
      bg: '#e8f1f8',
    },
    {
      title: 'Business Growth Through Marketing',
      desc: 'A new beginning of business growth using digital marketing and network marketing to expand your market reach.',
      icon: <TrendingUp size={24} color="#16A34A" />,
      bg: '#dcfce7',
    },
    {
      title: 'Pure Marketing & Promotion Focus',
      desc: 'We focus strictly on promoting services, products, and packages from independent businesses—not competing as an IT developer.',
      icon: <Share2 size={24} color="#FF7A00" />,
      bg: '#fff3e6',
    },
    {
      title: 'Entity Panel Coordination',
      desc: 'Users contact the Entity Panel for projects or packages, and Entity coordinates execution through relevant providers and freelancers.',
      icon: <ShieldCheck size={24} color="#0F4C81" />,
      bg: '#e8f1f8',
    },
    {
      title: 'Rewarding Partner Program',
      desc: 'Join as a business partner, connect businesses with our platform, bring projects and packages, and grow together.',
      icon: <CreditCard size={24} color="#059669" />,
      bg: '#ecfdf5',
    },
    {
      title: 'Admin-Managed Profit Settlement',
      desc: 'When business generates profit, applicable profit is calculated transparently and payments are processed by Admin per business terms.',
      icon: <Percent size={24} color="#FF7A00" />,
      bg: '#fff3e6',
    },
  ];

  return (
    <section id="why-us" style={{ padding: '5.5rem 0', background: '#ffffff', borderTop: '1px solid var(--cb-border)', borderBottom: '1px solid var(--cb-border)' }}>
      <div className="cb-container">
        {/* Section Header */}
        <div className="cb-section-header">
          <div className="cb-badge cb-badge-orange">
            <Sparkles size={13} />
            <span>Platform Strengths</span>
          </div>
          <h2 className="cb-section-title">
            Why Choose {appName || 'Vyapar AdNET'}?
          </h2>
          <p className="cb-section-subtitle">
            Your Business, Our Marketing! We combine digital marketing, business networking, and structured Entity coordination to help businesses grow.
          </p>
        </div>

        {/* 6 Feature Cards Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.75rem' }}>
          {features.map((feat, idx) => (
            <div key={idx} className="cb-card" style={{ padding: '2rem' }}>
              <div
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '12px',
                  background: feat.bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1.25rem',
                }}
              >
                {feat.icon}
              </div>

              <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--cb-text-dark)', margin: '0 0 0.5rem 0' }}>
                {feat.title}
              </h3>

              <p style={{ fontSize: '0.88rem', color: 'var(--cb-text-muted)', lineHeight: 1.6, margin: 0 }}>
                {feat.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default WhyChooseUsSection;
