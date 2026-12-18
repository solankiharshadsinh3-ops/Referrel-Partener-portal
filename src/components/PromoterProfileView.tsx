import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  IndianRupee,
  Instagram,
  Loader2,
  Mail,
  MapPin,
  Phone,
  PlusCircle,
  Search,
  Trash2,
} from 'lucide-react';
import {
  createReferral,
  deleteReferral,
  PortalServiceError,
  updateReferral,
  updateReferralPaymentStatus,
} from '../lib/supabase';
import type {
  CommissionType,
  PaymentStatus,
  Promoter,
  ReferralWithPromoter,
} from '../types/portal';
import { exportReferralsCsv, exportReferralsExcel } from '../utils/export';
import {
  formatCurrencyINR,
  formatDateOnly,
  formatDateTime,
  formatTimeOnly,
  isValidMobileNumber,
} from '../utils/validation';

interface PromoterProfileViewProps {
  promoter: Promoter;
  referrals: ReferralWithPromoter[];
  onBack: () => void;
  onReferralCreated: (referral: ReferralWithPromoter) => void;
  onReferralUpdated: (referral: ReferralWithPromoter) => void;
  onStatusUpdated: (id: string, status: PaymentStatus) => void;
  onReferralDeleted: (id: string) => void;
}

interface ReferralFormState {
  business_name: string;
  business_category: string;
  client_phone: string;
  commission_type: CommissionType;
  commission_percentage: string;
  commission_amount: string;
  referral_date: string;
  payment_status: PaymentStatus;
  referral_description: string;
}

const getBlankForm = (): ReferralFormState => ({
  business_name: '',
  business_category: 'Website Development',
  client_phone: '',
  commission_type: 'Normal Commission',
  commission_percentage: '',
  commission_amount: '',
  referral_date: new Date().toISOString().slice(0, 10),
  payment_status: 'Pending',
  referral_description: '',
});

const CATEGORY_SUGGESTIONS = [
  'Website Development',
  'E-Commerce Store',
  'Digital Marketing',
  'SEO & Lead Generation',
  'Social Media Branding',
  'Custom Web Application',
  'Real Estate',
  'Healthcare / Clinic',
  'Hospitality & Restaurant',
  'Retail & Local Business',
];

