import React, { useState } from 'react';
import {
  Star,
  Quote,
  Sparkles,
  CheckCircle2,
  Building2,
  Users,
} from 'lucide-react';
import vikramadityaPhoto from '../../../assets/testimonials/vikramaditya-singhania.jpg';
import meeraPhoto from '../../../assets/testimonials/dr-meera-nambiar.jpg';
import rohanPhoto from '../../../assets/testimonials/rohan-sharma.jpg';
import rajeshPhoto from '../../../assets/testimonials/rajesh-agrawal.jpg';

function TestimonialsSection() {
  const [filter, setFilter] = useState('all'); // 'all' | 'provider' | 'customer'

  const testimonials = [
    {
      id: 1,
      type: 'provider',
      name: 'Vikramaditya Singhania',
      role: 'Founder & CEO, Apex Cloud Technologies',
      location: 'Bengaluru, Karnataka',
      avatar: vikramadityaPhoto,
      rating: 5,
      text: 'Vyapar AdNET strengthened our market presence through digital marketing and business networking. Connecting with partners and receiving project requests via the Entity Panel opened valuable business opportunities.',
      tag: 'Service Provider',
      metric: 'Expanded Market Reach',
    },
    {
      id: 2,
      type: 'customer',
      name: 'Dr. Meera Nambiar',
      role: 'Director, MedTech Hospitalities',
      location: 'Kochi, Kerala',
      avatar: meeraPhoto,
      rating: 5,
      text: 'After registering on Vyapar AdNET, we contacted the Entity Panel with our operational package requirements. The Entity coordinated cleanly with capable service providers and freelancers from start to finish.',
      tag: 'Business User',
      metric: 'Smooth Entity Support',
    },
    {
      id: 3,
      type: 'provider',
      name: 'Rohan Sharma',
      role: 'Lead Architect, DevCraft Studio (Freelance)',
      location: 'Pune, Maharashtra',
      avatar: rohanPhoto,
      rating: 5,
      text: 'Collaborating as an independent specialist via Vyapar AdNET lets me focus on execution while the Entity Panel coordinates client requirements and Admin settles applicable profit per platform business terms.',
      tag: 'Service Provider',
      metric: 'Reliable Coordination',
    },
    {
      id: 4,
      type: 'customer',
      name: 'Rajesh Agrawal',
      role: 'Managing Partner, Agrawal Logistics & Warehousing',
      location: 'Indore, Madhya Pradesh',
      avatar: rajeshPhoto,
      rating: 5,
      text: 'Through the Vyapar AdNET Partner Program and Business Network, we promoted our service packages across new regions, built meaningful B2B connections, and created steady business growth opportunities.',
      tag: 'Partner Program',
      metric: 'Stronger Network',
    },
  ];

  const filtered = testimonials.filter((t) => (filter === 'all' ? true : t.type === filter));

  return (
    <section id="testimonials" style={{ padding: '5.5rem 0', background: '#F8FAFC', borderBottom: '1px solid var(--cb-border)' }}>
      <div className="cb-container">
        {/* Section Header */}
        <div className="cb-section-header">
          <div className="cb-badge cb-badge-primary">
            <Sparkles size={13} />
            <span>Community Stories</span>
          </div>
          <h2 className="cb-section-title">
            Trusted by Business Owners, Providers &amp; Partners
          </h2>
          <p className="cb-section-subtitle">
            See how businesses expand their reach and users collaborate through Vyapar AdNET across India.
          </p>

          {/* Toggle Filter Chips */}
          <div style={{ display: 'inline-flex', background: '#ffffff', border: '1px solid var(--cb-border)', borderRadius: '10px', padding: '4px', marginTop: '1.5rem', gap: '4px' }}>
            <button
              type="button"
              onClick={() => setFilter('all')}
              style={{
                background: filter === 'all' ? 'var(--cb-primary)' : 'transparent',
                color: filter === 'all' ? '#ffffff' : 'var(--cb-text-dark)',
                border: 'none',
                padding: '0.4rem 1rem',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              All Stories
            </button>
            <button
              type="button"
              onClick={() => setFilter('provider')}
              style={{
                background: filter === 'provider' ? 'var(--cb-primary)' : 'transparent',
                color: filter === 'provider' ? '#ffffff' : 'var(--cb-text-dark)',
                border: 'none',
                padding: '0.4rem 1rem',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              Service Providers
            </button>
            <button
              type="button"
              onClick={() => setFilter('customer')}
              style={{
                background: filter === 'customer' ? 'var(--cb-primary)' : 'transparent',
                color: filter === 'customer' ? '#ffffff' : 'var(--cb-text-dark)',
                border: 'none',
                padding: '0.4rem 1rem',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              Users &amp; Partners
            </button>
          </div>
        </div>

        {/* Testimonials Grid */}
        <div className="cb-testimonials-grid">
          {filtered.map((t) => (
            <div key={t.id} className="cb-testimonial-card">
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', gap: '2px' }}>
                    {[...Array(t.rating)].map((_, i) => (
                      <Star key={i} size={16} fill="#FF7A00" color="#FF7A00" />
                    ))}
                  </div>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      background: t.type === 'provider' ? '#e8f1f8' : '#dcfce7',
                      color: t.type === 'provider' ? '#0F4C81' : '#15803d',
                      padding: '3px 8px',
                      borderRadius: '6px',
                    }}
                  >
                    {t.tag}
                  </span>
                </div>

                <p style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.6, fontStyle: 'italic', margin: '0 0 1.5rem 0' }}>
                  "{t.text}"
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--cb-border)', paddingTop: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <img
                    src={t.avatar}
                    alt={t.name}
                    style={{
                      width: '46px',
                      height: '46px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      objectPosition: 'center top',
                      border: '2px solid #ffffff',
                      boxShadow: '0 2px 8px rgba(15, 76, 129, 0.12)',
                      flexShrink: 0,
                    }}
                    loading="lazy"
                  />
                  <div>
                    <strong style={{ fontSize: '0.9rem', color: 'var(--cb-text-dark)', display: 'block' }}>
                      {t.name}
                    </strong>
                    <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                      {t.role} • {t.location}
                    </span>
                  </div>
                </div>

                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#FF7A00', background: '#fff3e6', padding: '3px 8px', borderRadius: '4px' }}>
                  {t.metric}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default TestimonialsSection;
