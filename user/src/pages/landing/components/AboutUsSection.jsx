import { useBranding } from '../../../utils/branding';
import React from 'react';
import {
  Compass,
  Target,
  HeartHandshake,
  TrendingUp,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';

function AboutUsSection() {
  const { appName } = useBranding();
  const values = [
    { title: 'Marketing & Promotion Focus', desc: 'We do not develop software or IT services ourselves; we focus on marketing and promoting third-party services, products, and packages.' },
    { title: 'Entity Panel Coordination', desc: 'Registered Users contact our Entity Panel for requests, which coordinates execution smoothly with relevant providers and freelancers.' },
    { title: 'Admin Profit Processing', desc: 'When business generates profit, applicable profit is calculated transparently and processed by the Admin per business terms.' },
  ];

  const milestones = [
    { year: '2024', title: 'Network Foundation', desc: 'Built a structured business networking and digital marketing model to help enterprises expand market reach.' },
    { year: '2025', title: 'Entity & Partner Expansion', desc: 'Introduced Entity Panel coordination and the Partner Program to connect businesses and service providers across cities.' },
    { year: '2026', title: 'Vyapar AdNET Growth Platform', desc: 'Scaled multi-sector business promotion, collaborative networking, and transparent Admin-managed profit settlements.' },
  ];

  return (
    <section id="about" style={{ padding: '5.5rem 0', background: '#ffffff', borderBottom: '1px solid var(--cb-border)' }}>
      <div className="cb-container">
        {/* Section Header */}
        <div className="cb-section-header">
          <div className="cb-badge cb-badge-primary">
            <Sparkles size={13} />
            <span>Our Identity &amp; Mission</span>
          </div>
          <h2 className="cb-section-title">
            About {appName || 'Vyapar AdNET'}
          </h2>
          <p className="cb-section-subtitle">
            {appName || 'Vyapar AdNET'} is a Business Growth and Marketing Platform committed to helping business owners, service providers, and package providers grow through marketing and networking.
          </p>
        </div>

        {/* 3 Core Pillar Cards: Who We Are, Mission, Vision */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '2rem', marginBottom: '3.5rem' }}>
          {/* Who We Are */}
          <div className="cb-card" style={{ borderTop: '4px solid #0F4C81' }}>
            <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: '#e8f1f8', color: '#0F4C81', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
              <Compass size={24} />
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--cb-text-dark)', margin: '0 0 0.5rem 0' }}>
              Who We Are
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--cb-text-muted)', lineHeight: 1.6, margin: 0 }}>
              {appName || 'Vyapar AdNET'} is a Business Growth &amp; Marketing Platform — <strong>NOT</strong> an IT service development company. We promote third-party businesses, services, products, and packages through digital marketing and network marketing.
            </p>
          </div>

          {/* Our Mission */}
          <div className="cb-card" style={{ borderTop: '4px solid #FF7A00' }}>
            <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: '#fff3e6', color: '#FF7A00', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
              <Target size={24} />
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--cb-text-dark)', margin: '0 0 0.5rem 0' }}>
              Our Mission
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--cb-text-muted)', lineHeight: 1.6, margin: 0 }}>
              Your Business, Our Marketing! To help enterprises expand reach, generate new business opportunities, and participate in structured profit generation through effective marketing and networking.
            </p>
          </div>

          {/* Our Vision */}
          <div className="cb-card" style={{ borderTop: '4px solid #16A34A' }}>
            <div style={{ width: '46px', height: '46px', borderRadius: '12px', background: '#dcfce7', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem' }}>
              <HeartHandshake size={24} />
            </div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--cb-text-dark)', margin: '0 0 0.5rem 0' }}>
              Our Vision
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--cb-text-muted)', lineHeight: 1.6, margin: 0 }}>
              To cultivate India's most reliable Business Network where users, service providers, freelancers, and partners collaborate seamlessly via the Entity Panel under transparent business terms.
            </p>
          </div>
        </div>

        {/* Growth Timeline */}
        <div style={{ background: '#F8FAFC', border: '1px solid var(--cb-border)', borderRadius: '20px', padding: '2.5rem 2rem' }}>
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--cb-text-dark)', textAlign: 'center', marginBottom: '2rem' }}>
            Our Growth Trajectory
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '1.5rem' }}>
            {milestones.map((m, idx) => (
              <div key={idx} style={{ background: '#ffffff', border: '1px solid var(--cb-border)', borderRadius: '14px', padding: '1.5rem' }}>
                <span style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0F4C81', fontFamily: 'Poppins, sans-serif' }}>
                  {m.year}
                </span>
                <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--cb-text-dark)', margin: '0.4rem 0 0.35rem 0' }}>
                  {m.title}
                </h4>
                <p style={{ fontSize: '0.82rem', color: 'var(--cb-text-muted)', lineHeight: 1.5, margin: 0 }}>
                  {m.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default AboutUsSection;
