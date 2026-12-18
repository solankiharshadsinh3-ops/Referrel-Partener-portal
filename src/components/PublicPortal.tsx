import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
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
  normalizeInstagramHandle,
  normalizePhoneDigits,
} from '../utils/validation';
import { LanguageSwitcher, useLanguage } from '../i18n/LanguageContext';
import type { PromoterGender } from '../types/portal';
import { CongratulationsModal } from './CongratulationsModal';

interface PublicPortalProps {
  onOpenFounderLogin: () => void;
}

interface FormState {
  full_name: string;
  gender: '' | PromoterGender;
  instagram_id: string;
  email: string;
  phone: string;
  location: string;
  consent_accepted: boolean;
}

interface FormErrors {
  full_name?: string;
  gender?: string;
  instagram_id?: string;
  email?: string;
  phone?: string;
  location?: string;
  consent_accepted?: string;
  general?: string;
}

const INITIAL_FORM: FormState = {
  full_name: '',
  gender: '',
  instagram_id: '',
  email: '',
  phone: '',
  location: '',
  consent_accepted: false,
};

export const PublicPortal: React.FC<PublicPortalProps> = ({ onOpenFounderLogin }) => {
  const { t } = useLanguage();
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showCongrats, setShowCongrats] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const lastSubmittedFingerprintRef = useRef<string | null>(null);
  const formSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      if (total <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / total)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const fieldChecks = useMemo(
    () => ({
      full_name: form.full_name.trim().length >= 2,
      gender: form.gender === 'Male' || form.gender === 'Female',
      instagram_id: isValidInstagramId(form.instagram_id),
      phone: isValidMobileNumber(form.phone),
      email: isValidEmail(form.email),
      location: form.location.trim().length >= 3,
    }),
    [form]
  );

  const completedFieldCount = useMemo(
    () => Object.values(fieldChecks).filter(Boolean).length,
    [fieldChecks]
  );

  const scrollToRegistration = () => {
    formSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const validate = (): FormErrors => {
    const nextErrors: FormErrors = {};

    if (form.full_name.trim().length < 2) {
      nextErrors.full_name = t.errFullName;
    }

    if (form.gender !== 'Male' && form.gender !== 'Female') {
      nextErrors.gender = t.errGender;
    }

    if (!isValidInstagramId(form.instagram_id)) {
      nextErrors.instagram_id = t.errInstagram;
    }

    if (!isValidEmail(form.email)) {
      nextErrors.email = t.errEmail;
    }

    if (!isValidMobileNumber(form.phone)) {
      nextErrors.phone = t.errPhone;
    }

    if (form.location.trim().length < 3) {
      nextErrors.location = t.errLocation;
    }

    if (!form.consent_accepted) {
      nextErrors.consent_accepted = t.errConsent;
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
        general: t.errDuplicateSession,
      });
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      await registerPromoter({
        ...form,
        gender: form.gender as PromoterGender,
      });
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
          general: t.errGenericSubmit,
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Hairline Reading Progress Bar */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-0.5 origin-left bg-[#C9A24A]"
        style={{ transform: `scaleX(${scrollProgress})` }}
      />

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
              {t.navProgram}
            </a>
            <a
              href="#how-it-works"
              className="hover:text-[#0B1426] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navHowItWorks}
            </a>
            <a
              href="#partners"
              className="hover:text-[#0B1426] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navWhoCanJoin}
            </a>
            <a
              href="#register"
              className="hover:text-[#0B1426] transition-colors whitespace-nowrap shrink-0"
            >
              {t.navRegistration}
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={scrollToRegistration}
              className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#0B1426] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13203B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24A] whitespace-nowrap shrink-0 sm:px-5 sm:text-sm"
            >
              {t.becomePartnerCta}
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
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold tracking-wider text-[#DFC073]">
                  {t.heroKicker}
                </p>
                <LanguageSwitcher variant="dark" />
              </div>
              <h1 className="font-display text-[clamp(2.15rem,3.8vw,3.3rem)] font-extrabold leading-[1.15] tracking-[-0.02em] text-white [text-wrap:balance]">
                {t.heroTitle}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-[17px]">
                {t.heroSubtitle}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={scrollToRegistration}
                  className="btn-gold-shine inline-flex min-h-[48px] items-center gap-2.5 rounded-lg bg-[#C9A24A] px-6 py-3 text-sm font-semibold text-[#080F1E] transition-colors hover:bg-[#DFC073] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#DFC073] whitespace-nowrap shrink-0"
                >
                  <span>{t.becomePartnerCta}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-6 text-xs text-slate-300">
                <span>{t.heroTrust1}</span>
                <span aria-hidden="true" className="text-[#C9A24A]">
                  ·
                </span>
                <span>{t.heroTrust2}</span>
                <span aria-hidden="true" className="text-[#C9A24A]">
                  ·
                </span>
                <span>{t.heroTrust3}</span>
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
                      {t.heroMediaTitle}
                    </div>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#080F1E]/85 via-[#080F1E]/20 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
                  <span className="font-medium text-white">{t.heroMediaTitle}</span>
                  <span className="text-[#DFC073]">{t.heroMediaTag}</span>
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
                {t.workflowKicker}
              </p>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.015em] text-[#0B1426] sm:text-3xl [text-wrap:balance]">
                {t.workflowTitle}
              </h2>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
              <div className="card-interactive rounded-xl border border-slate-200 bg-slate-50/70 p-6 hover:border-[#C9A24A]/60 hover:bg-white">
                <p className="font-display text-sm font-semibold text-[#A88232]">
                  {t.step1Label}
                </p>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#0B1426]">
                  {t.step1Title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{t.step1Desc}</p>
              </div>

              <div className="card-interactive rounded-xl border border-slate-200 bg-slate-50/70 p-6 hover:border-[#C9A24A]/60 hover:bg-white">
                <p className="font-display text-sm font-semibold text-[#A88232]">
                  {t.step2Label}
                </p>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#0B1426]">
                  {t.step2Title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{t.step2Desc}</p>
              </div>

              <div className="card-interactive rounded-xl border border-slate-200 bg-slate-50/70 p-6 hover:border-[#C9A24A]/60 hover:bg-white">
                <p className="font-display text-sm font-semibold text-[#A88232]">
                  {t.step3Label}
                </p>
                <h3 className="mt-3 font-display text-lg font-semibold text-[#0B1426]">
                  {t.step3Title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{t.step3Desc}</p>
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
                  {t.regKicker}
                </p>
                <h2 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.015em] text-[#0B1426] [text-wrap:balance]">
                  {t.regTitle}
                </h2>
                <p className="mt-4 text-base leading-relaxed text-slate-600">{t.regSubtitle}</p>

                <div className="mt-8 space-y-5 border-t border-slate-200 pt-7">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#0B1426]">
                      {t.role1Title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">{t.role1Desc}</p>
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#0B1426]">
                      {t.role2Title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">{t.role2Desc}</p>
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#0B1426]">
                      {t.role3Title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">{t.role3Desc}</p>
                  </div>
                </div>

                <div className="mt-8 flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#A88232]" />
                  <span>{t.privacyNote}</span>
                </div>

                {/* Partner FAQ Accordion */}
                <div className="mt-8 border-t border-slate-200 pt-7">
                  <p className="text-xs font-semibold tracking-wider text-[#A88232]">
                    {t.faqKicker}
                  </p>
                  <div className="mt-3 divide-y divide-slate-200 border-y border-slate-200">
                    {t.faqs.map((item, idx) => {
                      const isOpen = openFaqIndex === idx;
                      return (
                        <div key={item.q}>
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                            className="flex w-full items-center justify-between gap-3 py-3.5 text-left text-sm font-semibold text-[#0B1426] transition-colors hover:text-[#A88232]"
                          >
                            <span>{item.q}</span>
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                                isOpen ? 'rotate-180 text-[#A88232]' : ''
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <p className="pb-3.5 text-xs leading-relaxed text-slate-600">
                              {item.a}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right registration form card */}
              <div className="lg:col-span-7">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 lg:p-10">
                  <div className="border-b border-slate-100 pb-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-xl font-extrabold tracking-[-0.01em] text-[#0B1426]">
                        {t.formTitle}
                      </h3>
                      <LanguageSwitcher variant="light" />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm text-slate-500">{t.formSubtitle}</p>
                      <span className="text-xs font-medium text-slate-500 tabular-nums">
                        {t.detailsReadyTemplate.replace('{{count}}', String(completedFieldCount))}
                      </span>
                    </div>
                    <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full origin-left bg-[#C9A24A] transition-transform duration-200"
                        style={{ transform: `scaleX(${completedFieldCount / 6})` }}
                      />
                    </div>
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
                        {t.fullNameLabel} <span className="text-red-600">*</span>
                      </label>
                      <div className="relative mt-1.5">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="partner-full-name"
                          type="text"
                          required
                          autoComplete="name"
                          placeholder={t.fullNamePlaceholder}
                          value={form.full_name}
                          onChange={(e) => handleFieldChange('full_name', e.target.value)}
                          className={`min-h-[44px] w-full rounded-lg border bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                            errors.full_name
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                              : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                          }`}
                        />
                        {fieldChecks.full_name && !errors.full_name && (
                          <Check
                            aria-hidden="true"
                            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600"
                          />
                        )}
                      </div>
                      {errors.full_name && (
                        <p className="mt-1.5 text-xs text-red-600">{errors.full_name}</p>
                      )}
                    </div>

                    {/* Gender (Male / Female) */}
                    <div>
                      <label
                        htmlFor="partner-gender"
                        className="block text-sm font-medium text-slate-800"
                      >
                        {t.genderLabel} <span className="text-red-600">*</span>
                      </label>
                      <div className="relative mt-1.5">
                        <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <select
                          id="partner-gender"
                          required
                          value={form.gender}
                          onChange={(e) =>
                            handleFieldChange('gender', e.target.value as '' | PromoterGender)
                          }
                          className={`min-h-[44px] w-full appearance-none rounded-lg border bg-white pl-10 pr-10 py-2.5 text-sm transition-colors focus:outline-none focus:ring-2 ${
                            form.gender ? 'text-slate-900' : 'text-slate-400'
                          } ${
                            errors.gender
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                              : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                          }`}
                        >
                          <option value="">{t.genderPlaceholder}</option>
                          <option value="Male">{t.genderMale}</option>
                          <option value="Female">{t.genderFemale}</option>
                        </select>
                        <ChevronDown
                          aria-hidden="true"
                          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        />
                      </div>
                      {errors.gender && (
                        <p className="mt-1.5 text-xs text-red-600">{errors.gender}</p>
                      )}
                    </div>

                    {/* Instagram ID & Mobile Number */}
                    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="partner-instagram-id"
                          className="block text-sm font-medium text-slate-800"
                        >
                          {t.instagramLabel} <span className="text-red-600">*</span>
                        </label>
                        <div className="relative mt-1.5">
                          <Instagram className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            id="partner-instagram-id"
                            type="text"
                            required
                            placeholder={t.instagramPlaceholder}
                            value={form.instagram_id}
                            onChange={(e) => handleFieldChange('instagram_id', e.target.value)}
                            onBlur={() => {
                              if (form.instagram_id.trim()) {
                                handleFieldChange(
                                  'instagram_id',
                                  normalizeInstagramHandle(form.instagram_id)
                                );
                              }
                            }}
                            className={`min-h-[44px] w-full rounded-lg border bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                              errors.instagram_id
                                ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                                : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                            }`}
                          />
                          {fieldChecks.instagram_id && !errors.instagram_id && (
                            <Check
                              aria-hidden="true"
                              className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600"
                            />
                          )}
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
                          {t.phoneLabel} <span className="text-red-600">*</span>
                        </label>
                        <div className="relative mt-1.5">
                          <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                          <input
                            id="partner-phone"
                            type="tel"
                            required
                            autoComplete="tel"
                            placeholder={t.phonePlaceholder}
                            value={form.phone}
                            onChange={(e) => handleFieldChange('phone', e.target.value)}
                            className={`min-h-[44px] w-full rounded-lg border bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                              errors.phone
                                ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                                : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                            }`}
                          />
                          {fieldChecks.phone && !errors.phone && (
                            <Check
                              aria-hidden="true"
                              className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600"
                            />
                          )}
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
                        {t.emailLabel} <span className="text-red-600">*</span>
                      </label>
                      <div className="relative mt-1.5">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="partner-email"
                          type="email"
                          required
                          autoComplete="email"
                          placeholder={t.emailPlaceholder}
                          value={form.email}
                          onChange={(e) => handleFieldChange('email', e.target.value)}
                          className={`min-h-[44px] w-full rounded-lg border bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                            errors.email
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                              : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                          }`}
                        />
                        {fieldChecks.email && !errors.email && (
                          <Check
                            aria-hidden="true"
                            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600"
                          />
                        )}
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
                        {t.locationLabel} <span className="text-red-600">*</span>
                      </label>
                      <div className="relative mt-1.5">
                        <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                          id="partner-location"
                          type="text"
                          required
                          placeholder={t.locationPlaceholder}
                          value={form.location}
                          onChange={(e) => handleFieldChange('location', e.target.value)}
                          className={`min-h-[44px] w-full rounded-lg border bg-white pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                            errors.location
                              ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                              : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                          }`}
                        />
                        {fieldChecks.location && !errors.location && (
                          <Check
                            aria-hidden="true"
                            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600"
                          />
                        )}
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
                          {t.consentText}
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
                            <span>{t.submittingBtn}</span>
                          </>
                        ) : (
                          <>
                            <span>{t.becomePartnerCta}</span>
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
            <p className="mt-1 text-xs text-slate-400">{t.footerTagline}</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
            <span>
              {t.footerCopyrightPrefix} {new Date().getFullYear()} {t.footerRights}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenFounderLogin}
              className="text-slate-400 underline-offset-4 transition-colors hover:text-[#DFC073] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24A]"
            >
              {t.adminPanelLink}
            </button>
          </div>
        </div>
      </footer>

      <CongratulationsModal open={showCongrats} onClose={() => setShowCongrats(false)} />
    </div>
  );
};
