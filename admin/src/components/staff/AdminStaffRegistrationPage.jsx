import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  UserPlus,
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Users,
  ArrowRight,
  Sparkles,
  KeyRound,
} from 'lucide-react';
import { getRootSponsorInfo, registerStaffMember } from '../../api/adminStaffService';

function AdminStaffRegistrationPage() {
  const navigate = useNavigate();

  const [rootSponsor, setRootSponsor] = useState({
    user_code: 'VAN100001',
    name: 'Root Sponsor',
  });
  const [loadingRoot, setLoadingRoot] = useState(true);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [focusedField, setFocusedField] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdStaff, setCreatedStaff] = useState(null);

  useEffect(() => {
    let active = true;
    getRootSponsorInfo()
      .then((res) => {
        if (active && res?.root_sponsor) {
          setRootSponsor(res.root_sponsor);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingRoot(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleResetForm = () => {
    setName('');
    setEmail('');
    setPhone('');
    setPassword('');
    setConfirmPassword('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    if (!cleanName) {
      setError('Full Name is required.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await registerStaffMember({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone || null,
        password,
      });

      setCreatedStaff(res?.staff || null);
      handleResetForm();
    } catch (err) {
      const apiMsg =
        err?.response?.data?.message ||
        (err?.response?.data?.errors
          ? Object.values(err.response.data.errors).flat()[0]
          : null) ||
        'Staff registration failed. Please try again.';
      setError(apiMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const inputStyle = (fieldName, hasRightIcon = false) => ({
    width: '100%',
    padding: hasRightIcon ? '0.72rem 2.6rem 0.72rem 2.55rem' : '0.72rem 0.95rem 0.72rem 2.55rem',
    borderRadius: '10px',
    border: `1.5px solid ${focusedField === fieldName ? '#4f46e5' : '#cbd5e1'}`,
    background: focusedField === fieldName ? '#ffffff' : '#f8fafc',
    fontSize: '0.9rem',
    fontWeight: 500,
    color: '#0f172a',
    outline: 'none',
    boxSizing: 'border-box',
    boxShadow: focusedField === fieldName ? '0 0 0 3px rgba(79, 70, 229, 0.12)' : 'none',
    transition: 'all 0.18s ease',
  });

  const labelStyle = {
    display: 'block',
    fontSize: '0.82rem',
    fontWeight: 700,
    color: '#334155',
    marginBottom: '0.45rem',
  };

  const passwordsMatch = password.length >= 6 && confirmPassword.length > 0 && password === confirmPassword;

  return (
    <div className="admin-page-container pro-users-container" style={{ backgroundColor: '#f8fafc', minHeight: '100vh' }}>
      {/* Hero Banner Header (Matching AdminUserDetailsPage) */}
      <div
        className="pro-users-banner"
        style={{
          background: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 50%, #4338ca 100%)',
          marginBottom: '1.5rem',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.25rem' }}>
          <div style={{ flex: '1 1 320px', minWidth: 0 }}>
            <span
              style={{
                background: 'rgba(255,255,255,0.15)',
                padding: '0.28rem 0.8rem',
                borderRadius: '20px',
                fontSize: '0.74rem',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: '#c7d2fe',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                marginBottom: '0.75rem',
              }}
            >
              <Sparkles size={13} />
              <span>Staff Onboarding • Root Hierarchy</span>
            </span>
            <h1 style={{ fontWeight: '800', margin: '0 0 0.45rem 0', color: '#fff' }}>
              Staff Registration
            </h1>
            <p style={{ color: '#e0e7ff', margin: 0, maxWidth: '620px', fontSize: '0.92rem' }}>
              Create a new staff account directly under the platform Root ID. A unique Member ID is generated automatically in the users directory.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap', flexShrink: 0 }}>
            <div
              style={{
                background: 'rgba(255,255,255,0.1)',
                backdropFilter: 'blur(10px)',
                padding: '0.75rem 1.2rem',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.18)',
              }}
            >
              <div style={{ fontSize: '0.72rem', color: '#c7d2fe', fontWeight: '600', textTransform: 'uppercase' }}>
                Locked Root Sponsor
              </div>
              <div style={{ fontSize: '1.05rem', fontWeight: '800', color: '#ffffff', marginTop: '0.15rem', fontFamily: 'monospace' }}>
                {loadingRoot ? 'Loading...' : rootSponsor.user_code}
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/staff/details')}
              style={{
                padding: '0.78rem 1.25rem',
                borderRadius: '12px',
                border: '1px solid rgba(255,255,255,0.28)',
                background: 'rgba(255,255,255,0.14)',
                color: '#ffffff',
                fontWeight: 700,
                fontSize: '0.86rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                backdropFilter: 'blur(10px)',
              }}
            >
              <Users size={16} />
              <span>Staff Details</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Success Banner */}
      {createdStaff && (
        <div
          style={{
            background: '#ecfdf5',
            border: '1px solid #6ee7b7',
            borderRadius: '14px',
            padding: '1.25rem 1.5rem',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
            boxShadow: '0 4px 14px rgba(16, 185, 129, 0.12)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.85rem' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: '#10b981',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <CheckCircle2 size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 800, color: '#065f46', fontSize: '1rem' }}>
                Staff Account Registered Successfully!
              </div>
              <div style={{ fontSize: '0.86rem', color: '#047857', marginTop: '0.3rem', display: 'flex', flexWrap: 'wrap', gap: '0.65rem' }}>
                <span>
                  <strong>Staff ID:</strong> <code style={{ background: '#d1fae5', padding: '0.1rem 0.45rem', borderRadius: '4px', fontWeight: 800 }}>{createdStaff.user_code}</code>
                </span>
                <span>•</span>
                <span><strong>Name:</strong> {createdStaff.name}</span>
                <span>•</span>
                <span><strong>Email:</strong> {createdStaff.email}</span>
                <span>•</span>
                <span><strong>Sponsor:</strong> <code>{createdStaff.sponsor_id}</code></span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/staff/details')}
            style={{
              padding: '0.58rem 1.15rem',
              borderRadius: '10px',
              border: 'none',
              background: '#059669',
              color: '#ffffff',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
            }}
          >
            <span>Open Staff Details</span>
            <ArrowRight size={14} />
          </button>
        </div>
      )}

      {/* Main Content Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
          gap: '1.5rem',
          alignItems: 'start',
        }}
      >
        {/* Left: Registration Form Card */}
        <form
          onSubmit={handleSubmit}
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(15, 23, 42, 0.05)',
            gridColumn: 'span 1',
          }}
        >
          {/* Form Header */}
          <div
            style={{
              padding: '1.25rem 1.75rem',
              borderBottom: '1px solid #e2e8f0',
              background: 'linear-gradient(180deg, #fafbfc 0%, #ffffff 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '10px',
                  background: '#eef2ff',
                  color: '#4f46e5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <UserPlus size={19} />
              </div>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                  Staff Account Details
                </h3>
                <p style={{ margin: '0.15rem 0 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                  Fill in the details below to generate a new staff login.
                </p>
              </div>
            </div>
          </div>

          <div style={{ padding: '1.75rem' }}>
            {error && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '10px',
                  padding: '0.85rem 1rem',
                  marginBottom: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.6rem',
                  color: '#b91c1c',
                  fontWeight: 600,
                  fontSize: '0.86rem',
                }}
              >
                <AlertCircle size={17} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                gap: '1.15rem',
              }}
            >
              {/* Locked Sponsor ID (First field, above Full Name) */}
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Sponsor ID (Fixed Root ID)</label>
                <div style={{ position: 'relative' }}>
                  <ShieldCheck size={16} color="#4f46e5" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    value={loadingRoot ? 'Loading...' : `${rootSponsor.user_code} (${rootSponsor.name})`}
                    disabled
                    readOnly
                    style={{
                      width: '100%',
                      padding: '0.72rem 0.95rem 0.72rem 2.55rem',
                      borderRadius: '10px',
                      border: '1.5px solid #e2e8f0',
                      background: '#eef2ff',
                      color: '#312e81',
                      fontWeight: 700,
                      fontSize: '0.88rem',
                      boxSizing: 'border-box',
                      cursor: 'not-allowed',
                    }}
                  />
                </div>
              </div>

              {/* Full Name */}
              <div>
                <label style={labelStyle}>
                  Full Name <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={16} color="#64748b" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onFocus={() => setFocusedField('name')}
                    onBlur={() => setFocusedField('')}
                    placeholder="Enter staff full name"
                    required
                    style={inputStyle('name')}
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label style={labelStyle}>
                  Email Address <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} color="#64748b" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField('')}
                    placeholder="staff@example.com"
                    required
                    style={inputStyle('email')}
                  />
                </div>
              </div>

              {/* Phone */}
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Phone Number</label>
                <div style={{ position: 'relative' }}>
                  <Phone size={16} color="#64748b" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    onFocus={() => setFocusedField('phone')}
                    onBlur={() => setFocusedField('')}
                    placeholder="Optional mobile number"
                    style={inputStyle('phone')}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label style={labelStyle}>
                  Password <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} color="#64748b" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField('')}
                    placeholder="Minimum 6 characters"
                    required
                    minLength={6}
                    style={inputStyle('password', true)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#64748b',
                      cursor: 'pointer',
                      padding: '4px',
                    }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {/* Confirm Password */}
              <div>
                <label style={labelStyle}>
                  Confirm Password <span style={{ color: '#ef4444' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <KeyRound size={16} color="#64748b" style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    onFocus={() => setFocusedField('confirmPassword')}
                    onBlur={() => setFocusedField('')}
                    placeholder="Re-enter password"
                    required
                    minLength={6}
                    style={inputStyle('confirmPassword', true)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    style={{
                      position: 'absolute',
                      right: '10px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      color: '#64748b',
                      cursor: 'pointer',
                      padding: '4px',
                    }}
                  >
                    {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
                {confirmPassword && (
                  <div
                    style={{
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      marginTop: '0.35rem',
                      color: passwordsMatch ? '#059669' : '#dc2626',
                    }}
                  >
                    {passwordsMatch ? '✓ Passwords match' : 'Passwords do not match'}
                  </div>
                )}
              </div>
            </div>

            {/* Form Actions */}
            <div
              style={{
                marginTop: '1.75rem',
                paddingTop: '1.25rem',
                borderTop: '1px solid #f1f5f9',
                display: 'flex',
                justifyContent: 'flex-end',
                alignItems: 'center',
              }}
            >
              <button
                type="submit"
                disabled={submitting}
                style={{
                  padding: '0.75rem 1.65rem',
                  borderRadius: '10px',
                  border: 'none',
                  borderBottom: submitting ? 'none' : '3px solid #1e40af',
                  background: submitting
                    ? '#93c5fd'
                    : 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  cursor: submitting ? 'not-allowed' : 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  boxShadow: submitting ? 'none' : '0 8px 20px -4px rgba(37, 99, 235, 0.4)',
                }}
              >
                {submitting ? <Loader2 size={18} className="spin" /> : <UserPlus size={18} />}
                <span>{submitting ? 'Registering Staff...' : 'Register Staff Member'}</span>
              </button>
            </div>
          </div>
        </form>

        {/* Right: Info & Rules Summary Card */}
        <div
          style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(15, 23, 42, 0.05)',
          }}
        >
          <div
            style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #e2e8f0',
              background: 'linear-gradient(180deg, #fafbfc 0%, #ffffff 100%)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.7rem',
            }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: '#ecfdf5',
                color: '#059669',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ShieldCheck size={19} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#0f172a' }}>
                Staff Account Rules
              </h3>
              <p style={{ margin: '0.1rem 0 0 0', fontSize: '0.76rem', color: '#64748b' }}>
                Applied automatically on registration
              </p>
            </div>
          </div>

          <div style={{ padding: '1.35rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {[
              {
                title: 'Placed Under Root ID',
                desc: `Every staff account is linked directly below ${rootSponsor.user_code || 'VAN100001'}.`,
                color: '#2563eb',
                bg: '#eff6ff',
              },
              {
                title: 'Main Users Table Entry',
                desc: 'Saved in the same users table with a unique VAN Member ID.',
                color: '#7c3aed',
                bg: '#f5f3ff',
              },
              {
                title: 'Marked as Staff (staff_status = 1)',
                desc: 'Automatically flagged with staff_status = 1 (normal accounts default to 0).',
                color: '#059669',
                bg: '#ecfdf5',
              },
              {
                title: 'Instant Active Access',
                desc: 'Staff account is activated immediately and appears in Staff Details.',
                color: '#d97706',
                bg: '#fffbeb',
              },
            ].map((rule, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.75rem',
                  padding: '0.8rem 0.95rem',
                  borderRadius: '10px',
                  background: '#f8fafc',
                  border: '1px solid #f1f5f9',
                }}
              >
                <span
                  style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '7px',
                    background: rule.bg,
                    color: rule.color,
                    fontWeight: 800,
                    fontSize: '0.76rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginTop: '1px',
                  }}
                >
                  {idx + 1}
                </span>
                <div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a' }}>
                    {rule.title}
                  </div>
                  <div style={{ fontSize: '0.77rem', color: '#64748b', marginTop: '0.15rem', lineHeight: 1.45 }}>
                    {rule.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminStaffRegistrationPage;
