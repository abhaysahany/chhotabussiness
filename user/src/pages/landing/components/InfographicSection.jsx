import { useBranding } from '../../../utils/branding';
import React from 'react';
import {
  Building2,
  Users,
  Briefcase,
  Zap,
  ArrowRight,
  ArrowLeftRight,
  ShieldCheck,
  CheckCircle2,
  DollarSign,
  Sparkles,
  CreditCard,
} from 'lucide-react';

function InfographicSection() {
  const { appName } = useBranding();
  return (
    <section id="infographic" style={{ padding: '5.5rem 0', background: '#ffffff', borderTop: '1px solid var(--cb-border)', borderBottom: '1px solid var(--cb-border)' }}>
      <div className="cb-container">
        {/* Section Header */}
        <div className="cb-section-header">
          <div className="cb-badge cb-badge-primary">
            <Sparkles size={13} />
            <span>Platform Architecture &amp; Workflow</span>
          </div>
          <h2 className="cb-section-title">
            The {appName || 'Vyapar AdNET'} Business Growth Model
          </h2>
          <p className="cb-section-subtitle">
            {appName || 'Vyapar AdNET'} is a Business Growth &amp; Marketing Platform — NOT an IT development company. We focus on promotion, business networking, and coordinated growth.
          </p>
        </div>

        {/* Infographic Main Container */}
        <div className="cb-infographic-box">
          {/* Top 3 Pillar Flow */}
          <div className="cb-infographic-flow">
            {/* Pillar 1: Registered Users & Business Partners */}
            <div className="cb-flow-node highlight-provider">
              <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: '#0F4C81', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                <Briefcase size={24} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F4C81', margin: '0 0 0.4rem 0' }}>
                Users &amp; Business Partners
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#475569', lineHeight: 1.5, margin: 0 }}>
                Users and partners who connect businesses, bring projects, or request services and business packages.
              </p>
              <div style={{ marginTop: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.74rem', color: '#0369a1', fontWeight: 700 }}>
                <span>• Join Partner Program</span>
                <span>• Contact Entity Panel</span>
              </div>
            </div>

            {/* Arrow 1 */}
            <div style={{ textAlign: 'center', padding: '0 0.5rem' }}>
              <div style={{ background: '#e8f1f8', color: '#0F4C81', padding: '0.4rem 0.75rem', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 800 }}>
                1. Requests →
              </div>
            </div>

            {/* Pillar 2: Vyapar AdNET Core */}
            <div className="cb-flow-node highlight-chhota" style={{ border: '2px solid #FF7A00', boxShadow: 'var(--cb-shadow-md)' }}>
              <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: 'linear-gradient(135deg, #0F4C81 0%, #FF7A00 100%)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                <Zap size={24} />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F4C81', margin: '0 0 0.4rem 0' }}>
                {appName ? appName.toUpperCase() : 'VYAPAR ADNET'}
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#64748b', lineHeight: 1.5, margin: 0 }}>
                <strong>Business Growth Hub:</strong> We drive digital marketing, network marketing, promotion, and business networking across industries.
              </p>
              <span style={{ display: 'inline-block', background: '#fff3e6', color: '#FF7A00', fontSize: '0.72rem', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', marginTop: '0.65rem' }}>
                Marketing &amp; Business Network
              </span>
            </div>

            {/* Arrow 2 */}
            <div style={{ textAlign: 'center', padding: '0 0.5rem' }}>
              <div style={{ background: '#ecfdf5', color: '#059669', padding: '0.4rem 0.75rem', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 800 }}>
                2. Coordinates →
              </div>
            </div>

            {/* Pillar 3: Entity Panel & Service Providers */}
            <div className="cb-flow-node highlight-customer">
              <div style={{ width: '50px', height: '50px', borderRadius: '12px', background: '#16A34A', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem auto' }}>
                <Users size={24} />
              </div>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#16A34A', margin: '0 0 0.4rem 0' }}>
                Entity &amp; Service Providers
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#475569', lineHeight: 1.5, margin: 0 }}>
                The Entity Panel coordinates requested services and packages through relevant service providers and freelancers.
              </p>
              <div style={{ marginTop: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.74rem', color: '#15803d', fontWeight: 700 }}>
                <span>• Verified Providers &amp; Freelancers</span>
                <span>• Structured Package Execution</span>
              </div>
            </div>
          </div>

          {/* Bottom Financial & Business Profit Flow Banner */}
          <div
            style={{
              marginTop: '2.5rem',
              background: 'linear-gradient(135deg, #0F4C81 0%, #0a355c 100%)',
              borderRadius: '16px',
              padding: '1.5rem 2rem',
              color: '#ffffff',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1.5rem',
            }}
          >
            {/* Entity Coordination Highlight */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CreditCard size={22} color="#ffffff" />
              </div>
              <div>
                <strong style={{ fontSize: '1rem', color: '#ffffff', display: 'block' }}>
                  🤝 Entity-Coordinated Business Execution
                </strong>
                <span style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                  Users contact the Entity Panel for services or business packages, coordinated smoothly with relevant providers and freelancers.
                </span>
              </div>
            </div>

            {/* Admin Business Profit Processing Highlight */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ width: '42px', height: '42px', borderRadius: '10px', background: '#FF7A00', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <DollarSign size={22} color="#ffffff" />
              </div>
              <div>
                <strong style={{ fontSize: '1rem', color: '#ffffff', display: 'block' }}>
                  📊 Business Profit &amp; Admin Settlement
                </strong>
                <span style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>
                  When business generates profit, the applicable profit is calculated and payment is processed by the Admin per {appName || 'Vyapar AdNET'} business terms.
                </span>
              </div>
            </div>

          </div>

          {/* 4 Trust Checkmarks */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#f8fafc', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid var(--cb-border)' }}>
              <CheckCircle2 size={18} color="#16A34A" />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--cb-text-dark)' }}>Marketing &amp; Business Promotion</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#f8fafc', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid var(--cb-border)' }}>
              <CheckCircle2 size={18} color="#16A34A" />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--cb-text-dark)' }}>Entity Panel Coordination</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#f8fafc', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid var(--cb-border)' }}>
              <CheckCircle2 size={18} color="#16A34A" />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--cb-text-dark)' }}>Transparent Business Terms</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#f8fafc', padding: '0.85rem 1rem', borderRadius: '10px', border: '1px solid var(--cb-border)' }}>
              <CheckCircle2 size={18} color="#16A34A" />
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--cb-text-dark)' }}>Admin-Processed Profit Payouts</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default InfographicSection;
