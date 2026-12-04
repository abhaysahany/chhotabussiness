import { useState } from 'react';
import {
  Phone,
  Globe,
  Mail,
  MapPin,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import api from '../../../api/axios';
import useInView from '../hooks/useInView';

function ContactSection() {
  const [sectionRef, isVisible] = useInView();

  const [formData, setFormData] = useState({
    fullName: '',
    mobile: '',
    email: '',
    city: '',
    message: '',
    websiteUrl: '', // Honeypot anti-spam trap
  });

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null); // { type: 'success' | 'error', text: string, ticketCode?: string }
  const [lastSubmitAt, setLastSubmitAt] = useState(0);

  const validate = () => {
    const nextErrors = {};
    const name = formData.fullName.trim();
    const mobileDigits = formData.mobile.replace(/\D/g, '');
    const email = formData.email.trim();
    const city = formData.city.trim();
    const message = formData.message.trim();

    if (name.length < 2) {
      nextErrors.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!/^[6-9]\d{9}$/.test(mobileDigits) && !/^\d{10,13}$/.test(mobileDigits)) {
      nextErrors.mobile = 'Please enter a valid 10-digit mobile number.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (city.length < 2) {
      nextErrors.city = 'Please enter your city name.';
    }
    if (message.length < 10) {
      nextErrors.message = 'Please enter your enquiry message (at least 10 characters).';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitStatus(null);

    // Honeypot bot check
    if (formData.websiteUrl.trim() !== '') {
      setSubmitStatus({
        type: 'success',
        text: 'Thank you! Your enquiry has been received.',
      });
      return;
    }

    // Simple client-side spam cooldown (15 seconds between submissions)
    const now = Date.now();
    if (now - lastSubmitAt < 15000) {
      setSubmitStatus({
        type: 'error',
        text: 'Please wait a few seconds before sending another enquiry.',
      });
      return;
    }

    if (!validate()) return;

    setSubmitting(true);
    try {
      const cleanMobile = formData.mobile.trim();
      const cleanCity = formData.city.trim();
      const res = await api.post('/support/tickets', {
        user_name: formData.fullName.trim(),
        user_email: formData.email.trim(),
        subject: `Homepage Enquiry - ${cleanCity} (${cleanMobile})`,
        category: 'Homepage Enquiry',
        message: `Mobile: ${cleanMobile}\nCity: ${cleanCity}\n\nEnquiry:\n${formData.message.trim()}`,
      });

      const ticketCode = res.data?.ticket?.ticket_code;
      setLastSubmitAt(Date.now());
      setSubmitStatus({
        type: 'success',
        ticketCode,
        text: ticketCode
          ? `Thank you! Your enquiry (${ticketCode}) has been submitted successfully. Our team will contact you shortly.`
          : 'Thank you! Your enquiry has been submitted successfully. Our team will contact you shortly.',
      });

      setFormData({
        fullName: '',
        mobile: '',
        email: '',
        city: '',
        message: '',
        websiteUrl: '',
      });
      setErrors({});
    } catch (err) {
      const apiMsg =
        err.response?.data?.message ||
        'Unable to submit your enquiry right now. Please try again or call +91 9897282660 directly.';
      setSubmitStatus({
        type: 'error',
        text: apiMsg,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="contact" ref={sectionRef} className="va-section">
      <div className="va-container">
        <div className={`va-section-header va-reveal ${isVisible ? 'is-visible' : ''}`}>
          <span className="va-eyebrow va-eyebrow-orange">Contact Us</span>
          <h2 className="va-section-title">Let&apos;s Build Your Business Network Together!</h2>
          <p className="va-section-subtitle">
            Have questions about joining VYAPAR ADNET, promoting businesses, or running campaigns? Reach out to our team directly.
          </p>
        </div>

        <div className={`va-contact-grid va-reveal ${isVisible ? 'is-visible' : ''}`}>
          {/* Left Column: Direct Contact Details */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <div
              style={{
                background: 'linear-gradient(135deg, #0F4C81 0%, #082d4d 100%)',
                color: '#ffffff',
                borderRadius: '22px',
                padding: '2rem',
                boxShadow: 'var(--va-shadow-md)',
              }}
            >
              <div style={{ fontSize: '0.78rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#fed7aa', marginBottom: '0.5rem' }}>
                Official Contact Details
              </div>
              <h3 style={{ color: '#ffffff', margin: '0 0 0.75rem 0', fontSize: '1.35rem', fontWeight: 800 }}>
                Connect With VYAPAR ADNET
              </h3>
              <p style={{ color: '#cbd5e1', fontSize: '0.92rem', lineHeight: 1.6, margin: '0 0 1.5rem 0' }}>
                Speak with our onboarding and campaign coordination team to learn how your social network can participate responsibly.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <a
                  href="tel:+919897282660"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.9rem',
                    padding: '0.9rem 1rem',
                    borderRadius: '14px',
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    color: '#ffffff',
                    textDecoration: 'none',
                  }}
                >
                  <span style={{ width: 40, height: 40, borderRadius: 11, background: 'rgba(22, 163, 74, 0.22)', color: '#4ade80', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Phone size={19} />
                  </span>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>Phone (Click to Call)</div>
                    <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#ffffff' }}>+91 9897282660</div>
                  </div>
                </a>

                <a
                  href="https://www.vyaparadnet.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.9rem',
                    padding: '0.9rem 1rem',
                    borderRadius: '14px',
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    color: '#ffffff',
                    textDecoration: 'none',
                  }}
                >
                  <span style={{ width: 40, height: 40, borderRadius: 11, background: 'rgba(255, 122, 0, 0.22)', color: '#fdba74', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Globe size={19} />
                  </span>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>Official Website</div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#ffffff' }}>www.vyaparadnet.com</div>
                  </div>
                </a>

                <a
                  href="mailto:support@vyaparadnet.com"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.9rem',
                    padding: '0.9rem 1rem',
                    borderRadius: '14px',
                    background: 'rgba(255, 255, 255, 0.08)',
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    color: '#ffffff',
                    textDecoration: 'none',
                  }}
                >
                  <span style={{ width: 40, height: 40, borderRadius: 11, background: 'rgba(255, 255, 255, 0.16)', color: '#ffffff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Mail size={19} />
                  </span>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#cbd5e1' }}>Support Email</div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#ffffff' }}>support@vyaparadnet.com</div>
                  </div>
                </a>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.9rem',
                    padding: '0.9rem 1rem',
                    borderRadius: '14px',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                  }}
                >
                  <span style={{ width: 40, height: 40, borderRadius: 11, background: 'rgba(255, 255, 255, 0.1)', color: '#e2e8f0', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <MapPin size={19} />
                  </span>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Office Address</div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem', color: '#e2e8f0' }}>
                      Subhash Nagar, Meerut, UP, India
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Functional Enquiry Form */}
          <div className="va-contact-card">
            <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1.25rem', fontWeight: 800, color: '#1E293B' }}>
              Send an Enquiry
            </h3>
            <p style={{ margin: '0 0 1.4rem 0', fontSize: '0.9rem', color: '#64748B' }}>
              Fill in your details below and our support team will respond promptly.
            </p>

            {submitStatus && (
              <div
                role="alert"
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.65rem',
                  padding: '0.9rem 1rem',
                  borderRadius: '12px',
                  marginBottom: '1.25rem',
                  background: submitStatus.type === 'success' ? '#ecfdf5' : '#fef2f2',
                  border: `1px solid ${submitStatus.type === 'success' ? '#86efac' : '#fca5a5'}`,
                  color: submitStatus.type === 'success' ? '#065f46' : '#991b1b',
                  fontSize: '0.89rem',
                  lineHeight: 1.5,
                }}
              >
                {submitStatus.type === 'success' ? (
                  <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                ) : (
                  <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                )}
                <span>{submitStatus.text}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              {/* Hidden Honeypot Anti-Spam Field */}
              <div style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }} aria-hidden="true">
                <label htmlFor="va-website-url">Website</label>
                <input
                  id="va-website-url"
                  type="text"
                  name="websiteUrl"
                  tabIndex={-1}
                  autoComplete="off"
                  value={formData.websiteUrl}
                  onChange={handleChange('websiteUrl')}
                />
              </div>

              <div className="va-form-grid">
                <div>
                  <label htmlFor="va-full-name" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#1E293B', marginBottom: '0.4rem' }}>
                    Full Name <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    id="va-full-name"
                    type="text"
                    className={`va-input ${errors.fullName ? 'va-input-error' : ''}`}
                    placeholder="Enter your full name"
                    value={formData.fullName}
                    onChange={handleChange('fullName')}
                    required
                  />
                  {errors.fullName && (
                    <div style={{ color: '#dc2626', fontSize: '0.78rem', marginTop: '0.3rem' }}>{errors.fullName}</div>
                  )}
                </div>

                <div>
                  <label htmlFor="va-mobile" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#1E293B', marginBottom: '0.4rem' }}>
                    Mobile Number <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    id="va-mobile"
                    type="tel"
                    inputMode="numeric"
                    className={`va-input ${errors.mobile ? 'va-input-error' : ''}`}
                    placeholder="e.g. 9897282660"
                    value={formData.mobile}
                    onChange={handleChange('mobile')}
                    required
                  />
                  {errors.mobile && (
                    <div style={{ color: '#dc2626', fontSize: '0.78rem', marginTop: '0.3rem' }}>{errors.mobile}</div>
                  )}
                </div>

                <div>
                  <label htmlFor="va-email" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#1E293B', marginBottom: '0.4rem' }}>
                    Email Address <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    id="va-email"
                    type="email"
                    className={`va-input ${errors.email ? 'va-input-error' : ''}`}
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange('email')}
                    required
                  />
                  {errors.email && (
                    <div style={{ color: '#dc2626', fontSize: '0.78rem', marginTop: '0.3rem' }}>{errors.email}</div>
                  )}
                </div>

                <div>
                  <label htmlFor="va-city" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#1E293B', marginBottom: '0.4rem' }}>
                    City <span style={{ color: '#ef4444' }}>*</span>
                  </label>
                  <input
                    id="va-city"
                    type="text"
                    className={`va-input ${errors.city ? 'va-input-error' : ''}`}
                    placeholder="Enter your city"
                    value={formData.city}
                    onChange={handleChange('city')}
                    required
                  />
                  {errors.city && (
                    <div style={{ color: '#dc2626', fontSize: '0.78rem', marginTop: '0.3rem' }}>{errors.city}</div>
                  )}
                </div>
              </div>

              <div style={{ marginTop: '1rem' }}>
                <label htmlFor="va-message" style={{ display: 'block', fontSize: '0.84rem', fontWeight: 700, color: '#1E293B', marginBottom: '0.4rem' }}>
                  Message <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <textarea
                  id="va-message"
                  rows={4}
                  className={`va-textarea ${errors.message ? 'va-input-error' : ''}`}
                  placeholder="Tell us about your community network or enquiry..."
                  value={formData.message}
                  onChange={handleChange('message')}
                  required
                />
                {errors.message && (
                  <div style={{ color: '#dc2626', fontSize: '0.78rem', marginTop: '0.3rem' }}>{errors.message}</div>
                )}
              </div>

              <div style={{ marginTop: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                <button
                  type="submit"
                  disabled={submitting}
                  className="va-btn va-btn-orange"
                  style={{ width: '100%', padding: '0.95rem 1.5rem', opacity: submitting ? 0.75 : 1 }}
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} />
                      <span>Submitting Enquiry...</span>
                    </>
                  ) : (
                    <>
                      <Send size={17} />
                      <span>Submit Enquiry</span>
                    </>
                  )}
                </button>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', fontSize: '0.78rem', color: '#64748b', textAlign: 'center' }}>
                  <ShieldCheck size={15} color="#16A34A" />
                  <span>Your contact details are used solely to respond to your enquiry. No spam.</span>
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ContactSection;