export const PromoterProfileView: React.FC<PromoterProfileViewProps> = ({
  promoter,
  referrals,
  onBack,
  onReferralCreated,
  onReferralUpdated,
  onStatusUpdated,
  onReferralDeleted,
}) => {
  const [copiedPhone, setCopiedPhone] = useState(false);

  // Add / Edit Referral Form State
  const [editingReferral, setEditingReferral] = useState<ReferralWithPromoter | null>(null);
  const [form, setForm] = useState<ReferralFormState>(getBlankForm);
  const [formErrors, setFormErrors] = useState<
    Partial<Record<keyof ReferralFormState | 'general', string>>
  >({});
  const [isSaving, setIsSaving] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // History Filters
  const [historySearch, setHistorySearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | CommissionType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const formCardRef = useRef<HTMLDivElement | null>(null);

  const promoterReferrals = useMemo(
    () =>
      referrals
        .filter((r) => r.promoter_id === promoter.id)
        .sort(
          (a, b) =>
            new Date(b.referral_date).getTime() - new Date(a.referral_date).getTime() ||
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        ),
    [referrals, promoter.id]
  );

  // Auto-calculated metrics strictly from saved Supabase records
  const summary = useMemo(() => {
    let totalCommission = 0;
    let paidCommission = 0;
    let pendingCommission = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let normalCount = 0;
    let specialCount = 0;

    for (const r of promoterReferrals) {
      const amt = Number(r.commission_amount) || 0;
      totalCommission += amt;
      if (r.payment_status === 'Paid') {
        paidCommission += amt;
        paidCount += 1;
      } else {
        pendingCommission += amt;
        pendingCount += 1;
      }
      if (r.commission_type === 'Normal Commission') {
        normalCount += 1;
      } else {
        specialCount += 1;
      }
    }

    return {
      totalReferrals: promoterReferrals.length,
      totalCommission,
      paidCommission,
      pendingCommission,
      paidCount,
      pendingCount,
      normalCount,
      specialCount,
    };
  }, [promoterReferrals]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return promoterReferrals.filter((r) => {
      if (typeFilter !== 'all' && r.commission_type !== typeFilter) return false;
      if (statusFilter !== 'all' && r.payment_status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.referral_id.toLowerCase().includes(q) ||
        r.business_name.toLowerCase().includes(q) ||
        r.business_category.toLowerCase().includes(q) ||
        r.client_phone.toLowerCase().includes(q) ||
        (r.referral_description || '').toLowerCase().includes(q)
      );
    });
  }, [promoterReferrals, historySearch, typeFilter, statusFilter]);

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(promoter.phone);
      setCopiedPhone(true);
      window.setTimeout(() => setCopiedPhone(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = promoter.phone;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedPhone(true);
      window.setTimeout(() => setCopiedPhone(false), 1800);
    }
  };

  const handleFieldChange = <K extends keyof ReferralFormState>(
    field: K,
    value: ReferralFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field] || formErrors.general) {
      setFormErrors((prev) => ({ ...prev, [field]: undefined, general: undefined }));
    }
    if (feedbackBanner) {
      setFeedbackBanner(null);
    }
  };

  const startEditing = (record: ReferralWithPromoter) => {
    setEditingReferral(record);
    setFormErrors({});
    setFeedbackBanner(null);
    setForm({
      business_name: record.business_name,
      business_category: record.business_category,
      client_phone: record.client_phone,
      commission_type: record.commission_type,
      commission_percentage: String(record.commission_percentage),
      commission_amount: String(record.commission_amount),
      referral_date: record.referral_date,
      payment_status: record.payment_status,
      referral_description: record.referral_description || '',
    });
    formCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const resetForm = () => {
    setEditingReferral(null);
    setForm(getBlankForm());
    setFormErrors({});
  };

  const validateForm = () => {
    const next: Partial<Record<keyof ReferralFormState | 'general', string>> = {};
    if (form.business_name.trim().length < 2) {
      next.business_name = 'Enter the business or client name (at least 2 characters).';
    }
    if (form.business_category.trim().length < 2) {
      next.business_category = 'Enter a business category (at least 2 characters).';
    }
    if (!isValidMobileNumber(form.client_phone)) {
      next.client_phone = 'Enter a valid 10 to 15 digit client mobile number.';
    }
    const pct = Number(form.commission_percentage);
    if (
      form.commission_percentage.trim() === '' ||
      Number.isNaN(pct) ||
      pct < 0 ||
      pct > 100
    ) {
      next.commission_percentage = 'Enter a commission percentage between 0 and 100.';
    }
    const amt = Number(form.commission_amount);
    if (form.commission_amount.trim() === '' || Number.isNaN(amt) || amt < 0) {
      next.commission_amount = 'Enter a valid commission amount in INR (0 or greater).';
    }
    if (!form.referral_date) {
      next.referral_date = 'Select a referral date.';
    }
    return next;
  };

  const handleSaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const errs = validateForm();
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      return;
    }

    setIsSaving(true);
    setFormErrors({});
    setFeedbackBanner(null);

    const payload = {
      promoter_id: promoter.id,
      business_name: form.business_name,
      business_category: form.business_category,
      client_phone: form.client_phone,
      referral_description: form.referral_description,
      commission_type: form.commission_type,
      commission_percentage: Number(form.commission_percentage),
      commission_amount: Number(form.commission_amount),
      referral_date: form.referral_date,
      payment_status: form.payment_status,
    };

    try {
      if (editingReferral) {
        const updated = await updateReferral(editingReferral.id, payload);
        onReferralUpdated(updated);
        setFeedbackBanner(
          `Updated referral ${updated.referral_id} (${updated.business_name}) in Supabase.`
        );
        resetForm();
      } else {
        const created = await createReferral(payload);
        onReferralCreated(created);
        setFeedbackBanner(
          `Saved new referral ${created.referral_id} (${created.business_name}) for ${promoter.full_name}.`
        );
        resetForm();
      }
    } catch (err) {
      if (err instanceof PortalServiceError) {
        setFormErrors({ general: err.message });
      } else {
        setFormErrors({ general: 'Unable to save referral record. Please try again.' });
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStatus = async (record: ReferralWithPromoter) => {
    if (updatingStatusId) return;
    const nextStatus: PaymentStatus = record.payment_status === 'Paid' ? 'Pending' : 'Paid';
    setUpdatingStatusId(record.id);
    try {
      await updateReferralPaymentStatus(record.id, nextStatus);
      onStatusUpdated(record.id, nextStatus);
    } catch (err) {
      if (err instanceof PortalServiceError) {
        setFormErrors({ general: err.message });
      } else {
        setFormErrors({ general: 'Unable to update payment status right now.' });
      }
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleConfirmDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    try {
      await deleteReferral(id);
      onReferralDeleted(id);
      if (editingReferral?.id === id) {
        resetForm();
      }
      setConfirmDeleteId(null);
      setFeedbackBanner('Referral entry removed from Supabase.');
    } catch (err) {
      if (err instanceof PortalServiceError) {
        setFormErrors({ general: err.message });
      } else {
        setFormErrors({ general: 'Unable to delete referral record right now.' });
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportExcel = async () => {
    if (filteredHistory.length === 0 || isExportingExcel) return;
    setIsExportingExcel(true);
    try {
      await exportReferralsExcel(filteredHistory);
    } finally {
      setIsExportingExcel(false);
    }
  };

  return (
    <div className="animate-fade-up space-y-6">
      {/* Top Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] w-fit items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Registered Promoters</span>
        </button>

        {promoterReferrals.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={filteredHistory.length === 0}
              onClick={() => exportReferralsCsv(filteredHistory)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              disabled={filteredHistory.length === 0 || isExportingExcel}
              onClick={handleExportExcel}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0B1426] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#13203B] disabled:opacity-50 whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#DFC073]" />
              <span>{isExportingExcel ? 'Exporting...' : 'Export Excel'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Promoter Profile Identity Card */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="bg-[#0B1426] px-6 py-6 text-white sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="font-mono text-xs font-medium text-[#DFC073]">
                {promoter.promoter_id}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
                {promoter.full_name}
              </h2>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <Instagram className="h-3.5 w-3.5 text-[#DFC073]" />
                  {promoter.instagram_id}
                </span>
                {promoter.gender && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{promoter.gender}</span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#DFC073]" />
                  {promoter.location}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-xs tabular-nums sm:text-right">
              <p className="text-slate-300">Joined Automatically</p>
              <p className="mt-0.5 font-semibold text-white">
                {formatDateOnly(promoter.joined_at)} · {formatTimeOnly(promoter.joined_at)}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 divide-y divide-slate-100 border-t border-slate-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-center gap-3 px-6 py-4">
            <Mail className="h-4 w-4 shrink-0 text-slate-400" />
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Email Address</p>
              <p className="truncate text-sm font-medium text-slate-900">{promoter.email}</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 px-6 py-4">
            <div className="flex items-center gap-3 min-w-0">
              <Phone className="h-4 w-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <p className="text-xs text-slate-500">Mobile Number</p>
                <p className="font-mono text-sm font-medium text-slate-900 tabular-nums">
                  {promoter.phone}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyPhone}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0"
            >
              {copiedPhone ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-3 px-6 py-4">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <div>
              <p className="text-xs text-slate-500">Partner Consent</p>
              <p className="text-sm font-medium text-emerald-700">
                {promoter.consent_accepted ? 'Verified & Recorded' : 'Pending'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Auto-Calculated Promoter Referral & Commission Summary */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Total Number of Referrals</p>
            <FileSpreadsheet className="h-4 w-4 text-[#0B1426]" />
          </div>
          <p className="mt-2.5 font-display text-2xl font-bold text-[#0B1426] tabular-nums">
            {summary.totalReferrals}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {summary.normalCount} Normal · {summary.specialCount} Special Offer
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Total Commission Earned</p>
            <IndianRupee className="h-4 w-4 text-[#0B1426]" />
          </div>
          <p className="mt-2.5 font-display text-2xl font-bold text-[#0B1426] tabular-nums">
            {formatCurrencyINR(summary.totalCommission)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Calculated from saved records</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Paid Commission</p>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2.5 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {formatCurrencyINR(summary.paidCommission)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {summary.paidCount} paid {summary.paidCount === 1 ? 'entry' : 'entries'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Pending Commission</p>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2.5 font-display text-2xl font-bold text-amber-700 tabular-nums">
            {formatCurrencyINR(summary.pendingCommission)}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {summary.pendingCount} pending {summary.pendingCount === 1 ? 'entry' : 'entries'}
          </p>
        </div>
      </div>

      {/* Dedicated Referral & Commission Management Form */}
      <div
        ref={formCardRef}
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
      >
        <div className="flex flex-col gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-lg font-bold text-[#0B1426]">
              {editingReferral
                ? `Edit Referral Record (${editingReferral.referral_id})`
                : 'Referral & Commission Management'}
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              {editingReferral
                ? `Updating saved referral entry linked to ${promoter.full_name}.`
                : `Manually add a client referral and commission entry linked to ${promoter.full_name} (${promoter.promoter_id}).`}
            </p>
          </div>
          {editingReferral && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-slate-600 hover:text-[#0B1426] self-start sm:self-center"
            >
              Switch to Add New Referral
            </button>
          )}
        </div>

        {feedbackBanner && (
          <div
            role="status"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <span>{feedbackBanner}</span>
          </div>
        )}

        {formErrors.general && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{formErrors.general}</span>
          </div>
        )}

        <form onSubmit={handleSaveSubmit} noValidate className="mt-5 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* Business / Client Name */}
            <div>
              <label
                htmlFor="profile-business-name"
                className="block text-xs font-semibold text-slate-700"
              >
                Business / Client Name <span className="text-red-600">*</span>
              </label>
              <input
                id="profile-business-name"
                type="text"
                placeholder="e.g., Horizon Dental Care"
                value={form.business_name}
                onChange={(e) => handleFieldChange('business_name', e.target.value)}
                className={`mt-1.5 min-h-[42px] w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  formErrors.business_name
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                    : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                }`}
              />
              {formErrors.business_name && (
                <p className="mt-1 text-xs text-red-600">{formErrors.business_name}</p>
              )}
            </div>

            {/* Business Category */}
            <div>
              <label
                htmlFor="profile-business-category"
                className="block text-xs font-semibold text-slate-700"
              >
                Business Category <span className="text-red-600">*</span>
              </label>
              <input
                id="profile-business-category"
                type="text"
                list="promoter-profile-categories"
                placeholder="e.g., Website Development"
                value={form.business_category}
                onChange={(e) => handleFieldChange('business_category', e.target.value)}
                className={`mt-1.5 min-h-[42px] w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  formErrors.business_category
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                    : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                }`}
              />
              <datalist id="promoter-profile-categories">
                {CATEGORY_SUGGESTIONS.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
              {formErrors.business_category && (
                <p className="mt-1 text-xs text-red-600">{formErrors.business_category}</p>
              )}
            </div>

            {/* Client Mobile Number */}
            <div>
              <label
                htmlFor="profile-client-phone"
                className="block text-xs font-semibold text-slate-700"
              >
                Client Mobile Number <span className="text-red-600">*</span>
              </label>
              <input
                id="profile-client-phone"
                type="tel"
                placeholder="+91 98765 43210"
                value={form.client_phone}
                onChange={(e) => handleFieldChange('client_phone', e.target.value)}
                className={`mt-1.5 min-h-[42px] w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  formErrors.client_phone
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                    : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                }`}
              />
              {formErrors.client_phone && (
                <p className="mt-1 text-xs text-red-600">{formErrors.client_phone}</p>
              )}
            </div>

            {/* Commission Type */}
            <div>
              <label
                htmlFor="profile-commission-type"
                className="block text-xs font-semibold text-slate-700"
              >
                Commission Type <span className="text-red-600">*</span>
              </label>
              <select
                id="profile-commission-type"
                value={form.commission_type}
                onChange={(e) =>
                  handleFieldChange('commission_type', e.target.value as CommissionType)
                }
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
              >
                <option value="Normal Commission">Normal Commission</option>
                <option value="Special Offer Commission">Special Offer Commission</option>
              </select>
            </div>

            {/* Commission Percentage (%) */}
            <div>
              <label
                htmlFor="profile-commission-pct"
                className="block text-xs font-semibold text-slate-700"
              >
                Commission Percentage (%) <span className="text-red-600">*</span>
              </label>
              <input
                id="profile-commission-pct"
                type="number"
                min="0"
                max="100"
                step="0.01"
                placeholder="e.g., 10"
                value={form.commission_percentage}
                onChange={(e) => handleFieldChange('commission_percentage', e.target.value)}
                className={`mt-1.5 min-h-[42px] w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 ${
                  formErrors.commission_percentage
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                    : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                }`}
              />
              {formErrors.commission_percentage && (
                <p className="mt-1 text-xs text-red-600">{formErrors.commission_percentage}</p>
              )}
            </div>

            {/* Commission Amount (₹) */}
            <div>
              <label
                htmlFor="profile-commission-amount"
                className="block text-xs font-semibold text-slate-700"
              >
                Commission Amount (₹) <span className="text-red-600">*</span>
              </label>
              <input
                id="profile-commission-amount"
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g., 5000"
                value={form.commission_amount}
                onChange={(e) => handleFieldChange('commission_amount', e.target.value)}
                className={`mt-1.5 min-h-[42px] w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 ${
                  formErrors.commission_amount
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                    : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                }`}
              />
              {formErrors.commission_amount && (
                <p className="mt-1 text-xs text-red-600">{formErrors.commission_amount}</p>
              )}
            </div>

            {/* Referral Date */}
            <div>
              <label
                htmlFor="profile-referral-date"
                className="block text-xs font-semibold text-slate-700"
              >
                Referral Date <span className="text-red-600">*</span>
              </label>
              <input
                id="profile-referral-date"
                type="date"
                value={form.referral_date}
                onChange={(e) => handleFieldChange('referral_date', e.target.value)}
                className={`mt-1.5 min-h-[42px] w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                  formErrors.referral_date
                    ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                    : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                }`}
              />
              {formErrors.referral_date && (
                <p className="mt-1 text-xs text-red-600">{formErrors.referral_date}</p>
              )}
            </div>

            {/* Payment Status */}
            <div>
              <label
                htmlFor="profile-payment-status"
                className="block text-xs font-semibold text-slate-700"
              >
                Payment Status <span className="text-red-600">*</span>
              </label>
              <select
                id="profile-payment-status"
                value={form.payment_status}
                onChange={(e) =>
                  handleFieldChange('payment_status', e.target.value as PaymentStatus)
                }
                className="mt-1.5 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
              >
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
              </select>
            </div>

            {/* Admin Notes */}
            <div className="sm:col-span-2 lg:col-span-3">
              <label
                htmlFor="profile-admin-notes"
                className="block text-xs font-semibold text-slate-700"
              >
                Admin Notes
              </label>
              <textarea
                id="profile-admin-notes"
                rows={2}
                placeholder="Optional admin notes about deal scope, special offer agreement, or payout reference..."
                value={form.referral_description}
                onChange={(e) => handleFieldChange('referral_description', e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={resetForm}
              disabled={isSaving}
              className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {editingReferral ? 'Cancel Edit' : 'Clear'}
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#0B1426] px-6 py-2 text-sm font-semibold text-white hover:bg-[#13203B] disabled:opacity-60"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <PlusCircle className="h-4 w-4 text-[#DFC073]" />
                  <span>{editingReferral ? 'Save Changes' : 'Save Referral & Commission'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Complete Referral History for This Promoter */}
      <div className="rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0B1426]">
                Complete Referral History ({promoterReferrals.length})
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                All referral and commission records permanently linked to {promoter.full_name}.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:w-auto">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search client or notes..."
                  aria-label="Search promoter referrals"
                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:border-[#0B1426] focus:outline-none"
                />
              </div>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | CommissionType)}
                aria-label="Filter referral history by commission type"
                className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B1426] focus:outline-none"
              >
                <option value="all">All Commission Types</option>
                <option value="Normal Commission">Normal Commission</option>
                <option value="Special Offer Commission">Special Offer Commission</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | PaymentStatus)}
                aria-label="Filter referral history by payment status"
                className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-[#0B1426] focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
              </select>
            </div>
          </div>
        </div>

        {filteredHistory.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="font-display text-sm font-semibold text-slate-800">
              {promoterReferrals.length === 0
                ? 'No referral history recorded yet'
                : 'No referrals match your filters'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {promoterReferrals.length === 0
                ? 'Use the form above to add the first referral and commission entry for this promoter.'
                : 'Clear or adjust your search and filter selections.'}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3 whitespace-nowrap">Referral ID</th>
                    <th className="px-4 py-3 whitespace-nowrap">Business / Client</th>
                    <th className="px-4 py-3 whitespace-nowrap">Commission Type</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Rate (%)</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Amount (₹)</th>
                    <th className="px-4 py-3 whitespace-nowrap">Referral Date</th>
                    <th className="px-4 py-3 whitespace-nowrap">Payment Status</th>
                    <th className="px-4 py-3">Admin Notes</th>
                    <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0B1426] whitespace-nowrap">
                        {item.referral_id}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{item.business_name}</p>
                        <p className="text-xs text-slate-500">
                          {item.business_category} · {item.client_phone}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                        {item.commission_type}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {item.commission_percentage}%
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-[#0B1426] tabular-nums whitespace-nowrap">
                        {formatCurrencyINR(item.commission_amount)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        <div>{formatDateOnly(item.referral_date)}</div>
                        <div className="text-[11px] text-slate-400">
                          Saved {formatDateTime(item.created_at)}
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={updatingStatusId === item.id}
                          onClick={() => handleToggleStatus(item)}
                          title="Click to toggle Pending / Paid"
                          className={`inline-flex min-h-[28px] items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                            item.payment_status === 'Paid'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          }`}
                        >
                          {updatingStatusId === item.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3" />
                          )}
                          <span>{item.payment_status}</span>
                        </button>
                      </td>
                      <td className="max-w-[220px] px-4 py-3 text-xs text-slate-600">
                        <p className="line-clamp-2">
                          {item.referral_description || '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {confirmDeleteId === item.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === item.id}
                              onClick={() => handleConfirmDelete(item.id)}
                              className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
                            >
                              {deletingId === item.id ? '...' : 'Delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEditing(item)}
                              aria-label={`Edit ${item.referral_id}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0B1426]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              aria-label={`Delete ${item.referral_id}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile & Tablet Cards */}
            <div className="divide-y divide-slate-100 lg:hidden">
              {filteredHistory.map((item) => (
                <div key={item.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-[#A88232]">
                        {item.referral_id}
                      </p>
                      <h4 className="mt-0.5 truncate font-display text-base font-bold text-[#0B1426]">
                        {item.business_name}
                      </h4>
                      <p className="text-xs text-slate-500">
                        {item.business_category} · {item.client_phone}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={updatingStatusId === item.id}
                      onClick={() => handleToggleStatus(item)}
                      className={`inline-flex min-h-[28px] items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold shrink-0 ${
                        item.payment_status === 'Paid'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                    >
                      {item.payment_status}
                    </button>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Commission</span>
                      <span className="font-semibold text-[#0B1426]">
                        {formatCurrencyINR(item.commission_amount)} ({item.commission_percentage}%)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Type</span>
                      <span>{item.commission_type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Referral Date</span>
                      <span>{formatDateOnly(item.referral_date)}</span>
                    </div>
                    {item.referral_description && (
                      <div className="rounded-lg bg-slate-50 p-2.5 text-slate-700">
                        <span className="block text-[11px] font-medium text-slate-400">
                          Admin Notes
                        </span>
                        {item.referral_description}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    {confirmDeleteId === item.id ? (
                      <>
                        <button
                          type="button"
                          disabled={deletingId === item.id}
                          onClick={() => handleConfirmDelete(item.id)}
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                        >
                          {deletingId === item.id ? 'Deleting...' : 'Confirm Delete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditing(item)}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-[#0B1426] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#13203B]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
