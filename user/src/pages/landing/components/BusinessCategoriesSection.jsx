import {
  Cpu,
  Smartphone,
  Plane,
  BriefcaseBusiness,
  Megaphone,
  GraduationCap,
  Store,
  Scale,
} from 'lucide-react';
import useInView from '../hooks/useInView';

function BusinessCategoriesSection() {
  const [sectionRef, isVisible] = useInView();

  const categories = [
    {
      title: 'IT & Software Services',
      description: 'Promote custom business software, ERP tools, cloud solutions, and IT support services.',
      Icon: Cpu,
      gradient: 'linear-gradient(135deg, #0F4C81 0%, #0284c7 100%)',
    },
    {
      title: 'Website and Mobile App Development',
      description: 'Connect businesses needing corporate websites, e-commerce stores, and Android/iOS apps.',
      Icon: Smartphone,
      gradient: 'linear-gradient(135deg, #0a355c 0%, #0F4C81 100%)',
    },
    {
      title: 'Tour & Travel Services',
      description: 'Share curated domestic and international travel packages, hotel bookings, and group tours.',
      Icon: Plane,
      gradient: 'linear-gradient(135deg, #0284c7 0%, #16A34A 100%)',
    },
    {
      title: 'Business Consultancy',
      description: 'Introduce startups and MSMEs to registration, strategy, compliance, and advisory services.',
      Icon: BriefcaseBusiness,
      gradient: 'linear-gradient(135deg, #FF7A00 0%, #e06900 100%)',
    },
    {
      title: 'Digital Marketing Services',
      description: 'Help brands discover SEO, social media management, lead generation, and ad campaigns.',
      Icon: Megaphone,
      gradient: 'linear-gradient(135deg, #0F4C81 0%, #2563eb 100%)',
    },
    {
      title: 'Education & Training',
      description: 'Promote skill development programs, career courses, workshops, and coaching institutes.',
      Icon: GraduationCap,
      gradient: 'linear-gradient(135deg, #16A34A 0%, #15803d 100%)',
    },
    {
      title: 'Local Businesses',
      description: 'Support neighborhood retailers, clinics, showrooms, and local service providers.',
      Icon: Store,
      gradient: 'linear-gradient(135deg, #FF7A00 0%, #f59e0b 100%)',
    },
    {
      title: 'Professional Services',
      description: 'Connect clients with accounting, legal documentation, interior, and specialist services.',
      Icon: Scale,
      gradient: 'linear-gradient(135deg, #0F4C81 0%, #082d4d 100%)',
    },
  ];

  return (
    <section id="opportunities" ref={sectionRef} className="va-section va-section-alt">
      <div className="va-container">
        <div className={`va-section-header va-reveal ${isVisible ? 'is-visible' : ''}`}>
          <span className="va-eyebrow va-eyebrow-blue">Businesses &amp; Services You Can Promote</span>
          <h2 className="va-section-title">Promote Real Businesses. Create Real Opportunities.</h2>
          <p className="va-section-subtitle">
            Share relevant business categories and service offerings with interested audiences in your network to generate genuine customer enquiries.
          </p>
        </div>

        <div className="va-categories-grid">
          {categories.map((cat, idx) => {
            const Icon = cat.Icon;
            return (
              <article
                key={cat.title}
                className={`va-category-card va-reveal ${isVisible ? 'is-visible' : ''}`}
                style={{ transitionDelay: `${idx * 55}ms` }}
              >
                <div
                  className="va-icon-box"
                  style={{
                    background: cat.gradient,
                    color: '#ffffff',
                    boxShadow: '0 8px 18px rgba(7, 27, 73, 0.14)',
                  }}
                >
                  <Icon size={24} />
                </div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#1E293B', lineHeight: 1.35 }}>
                  {cat.title}
                </h3>
                <p style={{ margin: 0, fontSize: '0.89rem', color: '#64748B', lineHeight: 1.58 }}>
                  {cat.description}
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default BusinessCategoriesSection;
