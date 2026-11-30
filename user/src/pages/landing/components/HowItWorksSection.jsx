import { useBranding } from '../../../utils/branding';
import React from 'react';
import {
  UserPlus,
  FileSpreadsheet,
  Share2,
  Search,
  PhoneCall,
  CreditCard,
  Percent,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

function HowItWorksSection({ onRegisterClick }) {
  const { appName } = useBranding();
  const steps = [
    {
      number: '01',
      title: 'Register as a User',
      desc: `A person registers on ${appName || 'Vyapar AdNET'} as a User with basic profile and verified Sponsor details.`,
      icon: <UserPlus size={22} color="#0F4C81" />,
      tag: 'Onboarding',
    },
    {
      number: '02',
      title: 'Contact Entity Panel',
      desc: 'The user contacts the Entity Panel to request a service, business package, or project.',
      icon: <FileSpreadsheet size={22} color="#0F4C81" />,
      tag: 'Request',
    },
    {
      number: '03',
      title: 'Entity Coordination',
      desc: 'The Entity coordinates the required service or package through relevant service providers and freelancers.',
      icon: <Share2 size={22} color="#FF7A00" />,
      tag: 'Coordination',
    },
    {
      number: '04',
      title: 'Marketing & Promotion',
      desc: `${appName || 'Vyapar AdNET'} focuses on digital marketing, business promotion, networking, and business growth.`,
      icon: <Search size={22} color="#0F4C81" />,
      tag: 'Promotion',
    },
    {
      number: '05',
      title: 'Expand Business Network',
      desc: 'Connect with business owners and service providers to build strong connections and create new business opportunities.',
      icon: <PhoneCall size={22} color="#059669" />,
      tag: 'Networking',
    },
    {
      number: '06',
      title: 'Business Profit Generation',
      desc: 'Effective marketing, networking, and package coordination help generate real customers and business profit.',
      icon: <CreditCard size={22} color="#16A34A" />,
      tag: 'Growth',
    },
    {
      number: '07',
      title: 'Admin Profit Processing',
      desc: `When business generates profit, applicable profit is calculated and payment is processed by Admin per ${appName || 'Vyapar AdNET'} business terms.`,
      icon: <Percent size={22} color="#FF7A00" />,
      tag: 'Settlement',
    },
  ];

  return (
    <section id="how-it-works" style={{ padding: '5.5rem 0', background: '#F8FAFC' }}>
      <div className="cb-container">
        {/* Section Header */}
        <div className="cb-section-header">
          <div className="cb-badge cb-badge-orange">
            <Sparkles size={13} />
            <span>Clear Platform Workflow</span>
          </div>
          <h2 className="cb-section-title">
            How {appName || 'Vyapar AdNET'} Works
          </h2>
          <p className="cb-section-subtitle">
            From user registration and Entity Panel coordination to marketing promotion and Admin profit processing, discover our complete business workflow.
          </p>
        </div>

        {/* 7-Step Grid / Timeline */}
        <div className="cb-timeline-grid">
          {steps.map((step, idx) => (
            <div key={step.number} className="cb-step-card">
              <span className="cb-step-number-badge">
                Step {step.number}
              </span>

              <div
                style={{
                  width: '46px',
                  height: '46px',
                  borderRadius: '12px',
                  background: '#e8f1f8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1rem',
                  marginTop: '0.25rem',
                }}
              >
                {step.icon}
              </div>

              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#FF7A00', textTransform: 'uppercase', marginBottom: '0.25rem' }}>
                {step.tag}
              </div>

              <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--cb-text-dark)', margin: '0 0 0.4rem 0' }}>
                {step.title}
              </h4>

              <p style={{ fontSize: '0.82rem', color: 'var(--cb-text-muted)', lineHeight: 1.5, margin: 0 }}>
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom Fast CTA */}
        <div style={{ textAlign: 'center', marginTop: '3.5rem' }}>
          <button
            type="button"
            onClick={onRegisterClick}
            className="cb-btn-secondary"
            style={{ padding: '0.85rem 2.25rem', fontSize: '1rem' }}
          >
            <span>Join Partner Program Today</span>
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </section>
  );
}

export default HowItWorksSection;
