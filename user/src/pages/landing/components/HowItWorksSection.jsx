import { MessageSquareShare, Megaphone, UserCheck, BadgeIndianRupee } from 'lucide-react';
import useInView from '../hooks/useInView';

function HowItWorksSection() {
  const [sectionRef, isVisible] = useInView();

  const steps = [
    {
      step: '01',
      title: 'Your WhatsApp Group',
      description: 'Start with the WhatsApp Groups and social communities you already have.',
      icon: MessageSquareShare,
      gradient: 'linear-gradient(135deg, #16A34A 0%, #15803d 100%)',
    },
    {
      step: '02',
      title: 'Business Advertising Network',
      description: 'Participate in promoting real businesses, products, and services.',
      icon: Megaphone,
      gradient: 'linear-gradient(135deg, #0F4C81 0%, #0a355c 100%)',
    },
    {
      step: '03',
      title: 'Customer Generation',
      description: 'Connect interested customers with businesses and generate genuine enquiries.',
      icon: UserCheck,
      gradient: 'linear-gradient(135deg, #0284c7 0%, #0F4C81 100%)',
    },
    {
      step: '04',
      title: 'Performance-Based Commission',
      description: 'Earn eligible commissions based on verified business generated.',
      icon: BadgeIndianRupee,
      gradient: 'linear-gradient(135deg, #FF7A00 0%, #e06900 100%)',
    },
  ];

  return (
    <section id="how-it-works" ref={sectionRef} className="va-section va-section-alt">
      <div className="va-container">
        <div className={`va-section-header va-reveal ${isVisible ? 'is-visible' : ''}`}>
          <span className="va-eyebrow va-eyebrow-green">How It Works</span>
          <h2 className="va-section-title">From WhatsApp Group to Business Network</h2>
          <p className="va-section-subtitle">Four simple steps to get started.</p>
        </div>

        <div className={`va-steps-wrap ${isVisible ? 'is-visible' : ''}`}>
          {/* Progressive Animated Connecting Line */}
          <div className="va-steps-connector" aria-hidden="true">
            <div className="va-steps-connector-fill" />
          </div>

          <div className="va-steps-grid">
            {steps.map((item, idx) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.step}
                  className={`va-step-card va-reveal ${isVisible ? 'is-visible' : ''}`}
                  style={{ transitionDelay: `${idx * 100}ms` }}
                >
                  <div className="va-step-circle" style={{ background: item.gradient, color: '#ffffff' }}>
                    <Icon size={28} />
                    <span className="va-step-badge">{item.step}</span>
                  </div>
                  <h3 style={{ margin: '0 0 0.55rem 0', fontSize: '1.08rem', fontWeight: 700, color: '#1E293B' }}>
                    {item.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.92rem', color: '#64748B', lineHeight: 1.6 }}>
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default HowItWorksSection;
