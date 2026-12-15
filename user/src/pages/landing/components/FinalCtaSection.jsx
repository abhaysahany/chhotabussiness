import { ArrowRight, PhoneCall, Sparkles } from 'lucide-react';
import useInView from '../hooks/useInView';

function FinalCtaSection({ onRegisterClick, onContactClick }) {
  const [sectionRef, isVisible] = useInView();

  return (
    <section ref={sectionRef} className="va-section va-section-alt" style={{ paddingTop: '3.5rem', paddingBottom: '3.5rem' }}>
      <div className="va-container">
        <div className={`va-cta-banner va-reveal ${isVisible ? 'is-visible' : ''}`}>
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage:
                'radial-gradient(circle at 20% 25%, rgba(19, 198, 106, 0.16) 0%, transparent 45%), radial-gradient(circle at 80% 75%, rgba(32, 183, 255, 0.16) 0%, transparent 45%)',
              pointerEvents: 'none',
            }}
          />

          <div style={{ position: 'relative', zIndex: 1, maxWidth: '820px', margin: '0 auto' }}>
            <span className="va-eyebrow va-eyebrow-dark">
              <Sparkles size={14} />
              <span>Advertise. Connect. Earn.</span>
            </span>

            <h2
              style={{
                color: '#ffffff',
                fontSize: 'clamp(1.65rem, 3.2vw, 2.55rem)',
                fontWeight: 900,
                lineHeight: 1.22,
                margin: '1.15rem 0 0.9rem',
              }}
            >
              YOUR WHATSAPP GROUP CAN BE THE START OF YOUR BUSINESS NETWORK!
            </h2>

            <p
              style={{
                color: '#cbd5e1',
                fontSize: '1.08rem',
                lineHeight: 1.65,
                maxWidth: '640px',
                margin: '0 auto 2rem',
              }}
            >
              Don&apos;t just build a community. Explore new business opportunities with VYAPAR ADNET.
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={onRegisterClick}
                className="va-btn va-btn-orange"
                style={{ padding: '0.98rem 2.1rem', fontSize: '0.98rem' }}
              >
                <span>GET STARTED TODAY</span>
                <ArrowRight size={18} />
              </button>

              <button
                type="button"
                onClick={onContactClick}
                className="va-btn va-btn-ghost-dark"
                style={{ padding: '0.95rem 1.85rem', fontSize: '0.98rem' }}
              >
                <PhoneCall size={18} />
                <span>CONTACT US</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default FinalCtaSection;
