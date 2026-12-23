import React, { useState } from 'react';
import {
  Shield,
  ShieldCheck,
  Lock,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Check,
} from 'lucide-react';
import { updateUserPassword } from '../../api/userService';

function SecurityPassword({ user }) {
  const isSocialUser = !!user?.provider && (user.provider === 'google' || user.provider === 'facebook');

  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [toastMessage, setToastMessage] = useState('');

  // Real-time password strength calculation
  const getPasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, text: 'Not Entered', color: '#94A3B8', percent: '0%' };
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 8) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd) || /[A-Z]/.test(pwd)) score += 1;

    if (score <= 1) return { score: 1, text: 'Weak (min. 6 characters)', color: '#EF4444', percent: '25%' };
    if (score === 2) return { score: 2, text: 'Fair (combine numbers)', color: '#F59E0B', percent: '50%' };
    if (score === 3) return { score: 3, text: 'Good (add special symbol)', color: '#3B82F6', percent: '75%' };
    return { score: 4, text: 'Strong & High Security', color: '#10B981', percent: '100%' };
  };

  const strength = getPasswordStrength(passwordData.newPassword);

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    const newErrors = {};

    if (!isSocialUser && !passwordData.currentPassword.trim()) {
      newErrors.currentPassword = 'Current password is required.';
    }

    if (!passwordData.newPassword.trim()) {
      newErrors.newPassword = 'New password is required.';
    } else if (passwordData.newPassword.length < 6) {
      newErrors.newPassword = 'New password must be at least 6 characters long.';
    }

    if (!passwordData.confirmPassword.trim()) {
      newErrors.confirmPassword = 'Please re-enter your new password.';
    } else if (passwordData.newPassword !== passwordData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match. Please verify.';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      setErrorMessage('Please fix the highlighted validation errors.');
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const payload = {
        new_password: passwordData.newPassword,
      };
      if (passwordData.currentPassword) {
        payload.current_password = passwordData.currentPassword;
      }

      await updateUserPassword(payload);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setToastMessage('Account password updated successfully!');
      setTimeout(() => setToastMessage(''), 6000);
    } catch (err) {
      console.error('Password update error:', err);
      setErrorMessage(
        err.response?.data?.message || err.message || 'Failed to update password. Please check your credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="van-security-page-wrap">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="profile-toast-success">
          <CheckCircle2 size={18} strokeWidth={2.4} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Luxury Security Banner */}
      <div className="van-security-hero-card">
        <div className="van-security-hero-left">
          <div className="van-security-hero-icon-pod">
            <Shield size={28} strokeWidth={2.4} />
          </div>
          <div className="van-security-hero-title-box">
            <div className="van-security-badge-row">
              <span className="van-security-glass-badge green">
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#34D399', boxShadow: '0 0 6px #34D399' }}></span>
                Account Security
              </span>
              <span className="van-security-glass-badge">
                Settings » Security & Password
              </span>
            </div>
            <h1 className="van-security-hero-h1">Security & Password</h1>
            <p className="van-security-hero-p">
              Manage your account sign-in credentials and update your password anytime.
            </p>
          </div>
        </div>

        <div className="van-security-hero-right">
          <div className="van-security-stat-pod">
            <span className="van-security-stat-lbl">Account Protection</span>
            <span className="van-security-stat-val" style={{ color: '#34D399' }}>
              <Sparkles size={16} /> Active
            </span>
          </div>
          <div className="van-security-stat-pod">
            <span className="van-security-stat-lbl">Sign-In Method</span>
            <span className="van-security-stat-val" style={{ color: '#60A5FA' }}>
              {isSocialUser ? 'Google / Social' : 'Email & Password'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Password Card (col-6 / col-7 width on desktop, full width on mobile) */}
      <div style={{ width: '100%', maxWidth: '680px' }}>
        {/* Left Column: Change / Set Password */}
        <div className="van-security-card">
          <div className="van-security-card-stripe blue"></div>
          <div className="van-security-card-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div className="van-3d-kpi-icon van-3d-icon-blue" style={{ width: '38px', height: '38px', borderRadius: '10px' }}>
                <KeyRound size={18} strokeWidth={2.4} />
              </div>
              <div>
                <h2 className="van-security-card-h2">
                  {isSocialUser ? 'Set / Update Account Password' : 'Change Account Password'}
                </h2>
                <span style={{ fontSize: '0.74rem', color: '#64748B' }}>
                  End-to-end encrypted password storage
                </span>
              </div>
            </div>
            <span className="van-card-badge-pill blue">AES-256</span>
          </div>

          <div className="van-security-card-body">
            {isSocialUser && (
              <div className="van-social-notice-box">
                <CheckCircle2 size={18} style={{ color: '#16A34A', flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong>Connected via Google / Social Sign-In:</strong>
                  <p style={{ margin: '0.2rem 0 0 0', fontSize: '0.8rem' }}>
                    You can log in anytime with 1-click using your social account. You may also establish a custom password below to enable standard email/password login anytime.
                  </p>
                </div>
              </div>
            )}

            {errorMessage && (
              <div className="van-sec-alert-error">
                <AlertTriangle size={18} style={{ flexShrink: 0 }} />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handlePasswordSubmit}>
              {!isSocialUser && (
                <div className="van-sec-form-group">
                  <label className="van-sec-label">
                    <span>Current Password</span>
                    <span className="req">*</span>
                  </label>
                  <div className="van-sec-input-box">
                    <span className="van-sec-input-icon">
                      <Lock size={16} strokeWidth={2.2} />
                    </span>
                    <input
                      type={showCurrent ? 'text' : 'password'}
                      required={!isSocialUser}
                      className={`van-sec-input ${fieldErrors.currentPassword ? 'error' : ''}`}
                      value={passwordData.currentPassword}
                      onChange={(e) => {
                        setPasswordData({ ...passwordData, currentPassword: e.target.value });
                        setFieldErrors((prev) => ({ ...prev, currentPassword: null }));
                      }}
                      placeholder="Enter current account password"
                    />
                    <button
                      type="button"
                      className="van-sec-eye-btn"
                      onClick={() => setShowCurrent(!showCurrent)}
                      title={showCurrent ? 'Hide password' : 'Show password'}
                    >
                      {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {fieldErrors.currentPassword && (
                    <span style={{ color: '#EF4444', fontSize: '0.74rem', fontWeight: 650, marginTop: '0.2rem' }}>
                      ⚠️ {fieldErrors.currentPassword}
                    </span>
                  )}
                </div>
              )}

              {/* New Password */}
              <div className="van-sec-form-group">
                <label className="van-sec-label">
                  <span>New Password</span>
                  <span className="req">*</span>
                </label>
                <div className="van-sec-input-box">
                  <span className="van-sec-input-icon">
                    <KeyRound size={16} strokeWidth={2.2} />
                  </span>
                  <input
                    type={showNew ? 'text' : 'password'}
                    required
                    className={`van-sec-input ${fieldErrors.newPassword ? 'error' : ''}`}
                    value={passwordData.newPassword}
                    onChange={(e) => {
                      setPasswordData({ ...passwordData, newPassword: e.target.value });
                      setFieldErrors((prev) => ({ ...prev, newPassword: null }));
                    }}
                    placeholder="Minimum 6 characters"
                  />
                  <button
                    type="button"
                    className="van-sec-eye-btn"
                    onClick={() => setShowNew(!showNew)}
                    title={showNew ? 'Hide password' : 'Show password'}
                  >
                    {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {/* Password Strength Meter */}
                {passwordData.newPassword && (
                  <div className="van-pw-strength-wrap">
                    <div className="van-pw-strength-track">
                      <div
                        className="van-pw-strength-fill"
                        style={{ width: strength.percent, background: strength.color }}
                      ></div>
                    </div>
                    <div className="van-pw-strength-info">
                      <span>Strength: <strong style={{ color: strength.color }}>{strength.text}</strong></span>
                      <span>Min 6 Chars</span>
                    </div>
                  </div>
                )}

                {fieldErrors.newPassword && (
                  <span style={{ color: '#EF4444', fontSize: '0.74rem', fontWeight: 650, marginTop: '0.2rem' }}>
                    ⚠️ {fieldErrors.newPassword}
                  </span>
                )}
              </div>

              {/* Confirm New Password */}
              <div className="van-sec-form-group">
                <label className="van-sec-label">
                  <span>Confirm New Password</span>
                  <span className="req">*</span>
                </label>
                <div className="van-sec-input-box">
                  <span className="van-sec-input-icon">
                    <ShieldCheck size={16} strokeWidth={2.2} />
                  </span>
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    required
                    className={`van-sec-input ${fieldErrors.confirmPassword ? 'error' : ''}`}
                    value={passwordData.confirmPassword}
                    onChange={(e) => {
                      setPasswordData({ ...passwordData, confirmPassword: e.target.value });
                      setFieldErrors((prev) => ({ ...prev, confirmPassword: null }));
                    }}
                    placeholder="Re-enter new password to verify"
                  />
                  <button
                    type="button"
                    className="van-sec-eye-btn"
                    onClick={() => setShowConfirm(!showConfirm)}
                    title={showConfirm ? 'Hide password' : 'Show password'}
                  >
                    {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>

                {passwordData.confirmPassword && (
                  <div style={{ marginTop: '0.35rem', fontSize: '0.74rem', fontWeight: 700 }}>
                    {passwordData.newPassword === passwordData.confirmPassword ? (
                      <span style={{ color: '#16A34A', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Check size={14} strokeWidth={2.6} /> Passwords match perfectly
                      </span>
                    ) : (
                      <span style={{ color: '#D97706', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        ⚠️ Passwords do not match yet
                      </span>
                    )}
                  </div>
                )}

                {fieldErrors.confirmPassword && (
                  <span style={{ color: '#EF4444', fontSize: '0.74rem', fontWeight: 650, marginTop: '0.2rem' }}>
                    ⚠️ {fieldErrors.confirmPassword}
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="van-sec-submit-btn"
              >
                {loading ? (
                  <>
                    <span className="van-spinner" style={{ width: '16px', height: '16px' }}></span>
                    <span>Encrypting & Updating...</span>
                  </>
                ) : (
                  <>
                    <Lock size={17} strokeWidth={2.4} />
                    <span>{isSocialUser ? 'Set Account Password' : 'Update Password'}</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SecurityPassword;
