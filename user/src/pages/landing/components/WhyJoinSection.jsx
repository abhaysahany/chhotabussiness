import {
  CheckCircle2,
  Wallet,
  Users,
  Briefcase,
  Clock,
  TrendingUp,
} from 'lucide-react';
import useInView from '../hooks/useInView';

function WhyJoinSection() {
  const [sectionRef, isVisible] = useInView();

  const benefits = [
    {
      title: 'No Joining Fee',
      detail: 'Register and onboard into the social advertising network with zero joining fee.',
      icon: CheckCircle2,
      color: '#16A34A',
      bg: '#dcfce7',
    },
    {
      title: 'No Investment Required',
      detail: 'Start participating without upfront capital or inventory investment.',
      icon: Wallet,
      color: '#0F4C81',
      bg: '#e8f1f8',
    },
    {
      title: 'Use Your Existing Social Network',
      detail: 'Leverage your existing WhatsApp Groups and trusted social connections.',
      icon: Users,
      color: '#0284c7',
      bg: '#e0f2fe',
    },
    {
      title: 'Promote Real Businesses & Services',
      detail: 'Share genuine products, digital services, and verified business campaigns.',
      icon: Briefcase,
      color: '#FF7A00',
      bg: '#fff3e6',
    },
    {
      title: 'Flexible Community-Based Promotion',
      detail: 'Participate on your own schedule while keeping community communication respectful.',
      icon: Clock,
      color: '#0F4C81',
      bg: '#e8f1f8',
    },
    {
      title: 'Performance-Based Commission Opportunities',
      detail: 'Eligible commissions are earned strictly on verified business conversions generated.',
      icon: TrendingUp,
      color: '#16A34A',
      bg: '#dcfce7',
    },
  ];

  return (
    <section id="benefits" ref={sectionRef} className="va-section">
      <div className="va-container">
        <div className={`va-section-header va-reveal ${isVisible ? 'is-visible' : ''}`}>
          <span className="va-eyebrow va-eyebrow-orange">Why Join VYAPAR ADNET?</span>
          <h2 className="va-section-title">Start With What You Already Have!</h2>
          <p className="va-section-subtitle">
            You don&apos;t need to build a new audience from scratch. Start by using the communities and connections you already have.
          </p>
        </div>

        <div className="va-benefits-grid">
          {benefits.map((item, idx) => {
            const Icon = item.icon;
            return (
              <article
                key={item.title}
                className={`va-benefit-card va-reveal ${isVisible ? 'is-visible' : ''}`}
                style={{ transitionDelay: `${idx * 70}ms` }}
              >
                <div className="va-icon-box" style={{ background: item.bg, color: item.color, marginBottom: '1.1rem' }}>
                  <Icon size={24} />
                </div>
                <h3 style={{ margin: '0 0 0.45rem 0', fontSize: '1.08rem', fontWeight: 700, color: '#1E293B' }}>
                  {item.title}
                </h3>
                <p style={{ margin: 0, fontSize: '0.92rem', color: '#64748B', lineHeight: 1.6 }}>
                  {item.detail}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default WhyJoinSection;
