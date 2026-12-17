import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Instagram,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  isSupabaseConfigured,
  PortalServiceError,
  registerPromoter,
} from '../lib/supabase';
import {
  isValidEmail,
  isValidInstagramId,
  isValidMobileNumber,
  normalizeEmail,
  normalizePhoneDigits,
} from '../utils/validation';
import { CongratulationsModal } from './CongratulationsModal';

interface PublicPortalProps {
  onOpenFounderLogin: () => void;
}

interface FormState {
  full_name: string;
  instagram_id: string;
  email: string;
  phone: string;
  location: string;
  consent_accepted: boolean;
}

interface FormErrors {
  full_name?: string;
  instagram_id?: string;
  email?: string;
  phone?: string;
  location?: string;
  consent_accepted?: string;
  general?: string;
}

const INITIAL_FORM: FormState = {
  full_name: '',
  instagram_id: '',
  email: '',
  phone: '',
  location: '',
  consent_accepted: false,
};

export const PublicPortal: React.FC<PublicPortalProps> = ({ onOpenFounderLogin }) => {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCongrats, setShowCongrats] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const lastSubmittedFingerprintRef = useRef<string | null>(null);
  const formSectionRef = useRef<HTMLElement | null>(null);

  const scrollToRegistration = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};

    if (form.full_name.trim().length < 2) {
      nextErrors.full_name = 'Please enter your full name (at least 2 characters).';
    }

    if (!isValidInstagramId(form.instagram_id)) {
      nextErrors.instagram_id =
        'Enter a valid Instagram handle (2–30 characters: letters, numbers, periods, or underscores).';
    }

    if (!isValidEmail(form.email)) {
      nextErrors.email = 'Please enter a valid email address (e.g., name@domain.com).';
    }

    if (!isValidMobileNumber(form.phone)) {
      nextErrors.phone = 'Please enter a valid 10 to 15 digit mobile number.';
    }

    if (form.location.trim().length < 3) {
      nextErrors.location = 'Please enter your city and state (e.g., Ahmedabad, Gujarat).';
    }

    if (!form.consent_accepted) {
      nextErrors.consent_accepted =
        'Please accept the consent agreement to complete your partner registration.';
    }

    return nextErrors;
  };

  const handleFieldChange = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field] || errors.general) {
      setErrors((prev) => ({ ...prev, [field]: undefined, general: undefined }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const fingerprint = `${normalizeEmail(form.email)}::${normalizePhoneDigits(form.phone)}`;
    if (lastSubmittedFingerprintRef.current === fingerprint) {
      setErrors({
        general: 'Your registration with this email and mobile number has already been submitted.',
      });
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      await registerPromoter(form);
      lastSubmittedFingerprintRef.current = fingerprint;
      setForm(INITIAL_FORM);
      setShowCongrats(true);
    } catch (err) {
      if (err instanceof PortalServiceError) {
        if (err.field === 'email') {
          setErrors({ email: err.message });
        } else if (err.field === 'phone') {
          setErrors({ phone: err.message });
        } else {
          setErrors({ general: err.message });
        }
      } else {
        setErrors({
          general: 'Unable to submit registration at the moment. Please try again shortly.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-[#0B1426] whitespace-nowrap shrink-0"
          >
            DigWeb Expert
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#program"
              className="hover:text-[#0B1426] transition-colors whitespace-nowrap shrink-0"
            >
              Program
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#0B1426] transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#partners"
              className="hover:text-[#0B1426] transition-colors whitespace-nowrap shrink-0"
            >
              Who Can Join
            </a>
            <a
              href="#register"
              className="hover:text-[#0B1426] transition-colors whitespace-nowrap shrink-0"
            >
              Registration
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={scrollToRegistration}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#0B1426] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13203B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24A] whitespace-nowrap shrink-0 sm:px-5 sm:text-sm"
            >
              Become a Referral Partner
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section
          id="program"
          className="relative overflow-hidden bg-[#080F1E] text-white border-b border-[#C9A24A]/20"
        >
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-stretch gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-24">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold tracking-wider text-[#DFC073]">
                DigWeb Expert Partner Program
              </p>
              <h1 className="mt-4 font-display text-[clamp(2.25rem,4vw,3.4rem)] font-bold leading-[1.1] tracking-tight text-white [text-wrap:balance]">
                Partner with DigWeb Expert and Turn Your Network into Recurring Value
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-[17px]">
                Built for Instagram promoters, creators, social media influencers, and business
                connectors. Introduce businesses seeking high-converting websites and digital growth,
                and earn structured referral commissions managed directly by our leadership team.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={scrollToRegistration}
                  className="inline-flex min-h-[48px] items-center gap-2.5 rounded-lg bg-[#C9A24A] px-6 py-3 text-sm font-semibold text-[#080F1E] transition-colors hover:bg-[#DFC073] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFC073] whitespace-nowrap shrink-0"
                >
                  <span>Become a Referral Partner</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-6 text-xs text-slate-300">
                <span>Direct Founder Oversight</span>
                <span aria-hidden="true" className="text-[#C9A24A]">
                  ·
                </span>
                <span>Verified Partner ID</span>
                <span aria-hidden="true" className="text-[#C9A24A]">
                  ·
                </span>
                <span>Normal &amp; Special Offer Commissions</span>
              </div>
            </div>

            <div className="lg:col-span-6 flex items-stretch">
              <div className="relative w-full overflow-hidden rounded-2xl border border-white/15 bg-[#0F1B33] shadow-2xl min-h-[260px] sm:min-h-[340px]">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_partnership_studio_1797500287982.jpg"
                    alt="DigWeb Expert executive partnership studio"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="h-full w-full object-cover lg:absolute lg:inset-0"
                  />
                ) : (
                  <div className="flex h-full min-h-[280px] flex-col justify-between bg-gradient-to-br from-[#0B1426] via-[#13203B] to-[#080F1E] p-8">
                    <div className="text-xs font-medium text-[#DFC073]">DigWeb Expert</div>
                    <div className="font-display text-2xl font-bold text-white">
                      Official Referral Partner Network
                    </div>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080F1E]/85 via-[#080F1E]/20 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
                  <span className="font-medium text-white">
                    DigWeb Expert Partner Community
                  </span>
                  <span className="text-[#DFC073]">Open Registration</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-b border-slate-200 bg-white py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#A88232]">
                Partnership Workflow
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#0B1426] sm:text-3xl [text-wrap:balance]">
                A straightforward structure designed for creators and connectors
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6">
                <p className="font-display text-sm font-semibold text-[#A88232]">
                  01. Register Your Profile
                </p>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#0B1426]">
                  Official Partner Onboarding
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Submit your contact details and Instagram handle once. Your partner record and
                  joining timestamp are securely logged in our official registry.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6">
                <p className="font-display text-sm font-semibold text-[#A88232]">
                  02. Connect Business Leads
                </p>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#0B1426]">
                  Share Trusted Introductions
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Whenever brands, local businesses, or founders in your network need web
                  development or digital presence, connect them directly with DigWeb Expert.
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6">
                <p className="font-display text-sm font-semibold text-[#A88232]">
                  03. Direct Commission Payouts
                </p>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#0B1426]">
                  Transparent Partner Settlement
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Each closed referral is verified and recorded by the DigWeb Expert Founder under
                  Normal or Special Offer commission terms with clear payout tracking.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Ideal Partners + Registration Form */}
        <section
          id="register"
          ref={formSectionRef}
          className="bg-slate-50 py-16 sm:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
              {/* Left context column */}
              <div id="partners" className="lg:col-span-5">
                <p className="text-xs font-semibold tracking-wider text-[#A88232]">
                  Partner Registration
                </p>
                <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#0B1426] [text-wrap:balance]">
                  Become a Referral Partner
                </h2>
                <p className="mt-4 text-base leading-relaxed text-slate-600">
                  Complete the registration form to join the DigWeb Expert Referral Partner
                  community. No technical background is required—just authentic reach and trusted
                  business relationships.
                </p>

                <div className="mt-8 space-y-5 border-t border-slate-200 pt-7">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#0B1426]">
                      Instagram Promoters &amp; Influencers
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Monetize your audience trust by connecting founders and business owners from
                      your community.
                    </p>
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#0B1426]">
                      Social Media &amp; Page Administrators
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Turn inbound business inquiries and promotional partnerships into structured
                      referral commissions.
                    </p>
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#0B1426]">
                      Business Consultants &amp; Connectors
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Recommend DigWeb Expert to clients seeking dependable websites, storefronts,
                      and digital presence.
                    </p>
                  </div>
                </div>

                <div className="mt-8 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#A88232]" />
                  <span>
                    Your registration details are stored privately and used solely by DigWeb Expert
                    for official partner onboarding and referral coordination.
                  </span>
                </div>
              </div>

              {/* Right registration form card */}
              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:p-10">
                  <div className="border-b border-slate-100 pb-5">
                    <h3 className="font-display text-xl font-bold text-[#0B1426]">
                      Partner Application Details
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      All fields are required. Your joining date and time are recorded automatically.
                    </p>
                  </div>

                  {!isSupabaseConfigured && (
                    <div
                      role="status"
                      className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <div>
                        <p className="font-semibold">Supabase connection required</p>
                        <p className="mt-1 text-xs leading-relaxed text-amber-800">
                          Configure <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                          <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in your
                          environment secrets and apply <code className="font-mono">supabase/schema.sql</code>{' '}
                          to enable live partner registration.
                        </p>
                      </div>
                    </div>
                  )}

                  {errors.general && (
                    <div
                      role="alert"
                      className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <span>{errors.general}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                    {/* Full Name */}
                    <div>
                      <label
                        htmlFor="partner-full-name"
                        className="block text-sm font-medium text-slate-800"
                      >
                        Full Name <span className="text-red-600">*</span>
                      </label>
                      <div className="relative mt-1.5">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="partner-full-name"
                          type="text"
                          required
                          autoComplete="name"
                          placeholder="e.g., Aarav Patel"
                          value={form.full_name}
                          onChange={(e) => handleFieldChange('full_name', e.target.value)}
                          className={`min-h-[44px] w-full rounded-lg border bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                            errors.full_name
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                              : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                          }`}
                        />
                      </div>
                      {errors.full_name && (
                        <p className="mt-1.5 text-xs text-red-600">{errors.full_name}</p>
                      )}
                    </div>

                    {/* Instagram ID & Mobile Number */}
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="partner-instagram-id"
                          className="block text-sm font-medium text-slate-800"
                        >
                          Instagram ID <span className="text-red-600">*</span>
                        </label>
                        <div className="relative mt-1.5">
                          <Instagram className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            id="partner-instagram-id"
                            type="text"
                            required
                            placeholder="@yourhandle"
                            value={form.instagram_id}
                            onChange={(e) => handleFieldChange('instagram_id', e.target.value)}
                            className={`min-h-[44px] w-full rounded-lg border bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                              errors.instagram_id
                                ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                                : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                            }`}
                          />
                        </div>
                        {errors.instagram_id && (
                          <p className="mt-1.5 text-xs text-red-600">{errors.instagram_id}</p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="partner-phone"
                          className="block text-sm font-medium text-slate-800"
                        >
                          Mobile Number <span className="text-red-600">*</span>
                        </label>
                        <div className="relative mt-1.5">
                          <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            id="partner-phone"
                            type="tel"
                            required
                            autoComplete="tel"
                            placeholder="+91 98765 43210"
                            value={form.phone}
                            onChange={(e) => handleFieldChange('phone', e.target.value)}
                            className={`min-h-[44px] w-full rounded-lg border bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                              errors.phone
                                ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                                : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                            }`}
                          />
                        </div>
                        {errors.phone && (
                          <p className="mt-1.5 text-xs text-red-600">{errors.phone}</p>
                        )}
                      </div>
                    </div>

                    {/* Email Address */}
                    <div>
                      <label
                        htmlFor="partner-email"
                        className="block text-sm font-medium text-slate-800"
                      >
                        Email Address <span className="text-red-600">*</span>
                      </label>
                      <div className="relative mt-1.5">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="partner-email"
                          type="email"
                          required
                          autoComplete="email"
                          placeholder="name@example.com"
                          value={form.email}
                          onChange={(e) => handleFieldChange('email', e.target.value)}
                          className={`min-h-[44px] w-full rounded-lg border bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                            errors.email
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                              : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                          }`}
                        />
                      </div>
                      {errors.email && (
                        <p className="mt-1.5 text-xs text-red-600">{errors.email}</p>
                      )}
                    </div>

                    {/* Location */}
                    <div>
                      <label
                        htmlFor="partner-location"
                        className="block text-sm font-medium text-slate-800"
                      >
                        Location (City and State) <span className="text-red-600">*</span>
                      </label>
                      <div className="relative mt-1.5">
                        <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="partner-location"
                          type="text"
                          required
                          placeholder="e.g., Surat, Gujarat"
                          value={form.location}
                          onChange={(e) => handleFieldChange('location', e.target.value)}
                          className={`min-h-[44px] w-full rounded-lg border bg-white pl-10 pr-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                            errors.location
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                              : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                          }`}
                        />
                      </div>
                      {errors.location && (
                        <p className="mt-1.5 text-xs text-red-600">{errors.location}</p>
                      )}
                    </div>

                    {/* Consent Checkbox */}
                    <div className="pt-1">
                      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 transition-colors hover:border-slate-300">
                        <span className="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
                          <input
                            type="checkbox"
                            checked={form.consent_accepted}
                            onChange={(e) =>
                              handleFieldChange('consent_accepted', e.target.checked)
                            }
                            className="peer h-5 w-5 cursor-pointer appearance-none rounded border border-slate-300 bg-white checked:border-[#0B1426] checked:bg-[#0B1426] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B1426]"
                          />
                          <Check className="pointer-events-none absolute h-3.5 w-3.5 text-white opacity-0 peer-checked:opacity-100" />
                        </span>
                        <span className="text-xs leading-relaxed text-slate-600 sm:text-[13px]">
                          I consent to DigWeb Expert securely storing my registration information
                          and contacting me regarding official Referral Partner updates and
                          collaboration opportunities.
                        </span>
                      </label>
                      {errors.consent_accepted && (
                        <p className="mt-1.5 text-xs text-red-600">{errors.consent_accepted}</p>
                      )}
                    </div>

                    {/* Submit */}
                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B1426] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#13203B] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24A]"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            <span>Submitting Registration...</span>
                          </>
                        ) : (
                          <>
                            <span>Become a Referral Partner</span>
                            <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Professional Footer */}
      <footer className="border-t border-slate-200 bg-[#080F1E] text-slate-300">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-8 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-display text-base font-bold tracking-tight text-white">
              DigWeb Expert
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Official Referral Partner Portal · Digital Growth &amp; Web Solutions
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
            <span>© {new Date().getFullYear()} DigWeb Expert. All rights reserved.</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenFounderLogin}
              className="text-slate-400 underline-offset-4 transition-colors hover:text-[#DFC073] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24A]"
            >
              Founder Login
            </button>
          </div>
        </div>
      </footer>

      <CongratulationsModal open={showCongrats} onClose={() => setShowCongrats(false)} />
    </div>
  );
};
