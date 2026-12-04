import LandingNavbar from './components/LandingNavbar';
import HeroSection from './components/HeroSection';
import WhatIsVyaparSection from './components/WhatIsVyaparSection';
import HowItWorksSection from './components/HowItWorksSection';
import WhyJoinSection from './components/WhyJoinSection';
import NetworkEcosystemSection from './components/NetworkEcosystemSection';
import BusinessCategoriesSection from './components/BusinessCategoriesSection';
import PerformanceEarningSection from './components/PerformanceEarningSection';
import FinalCtaSection from './components/FinalCtaSection';
import ContactSection from './components/ContactSection';
import LandingFooter from './components/LandingFooter';
import './landing.css';

function LandingPage({ onLoginClick, onRegisterClick, onNavigateLegal }) {
  const scrollToSection = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="va-landing-wrapper">
      {/* Navigation Bar */}
      <LandingNavbar
        onLoginClick={onLoginClick}
        onRegisterClick={onRegisterClick}
        onNavigateSection={scrollToSection}
      />

      <main>
        {/* Section 1: Premium Hero Section */}
        <HeroSection
          onStartNetworkClick={onRegisterClick}
          onHowItWorksClick={() => scrollToSection('how-it-works')}
        />

        {/* Section 2: Introduction – What Is Vyapar Adnet? */}
        <WhatIsVyaparSection />

        {/* Section 3: How It Works */}
        <HowItWorksSection />

        {/* Section 4: Why Join VYAPAR ADNET? */}
        <WhyJoinSection />

        {/* Section 5: Your Social Network Is Your Business Network */}
        <NetworkEcosystemSection />

        {/* Section 6: Businesses and Services You Can Promote */}
        <BusinessCategoriesSection />

        {/* Section 7: Performance-Based Earning Opportunity */}
        <PerformanceEarningSection />

        {/* Section 8: Call to Action */}
        <FinalCtaSection
          onRegisterClick={onRegisterClick}
          onContactClick={() => scrollToSection('contact')}
        />

        {/* Section 9: Contact Section */}
        <ContactSection />
      </main>

      {/* Section 10: Premium Footer */}
      <LandingFooter
        onLoginClick={onLoginClick}
        onRegisterClick={onRegisterClick}
        onNavigateLegal={onNavigateLegal}
        onScrollToSection={scrollToSection}
      />
    </div>
  );
}

export default LandingPage;
