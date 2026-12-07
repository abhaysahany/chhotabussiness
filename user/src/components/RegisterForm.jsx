import React, { useState, useEffect } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  Building2,
  Mail,
  Lock,
  User,
  Users,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Briefcase,
  Star,
  AlertCircle,
  Loader2,
  HelpCircle,
  LogIn,
  UserPlus,
  KeyRound,
  FileText,
  X,
  Info,
} from 'lucide-react';
import { verifySponsor, sendOtp, verifyOtp, authenticateWithGoogle } from '../api/userService';
import { initiateGoogleCodePopup } from '../utils/googleOAuth';
import BrandLogo from './common/BrandLogo';
import { useBranding } from '../utils/branding';
import './auth.css';

function RegisterForm({ onRegisterSuccess, onSwitchToLogin, onSocialClick, onOpenLegalPage, onBackToHome, onGoogleSuccess }) {
  const { appName, logoUrl } = useBranding();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const location = useLocation();
  const { refCode: routeRefCode } = useParams();
  const [searchParams] = useSearchParams();

  // Helper to extract referral code from URL query params, route params, or persisted storage
  const getInitialSponsorId = () => {
    try {
      // 1. Route param /register/:refCode
      if (routeRefCode && routeRefCode.trim()) {
        const clean = routeRefCode.trim();
        sessionStorage.setItem('vyapar_referral_code', clean);
        localStorage.setItem('vyapar_referral_code', clean);
        return clean;
      }

      // 2. Query params ?ref= or ?sponsor= or ?code=
      const queryRef =
        searchParams?.get('ref') ||
        searchParams?.get('sponsor') ||
        searchParams?.get('sponsor_id') ||
        searchParams?.get('code') ||
        searchParams?.get('r');

      if (queryRef && queryRef.trim()) {
        const clean = queryRef.trim();
        sessionStorage.setItem('vyapar_referral_code', clean);
        localStorage.setItem('vyapar_referral_code', clean);
        return clean;
      }

      // 3. Fallback direct window.location.search parse
      if (typeof window !== 'undefined' && window.location?.search) {
        const raw = new URLSearchParams(window.location.search);
        const rawRef =
          raw.get('ref') ||
          raw.get('sponsor') ||
          raw.get('sponsor_id') ||
          raw.get('code') ||
          raw.get('r');
        if (rawRef && rawRef.trim()) {
          const clean = rawRef.trim();
          sessionStorage.setItem('vyapar_referral_code', clean);
          localStorage.setItem('vyapar_referral_code', clean);
          return clean;
        }
      }

      // 4. Stored referral code from earlier landing
      const savedRef =
        sessionStorage.getItem('vyapar_referral_code') ||
        localStorage.getItem('vyapar_referral_code');

      if (savedRef && savedRef.trim()) {
        return savedRef.trim();
      }
    } catch (e) {
      console.warn('Error reading referral code:', e);
    }
    return '';
  };

  const [sponsorId, setSponsorId] = useState(getInitialSponsorId);

  // Synchronize sponsorId immediately if the URL query parameter (?ref=...) or route parameter changes
  useEffect(() => {
    const rawParams = new URLSearchParams(location.search || window.location.search);
    const activeRef =
      routeRefCode ||
      searchParams.get('ref') ||
      searchParams.get('sponsor') ||
      searchParams.get('sponsor_id') ||
      searchParams.get('code') ||
      searchParams.get('r') ||
      rawParams.get('ref') ||
      rawParams.get('sponsor') ||
      rawParams.get('sponsor_id') ||
      rawParams.get('code') ||
      rawParams.get('r');

    if (activeRef && activeRef.trim()) {
      const clean = activeRef.trim();
      setSponsorId(clean);
      clearFieldError('sponsor_id');
      try {
        sessionStorage.setItem('vyapar_referral_code', clean);
        localStorage.setItem('vyapar_referral_code', clean);
      } catch {
        // ignore
      }
    }
  }, [location.search, routeRefCode, searchParams]);

  // Real-time Auto-Verification Sponsor State
  const [sponsorStatus, setSponsorStatus] = useState(null); // { verified: boolean, name: string, user_code: string } | null
  const [verifyingSponsor, setVerifyingSponsor] = useState(false);
  const [sponsorError, setSponsorError] = useState('');

  // Terms and Privacy Policy State
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [showLegalModal, setShowLegalModal] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState('terms'); // 'terms' | 'privacy'

  // Form Field Validation Errors (Backend HTTP 422 & Frontend Pre-validation)
  const [fieldErrors, setFieldErrors] = useState({});

  // OTP State
  const [otpStep, setOtpStep] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [successMessage, setSuccessMessage] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);

  // Resend OTP countdown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  // Helper to clear a field's validation error on user input
  const clearFieldError = (field) => {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const updated = { ...prev };
      delete updated[field];
      return updated;
    });
  };

  // Auto-verify Sponsor ID in real-time as user types (Debounced 400ms)
  useEffect(() => {
    const trimmedId = sponsorId.trim();
    if (!trimmedId) {
      setSponsorStatus(null);
      setSponsorError('');
      return;
    }

    setVerifyingSponsor(true);
    setSponsorError('');

    const timer = setTimeout(async () => {
      try {
        const res = await verifySponsor(trimmedId);
        if (res.verified) {
          setSponsorStatus(res.sponsor);
          setSponsorError('');
          clearFieldError('sponsor_id');
        }
      } catch (err) {
        console.error('Real-time sponsor verify error:', err);
        setSponsorStatus(null);
        const status = err.response?.status;
        const rawMsg = err.response?.data?.message || '';

        if (status === 503 || /SQLSTATE|Access denied|PDOException/i.test(rawMsg)) {
          setSponsorError('Service temporarily unavailable. Please try again shortly.');
        } else if (rawMsg) {
          setSponsorError(rawMsg);
        } else {
          setSponsorError('Invalid Sponsor ID. Sponsor does not exist.');
        }
      } finally {
        setVerifyingSponsor(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [sponsorId]);

  // Open Legal Modal on specific tab
  const handleOpenLegal = (tab) => {
    setLegalModalTab(tab);
    setShowLegalModal(true);
  };

  // Step 1: Send OTP to Email (Submits all registration fields for backend validation)
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setFieldErrors({});
    setShowLoginPrompt(false);
    setSponsorError('');

    const currentSponsorId = (sponsorStatus?.user_code || sponsorId || '').trim();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    const localErrors = {};
    if (!currentSponsorId) {
      localErrors.sponsor_id = ['Sponsor ID is required.'];
    } else if (!sponsorStatus) {
      localErrors.sponsor_id = ['Please enter a valid, database-verified Sponsor ID.'];
    }

    if (!trimmedName) {
      localErrors.name = ['Full Name / Business Name is required.'];
    } else if (trimmedName.length < 2) {
      localErrors.name = ['Full Name must be at least 2 characters long.'];
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail) {
      localErrors.email = ['Email address is required.'];
    } else if (!emailRegex.test(trimmedEmail)) {
      localErrors.email = ['Please enter a valid email address format.'];
    }

    if (!password || password.length < 6) {
      localErrors.password = ['Password must be at least 6 characters.'];
    }

    if (!termsAccepted) {
      localErrors.terms_accepted = ['You must agree to the Terms and Conditions and Privacy Policy.'];
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setErrorMessage('Please fix the highlighted errors before continuing.');
      return;
    }

    setSendingOtp(true);
    try {
      const res = await sendOtp({
        name: trimmedName,
        email: trimmedEmail,
        password,
        sponsor_id: currentSponsorId,
        terms_accepted: termsAccepted,
      });

      if (res.status === 'success') {
        setOtpStep(true);
        setMaskedEmail(res.masked_email || trimmedEmail);
        setSuccessMessage(res.message || `Verification code sent to ${trimmedEmail}. Please check your inbox.`);
        setResendCooldown(res.cooldown || 60);
        setFieldErrors({});
        setErrorMessage('');
      }
    } catch (err) {
      console.error('Send OTP error:', err);
      const data = err.response?.data;
      if (data?.errors) {
        setFieldErrors(data.errors);
      }
      let msg = data?.message || err.message || 'Failed to send verification OTP to email.';
      if (err.response?.status === 503 || /SQLSTATE|Access denied|PDOException/i.test(msg)) {
        msg = 'Service temporarily unavailable. Please try again shortly.';
      }
      setErrorMessage(msg);
      if (data?.requires_login || msg.toLowerCase().includes('already registered') || msg.toLowerCase().includes('login')) {
        setShowLoginPrompt(true);
      }
    } finally {
      setSendingOtp(false);
    }
  };

  // Step 2 Handler: Resend OTP Code
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || sendingOtp || verifyingOtp) return;

    setSendingOtp(true);
    setErrorMessage('');
    setFieldErrors({});
    try {
      const res = await sendOtp({
        name: name.trim(),
        email: email.trim(),
        password,
        sponsor_id: (sponsorStatus?.user_code || sponsorId || '').trim(),
        terms_accepted: termsAccepted,
      });

      if (res.status === 'success') {
        setSuccessMessage(res.message || `A new verification code has been sent to ${maskedEmail || email.trim()}.`);
        setResendCooldown(res.cooldown || 60);
      }
    } catch (err) {
      console.error('Resend OTP error:', err);
      const data = err.response?.data;
      let msg = data?.message || err.message || 'Failed to resend verification OTP.';
      if (err.response?.status === 503 || /SQLSTATE|Access denied|PDOException/i.test(msg)) {
        msg = 'Service temporarily unavailable. Please try again shortly.';
      }
      setErrorMessage(msg);
      if (data?.cooldown_remaining) {
        setResendCooldown(data.cooldown_remaining);
      }
    } finally {
      setSendingOtp(false);
    }
  };

  // Step 2: Verify OTP and Complete Registration
  const handleCompleteRegistration = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setFieldErrors({});
    setShowLoginPrompt(false);

    if (!termsAccepted) {
      setErrorMessage('You must accept the Terms and Conditions and Privacy Policy to complete registration.');
      return;
    }

    const cleanOtp = (otpCode || '').trim();
    if (!cleanOtp || cleanOtp.length !== 6 || !/^\d{6}$/.test(cleanOtp)) {
      setFieldErrors({ otp: ['Please enter the full 6-digit numeric OTP code.'] });
      setErrorMessage('Please enter the full 6-digit numeric OTP code.');
      return;
    }

    setVerifyingOtp(true);
    try {
      await onRegisterSuccess({
        name: name.trim(),
        email: email.trim(),
        password,
        sponsor_id: sponsorStatus?.user_code || sponsorId.trim(),
        otp: cleanOtp,
        terms_accepted: true,
      });
    } catch (err) {
      console.error('Registration error:', err);
      const data = err.response?.data;
      if (data?.errors) {
        setFieldErrors(data.errors);
      }
      let msg = data?.message || err.message || 'Registration failed. Please verify the OTP and try again.';
      if (err.response?.status === 503 || /SQLSTATE|Access denied|PDOException/i.test(msg)) {
        msg = 'Service temporarily unavailable. Please try again shortly.';
      }
      setErrorMessage(msg);
      if (data?.requires_login || msg.toLowerCase().includes('already registered')) {
        setShowLoginPrompt(true);
      }
    } finally {
      setVerifyingOtp(false);
    }
  };

  // Google SSO Sign-up Flow
  const handleGoogleSignUp = () => {
    setErrorMessage('');
    setShowLoginPrompt(false);
    setSponsorError('');

    // 1. Validate Terms & Conditions acceptance
    if (!termsAccepted) {
      setErrorMessage('You must read and agree to the Terms and Conditions and Privacy Policy to proceed.');
      return;
    }


    setGoogleLoading(true);

    initiateGoogleCodePopup({
      onCodeSuccess: async (code) => {
        try {
          const res = await authenticateWithGoogle({
            code,
            mode: 'auto',
            terms_accepted: true,
          });

          if (onGoogleSuccess) {
            onGoogleSuccess(res);
          } else if (onRegisterSuccess) {
            onRegisterSuccess(res);
          }
        } catch (err) {
          console.error('Google registration error:', err);
          const data = err.response?.data;
          if (data?.requires_login || err.response?.status === 409) {
            setErrorMessage(data?.message || 'This email is already registered. Please log in instead.');
            setShowLoginPrompt(true);
          } else {
            setErrorMessage(data?.message || err.message || 'Google registration failed. Please try again.');
          }
        } finally {
          setGoogleLoading(false);
        }
      },
      onError: (errMsg) => {
        setGoogleLoading(false);
        if (errMsg && !errMsg.toLowerCase().includes('closed')) {
          setErrorMessage(errMsg);
        }
      },
    });
  };

  return (
    <div className="cb-auth-page">
      {/* 1. Top Navigation Bar */}
      <header className="cb-auth-topbar">
        {onBackToHome ? (
          <button
            type="button"
            onClick={onBackToHome}
            className="cb-auth-back-btn"
          >
            <ArrowLeft size={16} />
            <span>Back to Homepage</span>
          </button>
        ) : <div />}

        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <a
            href="#help"
            onClick={(e) => {
              e.preventDefault();
              handleOpenLegal('terms');
            }}
            className="cb-auth-help-link"
          >
            <HelpCircle size={15} />
            <span>Partner Help</span>
          </a>
        </div>
      </header>

      {/* 2. Main Auth Content */}
      <main className="cb-auth-main">
        <div className="cb-auth-container">
          
          {/* Left Column: Vyapar AdNET Value Showcase (Desktop) */}
          <div className="cb-auth-showcase">
            <div>
              {/* Top Pill Badge */}
              <div className="cb-showcase-badge">
                <Sparkles size={13} />
                <span>Your Business, Our Marketing!</span>
              </div>

              {/* Title */}
              <h2 className="cb-showcase-title">
                Grow Your <span className="text-orange">Network &amp; Business</span>
              </h2>

              <p className="cb-showcase-desc">
                Join {appName || 'Vyapar AdNET'} — a Business Growth and Marketing Platform focused on network marketing, digital marketing, and creating business opportunities.
              </p>

              {/* 3 Key Value Points */}
              <div className="cb-showcase-features">
                <div className="cb-showcase-feature-item">
                  <div className="cb-showcase-feature-icon">
                    <Briefcase size={18} />
                  </div>
                  <div className="cb-showcase-feature-text">
                    <h4>Digital &amp; Network Marketing</h4>
                    <p>Promote your services, products, and packages to expand business reach and generate opportunities.</p>
                  </div>
                </div>

                <div className="cb-showcase-feature-item">
                  <div className="cb-showcase-feature-icon">
                    <ShieldCheck size={18} />
                  </div>
                  <div className="cb-showcase-feature-text">
                    <h4>Entity Panel Coordination</h4>
                    <p>Contact the Entity Panel for service, package, or project requests coordinated smoothly with providers and freelancers.</p>
                  </div>
                </div>

                <div className="cb-showcase-feature-item">
                  <div className="cb-showcase-feature-icon">
                    <Users size={18} />
                  </div>
                  <div className="cb-showcase-feature-text">
                    <h4>Partner Program &amp; Profit Sharing</h4>
                    <p>Connect businesses with the platform and earn applicable business profit processed by Admin per terms.</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Testimonial / Trust Social Proof */}
            <div className="cb-showcase-testimonial">
              <div className="cb-testimonial-stars">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={14} fill="#FF7A00" color="#FF7A00" />
                ))}
              </div>
              <p className="cb-testimonial-quote">
                "Joining {appName || 'Vyapar AdNET'} helped us connect with business owners and promote our packages seamlessly through an organized network."
              </p>
              <div className="cb-testimonial-author">
                <div className="cb-author-avatar">A</div>
                <div className="cb-author-info">
                  <span className="cb-author-name">Anand Kulkarni</span>
                  <span className="cb-author-role">Verified Partner Program Member</span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Registration Form Panel */}
          <div className="cb-auth-form-panel">
            
            {/* Brand Logo Header (Logo-Only Presentation, Horizontally Centered) */}
            <div className="cb-auth-brand-header" style={{ marginBottom: '1.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
              <BrandLogo size={54} mobileSize={44} maxWidth={220} onClick={onBackToHome} style={{ cursor: onBackToHome ? 'pointer' : 'default' }} />
            </div>

            {/* Switch Tabs (Login vs Register) */}
            <div className="cb-auth-tabs">
              <button
                type="button"
                className="cb-auth-tab"
                onClick={onSwitchToLogin}
              >
                <LogIn size={15} />
                <span>Partner Sign In</span>
              </button>
              <button
                type="button"
                className="cb-auth-tab active"
              >
                <UserPlus size={15} />
                <span>Register Partner</span>
              </button>
            </div>

            {/* Form Headline */}
            <div className="cb-form-header">
              <h1 className="cb-form-title">
                {otpStep ? 'Verify Email Address' : 'Create Partner Account'}
              </h1>
              <p className="cb-form-subtitle">
                {otpStep
                  ? `Enter the 6-digit verification code sent to ${maskedEmail || email}`
                  : 'Enter your details and verified Sponsor ID to activate your partner portal.'}
              </p>
            </div>

            {/* Error Alert */}
            {errorMessage && (
              <div className="cb-alert-error">
                <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', width: '100%' }}>
                  <span>{errorMessage}</span>
                  {showLoginPrompt && (
                    <button
                      type="button"
                      className="highlight-link"
                      style={{ textAlign: 'left', fontWeight: '700', padding: 0, background: 'none', border: 'none', cursor: 'pointer', color: 'var(--cb-primary, #0F4C81)' }}
                      onClick={onSwitchToLogin}
                    >
                      Go to Login →
                    </button>
                  )}
                </div>
              </div>
            )}

            {!otpStep ? (
              /* STEP 1: REGISTRATION DETAILS & SPONSOR VERIFICATION */
              <form onSubmit={handleSendOtp} noValidate>
                
                {/* SPONSOR ID FIELD WITH LIVE REAL-TIME VERIFICATION */}
                <div className="cb-form-group">
                  <div className="cb-input-label">
                    <span>Sponsor ID</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      {verifyingSponsor && (
                        <span style={{ fontSize: '0.74rem', color: '#0F4C81', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Loader2 size={12} className="spin" style={{ animation: 'spin 1s linear infinite' }} />
                          Checking...
                        </span>
                      )}
                      <span className="required-dot">*</span>
                    </div>
                  </div>

                  <div className="cb-input-wrapper">
                    <span className="cb-input-icon">
                      <Users size={18} />
                    </span>
                    <input
                      type="text"
                      className={`cb-input-field ${fieldErrors.sponsor_id ? 'has-error' : ''}`}
                      value={sponsorId}
                      onChange={(e) => {
                        setSponsorId(e.target.value);
                        clearFieldError('sponsor_id');
                      }}
                      placeholder="e.g. VAN100201 (Mandatory)"
                      required
                    />
                  </div>

                  {/* Real-time Verified Sponsor Confirmation */}
                  {sponsorStatus && (
                    <div className="cb-sponsor-badge-success">
                      <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
                      <div style={{ wordBreak: 'break-word', lineHeight: 1.35 }}>
                        <span>Verified Sponsor: </span>
                        <strong>{sponsorStatus.name}</strong>
                        <span style={{ opacity: 0.85, marginLeft: '0.25rem' }}>({sponsorStatus.user_code})</span>
                      </div>
                    </div>
                  )}

                  {/* Real-time Sponsor Error */}
                  {sponsorError && !verifyingSponsor && (
                    <div className="cb-sponsor-badge-error">
                      <AlertCircle size={15} style={{ flexShrink: 0 }} />
                      <span style={{ wordBreak: 'break-word', lineHeight: 1.35 }}>{sponsorError}</span>
                    </div>
                  )}

                  {/* Field Error */}
                  {fieldErrors.sponsor_id && (
                    <div className="cb-field-error">
                      <AlertCircle size={14} style={{ flexShrink: 0 }} />
                      <span>{Array.isArray(fieldErrors.sponsor_id) ? fieldErrors.sponsor_id[0] : fieldErrors.sponsor_id}</span>
                    </div>
                  )}
                </div>

                {/* FULL NAME FIELD */}
                <div className="cb-form-group">
                  <label className="cb-input-label">
                    <span>Full Name / Business Name</span>
                    <span className="required-dot">*</span>
                  </label>
                  <div className="cb-input-wrapper">
                    <span className="cb-input-icon">
                      <User size={18} />
                    </span>
                    <input
                      type="text"
                      className={`cb-input-field ${fieldErrors.name ? 'has-error' : ''}`}
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        clearFieldError('name');
                      }}
                      placeholder="e.g. Rajesh Sharma / Apex Enterprises"
                      autoComplete="name"
                      required
                    />
                  </div>
                  {fieldErrors.name && (
                    <div className="cb-field-error">
                      <AlertCircle size={14} style={{ flexShrink: 0 }} />
                      <span>{Array.isArray(fieldErrors.name) ? fieldErrors.name[0] : fieldErrors.name}</span>
                    </div>
                  )}
                </div>

                {/* EMAIL ADDRESS FIELD */}
                <div className="cb-form-group">
                  <label className="cb-input-label">
                    <span>Email Address</span>
                    <span className="required-dot">*</span>
                  </label>
                  <div className="cb-input-wrapper">
                    <span className="cb-input-icon">
                      <Mail size={18} />
                    </span>
                    <input
                      type="email"
                      className={`cb-input-field ${fieldErrors.email ? 'has-error' : ''}`}
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearFieldError('email');
                        setShowLoginPrompt(false);
                      }}
                      placeholder="partner@vyaparadnet.com"
                      autoComplete="email"
                      required
                    />
                  </div>
                  {fieldErrors.email && (
                    <div className="cb-field-error">
                      <AlertCircle size={14} style={{ flexShrink: 0 }} />
                      <span>{Array.isArray(fieldErrors.email) ? fieldErrors.email[0] : fieldErrors.email}</span>
                    </div>
                  )}
                </div>

                {/* PASSWORD FIELD */}
                <div className="cb-form-group">
                  <div className="cb-input-label">
                    <span>Password</span>
                    <span className="required-dot">*</span>
                  </div>
                  <div className="cb-input-wrapper">
                    <span className="cb-input-icon">
                      <Lock size={18} />
                    </span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className={`cb-input-field has-password-toggle ${fieldErrors.password ? 'has-error' : ''}`}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        clearFieldError('password');
                      }}
                      placeholder="Create secure password"
                      minLength={6}
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      className="cb-password-toggle"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  <div className="cb-password-helper">
                    Minimum 6 characters
                  </div>
                  {fieldErrors.password && (
                    <div className="cb-field-error">
                      <AlertCircle size={14} style={{ flexShrink: 0 }} />
                      <span>{Array.isArray(fieldErrors.password) ? fieldErrors.password[0] : fieldErrors.password}</span>
                    </div>
                  )}
                </div>

                {/* MANDATORY TERMS & PRIVACY CHECKBOX */}
                <div style={{ margin: '1rem 0 1.25rem 0' }}>
                  <label className="cb-checkbox-label" style={{ alignItems: 'flex-start', fontSize: '0.84rem', lineHeight: 1.45 }}>
                    <input
                      type="checkbox"
                      checked={termsAccepted}
                      onChange={(e) => {
                        setTermsAccepted(e.target.checked);
                        clearFieldError('terms_accepted');
                      }}
                      style={{ marginTop: '0.15rem', flexShrink: 0 }}
                      required
                    />
                    <span>
                      I agree to the{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          handleOpenLegal('terms');
                        }}
                        className="cb-link-btn"
                        style={{ color: 'var(--cb-primary, #0F4C81)' }}
                      >
                        Terms and Conditions
                      </button>{' '}
                      and{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          handleOpenLegal('privacy');
                        }}
                        className="cb-link-btn"
                        style={{ color: 'var(--cb-primary, #0F4C81)' }}
                      >
                        Privacy Policy
                      </button>
                      . <span className="required-dot">*</span>
                    </span>
                  </label>
                  {fieldErrors.terms_accepted && (
                    <div className="cb-field-error" style={{ marginTop: '0.4rem' }}>
                      <AlertCircle size={14} style={{ flexShrink: 0 }} />
                      <span>{Array.isArray(fieldErrors.terms_accepted) ? fieldErrors.terms_accepted[0] : fieldErrors.terms_accepted}</span>
                    </div>
                  )}
                </div>

                {/* SUBMIT BUTTON */}
                <button
                  type="submit"
                  className="cb-submit-btn"
                  disabled={sendingOtp || verifyingSponsor}
                >
                  {sendingOtp ? (
                    <>
                      <Loader2 size={18} className="spin" style={{ animation: 'spin 1s linear infinite' }} />
                      <span>Sending Verification OTP...</span>
                    </>
                  ) : (
                    <>
                      <span>Send Verification OTP</span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>
            ) : (
              /* STEP 2: EMAIL OTP VERIFICATION & REGISTRATION */
              <form onSubmit={handleCompleteRegistration} noValidate>
                {successMessage && (
                  <div className="cb-alert-info" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1.25rem', background: '#F0F9FF', border: '1px solid #BAE6FD', color: '#0369A1', borderRadius: '8px', padding: '0.75rem 1rem', fontSize: '0.85rem' }}>
                    <Mail size={18} style={{ flexShrink: 0 }} />
                    <span>{successMessage}</span>
                  </div>
                )}

                <div className="cb-form-group">
                  <label className="cb-input-label">
                    <span>Enter 6-Digit Email Verification Code</span>
                    <span className="required-dot">*</span>
                  </label>
                  <div className="cb-input-wrapper">
                    <span className="cb-input-icon">
                      <KeyRound size={18} />
                    </span>
                    <input
                      type="text"
                      className={`cb-input-field ${fieldErrors.otp ? 'has-error' : ''}`}
                      style={{ textAlign: 'center', letterSpacing: '0.4em', fontSize: 'var(--van-fs-stat)', fontWeight: 800 }}
                      value={otpCode}
                      onChange={(e) => {
                        setOtpCode(e.target.value.trim());
                        clearFieldError('otp');
                      }}
                      placeholder="••••••"
                      maxLength={6}
                      autoFocus
                      required
                    />
                  </div>
                  {fieldErrors.otp && (
                    <div className="cb-field-error" style={{ justifyContent: 'center' }}>
                      <AlertCircle size={14} style={{ flexShrink: 0 }} />
                      <span>{Array.isArray(fieldErrors.otp) ? fieldErrors.otp[0] : fieldErrors.otp}</span>
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem', marginBottom: '1.25rem', fontSize: '0.84rem' }}>
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', padding: 0, color: '#64748B', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontWeight: 500 }}
                    onClick={() => {
                      setOtpStep(false);
                      setFieldErrors({});
                      setErrorMessage('');
                    }}
                    disabled={verifyingOtp}
                  >
                    <ArrowLeft size={14} /> Back to details
                  </button>

                  <button
                    type="button"
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      color: resendCooldown > 0 ? '#94A3B8' : 'var(--cb-primary, #0F4C81)',
                      fontWeight: 600,
                      cursor: resendCooldown > 0 || sendingOtp ? 'not-allowed' : 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                    }}
                    onClick={handleResendOtp}
                    disabled={resendCooldown > 0 || sendingOtp || verifyingOtp}
                  >
                    {sendingOtp ? (
                      <>
                        <Loader2 size={13} className="spin" style={{ animation: 'spin 1s linear infinite' }} />
                        <span>Sending code...</span>
                      </>
                    ) : resendCooldown > 0 ? (
                      <span>Resend code in {resendCooldown}s</span>
                    ) : (
                      <span>Resend Code</span>
                    )}
                  </button>
                </div>

                <button
                  type="submit"
                  className="cb-submit-btn"
                  disabled={verifyingOtp}
                >
                  {verifyingOtp ? (
                    <>
                      <Loader2 size={18} className="spin" style={{ animation: 'spin 1s linear infinite' }} />
                      <span>Verifying & Completing Registration...</span>
                    </>
                  ) : (
                    <>
                      <span>Complete Registration</span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>

                <p style={{ textAlign: 'center', fontSize: '0.78rem', color: '#64748B', marginTop: '1rem', lineHeight: 1.4 }}>
                  Did not receive the code? Please check your <strong>Spam / Junk</strong> folder or wait for the cooldown to resend.
                </p>
              </form>
            )}

            {/* Social Divider */}
            <div className="cb-auth-divider">
              <span>Or sign up with</span>
            </div>

            {/* Google SSO Button */}
            <button
              type="button"
              className="cb-google-sso-btn"
              onClick={handleGoogleSignUp}
              disabled={sendingOtp || verifyingOtp || googleLoading}
            >
              {googleLoading ? (
                <>
                  <Loader2 size={18} className="spin" style={{ animation: 'spin 1s linear infinite' }} />
                  <span>Connecting to Google...</span>
                </>
              ) : (
                <>
                  <svg width="18" height="18" viewBox="0 0 24 24">
                    <path fill="#ea4335" d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.9C6.2 7.2 8.9 5 12 5z"/>
                    <path fill="#4285f4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"/>
                    <path fill="#fbbc05" d="M5.3 14.7c-.2-.7-.4-1.4-.4-2.2s.2-1.5.4-2.2L1.6 7.4C.6 9.4 0 11.6 0 14s.6 4.6 1.6 6.6l3.7-2.9c0-.6.1-1.3.1-2.4z"/>
                    <path fill="#34a853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.2-6.7-5.3L1.6 16c1.9 3.8 5.8 7 10.4 7z"/>
                  </svg>
                  <span>Sign up with Google</span>
                </>
              )}
            </button>

            {/* Footer Prompt */}
            <div className="cb-auth-footer-text">
              <span>Already registered as a partner?</span>
              <button
                type="button"
                className="highlight-link"
                onClick={onSwitchToLogin}
              >
                Sign In to Portal →
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* 3. Bottom Legal Footer */}
      <footer className="cb-auth-bottom-footer">
        <span>© {new Date().getFullYear()} {appName}. All rights reserved.</span>
        <div style={{ display: 'flex', gap: '1.25rem' }}>
          <a
            href="#terms"
            onClick={(e) => {
              e.preventDefault();
              handleOpenLegal('terms');
            }}
          >
            Terms of Service
          </a>
          <a
            href="#privacy"
            onClick={(e) => {
              e.preventDefault();
              handleOpenLegal('privacy');
            }}
          >
            Privacy Policy
          </a>
        </div>
      </footer>

      {/* DUAL LEGAL VIEWER MODAL (MATCHING SAAS LIGHT DESIGN) */}
      {showLegalModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(5px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '20px',
              width: '100%',
              maxWidth: '680px',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(15, 76, 129, 0.25)',
              border: '1px solid #E2E8F0',
              overflow: 'hidden',
              animation: 'cbFadeIn 0.25s ease-out',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '1.25rem 1.75rem',
                background: 'linear-gradient(135deg, #0F4C81 0%, #0a355c 100%)',
                color: '#ffffff',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    background: 'rgba(255,255,255,0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#ffffff',
                  }}
                >
                  <FileText size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 'var(--van-fs-h2)', fontWeight: 800, fontFamily: 'Poppins, sans-serif' }}>
                    {legalModalTab === 'terms' ? 'Terms and Conditions' : 'Privacy Policy'}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: '#cbd5e1' }}>
                    {appName} Legal &amp; Partner Operating Standards
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowLegalModal(false)}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: 'none',
                  color: '#ffffff',
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background 0.2s ease',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Tabs */}
            <div
              style={{
                display: 'flex',
                background: '#F8FAFC',
                borderBottom: '1px solid #E2E8F0',
                padding: '0.5rem 1.75rem',
                gap: '0.75rem',
              }}
            >
              <button
                type="button"
                onClick={() => setLegalModalTab('terms')}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: legalModalTab === 'terms' ? '#ffffff' : 'transparent',
                  color: legalModalTab === 'terms' ? '#0F4C81' : '#64748B',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  boxShadow: legalModalTab === 'terms' ? '0 2px 4px rgba(15, 76, 129, 0.08)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <FileText size={15} />
                <span>Terms & Conditions</span>
              </button>
              <button
                type="button"
                onClick={() => setLegalModalTab('privacy')}
                style={{
                  padding: '0.5rem 1rem',
                  borderRadius: '8px',
                  border: 'none',
                  background: legalModalTab === 'privacy' ? '#ffffff' : 'transparent',
                  color: legalModalTab === 'privacy' ? '#0F4C81' : '#64748B',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: 'pointer',
                  boxShadow: legalModalTab === 'privacy' ? '0 2px 4px rgba(15, 76, 129, 0.08)' : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <ShieldCheck size={15} />
                <span>Privacy Policy</span>
              </button>
            </div>

            {/* Modal Content Body */}
            <div
              style={{
                padding: '1.75rem',
                overflowY: 'auto',
                flex: 1,
                fontSize: '0.88rem',
                color: '#334155',
                lineHeight: '1.65',
              }}
            >
              {legalModalTab === 'terms' ? (
                <>
                  <div
                    style={{
                      background: 'var(--cb-success-light, #DCFCE7)',
                      border: '1px solid #86EFAC',
                      padding: '0.85rem 1.15rem',
                      borderRadius: '10px',
                      color: '#166534',
                      marginBottom: '1.5rem',
                      fontSize: '0.82rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    <CheckCircle2 size={18} style={{ flexShrink: 0 }} />
                    <span>
                      <strong>Mandatory Acceptance:</strong> You must agree to these terms before registering as a partner user.
                    </span>
                  </div>

                  <h4 style={{ color: '#0F172A', fontWeight: 800, margin: '0 0 0.4rem 0', fontFamily: 'Poppins, sans-serif' }}>
                    1. Acceptance &amp; Member Eligibility
                  </h4>
                  <p style={{ margin: '0 0 1.25rem 0' }}>
                    By creating an account, you represent that you are at least 18 years old and entering with a valid, database-verified Sponsor ID. Accounts found with fraudulent or duplicate identities will be immediately deactivated.
                  </p>

                  <h4 style={{ color: '#0F172A', fontWeight: 800, margin: '0 0 0.4rem 0', fontFamily: 'Poppins, sans-serif' }}>
                    2. Business Network &amp; Profit Allocation
                  </h4>
                  <p style={{ margin: '0 0 1.25rem 0' }}>
                    Business profit allocations and network rewards are calculated transparently only when coordinated business generates profit, in accordance with platform business terms. No profits are guaranteed.
                  </p>

                  <h4 style={{ color: '#0F172A', fontWeight: 800, margin: '0 0 0.4rem 0', fontFamily: 'Poppins, sans-serif' }}>
                    3. Admin Payouts &amp; Mandatory KYC Compliance
                  </h4>
                  <p style={{ margin: '0 0 1.25rem 0' }}>
                    When business generates profit, applicable profit is calculated and payment is processed by the Admin under statutory Tax Deducted at Source (TDS) regulations. Users must complete full KYC (PAN Card and verified Bank Account) to submit payout requests.
                  </p>

                  <h4 style={{ color: '#0F172A', fontWeight: 800, margin: '0 0 0.4rem 0', fontFamily: 'Poppins, sans-serif' }}>
                    4. Entity Coordination &amp; Service Packages
                  </h4>
                  <p style={{ margin: '0' }}>
                    Service, business package, and project requests contacted via the Entity Panel are coordinated through relevant independent service providers and freelancers under applicable package terms.
                  </p>
                </>
              ) : (
                <>
                  <div
                    style={{
                      background: 'var(--cb-primary-light, #E8F1F8)',
                      border: '1px solid #BFDBFE',
                      padding: '0.85rem 1.15rem',
                      borderRadius: '10px',
                      color: '#1E40AF',
                      marginBottom: '1.5rem',
                      fontSize: '0.82rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    <ShieldCheck size={18} style={{ flexShrink: 0 }} />
                    <span>
                      <strong>Enterprise Privacy Standards:</strong> We protect your identity, KYC documents, and financial records with 256-bit encryption.
                    </span>
                  </div>

                  <h4 style={{ color: '#0F172A', fontWeight: 800, margin: '0 0 0.4rem 0', fontFamily: 'Poppins, sans-serif' }}>
                    1. Information We Collect
                  </h4>
                  <p style={{ margin: '0 0 1.25rem 0' }}>
                    We collect your name, verified email, phone number, PAN Card, and Bank details for required statutory TDS tax compliance and Admin-processed business profit transfers.
                  </p>

                  <h4 style={{ color: '#0F172A', fontWeight: 800, margin: '0 0 0.4rem 0', fontFamily: 'Poppins, sans-serif' }}>
                    2. How We Use Data
                  </h4>
                  <p style={{ margin: '0 0 1.25rem 0' }}>
                    Your data is used strictly for account management, business network reward calculation, Entity Panel coordination, and fraud prevention. We never sell your personal information.
                  </p>

                  <h4 style={{ color: '#0F172A', fontWeight: 800, margin: '0 0 0.4rem 0', fontFamily: 'Poppins, sans-serif' }}>
                    3. Social Sign In (Google OAuth)
                  </h4>
                  <p style={{ margin: '0 0 1.25rem 0' }}>
                    When signing in with Google, we only access your basic public profile and authorized email. We never access private files or post to external feeds.
                  </p>

                  <h4 style={{ color: '#0F172A', fontWeight: 800, margin: '0 0 0.4rem 0', fontFamily: 'Poppins, sans-serif' }}>
                    4. User Rights &amp; Data Protection
                  </h4>
                  <p style={{ margin: '0' }}>
                    You have the right to review, update, or request deletion of your account data. Inquiries can be directed to our compliance team at <strong>support@vyaparadnet.com</strong>.
                  </p>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div
              style={{
                padding: '1.25rem 1.75rem',
                background: '#F8FAFC',
                borderTop: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
                Compliance Version 2.4 • Updated 2026
              </span>
              <button
                type="button"
                onClick={() => {
                  setTermsAccepted(true);
                  setShowLegalModal(false);
                }}
                style={{
                  background: 'var(--cb-success, #16A34A)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '0.65rem 1.4rem',
                  borderRadius: '10px',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  boxShadow: '0 4px 12px rgba(22, 163, 74, 0.25)',
                }}
              >
                <CheckCircle2 size={16} />
                <span>I Agree & Accept Both</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default RegisterForm;
