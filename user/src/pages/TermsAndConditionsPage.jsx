import React, { useState, useEffect, useMemo } from 'react';
import {
  Scale,
  Search,
  Printer,
  Link2,
  Check,
  UserCheck,
  Award,
  Building2,
  ShieldAlert,
  Mail,
  Phone,
  Globe,
  MapPin,
  FileText,
  Calendar,
  Smartphone,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  BookOpen,
  Headphones,
} from 'lucide-react';
import { useBranding } from '../utils/branding';
import { printLegalDocument } from '../utils/printLegalDocument';
import '../styles/legal.css';

function TermsAndConditionsPage({ onNavigate, onAccept }) {
  const { appName } = useBranding();
  const brand = appName || 'VYAPAR ADNET';

  const [searchQuery, setSearchQuery] = useState('');
  const [activeSection, setActiveSection] = useState('acceptance');
  const [scrollProgress, setScrollProgress] = useState(0);
  const [copiedId, setCopiedId] = useState(null);
  const [accepted, setAccepted] = useState(false);

  const overviewCards = useMemo(
    () => [
      {
        title: 'Eligibility & Platform Role',
        theme: 'blue',
        num: '01',
        icon: UserCheck,
        iconBg: 'linear-gradient(135deg, #0f4c81 0%, #2563eb 100%)',
        iconColor: '#ffffff',
        points: [
          'Minimum age: 18+ years with legal capacity to contract under Indian law.',
          'Verified Sponsor ID & Email OTP required for Partner registration.',
          'Social Advertising Network — NOT a job portal or guaranteed-income scheme.',
          'Independent of WhatsApp, Meta (Facebook/Instagram), Google & Telegram.',
        ],
      },
      {
        title: 'Earnings, KYC & Payouts',
        theme: 'emerald',
        num: '02',
        icon: Award,
        iconBg: 'linear-gradient(135deg, #059669 0%, #16a34a 100%)',
        iconColor: '#ffffff',
        points: [
          '100% performance-based Direct & Level Income on verified real orders.',
          'No fixed salary, passive return, or guaranteed profit claims permitted.',
          'Mandatory PAN & Aadhaar KYC + OTP-verified Bank/UPI account.',
          'Statutory TDS deducted; payouts processed by Admin in scheduled cycles.',
        ],
      },
      {
        title: 'Entities & Marketing Tool',
        theme: 'amber',
        num: '03',
        icon: Building2,
        iconBg: 'linear-gradient(135deg, #ea580c 0%, #ff7a00 100%)',
        iconColor: '#ffffff',
        points: [
          'Entities & Freelancers follow 24–48h dispatch SLA & 7-day return window.',
          'GST-compliant invoicing, accurate catalog pricing & verified dump reporting.',
          'SSO Marketing Tool (WhatsApp, CRM, QR/UTM, Image Editor) is consent-first.',
          'Promotional creatives & Advertiser Requests require Admin approval.',
        ],
      },
      {
        title: 'Prohibited Conduct & Law',
        theme: 'rose',
        num: '04',
        icon: ShieldAlert,
        iconBg: 'linear-gradient(135deg, #be123c 0%, #ef4444 100%)',
        iconColor: '#ffffff',
        points: [
          'Zero tolerance for spam outreach, bots, scrapers, or fake leads.',
          'One primary account per user; no sponsor poaching or fake referrals.',
          'Violations lead to immediate suspension & forfeiture of unverified balances.',
          'Governed by Laws of India • Jurisdiction: Meerut, Uttar Pradesh.',
        ],
      },
    ],
    []
  );

  const sections = useMemo(
    () => [
      {
        id: 'acceptance',
        num: '01',
        tag: 'Binding Agreement',
        title: 'Acceptance of Terms, Scope & Eligibility',
        intro: `By registering, accessing, or using any part of the ${brand} ecosystem—including the Partner/User Web Portal, Entity & Freelancer Panel, Integrated Marketing Tool (SSO), and Flutter Mobile App—you agree to be legally bound by these Terms & Conditions, our Privacy Policy, and our Disclaimer.`,
        bullets: [
          {
            label: 'Age & Legal Capacity',
            text: 'You must be at least 18 years of age and legally competent to enter into binding contracts under the Indian Contract Act, 1872.',
          },
          {
            label: 'Mandatory Registration Verification',
            text: 'Partner onboarding requires a valid Sponsor ID (where applicable), an authentic Email OTP verification, and accurate personal/business contact information.',
          },
          {
            label: 'Entity & Advertiser Onboarding',
            text: 'Commercial Business Entities, Freelancers, and Advertisers must additionally accept the Entity Partner Agreement and provide valid GST/business credentials where applicable.',
          },
        ],
      },
      {
        id: 'platform-nature',
        num: '02',
        tag: 'Business Model & Independence',
        title: 'Platform Nature & Third-Party Independence',
        intro: `${brand} operates strictly as a performance-based Social Advertising Network connecting individuals, social communities, verified businesses, freelancers, and customers.`,
        bullets: [
          {
            label: 'Not an Employer or Investment Scheme',
            text: `${brand} is NOT a job portal, recruitment agency, salaried employment provider, chit fund, or fixed-return investment scheme. Partners operate independently.`,
          },
          {
            label: 'Coordination vs. Direct Delivery',
            text: 'We facilitate promotion, lead generation, networking, and order coordination. Actual products and professional services are fulfilled by registered Business Entities and independent Freelancers.',
          },
          {
            label: 'Third-Party Platform Independence',
            text: `${brand} is completely independent and is NOT affiliated with, endorsed by, sponsored by, or officially partnered with WhatsApp, Meta (Facebook/Instagram), Google (YouTube), or Telegram.`,
          },
        ],
        callout: {
          type: 'info',
          text: 'All third-party logos and trademarks belong strictly to their respective owners. Users must always comply with the Terms of Service of every social media platform they use.',
        },
      },
      {
        id: 'accounts-network',
        num: '03',
        tag: 'Network Governance',
        title: 'User Accounts, Sponsor Network & Genealogy Integrity',
        intro: 'Fairness and transparency in our referral and community network are strictly enforced across all accounts:',
        bullets: [
          {
            label: 'Single Primary Account Rule',
            text: 'Each individual is permitted one primary registered Partner account identified by a unique Member Code (e.g., VAN100001). Duplicate accounts, dummy IDs, or artificial placement manipulation are prohibited.',
          },
          {
            label: 'Immutable Sponsor Linking',
            text: 'Your Sponsor connection recorded during registration or Sponsor Onboarding is permanent. Poaching members, soliciting existing users to switch teams, or misrepresenting sponsorship is grounds for termination.',
          },
          {
            label: 'Account Security Responsibility',
            text: 'You are solely responsible for safeguarding your password, OTP codes, and OAuth sessions. Immediately report any suspected unauthorized access via our Support Center.',
          },
        ],
      },
      {
        id: 'earnings-rewards',
        num: '04',
        tag: 'Performance Compensation',
        title: 'Performance-Based Income, Commissions & Rewards',
        intro: 'All partner earnings on the platform are strictly tied to genuine, verified commercial activity and real business conversions:',
        bullets: [
          {
            label: 'No Guaranteed Income',
            text: 'Registration or participation alone does not entitle any user to guaranteed income, fixed returns, or passive payouts. Earnings depend entirely on verified orders, enquiries, and eligible campaign conversions.',
          },
          {
            label: 'Direct & Level Income Allocations',
            text: 'Direct Income and Level Income are calculated only after an underlying Entity order/sale is confirmed, payment is received, and Admin verifies and distributes the commission allocation.',
          },
          {
            label: 'Rewards & Milestone Claims',
            text: 'Promotional rewards displayed in the Available Rewards catalog are subject to eligibility verification, anti-fraud audits, and Admin claim approval.',
          },
          {
            label: 'Reversals & Adjustments',
            text: 'If an order is cancelled, refunded, disputed, or flagged as fraudulent/dump payment, any associated pending or credited commission may be reversed or adjusted.',
          },
        ],
        callout: {
          type: 'warn',
          text: 'Compliance Warning: Partners must NEVER advertise "guaranteed monthly income", "fixed salary", or "get-rich-quick" promises when promoting Vyapar AdNET or any partner business.',
        },
      },
      {
        id: 'kyc-payouts-tax',
        num: '05',
        tag: 'Financial & Tax Rules',
        title: 'Mandatory KYC, Bank/UPI Accounts, TDS & Payouts',
        intro: 'To maintain full compliance with Indian financial and taxation laws, all payouts follow strict verification and tax-deduction workflows:',
        bullets: [
          {
            label: 'Mandatory KYC Verification',
            text: 'Valid PAN Card, Aadhaar/government photo ID, and Admin KYC approval are mandatory before any payout withdrawal or settlement can be disbursed.',
          },
          {
            label: 'OTP-Verified Bank & UPI Accounts',
            text: 'Payouts are credited solely to the user’s own OTP-verified Bank Account or UPI ID matching their KYC identity. Third-party bank accounts are not permitted.',
          },
          {
            label: 'Statutory TDS & GST Compliance',
            text: 'Applicable Tax Deducted at Source (TDS) is deducted under the Indian Income Tax Act and reported against your PAN. GST-registered Entities are responsible for accurate GST invoicing and filings.',
          },
          {
            label: 'Payout Cycles & Thresholds',
            text: 'Minimum withdrawal thresholds, weekly payout batch schedules, and bank settlement processing timelines apply as published in your Payouts & Tax Ledger.',
          },
        ],
      },
      {
        id: 'entity-orders',
        num: '06',
        tag: 'Merchants & Freelancers',
        title: 'Entity Panel, Service Fulfillment & Order Governance',
        intro: 'Commercial Business Entities and Freelance Service Providers operating on the Entity Panel agree to uphold high commercial standards:',
        bullets: [
          {
            label: 'Truthful Catalog & Transparent Pricing',
            text: 'All listed products, services, and packages must feature accurate descriptions, genuine imagery, and transparent pricing inclusive of applicable taxes.',
          },
          {
            label: 'Fulfillment SLA & Delivery',
            text: 'Physical products must be securely packed and dispatched with valid tracking within 24–48 business hours of order confirmation. Freelance service milestones must follow agreed customer timelines.',
          },
          {
            label: 'Returns, Disputes & Dump Payment Reporting',
            text: 'Entities must honor a 7-day inspection/return window for defective or non-conforming goods. Any partial/uncollected balance or "Dump Payment" must be transparently reported for Admin review and approval.',
          },
          {
            label: 'Platform Facilitation Fee & Settlements',
            text: `${brand} deducts agreed platform facilitation/commission allocations prior to releasing net Entity bank settlements.`,
          },
        ],
      },
      {
        id: 'advertisers',
        num: '07',
        tag: 'Campaign Governance',
        title: 'Advertiser Requests & Campaign Standards',
        intro: 'Businesses or users applying via the Advertiser Request workflow to promote products or services across the network agree to:',
        bullets: [
          {
            label: 'Admin Verification & Approval',
            text: 'All advertiser applications, promotional packages, and campaign creatives are subject to Admin vetting and may be approved, paused, or rejected at our sole discretion.',
          },
          {
            label: 'Lawful & Genuine Offerings Only',
            text: 'Prohibited categories—including counterfeit goods, illegal services, misleading medical/financial claims, adult content, gambling, or pirated software—are strictly banned.',
          },
          {
            label: 'Prompt Enquiry Handling',
            text: 'Advertisers must respond professionally to customer enquiries generated through the network and honor advertised terms.',
          },
        ],
      },
      {
        id: 'marketing-tool',
        num: '08',
        tag: 'SSO & Outreach Ethics',
        title: 'Marketing Tool, WhatsApp Gateway & Consent Rules',
        intro: 'Users accessing the integrated Marketing Tool via Single Sign-On (SSO)—including the Image Editor, Content Hub, Lead CRM, URL Shortener, UTM/QR Builder, and WhatsApp Gateway—must follow ethical marketing practices:',
        bullets: [
          {
            label: 'Strict Anti-Spam & Consent Policy',
            text: 'Never send unsolicited bulk WhatsApp messages, never add individuals to groups without explicit consent, and always honor recipient opt-out requests immediately.',
          },
          {
            label: 'Content Hub Moderation',
            text: 'Custom templates or creatives submitted to the shared Content Hub require Admin approval before public distribution and must not infringe third-party copyrights or trademarks.',
          },
          {
            label: 'Responsible Lead & Link Tracking',
            text: 'Shortened URLs, UTM parameters, QR codes, and email referral invites must be used exclusively for legitimate, transparent promotional campaigns—never for phishing, cloaking, or deceptive redirects.',
          },
        ],
        callout: {
          type: 'success',
          text: 'Best Practice: Share genuine business offers only within relevant, consent-based communities where your audience values local and verified commercial recommendations.',
        },
      },
      {
        id: 'prohibited',
        num: '09',
        tag: 'Zero-Tolerance Policy',
        title: 'Prohibited Conduct & Fraud Prevention',
        intro: 'To protect every genuine partner, customer, and business on the platform, the following activities are strictly forbidden:',
        bullets: [
          {
            label: 'Automation & Scraping',
            text: 'Using unauthorized bots, scrapers, automated bulk-messaging scripts, or exploiting backend APIs outside official web/mobile interfaces.',
          },
          {
            label: 'Financial & Order Manipulation',
            text: 'Submitting forged KYC documents, creating fake/self-funded orders to trigger commissions, abusing dump-payment workflows, or filing fraudulent reward claims.',
          },
          {
            label: 'Misrepresentation & Harassment',
            text: 'Impersonating Vyapar AdNET staff, making false income promises, harassing members/entities/support agents, or using customer data for unauthorized off-platform solicitation.',
          },
        ],
      },
      {
        id: 'ip-privacy',
        num: '10',
        tag: 'Ownership & Confidentiality',
        title: 'Intellectual Property, Privacy & Audited Support',
        intro: 'Platform technology, brand identity, and user data are protected under applicable Indian IP and data-protection statutes:',
        bullets: [
          {
            label: 'Platform Intellectual Property',
            text: `All ${brand} logos, trademarks, UI designs, software code, dashboards, and proprietary campaign tools remain the exclusive property of ${brand}. Reverse-engineering, cloning, or unauthorized commercial reuse is prohibited.`,
          },
          {
            label: 'User-Generated Content License',
            text: 'By uploading business logos, product photos, or approved templates, you grant us a non-exclusive license to display and distribute them within the platform ecosystem for promotional purposes.',
          },
          {
            label: 'Privacy & Audited Support Access',
            text: 'All personal, KYC, and financial data is governed by our Privacy Policy. You acknowledge that authorized Admins may perform audited support sessions when necessary to resolve technical tickets or investigate fraud.',
          },
        ],
      },
      {
        id: 'liability-law',
        num: '11',
        tag: 'Legal Remedies & Jurisdiction',
        title: 'Disclaimers, Limitation of Liability, Termination & Governing Law',
        intro: 'Please review the legal boundaries governing platform availability, enforcement, and dispute resolution:',
        bullets: [
          {
            label: 'As-Is Platform Availability',
            text: 'The platform is provided on an "as is" and "as available" basis. While we strive for high uptime, we do not warrant uninterrupted access or error-free operation at all times.',
          },
          {
            label: 'Limitation of Liability',
            text: `To the maximum extent permitted by law, ${brand} shall not be liable for indirect, incidental, special, or consequential damages, third-party social platform bans (e.g., WhatsApp/Meta account restrictions due to user spam), or business interruptions.`,
          },
          {
            label: 'Suspension & Termination',
            text: 'We reserve the right to suspend, restrict, or permanently terminate accounts that breach these Terms, fail KYC/compliance audits, or engage in unlawful conduct.',
          },
          {
            label: 'Governing Law & Jurisdiction',
            text: 'These Terms are governed by the laws of India. Any disputes shall first be addressed through our Grievance/Support mechanism, failing which the courts of Meerut, Uttar Pradesh, India shall have exclusive jurisdiction.',
          },
        ],
      },
    ],
    [brand]
  );

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sections;
    return sections.filter((s) => {
      const inTitle = s.title.toLowerCase().includes(q) || s.tag.toLowerCase().includes(q);
      const inIntro = s.intro.toLowerCase().includes(q);
      const inBullets = s.bullets.some(
        (b) => b.label.toLowerCase().includes(q) || b.text.toLowerCase().includes(q)
      );
      const inCallout = s.callout?.text?.toLowerCase().includes(q);
      return inTitle || inIntro || inBullets || inCallout;
    });
  }, [searchQuery, sections]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      setScrollProgress(docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0);

      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const el = document.getElementById(sections[i].id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 160) {
            setActiveSection(sections[i].id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [sections]);

  const handleCopyLink = (sectionId = null) => {
    const base = `${window.location.origin}${window.location.pathname}`;
    const url = sectionId ? `${base}#${sectionId}` : base;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopiedId(sectionId || 'page');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleAcceptClick = () => {
    setAccepted(true);
    if (onAccept) onAccept();
    if (onNavigate) onNavigate('dashboard');
  };

  const handlePrint = () => {
    printLegalDocument({
      brand,
      title: 'Terms & Conditions',
      subtitle: `Official operating rules, eligibility criteria, performance-based commission terms, Entity fulfillment SLAs, and Marketing Tool guidelines for the ${brand} Social Advertising Network.`,
      meta: [
        { label: 'Effective Date', value: 'December 28, 2026' },
        { label: 'Document Version', value: 'v2.0 (Ecosystem Terms)' },
        { label: 'Governing Law', value: 'Laws of India (Meerut, UP)' },
        { label: 'Applies To', value: 'Partners, Entities, Advertisers' },
      ],
      overviewCards,
      contacts: [
        { label: 'Legal & Support Email', value: 'support@vyaparadnet.com' },
        { label: 'Official Helpline', value: '+91 9897282660' },
        { label: 'Official Portal', value: 'www.vyaparadnet.com' },
        { label: 'Jurisdiction & Office', value: 'Subhash Nagar, Meerut, UP, India' },
      ],
      sections,
    });
  };

  return (
    <div className="terms-page-container van-legal-page van-legal-modern">
      {/* Scroll Reading Progress Bar */}
      <div className="van-legal-progress-track" aria-hidden="true">
        <div className="van-legal-progress-fill" style={{ width: `${scrollProgress}%` }} />
      </div>

      {/* Premium Dark-Navy & Amber Glassmorphic Hero */}
      <header className="van-legal-hero-card van-legal-hero-card--terms">
        <div className="van-legal-hero-top">
          <div style={{ flex: '1 1 480px', minWidth: 0 }}>
            <div className="van-legal-badge van-legal-badge--accent">
              <Scale size={14} />
              <span>Platform Governance &amp; Operating Agreement</span>
            </div>
            <h1 className="van-legal-hero-title">Terms &amp; Conditions</h1>
            <p className="van-legal-hero-subtitle">
              Official operating rules, eligibility criteria, performance-based commission terms, Entity fulfillment SLAs, and Marketing Tool guidelines for the <strong>{brand}</strong> Social Advertising Network.
            </p>
          </div>

          <div className="van-legal-hero-actions">
            <button
              type="button"
              className="van-legal-action-btn"
              onClick={() => handleCopyLink(null)}
            >
              {copiedId === 'page' ? <Check size={14} /> : <Link2 size={14} />}
              <span>{copiedId === 'page' ? 'Link Copied' : 'Copy Link'}</span>
            </button>
            <button
              type="button"
              className="van-legal-action-btn van-legal-action-btn--primary"
              onClick={handlePrint}
            >
              <Printer size={14} />
              <span>Print / PDF</span>
            </button>
          </div>
        </div>

        {/* Document Metadata Ribbon */}
        <div className="van-legal-meta-strip">
          <div className="van-legal-meta-item">
            <span className="van-legal-meta-label">
              <Calendar size={12} /> Effective Date
            </span>
            <span className="van-legal-meta-value">December 28, 2026</span>
          </div>
          <div className="van-legal-meta-item">
            <span className="van-legal-meta-label">
              <FileText size={12} /> Document Version
            </span>
            <span className="van-legal-meta-value">v2.0 (Ecosystem Terms)</span>
          </div>
          <div className="van-legal-meta-item">
            <span className="van-legal-meta-label">
              <Scale size={12} /> Governing Law
            </span>
            <span className="van-legal-meta-value">Laws of India (Meerut, UP)</span>
          </div>
          <div className="van-legal-meta-item">
            <span className="van-legal-meta-label">
              <Smartphone size={12} /> Applies To
            </span>
            <span className="van-legal-meta-value">Partners, Entities, Advertisers</span>
          </div>
        </div>

        {/* Search & Quick Legal Document Switcher */}
        <div className="van-legal-hero-controls">
          <div className="van-legal-search-wrap">
            <Search size={16} className="van-legal-search-icon" />
            <input
              type="text"
              className="van-legal-search-input"
              placeholder="Search terms (e.g., commission, KYC, TDS, Entity SLA, WhatsApp, sponsor, refund)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="van-legal-search-clear"
                onClick={() => setSearchQuery('')}
              >
                Clear ({filteredSections.length})
              </button>
            )}
          </div>

          {onNavigate && (
            <div className="van-legal-doc-tabs" role="tablist" aria-label="Legal documents">
              <button
                type="button"
                className="van-legal-doc-tab"
                role="tab"
                aria-selected="false"
                onClick={() => onNavigate('privacy')}
              >
                Privacy Policy
              </button>
              <button type="button" className="van-legal-doc-tab is-active" role="tab" aria-selected="true">
                Terms &amp; Conditions
              </button>
              <button
                type="button"
                className="van-legal-doc-tab"
                role="tab"
                aria-selected="false"
                onClick={() => onNavigate('disclaimer')}
              >
                Disclaimer
              </button>
            </div>
          )}
        </div>
      </header>

      {/* ALL KEY DETAILS AT THE TOP — Executive Overview Panel */}
      <section className="van-legal-overview-panel" aria-label="Terms and Conditions Key Details Overview">
        <div className="van-legal-overview-header">
          <div>
            <h2 className="van-legal-overview-title">
              <BookOpen size={19} color="#0F4C81" />
              <span>Terms Summary &amp; All Essential Rules at a Glance</span>
            </h2>
            <p className="van-legal-overview-sub">
              Every core rule covering Partner eligibility, performance commissions, KYC/TDS compliance, Entity SLAs, and Marketing Tool ethics shown upfront.
            </p>
          </div>
          <span className="van-legal-trust-pill">
            <ShieldCheck size={14} />
            <span>Performance-Based • No Guaranteed Income</span>
          </span>
        </div>

        {/* 4-Card Summary Grid */}
        <div className="van-legal-summary-grid">
          {overviewCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className={`van-legal-summary-card van-legal-summary-card--${card.theme}`}
              >
                <div className="van-legal-summary-top">
                  <div
                    className="van-legal-summary-icon"
                    style={{ background: card.iconBg, color: card.iconColor }}
                  >
                    <Icon size={20} />
                  </div>
                  <span className="van-legal-summary-num">{card.num}</span>
                </div>
                <h3>{card.title}</h3>
                <ul className="van-legal-summary-list">
                  {card.points.map((pt) => (
                    <li key={pt}>
                      <span className="van-legal-summary-dot" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Official Legal Entity & Contact Strip Right at the Top */}
        <div className="van-legal-contact-strip">
          <div className="van-legal-contact-cell">
            <div className="van-legal-contact-icon">
              <Mail size={15} />
            </div>
            <div>
              <span className="van-legal-contact-label">Legal &amp; Support Email</span>
              <a href="mailto:support@vyaparadnet.com" className="van-legal-contact-val">
                support@vyaparadnet.com
              </a>
            </div>
          </div>
          <div className="van-legal-contact-cell">
            <div className="van-legal-contact-icon">
              <Phone size={15} />
            </div>
            <div>
              <span className="van-legal-contact-label">Official Helpline</span>
              <a href="tel:+919897282660" className="van-legal-contact-val">
                +91 9897282660
              </a>
            </div>
          </div>
          <div className="van-legal-contact-cell">
            <div className="van-legal-contact-icon">
              <Globe size={15} />
            </div>
            <div>
              <span className="van-legal-contact-label">Official Portal</span>
              <a
                href="https://www.vyaparadnet.com"
                target="_blank"
                rel="noopener noreferrer"
                className="van-legal-contact-val"
              >
                www.vyaparadnet.com
              </a>
            </div>
          </div>
          <div className="van-legal-contact-cell">
            <div className="van-legal-contact-icon">
              <MapPin size={15} />
            </div>
            <div>
              <span className="van-legal-contact-label">Jurisdiction &amp; Office</span>
              <span className="van-legal-contact-val">Subhash Nagar, Meerut, UP, India</span>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Content + Sticky Table of Contents */}
      <div className="van-legal-body-grid">
        <div className="van-legal-sections-col">
          {filteredSections.length === 0 ? (
            <div className="van-legal-empty-state">
              <Search size={32} color="#94a3b8" style={{ marginBottom: '0.75rem' }} />
              <p style={{ color: '#475569', fontSize: '0.96rem', fontWeight: 600, margin: 0 }}>
                No terms clauses found matching &ldquo;{searchQuery}&rdquo;.
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                style={{
                  marginTop: '1rem',
                  background: '#0F4C81',
                  color: '#ffffff',
                  border: 'none',
                  padding: '0.55rem 1.15rem',
                  borderRadius: '10px',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Reset Search Filter
              </button>
            </div>
          ) : (
            filteredSections.map((sec) => (
              <article key={sec.id} id={sec.id} className="van-legal-clause-card">
                <div className="van-legal-clause-head">
                  <div className="van-legal-clause-title-wrap">
                    <span className="van-legal-clause-num van-legal-clause-num--terms">
                      {sec.num}
                    </span>
                    <div>
                      <h3 className="van-legal-clause-title">{sec.title}</h3>
                      <span className="van-legal-clause-tag">{sec.tag}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="van-legal-copy-btn"
                    onClick={() => handleCopyLink(sec.id)}
                    title="Copy direct link to this clause"
                  >
                    {copiedId === sec.id ? <Check size={13} /> : <Link2 size={13} />}
                    <span>{copiedId === sec.id ? 'Copied' : 'Link'}</span>
                  </button>
                </div>

                <p className="van-legal-clause-intro">{sec.intro}</p>

                <ul className="van-legal-bullet-list">
                  {sec.bullets.map((b) => (
                    <li key={b.label} className="van-legal-bullet-item">
                      <CheckCircle2 size={15} className="van-legal-bullet-icon" />
                      <span>
                        <strong>{b.label}:</strong> {b.text}
                      </span>
                    </li>
                  ))}
                </ul>

                {sec.callout && (
                  <div className={`van-legal-callout van-legal-callout--${sec.callout.type}`}>
                    {sec.callout.type === 'warn' ? (
                      <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                    ) : (
                      <ShieldCheck size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                    )}
                    <span>{sec.callout.text}</span>
                  </div>
                )}
              </article>
            ))
          )}

          {/* Registration & Terms Acknowledgment Card */}
          <div className="van-legal-accept-card">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', marginBottom: '0.5rem' }}>
              <ShieldCheck size={20} color="#15803d" />
              <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                Registration &amp; Platform Governance Acknowledgment
              </h4>
            </div>
            <p style={{ color: '#475569', fontSize: '0.87rem', lineHeight: 1.65, margin: '0 0 1.15rem 0' }}>
              By registering or continuing to use <strong>{brand}</strong> (User Portal, Entity Panel, Marketing Tool, or Mobile App), you confirm that you are 18+ years old and have read, understood, and accepted all operating terms, performance-based commission rules, KYC/TDS requirements, and anti-spam policies outlined above.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
              {onNavigate && (
                <button
                  type="button"
                  onClick={handleAcceptClick}
                  style={{
                    background: 'linear-gradient(135deg, #0F4C81 0%, #1d4ed8 100%)',
                    color: '#ffffff',
                    border: 'none',
                    padding: '0.7rem 1.35rem',
                    borderRadius: '10px',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                    boxShadow: '0 8px 18px -6px rgba(15, 76, 129, 0.45)',
                  }}
                >
                  <span>{accepted ? 'Terms Accepted' : 'Accept & Return to App'}</span>
                  <ArrowRight size={15} />
                </button>
              )}
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  style={{
                    background: '#ffffff',
                    color: '#0F4C81',
                    border: '1px solid #cbd5e1',
                    padding: '0.7rem 1.15rem',
                    borderRadius: '10px',
                    fontWeight: 700,
                    fontSize: '0.86rem',
                    cursor: 'pointer',
                  }}
                >
                  Read Privacy Policy →
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Sticky Sidebar TOC */}
        <aside className="van-legal-sidebar">
          <div className="van-legal-toc-card">
            <h4 className="van-legal-toc-heading">
              <FileText size={14} />
              <span>Table of Contents ({sections.length})</span>
            </h4>
            <ul className="van-legal-toc-list">
              {sections.map((sec) => (
                <li key={sec.id}>
                  <a
                    href={`#${sec.id}`}
                    className={`van-legal-toc-link ${activeSection === sec.id ? 'is-active' : ''}`}
                    onClick={() => setActiveSection(sec.id)}
                  >
                    <span className="van-legal-toc-idx">{sec.num}</span>
                    <span>{sec.title}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="van-legal-side-card">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', color: '#fed7aa', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              <Headphones size={14} />
              <span>LEGAL &amp; COMPLIANCE DESK</span>
            </div>
            <h4>Have a Question About Terms?</h4>
            <p>
              Contact our compliance team for clarifications on Entity SLAs, TDS deductions, Advertiser approvals, or partner rules.
            </p>
            <a
              href="mailto:support@vyaparadnet.com"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.45rem',
                width: '100%',
                padding: '0.6rem 0.9rem',
                borderRadius: '10px',
                background: '#FF7A00',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.82rem',
                textDecoration: 'none',
                boxSizing: 'border-box',
              }}
            >
              <Mail size={14} />
              <span>Contact Compliance Team</span>
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default TermsAndConditionsPage;
