import React, { useState } from 'react';

function TermsAndConditionsPage({ onNavigate, onAccept }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [accepted, setAccepted] = useState(false);

  const sections = [
    {
      id: 'acceptance',
      title: '1. Acceptance of Terms & Eligibility',
      content: `By registering, accessing, or using the Vyapar AdNET Platform (including web portals, mobile interfaces, and associated services), you agree to be bound by these Terms and Conditions and our Privacy Policy. If you do not agree with any part of these terms, you must not register or use the platform.
      
To register as a Business Partner or Registered User, you must be at least 18 years of age and legally capable of entering into binding contracts under applicable laws. Registration requires a verified Sponsor ID and a validated Email Address OTP code.`,
    },
    {
      id: 'accounts',
      title: '2. User Accounts, Sponsor Network & Business Connections',
      content: `Each user is permitted one primary registered account. Multi-accounting, artificial placement manipulation, or fake referrals are strictly prohibited.
      
Your position in the business referral network is recorded upon registration with your verified Sponsor. Transferring sponsors or soliciting members away from existing active network connections is grounds for immediate account suspension and forfeiture of accumulated platform profit allocations.`,
    },

    {
      id: 'commissions',
      title: '3. Business Profit Calculation, Tax Compliance & Payouts',
      content: `Business profit allocations and rewards are calculated strictly when coordinated business activities generate real profit through the platform, according to Vyapar AdNET business terms.

No profit or earnings are guaranteed. When business generates profit, the applicable profit is calculated and payment is processed by the Admin after mandatory KYC verification (PAN Card, Aadhaar, and Bank Account validation) and is subject to statutory Tax Deducted at Source (TDS) compliance under applicable Indian Income Tax regulations. Minimum withdrawal thresholds and scheduled payout processing cycles apply as displayed in your payment ledger.`,
    },
    {
      id: 'purchases',
      title: '4. Service Requests, Entity Coordination & Packages',
      content: `Vyapar AdNET operates as a Business Growth and Marketing Platform focused on marketing, business promotion, networking, and growth—not as a direct IT development firm.

Registered Users contact the Entity Panel to request services, business packages, or projects. The Entity coordinates fulfillment through relevant independent service providers and freelancers. Applicable GST, cancellation terms, and refund policies are governed by the respective package terms coordinated via the Entity Panel.`,
    },
    {
      id: 'conduct',
      title: '5. Prohibited Conduct & Anti-Spam Policy',
      content: `Users agree not to:
• Use automated bots, scrapers, or unauthorized API scripts.
• Send unsolicited spam marketing messages, make guaranteed profit or guaranteed earnings claims, or represent Vyapar AdNET as a job or recruitment portal.
• Engage in fraudulent, misleading, or deceptive marketing practices.
• Harass other members, entities, or platform support personnel.`,
    },
    {
      id: 'privacy',
      title: '6. Data Privacy, Confidentiality & Intellectual Property',
      content: `We take privacy seriously. Your personal information, payment credentials, and KYC documentation are encrypted and processed strictly in accordance with our Privacy Policy.
      
All logos, branding, trademarks, design elements, and proprietary software architecture belong exclusively to Vyapar AdNET. Users may not copy, reverse-engineer, or commercially exploit platform assets without prior written consent.`,
    },
    {
      id: 'liability',
      title: '7. Limitation of Liability, Disclaimers & Termination',
      content: `Vyapar AdNET provides the platform on an "as is" and "as available" basis without warranties of uninterrupted service. We are not liable for indirect, incidental, or consequential damages arising from business disruptions or network latency.
      
Vyapar AdNET reserves the right to suspend or terminate accounts that violate these terms, fail compliance audits, or engage in illegal activities.`,
    },
  ];

  const filteredSections = searchQuery.trim()
    ? sections.filter(
        (s) =>
          s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.content.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : sections;

  const handleAcceptClick = () => {
    setAccepted(true);
    if (onAccept) onAccept();
    if (onNavigate) onNavigate('dashboard');
  };

  return (
    <div className="terms-page-container van-legal-page">
      {/* Top Header Card */}
      <div className="van-legal-hero" style={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(99, 102, 241, 0.2)', color: '#a5b4fc', padding: '0.25rem 0.75rem', borderRadius: '20px', fontSize: '0.78rem', fontWeight: '700', marginBottom: '0.75rem' }}>
              <span>📜 Legal & Governance Documentation</span>
            </div>
            <h1 style={{ fontSize: 'var(--van-fs-hero)', fontWeight: '800', margin: '0 0 0.5rem 0' }}>
              Terms and Conditions
            </h1>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem', maxWidth: '650px', margin: 0 }}>
              Please review the membership, partner program governance, and platform operational guidelines for Vyapar AdNET.
            </p>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block' }}>Effective Date</span>
            <strong style={{ fontSize: '0.9rem', color: '#e2e8f0' }}>August 19, 2026</strong>
            <div style={{ marginTop: '0.5rem' }}>
              <button
                type="button"
                onClick={() => window.print()}
                style={{ background: 'rgba(255,255,255,0.1)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.2)', padding: '0.4rem 0.85rem', borderRadius: '8px', fontSize: '0.78rem', cursor: 'pointer', fontWeight: '600' }}
              >
                🖨️ Print Terms
              </button>
            </div>
          </div>
        </div>

        {/* Search filter */}
        <div style={{ marginTop: '1.5rem', position: 'relative' }}>
          <input
            type="text"
            placeholder="Search clauses (e.g. profit, entity, sponsor, payout, privacy)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', padding: '0.75rem 1rem', paddingLeft: '2.5rem', borderRadius: '10px', border: '1px solid #334155', background: '#0f172a', color: '#ffffff', fontSize: '0.875rem' }}
          />
          <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }}>🔍</span>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="van-legal-layout">
        {/* Clauses List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {filteredSections.length === 0 ? (
            <div style={{ background: '#ffffff', padding: '3rem 2rem', borderRadius: '12px', textAlign: 'center', border: '1px solid #e2e8f0' }}>
              <p style={{ color: '#64748b', fontSize: '1rem', margin: 0 }}>No clauses found matching "{searchQuery}".</p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{ marginTop: '1rem', background: '#6366f1', color: '#ffffff', border: 'none', padding: '0.5rem 1rem', borderRadius: '6px', fontSize: '0.85rem', cursor: 'pointer' }}
              >
                Clear Search
              </button>
            </div>
          ) : (
            filteredSections.map((sec) => (
              <div
                key={sec.id}
                id={sec.id}
                style={{ background: '#ffffff', borderRadius: '14px', padding: '1.75rem', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.02)' }}
              >
                <h3 style={{ fontSize: 'var(--van-fs-h3)', fontWeight: '800', color: '#0f172a', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  {sec.title}
                </h3>
                <div style={{ color: '#475569', fontSize: '0.9rem', lineHeight: '1.7', whiteSpace: 'pre-line' }}>
                  {sec.content}
                </div>
              </div>
            ))
          )}

          {/* User Acceptance Callout */}
          <div style={{ background: '#f8fafc', borderRadius: '14px', padding: '1.5rem', border: '2px dashed #cbd5e1', marginTop: '1rem' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: '700', color: '#0f172a', margin: '0 0 0.5rem 0' }}>
              ✓ Registration Acknowledgment
            </h4>
            <p style={{ color: '#64748b', fontSize: '0.85rem', lineHeight: '1.6', margin: '0 0 1rem 0' }}>
              By submitting the registration form on Vyapar AdNET, you formally confirm that you have read and unconditionally accepted all the operating policies outlined above.
            </p>
            {onNavigate && (
              <button
                type="button"
                onClick={handleAcceptClick}
                style={{ background: '#6366f1', color: '#ffffff', border: 'none', padding: '0.65rem 1.25rem', borderRadius: '8px', fontWeight: '700', fontSize: '0.875rem', cursor: 'pointer' }}
              >
                Accept & Return to App →
              </button>
            )}
          </div>
        </div>

        {/* Sidebar Table of Contents */}
        <div className="van-legal-toc">
          <h4 style={{ fontSize: '0.85rem', fontWeight: '800', textTransform: 'uppercase', color: '#64748b', marginBottom: '1rem', letterSpacing: '0.05em' }}>
            Table of Contents
          </h4>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {sections.map((sec, idx) => (
              <li key={sec.id}>
                <a
                  href={`#${sec.id}`}
                  style={{ color: '#334155', textDecoration: 'none', fontSize: '0.82rem', display: 'block', padding: '0.35rem 0.5rem', borderRadius: '6px', transition: 'background 0.2s ease', fontWeight: '500' }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#f1f5f9';
                    e.currentTarget.style.color = '#6366f1';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = '#334155';
                  }}
                >
                  {sec.title}
                </a>
              </li>
            ))}
          </ul>

          <div style={{ borderTop: '1px solid #f1f5f9', marginTop: '1.25rem', paddingTop: '1.25rem' }}>
            <div style={{ fontSize: '0.78rem', color: '#64748b', lineHeight: '1.5' }}>
              Need legal clarifications? Contact our compliance department via support ticket.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TermsAndConditionsPage;
