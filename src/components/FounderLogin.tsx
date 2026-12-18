import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Shield,
  User,
} from 'lucide-react';
import {
  getAdminStatus,
  loginFounderAdmin,
  PortalServiceError,
  setupFirstFounderAdmin,
  verifyAuthorizedFounder,
} from '../lib/supabase';
import { SoundToggle } from '../context/SoundContext';
import { LanguageSwitcher, useLanguage } from '../i18n/LanguageContext';
import type { AdminStatus, AdminUser } from '../types/portal';
import { getPasswordStrengthChecks, isStrongPassword } from '../utils/validation';

interface FounderLoginProps {
  onSuccess: (admin: AdminUser) => void;
  onBackToPublic: () => void;
}

export const FounderLogin: React.FC<FounderLoginProps> = ({ onSuccess, onBackToPublic }) => {
  const { t } = useLanguage();
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [isLoadingStatus, setIsLoadingStatus] = useState(true);

  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const loadStatus = async () => {
      try {
        const res = await getAdminStatus();
        if (!active) return;
        setStatus(res);
        if (res.mode === 'setup') {
          setUserId('digweb_founder');
        } else if (res.userIdHint) {
          setUserId(res.userIdHint);
        }
      } catch {
        if (!active) return;
        setError('Unable to reach the Admin authentication server.');
      } finally {
        if (active) setIsLoadingStatus(false);
      }
    };
    loadStatus();
    return () => {
      active = false;
    };
  }, []);

  const isSetupMode = status?.mode === 'setup';
  const strengthChecks = getPasswordStrengthChecks(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isLoadingStatus) return;

    const trimmedId = userId.trim().toLowerCase();
    if (!/^[a-z0-9._-]{3,40}$/.test(trimmedId)) {
      setError(
        'User ID must be 3–40 characters (lowercase letters, numbers, dots, underscores, or hyphens).'
      );
      return;
    }

    if (isSetupMode) {
      if (!isStrongPassword(password)) {
        setError(
          'Please create a strong password: 8+ characters, uppercase, lowercase, number, and special symbol.'
        );
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    } else if (password.length < 1) {
      setError('Please enter your Founder password.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const session = isSetupMode
        ? await setupFirstFounderAdmin(trimmedId, password)
        : await loginFounderAdmin(trimmedId, password);

      const verified = await verifyAuthorizedFounder();
      onSuccess(verified ?? session);
    } catch (err) {
      if (err instanceof PortalServiceError) {
        setError(err.message);
      } else {
        setError('Authentication failed. Verify your User ID and password.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#080F1E] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToPublic}
          className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-slate-300 transition-colors hover:text-[#DFC073] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24A]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{t.returnToPublic}</span>
        </button>
        <div className="flex flex-wrap items-center gap-2">
          <SoundToggle variant="dark" />
          <LanguageSwitcher variant="dark" />
        </div>
      </div>

      <div className="mx-auto my-8 w-full max-w-md">
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-white text-slate-900 shadow-2xl">
          <div className="border-b border-slate-100 bg-[#0B1426] px-6 py-7 text-white sm:px-8">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#C9A24A]/35 bg-[#C9A24A]/15 text-[#DFC073]">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium tracking-wider text-[#DFC073]">
                  DigWeb Expert
                </p>
                <h1 className="font-display text-xl font-bold tracking-tight text-white">
                  {isSetupMode ? t.adminSetupTitle : t.adminPanelTitle}
                </h1>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              {isSetupMode ? t.adminSetupDesc : t.adminLoginDesc}
            </p>
          </div>

          <div className="p-6 sm:p-8">
            {isLoadingStatus ? (
              <div className="flex items-center justify-center py-10 text-sm text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#0B1426]" />
                <span>Checking Admin Panel status...</span>
              </div>
            ) : (
              <>
                {error && (
                  <div
                    role="alert"
                    className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs leading-relaxed text-red-800"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate className="space-y-5">
                  <div>
                    <label
                      htmlFor="founder-user-id"
                      className="block text-sm font-medium text-slate-800"
                    >
                      {t.founderUserIdLabel}
                    </label>
                    <div className="relative mt-1.5">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="founder-user-id"
                        type="text"
                        required
                        autoComplete="username"
                        placeholder="e.g., digweb_founder"
                        value={userId}
                        onChange={(e) => {
                          setUserId(e.target.value);
                          if (error) setError(null);
                        }}
                        className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="founder-password"
                      className="block text-sm font-medium text-slate-800"
                    >
                      {isSetupMode ? t.choosePasswordLabel : t.passwordLabel}
                    </label>
                    <div className="relative mt-1.5">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="founder-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                        placeholder={
                          isSetupMode ? 'Create a strong password' : 'Enter your password'
                        }
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (error) setError(null);
                        }}
                        className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-10 pr-11 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition-colors hover:text-slate-700"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    {isSetupMode && (
                      <div className="mt-3 grid grid-cols-2 gap-1.5 text-[11px]">
                        {[
                          { ok: strengthChecks.minLength, label: '8+ characters' },
                          { ok: strengthChecks.hasUppercase, label: '1 uppercase letter' },
                          { ok: strengthChecks.hasLowercase, label: '1 lowercase letter' },
                          { ok: strengthChecks.hasNumber, label: '1 number' },
                          { ok: strengthChecks.hasSpecial, label: '1 special symbol' },
                        ].map((rule) => (
                          <div
                            key={rule.label}
                            className={`flex items-center gap-1.5 ${
                              rule.ok ? 'text-emerald-700 font-medium' : 'text-slate-500'
                            }`}
                          >
                            <Check
                              className={`h-3 w-3 ${
                                rule.ok ? 'text-emerald-600' : 'text-slate-300'
                              }`}
                            />
                            <span>{rule.label}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {isSetupMode && (
                    <div>
                      <label
                        htmlFor="founder-confirm-password"
                        className="block text-sm font-medium text-slate-800"
                      >
                        {t.confirmPasswordLabel}
                      </label>
                      <div className="relative mt-1.5">
                        <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="founder-confirm-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          placeholder="Re-enter your strong password"
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            if (error) setError(null);
                          }}
                          className="min-h-[44px] w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B1426] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#13203B] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24A]"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>{isSetupMode ? 'Setting Up Admin...' : 'Verifying Access...'}</span>
                      </>
                    ) : (
                      <span>{isSetupMode ? t.activateAdminBtn : t.signInAdminBtn}</span>
                    )}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-5xl text-center text-xs text-slate-500">
        © {new Date().getFullYear()} DigWeb Expert · Private Administrative Portal
      </div>
    </div>
  );
};
