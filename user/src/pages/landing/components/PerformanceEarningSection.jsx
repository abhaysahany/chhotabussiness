import React from 'react';
import {
  ArrowRight,
  Megaphone,
  MessageCircleMore,
  Handshake,
  BadgeIndianRupee,
  ShieldAlert,
  FileText,
  CheckCircle2,
  ClipboardList,
  Layers,
} from 'lucide-react';
import useInView from '../hooks/useInView';

function PerformanceEarningSection() {
  const [sectionRef, isVisible] = useInView();

  const flowSteps = [
    {
      label: 'Your Promotion',
      sub: 'Share eligible campaign info in your community',
      Icon: Megaphone,
      color: '#0F4C81',
      bg: '#e8f1f8',
    },
    {
      label: 'Customer Enquiry',
      sub: 'Interested buyers connect with genuine needs',
      Icon: MessageCircleMore,
      color: '#0284c7',
      bg: '#e0f2fe',
    },
    {
      label: 'Business Conversion',
      sub: 'Verified order or service fulfillment completed',
      Icon: Handshake,
      color: '#FF7A00',
      bg: '#fff3e6',
    },
    {
      label: 'Eligible Commission',
      sub: 'Commission credited per campaign terms',
      Icon: BadgeIndianRupee,
      color: '#16A34A',
      bg: '#dcfce7',
    },
  ];

  const pillars = [
    {
      title: 'Campaign-based opportunities',
      detail: 'Participate in active promotional campaigns across real service and business categories.',
      Icon: Layers,
    },
    {
      title: 'Transparent commission terms',
      detail: 'Every campaign clearly outlines eligibility criteria and applicable commission terms.',
      Icon: FileText,
    },
    {
      title: 'Verified business results',
      detail: 'Commissions apply only upon verified customer enquiries and confirmed business conversions.',
      Icon: CheckCircle2,
    },
    {
      title: 'Clear transaction records',
      detail: 'Track enquiries, conversion status, and settlement history inside your member dashboard.',
      Icon: ClipboardList,
    },
  ];

  return (
    <section id="performance" ref={sectionRef} className="va-section">
      <div className="va-container">
        <div className={`va-section-header va-reveal ${isVisible ? 'is-visible' : ''}`}>
          <span className="va-eyebrow va-eyebrow-green">Performance-Based Earning Opportunity</span>
          <h2 className="va-section-title">Your Network. Your Promotion. Your Performance.</h2>
          <p className="va-section-subtitle">
            Participate in eligible advertising campaigns, generate genuine customer enquiries, and earn commissions according to the applicable campaign terms and verified business results.
          </p>
        </div>

        {/* Visual Flow */}
        <div className={`va-flow-grid va-reveal ${isVisible ? 'is-visible' : ''}`}>
          {flowSteps.map((step, idx) => {
            const Icon = step.Icon;
            return (
              <React.Fragment key={step.label}>
                <div className="va-flow-box">
                  <div
                    className="va-icon-box"
                    style={{ background: step.bg, color: step.color, margin: '0 auto 0.85rem' }}
                  >
                    <Icon size={24} />
                  </div>
                  <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1rem', fontWeight: 700, color: '#1E293B' }}>
                    {step.label}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748B', lineHeight: 1.5 }}>
                    {step.sub}
                  </p>
                </div>
                {idx < flowSteps.length - 1 && (
                  <div className="va-flow-arrow" aria-hidden="true" style={{ color: '#0F4C81', display: 'flex', justifyContent: 'center' }}>
                    <ArrowRight size={22} />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* 4 Pillars */}
        <div className="va-pillars-grid">
          {pillars.map((item, idx) => {
            const Icon = item.Icon;
            return (
              <article
                key={item.title}
                className={`va-pillar-card va-reveal ${isVisible ? 'is-visible' : ''}`}
                style={{ transitionDelay: `${idx * 70}ms` }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.55rem' }}>
                  <Icon size={19} color="#0F4C81" />
                  <h3 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 700, color: '#1E293B' }}>
                    {item.title}
                  </h3>
                </div>
                <p style={{ margin: 0, fontSize: '0.88rem', color: '#64748B', lineHeight: 1.55 }}>
                  {item.detail}
                </p>
              </article>
            );
          })}
        </div>

        {/* Compliance Disclosure Box */}
        <div
          style={{
            marginTop: '2rem',
            background: '#ffffff',
            border: '1px solid #E2E8F0',
            borderLeft: '4px solid #0F4C81',
            borderRadius: '14px',
            padding: '1.15rem 1.35rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.8rem',
          }}
        >
          <ShieldAlert size={20} color="#0F4C81" style={{ flexShrink: 0, marginTop: 2 }} />
          <p style={{ margin: 0, fontSize: '0.86rem', color: '#334155', lineHeight: 1.6 }}>
            <strong>Performance &amp; Compliance Notice:</strong> Earnings are not guaranteed and depend strictly on eligible campaign performance, applicable campaign terms, and verified business generated. Registration or joining alone does not generate income. Always share genuine information responsibly without unsolicited spam.
          </p>
        </div>
      </div>
    </section>
  );
}

export default PerformanceEarningSection;
