import { Share2, Building2, Award } from 'lucide-react';
import useInView from '../hooks/useInView';
import conceptWebp from '../../../assets/social-network-concept.webp';
import conceptJpg from '../../../assets/social-network-concept.jpg';

function WhatIsVyaparSection() {
  const [sectionRef, isVisible] = useInView();

  const cards = [
    {
      title: 'Connect Your Network',
      description: 'Use your existing WhatsApp Groups and social media communities.',
      icon: Share2,
      bg: '#dcfce7',
      color: '#16A34A',
    },
    {
      title: 'Promote Real Businesses',
      description: 'Help businesses reach relevant audiences and potential customers.',
      icon: Building2,
      bg: '#e8f1f8',
      color: '#0F4C81',
    },
    {
      title: 'Earn Through Performance',
      description: 'Receive eligible commissions for verified business generated through your advertising activities.',
      icon: Award,
      bg: '#fff3e6',
      color: '#FF7A00',
    },
  ];

  return (
    <section id="about-us" ref={sectionRef} className="va-section">
      <div className="va-container">
        <div className={`va-about-grid va-reveal ${isVisible ? 'is-visible' : ''}`}>
          {/* Left Illustration */}
          <div className="va-about-image-card">
            <picture>
              <source srcSet={conceptWebp} type="image/webp" />
              <img
                src={conceptJpg}
                alt="Illustration of a smartphone connecting local businesses, communities, and customers across a social advertising network"
                loading="lazy"
                decoding="async"
                width="960"
                height="717"
              />
            </picture>
          </div>

          {/* Right Explanation + 3 Feature Cards */}
          <div>
            <span className="va-eyebrow va-eyebrow-blue">Social Advertising Network</span>
            <h2 className="va-section-title">What Is VYAPAR ADNET?</h2>

            <p className="va-section-subtitle" style={{ marginBottom: '0.85rem' }}>
              VYAPAR ADNET is a Social Advertising Network that connects individuals, communities, businesses, and customers through social media-based advertising.
            </p>
            <p className="va-section-subtitle">
              Use your existing social network to promote genuine businesses and services, generate customer enquiries, and participate in performance-based advertising opportunities.
            </p>

            <div className="va-feature-stack">
              {cards.map((card) => {
                const Icon = card.icon;
                return (
                  <article key={card.title} className="va-feature-card">
                    <div className="va-icon-box" style={{ background: card.bg, color: card.color }}>
                      <Icon size={24} />
                    </div>
                    <div>
                      <h3 style={{ margin: '0 0 0.3rem 0', fontSize: '1.08rem', fontWeight: 700, color: '#1E293B' }}>
                        {card.title}
                      </h3>
                      <p style={{ margin: 0, fontSize: '0.94rem', color: '#64748B', lineHeight: 1.55 }}>
                        {card.description}
                      </p>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default WhatIsVyaparSection;
