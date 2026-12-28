import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  Search,
  Printer,
  Link2,
  Check,
  Database,
  Layers,
  Lock,
  UserCheck,
  Mail,
  Phone,
  Globe,
  MapPin,
  FileText,
  Calendar,
  Scale,
  Smartphone,
  Share2,
  CreditCard,
  Cookie,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  BookOpen,
  Headphones,
} from 'lucide-react';
import { useBranding } from '../utils/branding';
import { printLegalDocument } from '../utils/printLegalDocument';
import '../styles/legal.css';

function PrivacyPolicyPage({ onNavigate }) {
  const { appName } = useBranding();
  const brand = appName || 'VYAPAR ADNET';

  const [searchQuery, setSearchQuery] = useState('');
  const [activeSection, setActiveSection] = useState('scope');
  const [scrollProgress, setScrollProgress] = useState(0);
  const [copiedId, setCopiedId] = useState(null);

  const overviewCards = useMemo(
    () => [
      {
        title: 'Data We Collect',
        theme: 'blue',
        num: '01',
        icon: Database,
        iconBg: 'linear-gradient(135deg, #0f4c81 0%, #2563eb 100%)',
        iconColor: '#ffffff',
        points: [
          'Identity & Contact: Name, email, mobile, city, Member Code & Sponsor ID.',
          'KYC & Financial: PAN Card, Aadhaar/Gov ID, OTP-verified Bank & UPI details.',
          'Social OAuth & Marketing: Google/Facebook profile, Leads, Contacts & WhatsApp session metadata.',
          'Technical & App Data: IP, browser/device info, Flutter app local session & audit logs.',
        ],
      },
      {
        title: 'Covered Ecosystem',
        theme: 'amber',
        num: '02',
        icon: Layers,
        iconBg: 'linear-gradient(135deg, #ea580c 0%, #ff7a00 100%)',
        iconColor: '#ffffff',
        points: [
          'Partner / User Web Portal & Public Profile Pages.',
          'Entity Panel for Commercial Businesses & Freelancers.',
          'Integrated Marketing Tool (SSO, WhatsApp Gateway, CRM, QR/UTM, Image Editor).',
          'Admin Governance Portal & Mobile App (Android / iOS).',
        ],
      },
      {
        title: 'Usage & Zero-Sale Promise',
        theme: 'emerald',
        num: '03',
        icon: Share2,
        iconBg: 'linear-gradient(135deg, #059669 0%, #16a34a 100%)',
        iconColor: '#ffffff',
        points: [
          'We NEVER sell, rent, or trade your personal data to ad brokers.',
          'Used for Direct & Level commission payouts, TDS/GST invoicing & Entity fulfillment.',
          'Shared strictly with Banking Partners, Verified Entities, & Legal/Tax authorities.',
          'Independent of WhatsApp, Meta, Google & Telegram.',
        ],
      },
      {
        title: 'Security & Your Rights',
        theme: 'violet',
        num: '04',
        icon: Lock,
        iconBg: 'linear-gradient(135deg, #6d28d9 0%, #8b5cf6 100%)',
        iconColor: '#ffffff',
        points: [
          '256-bit SSL/TLS encryption, Bcrypt/Argon2 password hashing & strict RBAC.',
          'Email OTP verification for registration, password resets & Bank/UPI additions.',
          'Full DPDP Act 2023 rights: Access, Rectification, Consent Withdrawal & Erasure.',
          'Audited Admin support access & dedicated Grievance Officer in India.',
        ],
      },
    ],
    []
  );

  const sections = useMemo(
    () => [
      {
        id: 'scope',
        num: '01',
        tag: 'Ecosystem Applicability',
        title: 'Scope & Covered Platform Modules',
        intro: `This Privacy Policy explains how ${brand} collects, processes, stores, and safeguards personal, business, and financial information across our entire Social Advertising Network ecosystem.`,
        bullets: [
          {
            label: 'User & Partner Web Portal',
            text: 'Covers partner registration, Sponsor ID linking, public referral/profile pages, Direct & Level Income dashboards, Network & Genealogy trees, Rewards, Support Tickets, and Tax Ledgers.',
          },
          {
            label: 'Entity & Freelancer Panel',
            text: 'Covers commercial business entities and independent freelancers managing product/service catalogs, customer orders, GST invoices, bank settlements, and payout reports.',
          },
          {
            label: 'Integrated Marketing Tool (SSO)',
            text: 'Covers Single Sign-On (SSO) sync, Content Hub creatives, Image Editor templates, Strategy/Campaign planner, Central Lead CRM, Contact Lists, URL Shortener, UTM/QR Builder, and user-connected WhatsApp Marketing sessions.',
          },
          {
            label: 'Mobile App & Central APIs',
            text: 'Covers the cross-platform Flutter mobile application (Android/iOS), session watchdogs, email notifications, and public enquiry forms.',
          },
        ],
        callout: {
          type: 'info',
          text: `${brand} operates as an independent Social Advertising Network and is NOT affiliated with, sponsored by, or endorsed by WhatsApp, Meta (Facebook/Instagram), Google (YouTube), or Telegram.`,
        },
      },
      {
        id: 'collection',
        num: '02',
        tag: 'Data Categories',
        title: 'Information We Collect',
        intro: 'We collect only the data strictly required to operate accounts, verify identity, calculate performance commissions, coordinate services, and comply with Indian statutory regulations.',
        bullets: [
          {
            label: 'Personal & Account Identity',
            text: 'Full name, username, verified email address, mobile number, city/residential address, unique Member Code (e.g., VAN100001), Sponsor ID, and optional profile photo.',
          },
          {
            label: 'KYC & Statutory Tax Data',
            text: 'Permanent Account Number (PAN Card), Aadhaar or government-issued photo ID documents, and verification status required for Tax Deducted at Source (TDS) compliance and payout eligibility.',
          },
          {
            label: 'Banking & UPI Payout Details',
            text: 'Account holder name, bank account number, IFSC code, bank/branch name, and UPI IDs added via Email OTP verification for Admin-disbursed settlements.',
          },
          {
            label: 'Business, Entity & Transaction Records',
            text: 'Business/GST registration details (for Entities & Freelancers), Advertiser Requests, orders, sales receipts, balance/dump payment reports, GST invoices, reward claims, and payout ledgers.',
          },
          {
            label: 'Social OAuth & Community Links',
            text: 'Basic public profile, avatar URL, and email from Google or Facebook OAuth; plus voluntarily submitted WhatsApp group links, social platform links, and business promotion links.',
          },
          {
            label: 'Marketing Tool & CRM Data',
            text: 'Campaign strategies, uploaded creatives, shortened URLs, UTM/QR tracking metrics, contact lists, lead enquiry details, follow-up notes, and email invite recipients.',
          },
          {
            label: 'Technical, Session & Anti-Spam Telemetry',
            text: 'IP address, browser/OS metadata, device session tokens, session ping timestamps, mobile local preferences, and honeypot anti-spam signals on public enquiry forms.',
          },
        ],
      },
      {
        id: 'usage',
        num: '03',
        tag: 'Lawful Purpose',
        title: 'How We Use Your Information',
        intro: 'Your information is processed exclusively for legitimate, transparent operational and legal purposes:',
        bullets: [
          {
            label: 'Account Provisioning & Security',
            text: 'Creating your Partner or Entity account, verifying Sponsor onboarding, authenticating logins via Password/OTP/OAuth, and enforcing automatic session expiry.',
          },
          {
            label: 'Performance Commission & Payout Processing',
            text: 'Tracking verified business conversions, calculating Direct Income and Level Income allocations, managing Reward claims, and executing weekly or requested Bank/UPI disbursements.',
          },
          {
            label: 'Entity & Service Fulfillment',
            text: 'Routing service enquiries, business packages, and order details to verified Business Entities and Freelancers so customer orders and invoices can be fulfilled smoothly.',
          },
          {
            label: 'Marketing Tool & SSO Synchronization',
            text: 'Enabling seamless Single Sign-On into the Marketing Tool, managing campaign templates, tracking lead conversions, and generating analytics for your promotional activities.',
          },
          {
            label: 'Statutory Tax & Regulatory Compliance',
            text: 'Generating GST-compliant tax invoices, filing statutory TDS deductions with Indian tax authorities, and maintaining auditable financial ledgers.',
          },
          {
            label: 'Fraud Prevention & Platform Integrity',
            text: 'Detecting multi-accounting, unauthorized bots, fake orders or dump-payment abuse, spam outreach, and policy violations.',
          },
        ],
      },
      {
        id: 'social-oauth',
        num: '04',
        tag: 'Third-Party Auth',
        title: 'Social Login Data (Google & Facebook OAuth)',
        intro: 'When you sign up or sign in using Google or Facebook, we follow strict least-privilege data access practices:',
        bullets: [
          {
            label: 'Minimal Permissions Only',
            text: 'We request only basic public profile identifiers (name, avatar) and your verified email address during OAuth authorization.',
          },
          {
            label: 'No Unauthorized Posting or Messaging',
            text: 'We never post to your Facebook/Google accounts, never read your private messages, and never access your private contact lists without explicit action.',
          },
          {
            label: 'Missing Email Fallback',
            text: 'If a Facebook account does not return an email address, the platform securely prompts you to enter and verify an email to complete registration.',
          },
          {
            label: 'Easy Revocation',
            text: 'You can revoke OAuth access at any time directly from your Google Account Security settings or Facebook Apps & Websites settings.',
          },
        ],
      },
      {
        id: 'marketing-whatsapp',
        num: '05',
        tag: 'Marketing & Leads',
        title: 'Marketing Tool, WhatsApp Gateway & Lead CRM Privacy',
        intro: `Our integrated Marketing Tool empowers partners and entities with campaign management, creative design, URL/QR tracking, and lead follow-ups while enforcing strict privacy safeguards:`,
        bullets: [
          {
            label: 'User-Controlled WhatsApp Sessions',
            text: 'If you connect a WhatsApp session via the Marketing Tool Gateway, session credentials are isolated to your account for authorized campaign messaging. We do not sell or harvest your personal chats.',
          },
          {
            label: 'Consent-First Lead & Contact Lists',
            text: 'Contacts and leads uploaded or captured via forms/invites must be collected with lawful consent. You are responsible for honoring opt-out requests from recipients.',
          },
          {
            label: 'UTM, QR & Short Link Analytics',
            text: 'Click counts and campaign attribution data are collected solely to measure campaign effectiveness and verify genuine business enquiries.',
          },
          {
            label: 'Content Approval & Moderation',
            text: 'Promotional templates and media assets uploaded to the Content Hub undergo Admin review to prevent misleading claims, trademark infringement, or non-compliant ads.',
          },
        ],
        callout: {
          type: 'warn',
          text: 'Strict Anti-Spam Rule: Sending unsolicited bulk messages, scraping phone numbers, or adding people to WhatsApp groups without consent violates both our Privacy Policy and Terms & Conditions.',
        },
      },
      {
        id: 'sharing',
        num: '06',
        tag: 'Controlled Disclosure',
        title: 'Information Sharing & Third-Party Processors',
        intro: 'We do not sell, lease, or monetize your personal data to third-party advertisers. Controlled data sharing occurs only when operationally or legally required:',
        bullets: [
          {
            label: 'Banking & Payment Settlement Partners',
            text: 'Verified bank account/UPI details and payout amounts are shared with banking partners strictly to process Admin-approved payouts and Entity settlements.',
          },
          {
            label: 'Verified Business Entities & Freelancers',
            text: 'Relevant order, enquiry, and invoicing details are shared with the designated Business Entity or Freelancer to deliver requested goods or services.',
          },
          {
            label: 'Sponsor & Network Visibility',
            text: 'Limited member identifiers (such as Name, Member Code, joining status, and performance tier) are visible within your authorized Sponsor/Team genealogy tree for network coordination.',
          },
          {
            label: 'SMTP, Cloud & Infrastructure Providers',
            text: 'Trusted infrastructure partners process transactional emails (OTPs, referral invites, ticket updates) and encrypted database backups under strict confidentiality obligations.',
          },
          {
            label: 'Statutory & Law Enforcement Authorities',
            text: 'Disclosed only when mandated by Indian tax authorities (TDS/GST), court orders, subpoenas, or lawful regulatory requests.',
          },
        ],
        callout: {
          type: 'success',
          text: 'Zero-Sale Guarantee: Your KYC documents, bank details, and personal contact records are never sold to marketing brokers or external telemarketers.',
        },
      },
      {
        id: 'security',
        num: '07',
        tag: 'Technical Safeguards',
        title: 'Data Security, Access Control & Admin Auditing',
        intro: 'We maintain multi-layered technical and organizational safeguards across our web portals, backend APIs, and mobile application:',
        bullets: [
          {
            label: 'Encryption in Transit & At Rest',
            text: 'All client-server traffic is protected by 256-bit SSL/TLS encryption. Passwords and sensitive secrets are hashed using industry-standard salted algorithms (Bcrypt/Argon2).',
          },
          {
            label: 'OTP-Protected Financial Changes',
            text: 'Adding or modifying bank accounts, UPI IDs, and password resets requires live Email OTP verification to prevent unauthorized account takeover.',
          },
          {
            label: 'Role-Based Access Control (RBAC)',
            text: 'Strict separation between Partner, Entity, Staff, and Admin privileges ensures internal personnel can access only data required for their assigned duties.',
          },
          {
            label: 'Audited Support Impersonation',
            text: 'Authorized administrators may use time-limited, token-exchanged support sessions solely to diagnose technical issues or assist with user-reported support tickets.',
          },
        ],
      },
      {
        id: 'retention',
        num: '08',
        tag: 'Lifecycle Policy',
        title: 'Data Retention & Statutory Archival',
        intro: 'We retain your information only as long as necessary to fulfill platform services and mandatory Indian legal obligations:',
        bullets: [
          {
            label: 'Active Account Data',
            text: 'Profile, network hierarchy, marketing strategies, and content assets remain active while your account is in good standing.',
          },
          {
            label: 'Tax, KYC & Financial Ledgers',
            text: 'Invoices, PAN/KYC verification logs, TDS records, commission allocations, and payout histories are retained for the statutory period mandated under the Indian Income Tax Act and GST laws (typically up to 8 financial years).',
          },
          {
            label: 'Support & Security Logs',
            text: 'Helpdesk tickets, session logs, and fraud-prevention audit trails are retained for dispute resolution and security compliance, after which they are purged or anonymized.',
          },
        ],
      },
      {
        id: 'cookies',
        num: '09',
        tag: 'Browser & App Storage',
        title: 'Cookies, Local Storage & Mobile Preferences',
        intro: 'We use lightweight browser and mobile storage mechanisms strictly for essential platform functionality:',
        bullets: [
          {
            label: 'Session & Authentication Tokens',
            text: 'Maintains your signed-in session across User, Entity, and SSO Marketing Tool modules, along with automatic inactivity timeout protection.',
          },
          {
            label: 'UI & Branding Preferences',
            text: 'Caches interface preferences, sidebar states, and branding assets for fast page loading without intrusive third-party ad-tracking pixels.',
          },
          {
            label: 'Mobile App Storage',
            text: 'Our Flutter mobile app stores minimal session tokens locally via secure device preferences (`shared_preferences`) to keep you signed in smoothly.',
          },
        ],
      },
      {
        id: 'rights',
        num: '10',
        tag: 'DPDP Act 2023 Rights',
        title: 'Your Privacy Rights & Data Controls',
        intro: 'In alignment with India’s Digital Personal Data Protection (DPDP) Act, 2023 and the Information Technology Act, 2000, you have the following rights:',
        bullets: [
          {
            label: 'Right to Access & Transparency',
            text: 'View your personal profile, KYC verification status, bank/UPI accounts, income statements, and tax ledgers directly inside your dashboard at any time.',
          },
          {
            label: 'Right to Correction & Updating',
            text: 'Update inaccurate contact details, business information, or payout accounts (subject to KYC/OTP re-verification where required).',
          },
          {
            label: 'Right to Withdraw Consent',
            text: 'Opt out of non-essential promotional updates, disconnect social OAuth logins, or unlink your WhatsApp session in the Marketing Tool anytime.',
          },
          {
            label: 'Right to Erasure / Account Deactivation',
            text: 'Request account deactivation and removal of non-statutory personal data via our Support Center (excluding financial/tax records required by law).',
          },
          {
            label: 'Children’s Privacy (18+ Only)',
            text: `${brand} is strictly intended for adults aged 18 years and older. We do not knowingly collect personal data from minors.`,
          },
        ],
      },
      {
        id: 'grievance',
        num: '11',
        tag: 'Compliance Contact',
        title: 'Grievance Officer, Policy Updates & Contact',
        intro: `For any privacy questions, data access/deletion requests, or grievance redressal under the IT Act and DPDP Act, please contact our designated Data Protection & Grievance Officer:`,
        bullets: [
          { label: 'Grievance & Support Email', text: 'support@vyaparadnet.com' },
          { label: 'Official Helpline', text: '+91 9897282660' },
          { label: 'Official Website', text: 'www.vyaparadnet.com' },
          {
            label: 'Compliance Office Address',
            text: `${brand} Compliance Unit, Subhash Nagar, Meerut, Uttar Pradesh, India`,
          },
          {
            label: 'In-App Helpdesk',
            text: 'Submit a formal ticket anytime through the Helpdesk & Support Tickets module for tracked resolution.',
          },
          {
            label: 'Policy Updates',
            text: 'We may update this Privacy Policy as platform features or Indian regulations evolve. Material updates will be reflected by the "Last Updated" date and in-app notifications.',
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

  const handlePrint = () => {
    printLegalDocument({
      brand,
      title: 'Privacy Policy',
      subtitle: `How ${brand} collects, protects, processes, and respects your personal, KYC, financial, and marketing data across our User Portal, Entity Panel, Marketing Tool, and Mobile App.`,
      meta: [
        { label: 'Last Updated', value: 'December 28, 2026' },
        { label: 'Document Version', value: 'v2.0 (Full Ecosystem)' },
        { label: 'Compliance Standard', value: 'DPDP Act 2023 & IT Act 2000' },
        { label: 'Applicable Platforms', value: 'Web, Entity, Marketing & App' },
      ],
      overviewCards,
      contacts: [
        { label: 'Grievance & Support Email', value: 'support@vyaparadnet.com' },
        { label: 'Compliance Helpline', value: '+91 9897282660' },
        { label: 'Official Website', value: 'www.vyaparadnet.com' },
        { label: 'Compliance Office', value: 'Subhash Nagar, Meerut, UP, India' },
      ],
      sections,
    });
  };

  return (
    <div className="privacy-page-container van-legal-page van-legal-modern">
      {/* Scroll Reading Progress Bar */}
      <div className="van-legal-progress-track" aria-hidden="true">
        <div className="van-legal-progress-fill" style={{ width: `${scrollProgress}%` }} />
      </div>

      {/* Premium Dark-Navy Glassmorphic Hero */}
      <header className="van-legal-hero-card van-legal-hero-card--privacy">
        <div className="van-legal-hero-top">
          <div style={{ flex: '1 1 480px', minWidth: 0 }}>
            <div className="van-legal-badge">
              <ShieldCheck size={14} />
              <span>Data Protection &amp; Trust Framework</span>
            </div>
            <h1 className="van-legal-hero-title">Privacy Policy</h1>
            <p className="van-legal-hero-subtitle">
              Complete transparency on how <strong>{brand}</strong> collects, secures, processes, and protects your personal, KYC, financial, and marketing data across our User Portal, Entity Panel, Marketing Tool, and Mobile App.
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
              <Calendar size={12} /> Last Updated
            </span>
            <span className="van-legal-meta-value">December 28, 2026</span>
          </div>
          <div className="van-legal-meta-item">
            <span className="van-legal-meta-label">
              <FileText size={12} /> Document Version
            </span>
            <span className="van-legal-meta-value">v2.0 (Full Ecosystem)</span>
          </div>
          <div className="van-legal-meta-item">
            <span className="van-legal-meta-label">
              <Scale size={12} /> Compliance Standard
            </span>
            <span className="van-legal-meta-value">DPDP Act 2023 &amp; IT Act 2000</span>
          </div>
          <div className="van-legal-meta-item">
            <span className="van-legal-meta-label">
              <Smartphone size={12} /> Applicable Platforms
            </span>
            <span className="van-legal-meta-value">Web, Entity, Marketing &amp; App</span>
          </div>
        </div>

        {/* Search & Quick Legal Document Switcher */}
        <div className="van-legal-hero-controls">
          <div className="van-legal-search-wrap">
            <Search size={16} className="van-legal-search-icon" />
            <input
              type="text"
              className="van-legal-search-input"
              placeholder="Search privacy topics (e.g., KYC, PAN, UPI, WhatsApp, OAuth, TDS, Marketing Tool)..."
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
              <button type="button" className="van-legal-doc-tab is-active" role="tab" aria-selected="true">
                Privacy Policy
              </button>
              <button
                type="button"
                className="van-legal-doc-tab"
                role="tab"
                aria-selected="false"
                onClick={() => onNavigate('terms')}
              >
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
      <section className="van-legal-overview-panel" aria-label="Privacy Policy Key Details Overview">
        <div className="van-legal-overview-header">
          <div>
            <h2 className="van-legal-overview-title">
              <BookOpen size={19} color="#0F4C81" />
              <span>Privacy Summary &amp; All Key Details at a Glance</span>
            </h2>
            <p className="van-legal-overview-sub">
              A complete top-level breakdown of data collection, security controls, covered apps, and grievance contact before the detailed legal clauses.
            </p>
          </div>
          <span className="van-legal-trust-pill">
            <ShieldCheck size={14} />
            <span>Zero Data-Sale Policy • India Compliant</span>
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

        {/* Official Entity & Grievance Contact Strip Right at the Top */}
        <div className="van-legal-contact-strip">
          <div className="van-legal-contact-cell">
            <div className="van-legal-contact-icon">
              <Mail size={15} />
            </div>
            <div>
              <span className="van-legal-contact-label">Grievance &amp; Support Email</span>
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
              <span className="van-legal-contact-label">Compliance Helpline</span>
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
              <span className="van-legal-contact-label">Official Website</span>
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
              <span className="van-legal-contact-label">Compliance Office</span>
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
                No privacy sections found matching &ldquo;{searchQuery}&rdquo;.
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
                    <span className="van-legal-clause-num">{sec.num}</span>
                    <div>
                      <h3 className="van-legal-clause-title">{sec.title}</h3>
                      <span className="van-legal-clause-tag">{sec.tag}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="van-legal-copy-btn"
                    onClick={() => handleCopyLink(sec.id)}
                    title="Copy direct link to this section"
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

          {/* Cross-Navigation Footer Card */}
          <div className="van-legal-footer-cta">
            <div>
              <h4 style={{ margin: '0 0 0.3rem 0', fontSize: '1.02rem', fontWeight: 800, color: '#0f172a' }}>
                Also Review Our Terms &amp; Conditions
              </h4>
              <p style={{ margin: 0, fontSize: '0.84rem', color: '#475569' }}>
                Understand partner eligibility, performance commission rules, Entity SLAs, and Marketing Tool ethics.
              </p>
            </div>
            {onNavigate && (
              <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  style={{
                    background: '#0F4C81',
                    color: '#ffffff',
                    border: 'none',
                    padding: '0.65rem 1.2rem',
                    borderRadius: '10px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                  }}
                >
                  <span>Terms &amp; Conditions</span>
                  <ArrowRight size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('disclaimer')}
                  style={{
                    background: '#ffffff',
                    color: '#0F4C81',
                    border: '1px solid #cbd5e1',
                    padding: '0.65rem 1.1rem',
                    borderRadius: '10px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  Disclaimer
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Sticky Sidebar TOC */}
        <aside className="van-legal-sidebar">
          <div className="van-legal-toc-card">
            <h4 className="van-legal-toc-heading">
              <FileText size={14} />
              <span>Policy Contents ({sections.length})</span>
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
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', color: '#38bdf8', fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              <Headphones size={14} />
              <span>PRIVACY HELPDESK</span>
            </div>
            <h4>Need Data Access or Removal?</h4>
            <p>
              Reach our Data Protection &amp; Grievance Officer directly for KYC, DPDP rights, or security questions.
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
              <span>Email Grievance Officer</span>
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}

export default PrivacyPolicyPage;
