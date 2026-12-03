import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle2,
  Loader2,
  KeyRound
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { UserRole } from '../types';
import LanguageToggle from './LanguageToggle';
import ThemeToggle from './ThemeToggle';
import { BRAND, MeezanFlowLogo } from '../brand';

export type AuthScreenMode = 'login' | 'signup' | 'forgot-password';

interface AuthPagesProps {
  mode: AuthScreenMode;
  setMode: (mode: AuthScreenMode) => void;
  onBackToLanding: () => void;
  language: 'en' | 'ur';
  setLanguage: (lang: 'en' | 'ur') => void;
  authEmail: string;
  setAuthEmail: (val: string) => void;
  authPassword: string;
  setAuthPassword: (val: string) => void;
  authName: string;
  setAuthName: (val: string) => void;
  authBusiness: string;
  setAuthBusiness: (val: string) => void;
  authRole: UserRole;
  setAuthRole: (role: UserRole) => void;
  authError: string;
  setAuthError: (val: string) => void;
  authMessage: string;
  setAuthMessage: (val: string) => void;
  isAuthLoading: boolean;
  onAuthSubmit: (e: React.FormEvent) => Promise<void>;
  onForgotPassword: () => Promise<void>;
  onGoogleSignIn: () => Promise<void>;
  t: any;
}

