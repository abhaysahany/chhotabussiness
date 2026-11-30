import { useBranding } from '../../../utils/branding';
import React from 'react';
import {
  TrendingUp,
  Users,
  Eye,
  Award,
  DollarSign,
  ShieldCheck,
  Scale,
  CheckCircle2,
  Clock,
  Sparkles,
  Briefcase,
  Layers,
} from 'lucide-react';

function BenefitsSection() {
  const { appName } = useBranding();
  const providerBenefits = [
    { title: 'Expand Your Business Reach', desc: 'Promote your services, products, and business packages through digital marketing and network promotion.', icon: <TrendingUp size={20} /> },
    { title: 'Strong Business Connections', desc: 'Connect with verified business owners, package providers, and partners across diverse cities.', icon: <Users size={20} /> },
    { title: 'Focused Business Promotion', desc: 'Gain visibility across targeted marketing channels to attract new business opportunities and inquiries.', icon: <Eye size={20} /> },
    { title: 'Organized Entity Coordination', desc: 'Receive well-structured project and service package requests coordinated smoothly through the Entity Panel.', icon: <Award size={20} /> },
    { title: 'Business Profit Opportunities', desc: 'Participate in transparent business profit generation when coordinated activity generates profit per terms.', icon: <DollarSign size={20} /> },
  ];

  const customerBenefits = [
    { title: 'Verified Providers & Freelancers', desc: 'Access relevant service providers and freelancers coordinated through our structured platform network.', icon: <ShieldCheck size={20} /> },
    { title: 'Seamless Entity Panel Support', desc: 'Contact the Entity Panel directly to request any service, business package, or custom project requirement.', icon: <Scale size={20} /> },
    { title: 'Partner Program Participation', desc: 'Join as a business partner, connect businesses to the platform, and participate in growth opportunities.', icon: <CheckCircle2 size={20} /> },
    { title: 'Admin-Processed Profit Payouts', desc: 'When business generates profit, applicable profit is calculated and processed by the Admin per business terms.', icon: <DollarSign size={20} /> },
    { title: 'Dedicated Network Guidance', desc: `${appName || 'Vyapar AdNET'} support desk assists registered users and partners with platform coordination.`, icon: <Clock size={20} /> },
  ];

  return (
    <section id="benefits" style={{ padding: '5.5rem 0', background: '#F8FAFC' }}>
      <div className="cb-container">
        {/* Section Header */}
        <div className="cb-section-header">
          <div className="cb-badge cb-badge-primary">
            <Sparkles size={13} />
            <span>Platform Value</span>
          </div>
          <h2 className="cb-section-title">
            Built for Business Owners, Providers &amp; Partners
          </h2>
          <p className="cb-section-subtitle">
            An integrated Business Growth and Marketing ecosystem creating opportunities for providers, users, and partners alike.
          </p>
        </div>

        {/* Two Column Layout */}
        <div className="cb-benefits-grid">
          {/* Left Column: For Business & Service Providers */}
          <div className="cb-benefit-column" style={{ borderTop: '4px solid #0F4C81' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.75rem' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: '#e8f1f8', color: '#0F4C81', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Briefcase size={22} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--cb-text-dark)', margin: 0 }}>
                  For Business &amp; Package Providers
                </h3>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Business Owners, Service Providers &amp; Freelancers</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {providerBenefits.map((b, idx) => (
                <div key={idx} className="cb-benefit-item" style={{ margin: 0 }}>
                  <div className="cb-benefit-icon" style={{ background: '#e8f1f8', color: '#0F4C81' }}>
                    {b.icon}
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--cb-text-dark)', margin: '0 0 0.2rem 0' }}>
                      {b.title}
                    </h4>
                    <p style={{ fontSize: '0.85rem', color: 'var(--cb-text-muted)', lineHeight: 1.5, margin: 0 }}>
                      {b.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: For Registered Users & Partners */}
          <div className="cb-benefit-column" style={{ borderTop: '4px solid #FF7A00' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.75rem' }}>
              <div style={{ width: '44px', height: '44px', borderRadius: '12px', background: '#fff3e6', color: '#FF7A00', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Users size={22} />
              </div>
              <div>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--cb-text-dark)', margin: 0 }}>
                  For Users &amp; Business Partners
                </h3>
                <span style={{ fontSize: '0.8rem', color: '#64748b' }}>Registered Users, Networkers &amp; Growth Partners</span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {customerBenefits.map((b, idx) => (
                <div key={idx} className="cb-benefit-item" style={{ margin: 0 }}>
                  <div className="cb-benefit-icon" style={{ background: '#fff3e6', color: '#FF7A00' }}>
                    {b.icon}
                  </div>
                  <div>
                    <h4 style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--cb-text-dark)', margin: '0 0 0.2rem 0' }}>
                      {b.title}
                    </h4>
                    <p style={{ fontSize: '0.85rem', color: 'var(--cb-text-muted)', lineHeight: 1.5, margin: 0 }}>
                      {b.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default BenefitsSection;
