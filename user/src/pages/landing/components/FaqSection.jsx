import { useBranding } from '../../../utils/branding';
import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Sparkles,
} from 'lucide-react';

function FaqSection() {
  const { appName } = useBranding();
  const [openIndex, setOpenIndex] = useState(0);

  const faqs = [
    {
      q: `How does ${appName || 'Vyapar AdNET'} work?`,
      a: `${appName || 'Vyapar AdNET'} is a Business Growth and Marketing Platform focused on network marketing, digital marketing, and business promotion. A person registers as a User, contacts the Entity Panel to request a service, business package, or project, and the Entity coordinates execution through relevant service providers and freelancers.`,
    },
    {
      q: `Does ${appName || 'Vyapar AdNET'} directly develop websites, apps, or IT services?`,
      a: `No. ${appName || 'Vyapar AdNET'} is not an IT service development company and does not directly build websites, apps, CRM software, or IT products. Our core focus is promoting services, products, packages, and businesses offered by independent business owners and service providers.`,
    },
    {
      q: 'What is the role of the Entity Panel?',
      a: 'Registered users contact the Entity Panel whenever they wish to request a business service, package, or project. The Entity manages coordination between the requester and the appropriate verified service providers or freelancers.',
    },
    {
      q: 'How is business profit calculated and paid?',
      a: `When coordinated business activity generates profit, the applicable profit is calculated and payment is processed by the Admin according to ${appName || 'Vyapar AdNET'} business terms. Profits depend solely on actual business generation and are never promised upfront.`,
    },
    {
      q: 'How does the Partner Program work?',
      a: `You can join ${appName || 'Vyapar AdNET'} as a business partner to connect business owners with our platform, introduce business projects, services, and packages, expand your business network, and participate in profit generation per applicable business terms.`,
    },
    {
      q: 'Why is KYC verification required on the platform?',
      a: 'Standard PAN, Aadhaar, and bank KYC verification protects business network integrity and ensures statutory tax compliance before the Admin processes applicable business profit payouts.',
    },
  ];

  const toggleFaq = (idx) => {
    setOpenIndex(openIndex === idx ? -1 : idx);
  };

  return (
    <section id="faq" style={{ padding: '5.5rem 0', background: '#ffffff', borderBottom: '1px solid var(--cb-border)' }}>
      <div className="cb-container">
        {/* Section Header */}
        <div className="cb-section-header">
          <div className="cb-badge cb-badge-primary">
            <Sparkles size={13} />
            <span>Got Questions?</span>
          </div>
          <h2 className="cb-section-title">
            Frequently Asked Questions
          </h2>
          <p className="cb-section-subtitle">
            Clear answers about our Business Network, Business Growth marketing, Partner Program, Entity Panel coordination, and Admin profit processing.
          </p>
        </div>

        {/* FAQ Accordion List */}
        <div className="cb-faq-list">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={idx} className="cb-faq-item" style={{ border: isOpen ? '1.5px solid #0F4C81' : '1px solid var(--cb-border)' }}>
                <div className="cb-faq-question" onClick={() => toggleFaq(idx)}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                    <HelpCircle size={18} color={isOpen ? '#0F4C81' : '#64748B'} />
                    <span>{faq.q}</span>
                  </span>
                  {isOpen ? <ChevronUp size={20} color="#0F4C81" /> : <ChevronDown size={20} color="#64748B" />}
                </div>

                {isOpen && (
                  <div className="cb-faq-answer">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default FaqSection;