export default function AuthPages({
  mode,
  setMode,
  onBackToLanding,
  language,
  setLanguage,
  authEmail,
  setAuthEmail,
  authPassword,
  setAuthPassword,
  authName,
  setAuthName,
  authBusiness,
  setAuthBusiness,
  authRole,
  setAuthRole,
  authError,
  setAuthError,
  authMessage,
  setAuthMessage,
  isAuthLoading,
  onAuthSubmit,
  onForgotPassword,
  onGoogleSignIn,
  t
}: AuthPagesProps) {
  const prefersReduced = useReducedMotion();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    business?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  useEffect(() => {
    setFieldErrors({});
    setAuthError('');
    setAuthMessage('');
  }, [mode, setAuthError, setAuthMessage]);

  const validateEmail = (email: string) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: typeof fieldErrors = {};

    if (mode === 'forgot-password') {
      if (!authEmail.trim() || !validateEmail(authEmail)) {
        errors.email =
          language === 'en'
            ? 'Please enter a valid registered email address.'
            : 'براہ کرم درست ای میل ایڈریس درج کریں۔';
        setFieldErrors(errors);
        return;
      }
      setFieldErrors({});
      await onForgotPassword();
      return;
    }

    if (mode === 'signup') {
      if (!authName.trim() || authName.trim().length < 2) {
        errors.name =
          language === 'en'
            ? 'Please enter your full name (at least 2 characters).'
            : 'براہ کرم اپنا مکمل نام درج کریں۔';
      }
      if (!authBusiness.trim() || authBusiness.trim().length < 2) {
        errors.business =
          language === 'en'
            ? 'Please enter your business or shop name.'
            : 'براہ کرم اپنے کاروبار یا دکان کا نام درج کریں۔';
      }
    }

    if (!authEmail.trim() || !validateEmail(authEmail)) {
      errors.email =
        language === 'en'
          ? 'Please enter a valid email address (e.g., you@business.com).'
          : 'براہ کرم درست ای میل ایڈریس درج کریں۔';
    }

    if (!authPassword || authPassword.length < 6) {
      errors.password =
        language === 'en'
          ? 'Password must be at least 6 characters long.'
          : 'پاس ورڈ کم از کم 6 حروف کا ہونا چاہیے۔';
    }

    if (mode === 'signup') {
      if (!confirmPassword) {
        errors.confirmPassword =
          language === 'en'
            ? 'Please confirm your password.'
            : 'براہ کرم پاس ورڈ کی تصدیق کریں۔';
      } else if (confirmPassword !== authPassword) {
        errors.confirmPassword =
          language === 'en'
            ? 'Passwords do not match. Please re-enter.'
            : 'دونوں پاس ورڈ ایک جیسے نہیں ہیں۔';
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    await onAuthSubmit(e);
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex flex-col">
      {/* Top Bar: Back to Home + Language & Theme Controls */}
      <div className="w-full max-w-[1120px] mx-auto px-4 sm:px-6 pt-4 flex items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] text-[14.5px] font-medium text-[var(--gold)] hover:bg-[var(--bg2)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          <span>{language === 'en' ? 'Back to home' : 'ہوم پیج پر واپس'}</span>
        </button>
        <div className="flex items-center gap-2.5">
          <LanguageToggle language={language} setLanguage={setLanguage} />
          <ThemeToggle />
        </div>
      </div>

      {/* Centered Clean Auth Card matching MeezanFlow Emerald/Gold Design */}
      <div className="flex-1 grid place-items-center p-4 sm:p-6">
        <motion.div
          initial={prefersReduced ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
          className="w-full max-w-[440px] bg-[var(--card)] border border-[var(--line)] rounded-[20px] p-6 sm:p-8 shadow-2xl"
        >
          {/* Brand */}
          <div className="flex items-center gap-2.5 font-extrabold text-[19px] font-[var(--head)] text-[var(--ink)]">
            <MeezanFlowLogo />
            <span>{BRAND.name}</span>
          </div>

          {/* Sign in / Create account Tabs */}
          {mode !== 'forgot-password' ? (
            <div className="grid grid-cols-2 gap-1.5 bg-[var(--bg2)] border border-[var(--line)] p-[5px] rounded-[12px] mt-[20px] mb-2">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`py-[10px] rounded-[8px] text-[14.5px] font-semibold transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[var(--card)] text-[var(--ink)] border border-[var(--line)] shadow-xs'
                    : 'text-[var(--mute)] hover:text-[var(--ink)] border border-transparent'
                }`}
              >
                {language === 'en' ? 'Sign in' : 'لاگ ان'}
              </button>
              <button
                type="button"
                onClick={() => setMode('signup')}
                className={`py-[10px] rounded-[8px] text-[14.5px] font-semibold transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-[var(--card)] text-[var(--ink)] border border-[var(--line)] shadow-xs'
                    : 'text-[var(--mute)] hover:text-[var(--ink)] border border-transparent'
                }`}
              >
                {language === 'en' ? 'Create account' : 'نیا اکاؤنٹ'}
              </button>
            </div>
          ) : (
            <div className="mt-6 mb-4">
              <div className="flex items-center gap-2.5 text-[var(--gold)] mb-2">
                <KeyRound className="h-5 w-5" />
                <h1 className="text-[22px] font-bold text-[var(--ink)]">
                  {language === 'en' ? 'Reset password' : 'پاس ورڈ ری سیٹ کریں'}
                </h1>
              </div>
              <p className="text-[14.5px] text-[var(--mute)]">
                {language === 'en'
                  ? 'Enter your email to receive a password reset link.'
                  : 'پاس ورڈ ری سیٹ لنک کے لیے اپنا ای میل درج کریں۔'}
              </p>
            </div>
          )}

          {/* Error / Status Banners */}
          {authError && (
            <div
              role="alert"
              className="mt-4 p-3.5 rounded-[10px] bg-[#b91c1c]/10 dark:bg-[#f08a6b]/12 border border-[#b91c1c]/30 dark:border-[#f08a6b]/30 text-[#b91c1c] dark:text-[#f08a6b] text-sm flex items-start gap-2.5"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="flex-1 leading-snug">{authError}</div>
            </div>
          )}

          {authMessage && (
            <div
              role="status"
              className="mt-4 p-3.5 rounded-[10px] bg-[var(--good)]/12 border border-[var(--good)]/30 text-[var(--good)] text-sm flex items-start gap-2.5"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <div className="flex-1 leading-snug">{authMessage}</div>
            </div>
          )}

          {/* Main Form */}
          <form onSubmit={handleFormSubmit} noValidate>
            {mode === 'signup' && (
              <>
                <label
                  htmlFor="auth-full-name"
                  className="block text-[13px] font-medium text-[var(--mute)] mt-3.5 mb-1.5"
                >
                  {language === 'en' ? 'Full name' : 'مکمل نام'}
                </label>
                <input
                  id="auth-full-name"
                  type="text"
                  value={authName}
                  onChange={(e) => {
                    setAuthName(e.target.value);
                    if (fieldErrors.name) setFieldErrors({ ...fieldErrors, name: undefined });
                  }}
                  placeholder={language === 'en' ? 'Nomi Khan' : 'اپنا مکمل نام درج کریں'}
                  className="w-full px-3.5 py-[11px] rounded-[10px] border border-[var(--line)] bg-[var(--bg2)] text-[16px] text-[var(--ink)] placeholder-[var(--mute)]/70 focus:border-[var(--gold)]"
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-xs text-[#b91c1c] dark:text-[#f08a6b]">{fieldErrors.name}</p>
                )}

                <label
                  htmlFor="auth-business-name"
                  className="block text-[13px] font-medium text-[var(--mute)] mt-3.5 mb-1.5"
                >
                  {language === 'en' ? 'Business name' : 'کاروبار کا نام'}
                </label>
                <input
                  id="auth-business-name"
                  type="text"
                  value={authBusiness}
                  onChange={(e) => {
                    setAuthBusiness(e.target.value);
                    if (fieldErrors.business) setFieldErrors({ ...fieldErrors, business: undefined });
                  }}
                  placeholder={language === 'en' ? 'Nomi Traders' : 'کاروبار یا دکان کا نام'}
                  className="w-full px-3.5 py-[11px] rounded-[10px] border border-[var(--line)] bg-[var(--bg2)] text-[16px] text-[var(--ink)] placeholder-[var(--mute)]/70 focus:border-[var(--gold)]"
                />
                {fieldErrors.business && (
                  <p className="mt-1 text-xs text-[#b91c1c] dark:text-[#f08a6b]">{fieldErrors.business}</p>
                )}

                <label
                  htmlFor="auth-role"
                  className="block text-[13px] font-medium text-[var(--mute)] mt-3.5 mb-1.5"
                >
                  {language === 'en' ? 'Role' : 'کردار'}
                </label>
                <select
                  id="auth-role"
                  value={authRole}
                  onChange={(e) => setAuthRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-[11px] rounded-[10px] border border-[var(--line)] bg-[var(--bg2)] text-[16px] text-[var(--ink)] focus:border-[var(--gold)]"
                >
                  <option value="Owner">
                    {language === 'en' ? 'Business Owner (Full Access)' : 'مالک (مکمل اختیارات)'}
                  </option>
                  <option value="Manager">
                    {language === 'en' ? 'Store Manager' : 'مینیجر'}
                  </option>
                  <option value="Employee">
                    {language === 'en' ? 'Cashier / Staff' : 'عملہ'}
                  </option>
                </select>
              </>
            )}

            <label
              htmlFor="auth-email"
              className="block text-[13px] font-medium text-[var(--mute)] mt-3.5 mb-1.5"
            >
              {language === 'en' ? 'Email' : 'ای میل'}
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={authEmail}
              onChange={(e) => {
                setAuthEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: undefined });
              }}
              placeholder="you@business.com"
              className="w-full px-3.5 py-[11px] rounded-[10px] border border-[var(--line)] bg-[var(--bg2)] text-[16px] text-[var(--ink)] placeholder-[var(--mute)]/70 focus:border-[var(--gold)]"
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-[#b91c1c] dark:text-[#f08a6b]">{fieldErrors.email}</p>
            )}

            {mode !== 'forgot-password' && (
              <>
                <div className="flex items-center justify-between mt-3.5 mb-1.5">
                  <label
                    htmlFor="auth-password"
                    className="text-[13px] font-medium text-[var(--mute)]"
                  >
                    {language === 'en' ? 'Password' : 'پاس ورڈ'}
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => setMode('forgot-password')}
                      className="text-[13px] font-semibold text-[var(--gold)] hover:underline cursor-pointer"
                    >
                      {language === 'en' ? 'Forgot password?' : 'پاس ورڈ بھول گئے؟'}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={authPassword}
                    onChange={(e) => {
                      setAuthPassword(e.target.value);
                      if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: undefined });
                    }}
                    placeholder={language === 'en' ? 'Your password' : 'پاس ورڈ درج کریں'}
                    className="w-full ps-3.5 pe-11 py-[11px] rounded-[10px] border border-[var(--line)] bg-[var(--bg2)] text-[16px] text-[var(--ink)] placeholder-[var(--mute)]/70 focus:border-[var(--gold)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute end-3 top-1/2 -translate-y-1/2 text-[var(--mute)] hover:text-[var(--ink)] p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-[#b91c1c] dark:text-[#f08a6b]">{fieldErrors.password}</p>
                )}
              </>
            )}

            {mode === 'signup' && (
              <>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-[13px] font-medium text-[var(--mute)] mt-3.5 mb-1.5"
                >
                  {language === 'en' ? 'Confirm password' : 'پاس ورڈ کی تصدیق'}
                </label>
                <div className="relative">
                  <input
                    id="auth-confirm-password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (fieldErrors.confirmPassword) {
                        setFieldErrors({ ...fieldErrors, confirmPassword: undefined });
                      }
                    }}
                    placeholder={language === 'en' ? 'Re-enter password' : 'پاس ورڈ دوبارہ درج کریں'}
                    className="w-full ps-3.5 pe-11 py-[11px] rounded-[10px] border border-[var(--line)] bg-[var(--bg2)] text-[16px] text-[var(--ink)] placeholder-[var(--mute)]/70 focus:border-[var(--gold)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute end-3 top-1/2 -translate-y-1/2 text-[var(--mute)] hover:text-[var(--ink)] p-1 cursor-pointer"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="h-[18px] w-[18px]" />
                    ) : (
                      <Eye className="h-[18px] w-[18px]" />
                    )}
                  </button>
                </div>
                {fieldErrors.confirmPassword && (
                  <p className="mt-1 text-xs text-[#b91c1c] dark:text-[#f08a6b]">
                    {fieldErrors.confirmPassword}
                  </p>
                )}
              </>
            )}

            <button
              id="submit-auth-btn"
              type="submit"
              disabled={isAuthLoading}
              className="w-full mt-5 py-3 px-5 rounded-[10px] bg-[var(--gold)] text-[var(--gi)] font-semibold text-[15.5px] hover:-translate-y-0.5 hover:shadow-lg transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isAuthLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {mode === 'forgot-password'
                      ? language === 'en'
                        ? 'Sending...'
                        : 'بھیجا جا رہا ہے...'
                      : t.signingIn}
                  </span>
                </>
              ) : (
                <span>
                  {mode === 'login'
                    ? language === 'en'
                      ? 'Sign in'
                      : 'لاگ ان کریں'
                    : mode === 'signup'
                      ? language === 'en'
                        ? 'Create account'
                        : 'اکاؤنٹ بنائیں'
                      : language === 'en'
                        ? 'Send reset link'
                        : 'ری سیٹ لنک بھیجیں'}
                </span>
              )}
            </button>
          </form>

          {mode !== 'forgot-password' && (
            <>
              <div className="relative flex items-center justify-center my-4">
                <div className="border-t border-[var(--line)] w-full" />
                <span className="bg-[var(--card)] px-3 text-[13px] text-[var(--mute)]">
                  {language === 'en' ? 'or' : 'یا'}
                </span>
              </div>

              <button
                type="button"
                disabled={isAuthLoading}
                onClick={onGoogleSignIn}
                className="w-full flex items-center justify-center gap-2.5 py-3 px-5 rounded-[10px] border border-[var(--line)] bg-[var(--bg2)] hover:border-[var(--gold)] text-[var(--ink)] font-semibold text-[15px] transition-colors cursor-pointer disabled:opacity-50"
              >
                <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>
                  {language === 'en' ? 'Continue with Google' : 'گوگل کے ساتھ لاگ ان کریں'}
                </span>
              </button>

              <p className="mt-4 text-[12px] text-[var(--mute)] text-center">
                {language === 'en'
                  ? 'Protected by Firebase Authentication & role-based access control'
                  : 'فائر بیس سیکیورٹی اور رول بیسڈ رسائی سے محفوظ'}
              </p>
            </>
          )}

          {mode === 'forgot-password' && (
            <button
              type="button"
              onClick={() => setMode('login')}
              className="mt-5 w-full flex items-center justify-center gap-2 text-[14.5px] font-semibold text-[var(--gold)] hover:underline cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
              <span>{language === 'en' ? 'Back to sign in' : 'واپس لاگ ان پر جائیں'}</span>
            </button>
          )}
        </motion.div>
      </div>
    </div>
  );
}
