import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Shield,
} from 'lucide-react';
import { isSupabaseConfigured, PortalServiceError, signInFounder } from '../lib/supabase';
import type { AdminUser } from '../types/portal';
import { isValidEmail } from '../utils/validation';

interface FounderLoginProps {
  onSuccess: (admin: AdminUser) => void;
  onBackToPublic: () => void;
}

export const FounderLogin: React.FC<FounderLoginProps> = ({ onSuccess, onBackToPublic }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    if (!isValidEmail(email)) {
      setError('Please enter a valid Founder email address.');
      return;
    }

    if (password.length < 6) {
      setError('Please enter your Founder password.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const admin = await signInFounder(email, password);
      onSuccess(admin);
    } catch (err) {
      if (err instanceof PortalServiceError) {
        setError(err.message);
      } else {
        setError('Authentication failed. Verify your Founder credentials and try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between bg-[#080F1E] px-4 py-8 text-white sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-5xl">
        <button
          type="button"
          onClick={onBackToPublic}
          className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-slate-300 transition-colors hover:text-[#DFC073] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24A]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Return to Public Portal</span>
        </button>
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
                  Founder Login
                </h1>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              Restricted administrative access. Only authorized Founder accounts verified in
              Supabase can enter the management console.
            </p>
          </div>

          <div className="p-6 sm:p-8">
            {!isSupabaseConfigured && (
              <div
                role="status"
                className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <p className="font-semibold">Supabase credentials not connected</p>
                  <p className="mt-1 text-amber-800">
                    Set <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                    <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in your environment
                    to enable Founder authentication.
                  </p>
                </div>
              </div>
            )}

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
                  htmlFor="founder-email"
                  className="block text-sm font-medium text-slate-800"
                >
                  Founder Email
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="founder-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="founder@digwebexpert.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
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
                  Password
                </label>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="founder-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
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
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || !isSupabaseConfigured}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B1426] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#13203B] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24A]"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Verifying Access...</span>
                  </>
                ) : (
                  <span>Sign In to Founder Console</span>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-5xl text-center text-xs text-slate-500">
        © {new Date().getFullYear()} DigWeb Expert · Private Administrative Portal
      </div>
    </div>
  );
};
