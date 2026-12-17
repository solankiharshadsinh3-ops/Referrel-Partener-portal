import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  PlusCircle,
} from 'lucide-react';
import { createReferral, PortalServiceError } from '../lib/supabase';
import type {
  CommissionType,
  PaymentStatus,
  Promoter,
  ReferralWithPromoter,
} from '../types/portal';
import { isValidMobileNumber } from '../utils/validation';

interface ReferralManagementSectionProps {
  promoters: Promoter[];
  onReferralCreated: (referral: ReferralWithPromoter) => void;
  onViewRecords: () => void;
}

interface ReferralFormState {
  promoter_id: string;
  business_name: string;
  business_category: string;
  client_phone: string;
  referral_description: string;
  commission_type: CommissionType;
  commission_percentage: string;
  commission_amount: string;
  referral_date: string;
  payment_status: PaymentStatus;
}

const getInitialState = (): ReferralFormState => ({
  promoter_id: '',
  business_name: '',
  business_category: '',
  client_phone: '',
  referral_description: '',
  commission_type: 'Normal Commission',
  commission_percentage: '',
  commission_amount: '',
  referral_date: new Date().toISOString().slice(0, 10),
  payment_status: 'Pending',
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

export const ReferralManagementSection: React.FC<ReferralManagementSectionProps> = ({
  promoters,
  onReferralCreated,
  onViewRecords,
}) => {
  const [form, setForm] = useState<ReferralFormState>(getInitialState);
  const [errors, setErrors] = useState<Partial<Record<keyof ReferralFormState | 'general', string>>>(
    {}
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [savedReferral, setSavedReferral] = useState<ReferralWithPromoter | null>(null);

  const handleFieldChange = <K extends keyof ReferralFormState>(
    field: K,
    value: ReferralFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field] || errors.general) {
      setErrors((prev) => ({ ...prev, [field]: undefined, general: undefined }));
    }
    if (savedReferral) {
      setSavedReferral(null);
    }
  };

  const validate = () => {
    const next: Partial<Record<keyof ReferralFormState | 'general', string>> = {};

    if (!form.promoter_id) {
      next.promoter_id = 'Please select a registered promoter.';
    }
    if (form.business_name.trim().length < 2) {
      next.business_name = 'Please enter the business or client name.';
    }
    if (form.business_category.trim().length < 2) {
      next.business_category = 'Please enter the business category.';
    }
    if (!isValidMobileNumber(form.client_phone)) {
      next.client_phone = 'Please enter a valid 10 to 15 digit client mobile number.';
    }

    const pct = Number(form.commission_percentage);
    if (
      form.commission_percentage.trim() === '' ||
      Number.isNaN(pct) ||
      pct < 0 ||
      pct > 100
    ) {
      next.commission_percentage = 'Enter a valid commission percentage between 0 and 100.';
    }

    const amt = Number(form.commission_amount);
    if (form.commission_amount.trim() === '' || Number.isNaN(amt) || amt < 0) {
      next.commission_amount = 'Enter a valid commission amount in INR (0 or greater).';
    }

    if (!form.referral_date) {
      next.referral_date = 'Please select the referral date.';
    }

    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    setErrors({});
    setSavedReferral(null);

    try {
      const created = await createReferral({
        promoter_id: form.promoter_id,
        business_name: form.business_name,
        business_category: form.business_category,
        client_phone: form.client_phone,
        referral_description: form.referral_description,
        commission_type: form.commission_type,
        commission_percentage: Number(form.commission_percentage),
        commission_amount: Number(form.commission_amount),
        referral_date: form.referral_date,
        payment_status: form.payment_status,
      });
      onReferralCreated(created);
      setSavedReferral(created);
      setForm(getInitialState());
    } catch (err) {
      if (err instanceof PortalServiceError) {
        setErrors({ general: err.message });
      } else {
        setErrors({ general: 'Unable to save referral record. Please try again.' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setForm(getInitialState());
    setErrors({});
    setSavedReferral(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0B1426]">
            Referral Management
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Manually record verified client referrals and set agreed commission terms for registered
            promoters.
          </p>
        </div>

        <button
          type="button"
          onClick={onViewRecords}
          className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          View Referral Records
        </button>
      </div>

      {savedReferral && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <div>
              <p className="font-semibold">
                Referral {savedReferral.referral_id} saved successfully
              </p>
              <p className="mt-0.5 text-xs text-emerald-800">
                Linked to {savedReferral.promoter?.full_name ?? 'selected promoter'} for{' '}
                {savedReferral.business_name}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onViewRecords}
            className="inline-flex min-h-[36px] items-center justify-center rounded-lg bg-emerald-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 whitespace-nowrap shrink-0"
          >
            Open Referral Records
          </button>
        </div>
      )}

      {errors.general && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <span>{errors.general}</span>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        {promoters.length === 0 ? (
          <div className="py-8 text-center">
            <p className="font-display text-base font-semibold text-slate-800">
              No registered promoters available yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              At least one promoter must register on the public portal before a referral entry can
              be linked.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {/* 1. Select Promoter */}
              <div className="md:col-span-2">
                <label
                  htmlFor="ref-promoter"
                  className="block text-sm font-medium text-slate-800"
                >
                  Select Promoter <span className="text-red-600">*</span>
                </label>
                <select
                  id="ref-promoter"
                  value={form.promoter_id}
                  onChange={(e) => handleFieldChange('promoter_id', e.target.value)}
                  className={`mt-1.5 min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                    errors.promoter_id
                      ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                  }`}
                >
                  <option value="">-- Choose a registered promoter --</option>
                  {promoters.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.full_name} ({p.instagram_id}) — {p.promoter_id}
                    </option>
                  ))}
                </select>
                {errors.promoter_id && (
                  <p className="mt-1.5 text-xs text-red-600">{errors.promoter_id}</p>
                )}
              </div>

              {/* 2. Business / Client Name */}
              <div>
                <label
                  htmlFor="ref-business-name"
                  className="block text-sm font-medium text-slate-800"
                >
                  Business / Client Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="ref-business-name"
                  type="text"
                  placeholder="e.g., Horizon Dental Care"
                  value={form.business_name}
                  onChange={(e) => handleFieldChange('business_name', e.target.value)}
                  className={`mt-1.5 min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    errors.business_name
                      ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                  }`}
                />
                {errors.business_name && (
                  <p className="mt-1.5 text-xs text-red-600">{errors.business_name}</p>
                )}
              </div>

              {/* 3. Business Category */}
              <div>
                <label
                  htmlFor="ref-business-category"
                  className="block text-sm font-medium text-slate-800"
                >
                  Business Category <span className="text-red-600">*</span>
                </label>
                <input
                  id="ref-business-category"
                  type="text"
                  list="business-category-suggestions"
                  placeholder="e.g., Website Development"
                  value={form.business_category}
                  onChange={(e) => handleFieldChange('business_category', e.target.value)}
                  className={`mt-1.5 min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    errors.business_category
                      ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                  }`}
                />
                <datalist id="business-category-suggestions">
                  {CATEGORY_SUGGESTIONS.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
                {errors.business_category && (
                  <p className="mt-1.5 text-xs text-red-600">{errors.business_category}</p>
                )}
              </div>

              {/* 4. Client Mobile Number */}
              <div>
                <label
                  htmlFor="ref-client-phone"
                  className="block text-sm font-medium text-slate-800"
                >
                  Client Mobile Number <span className="text-red-600">*</span>
                </label>
                <input
                  id="ref-client-phone"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={form.client_phone}
                  onChange={(e) => handleFieldChange('client_phone', e.target.value)}
                  className={`mt-1.5 min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    errors.client_phone
                      ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                  }`}
                />
                {errors.client_phone && (
                  <p className="mt-1.5 text-xs text-red-600">{errors.client_phone}</p>
                )}
              </div>

              {/* 9. Referral Date */}
              <div>
                <label
                  htmlFor="ref-date"
                  className="block text-sm font-medium text-slate-800"
                >
                  Referral Date <span className="text-red-600">*</span>
                </label>
                <input
                  id="ref-date"
                  type="date"
                  value={form.referral_date}
                  onChange={(e) => handleFieldChange('referral_date', e.target.value)}
                  className={`mt-1.5 min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                    errors.referral_date
                      ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                  }`}
                />
                {errors.referral_date && (
                  <p className="mt-1.5 text-xs text-red-600">{errors.referral_date}</p>
                )}
              </div>

              {/* 6. Commission Type */}
              <div>
                <label
                  htmlFor="ref-commission-type"
                  className="block text-sm font-medium text-slate-800"
                >
                  Commission Type <span className="text-red-600">*</span>
                </label>
                <select
                  id="ref-commission-type"
                  value={form.commission_type}
                  onChange={(e) =>
                    handleFieldChange('commission_type', e.target.value as CommissionType)
                  }
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
                >
                  <option value="Normal Commission">Normal Commission</option>
                  <option value="Special Offer Commission">Special Offer Commission</option>
                </select>
              </div>

              {/* 10. Payment Status */}
              <div>
                <label
                  htmlFor="ref-payment-status"
                  className="block text-sm font-medium text-slate-800"
                >
                  Payment Status <span className="text-red-600">*</span>
                </label>
                <select
                  id="ref-payment-status"
                  value={form.payment_status}
                  onChange={(e) =>
                    handleFieldChange('payment_status', e.target.value as PaymentStatus)
                  }
                  className="mt-1.5 min-h-[44px] w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
                >
                  <option value="Pending">Pending</option>
                  <option value="Paid">Paid</option>
                </select>
              </div>

              {/* 7. Commission Percentage */}
              <div>
                <label
                  htmlFor="ref-commission-pct"
                  className="block text-sm font-medium text-slate-800"
                >
                  Commission Percentage (%) <span className="text-red-600">*</span>
                </label>
                <input
                  id="ref-commission-pct"
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  placeholder="e.g., 10"
                  value={form.commission_percentage}
                  onChange={(e) => handleFieldChange('commission_percentage', e.target.value)}
                  className={`mt-1.5 min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    errors.commission_percentage
                      ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                  }`}
                />
                {errors.commission_percentage && (
                  <p className="mt-1.5 text-xs text-red-600">{errors.commission_percentage}</p>
                )}
              </div>

              {/* 8. Final Commission Amount in INR */}
              <div>
                <label
                  htmlFor="ref-commission-amount"
                  className="block text-sm font-medium text-slate-800"
                >
                  Final Commission Amount (INR) <span className="text-red-600">*</span>
                </label>
                <input
                  id="ref-commission-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="e.g., 5000"
                  value={form.commission_amount}
                  onChange={(e) => handleFieldChange('commission_amount', e.target.value)}
                  className={`mt-1.5 min-h-[44px] w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
                    errors.commission_amount
                      ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
                      : 'border-slate-300 focus:border-[#0B1426] focus:ring-[#0B1426]/15'
                  }`}
                />
                {errors.commission_amount && (
                  <p className="mt-1.5 text-xs text-red-600">{errors.commission_amount}</p>
                )}
              </div>

              {/* 5. Referral Description / Notes */}
              <div className="md:col-span-2">
                <label
                  htmlFor="ref-description"
                  className="block text-sm font-medium text-slate-800"
                >
                  Referral Description / Notes
                </label>
                <textarea
                  id="ref-description"
                  rows={3}
                  placeholder="Optional project scope, deal context, or payout notes..."
                  value={form.referral_description}
                  onChange={(e) => handleFieldChange('referral_description', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
                />
              </div>
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={handleCancel}
                disabled={isSubmitting}
                className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0B1426] px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#13203B] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <PlusCircle className="h-4 w-4 text-[#DFC073]" />
                    <span>Save &amp; Submit</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
