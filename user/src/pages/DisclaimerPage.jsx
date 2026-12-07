import { useState } from 'react';

function DisclaimerPage({ onNavigate }) {
  const [searchQuery, setSearchQuery] = useState('');

  const sections = [
    {
      id: 'earnings',
      title: '1. Performance-Based Earnings & No Income Guarantee',
      content: `VYAPAR ADNET operates strictly as a performance-based Social Advertising Network. Participation or registration alone does not generate any guaranteed income, salary, fixed return, or passive payout.

• Commissions depend entirely on eligible advertising campaigns, genuine customer enquiries, and verified business conversions completed in accordance with applicable campaign terms.
• Results vary from person to person depending on community relevance, outreach quality, audience trust, and verified advertiser conversions.
• Any commission structure or campaign terms displayed within the member dashboard are governed by the official Terms & Conditions and applicable statutory compliance (including KYC and TDS rules).`,
    },
    {
      id: 'platform-independence',
      title: '2. Social Media Platform Independence',
      content: `VYAPAR ADNET is an independent Social Advertising Network and is NOT affiliated with, sponsored by, endorsed by, or officially partnered with WhatsApp, Meta (Facebook, Instagram), Google (YouTube), or Telegram.

• All trademarks, service marks, and logos of third-party messaging or social media platforms belong strictly to their respective owners.
• References to WhatsApp Groups, Facebook Communities, Instagram, YouTube, or Telegram describe user-owned social communities where participants may choose to share compliant promotional information.`,
    },
    {
      id: 'anti-spam',
      title: '3. Responsible Promotion & Anti-Spam Policy',
      content: `All VYAPAR ADNET members must follow ethical, consent-based community communication practices:

• Do NOT send unsolicited bulk messages, automated spam, or deceptive claims on WhatsApp or any other social platform.
• Do NOT add individuals to groups or broadcast lists without their explicit consent.
• Always respect each social platform's Terms of Service, community guidelines, and applicable anti-spam regulations.
• Never represent VYAPAR ADNET as a guaranteed-return scheme, employment agency, or official representative of any third-party social network.`,
    },
    {
      id: 'service-coordination',
      title: '4. Third-Party Businesses & Service Fulfillment',
      content: `VYAPAR ADNET connects communities with genuine businesses, service providers, and promotional campaigns.

• Specific service scopes, deliverables, pricing, and timelines for promoted businesses or services are coordinated through the relevant business entity or service provider terms.
• Users and prospective clients should review applicable service terms before entering into commercial engagements.`,
    },
    {
      id: 'contact',
      title: '5. Questions & Compliance Contact',
      content: `If you have questions regarding this Disclaimer, campaign eligibility, or responsible community promotion guidelines, please contact our team:

• Phone: +91 9897282660
• Email: support@vyaparadnet.com
• Website: www.vyaparadnet.com
• Address: Subhash Nagar, Meerut, UP, India`,
    },
  ];

  const filteredSections = searchQuery.trim()
    ? sections.filter(
        (s) =>
          s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          s.content.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : sections;

  return (
    <div className="disclaimer-page-container van-legal-page">
      <div className="van-legal-hero" style={{ background: 'linear-gradient(135deg, #0F4C81 0%, #082d4d 100%)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255, 122, 0, 0.2)', color: '#fed7aa', padding: '0.25rem 0.75rem', borderRadius: '20px', fontSize: '0.78rem', fontWeight: '700', marginBottom: '0.75rem' }}>
              <span>Transparency &amp; Platform Compliance</span>
            </div>
            <h1 style={{ fontSize: 'var(--van-fs-hero)', fontWeight: '800', margin: '0 0 0.5rem 0', color: '#ffffff' }}>
              Disclaimer
            </h1>
            <p style={{ color: '#cbd5e1', fontSize: '0.9rem', maxWidth: '650px', margin: 0 }}>
              Important disclosures on performance-based commissions, platform independence, and responsible community promotion on VYAPAR ADNET.
            </p>
          </div>

          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'block' }}>Effective Date</span>
            <strong style={{ fontSize: '0.9rem', color: '#e2e8f0' }}>December 2026</strong>
          </div>
        </div>

        <div style={{ marginTop: '1.5rem', position: 'relative' }}>
          <input
            type="text"
            placeholder="Search disclaimer topics (e.g. earnings, WhatsApp, anti-spam)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '10px', border: '1px solid #334155', background: '#0f172a', color: '#ffffff', fontSize: '0.875rem' }}
          />
        </div>
      </div>

      <div className="van-legal-layout">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {filteredSections.map((sec) => (
            <div
              key={sec.id}
              id={sec.id}
              style={{ background: '#ffffff', borderRadius: '14px', padding: '1.75rem', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.02)' }}
            >
              <h3 style={{ fontSize: 'var(--van-fs-h3)', fontWeight: '800', color: '#1E293B', marginBottom: '0.85rem' }}>
                {sec.title}
              </h3>
              <div style={{ color: '#475569', fontSize: '0.9rem', lineHeight: '1.7', whiteSpace: 'pre-line' }}>
                {sec.content}
              </div>
            </div>
          ))}

          <div style={{ background: '#f8fafc', borderRadius: '14px', padding: '1.5rem', border: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h4 style={{ margin: '0 0 0.25rem 0', fontSize: 'var(--van-fs-h4)', fontWeight: '700', color: '#1E293B' }}>
                Review Full Terms &amp; Privacy Standards
              </h4>
              <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748b' }}>
                Read our Terms &amp; Conditions and Privacy Policy for complete operational guidelines.
              </p>
            </div>
            {onNavigate && (
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  style={{ background: '#0F4C81', color: '#ffffff', border: 'none', padding: '0.6rem 1.15rem', borderRadius: '8px', fontWeight: '700', fontSize: '0.85rem', cursor: 'pointer' }}
                >
                  Terms &amp; Conditions →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  style={{ background: '#ffffff', color: '#0F4C81', border: '1px solid #cbd5e1', padding: '0.6rem 1.15rem', borderRadius: '8px', fontWeight: '700', fontSize: '0.85rem', cursor: 'pointer' }}
                >
                  Privacy Policy →
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="van-legal-toc">
          <h4 style={{ fontSize: '0.85rem', fontWeight: '800', textTransform: 'uppercase', color: '#64748b', marginBottom: '1rem', letterSpacing: '0.05em' }}>
            Contents
          </h4>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {sections.map((sec) => (
              <li key={sec.id}>
                <a
                  href={`#${sec.id}`}
                  style={{ color: '#334155', textDecoration: 'none', fontSize: '0.82rem', display: 'block', padding: '0.35rem 0.5rem', borderRadius: '6px', fontWeight: '500' }}
                >
                  {sec.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default DisclaimerPage;
