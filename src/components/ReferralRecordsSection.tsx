import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Eye,
  FileSpreadsheet,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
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
  isValidMobileNumber,
} from '../utils/validation';

interface ReferralRecordsSectionProps {
  referrals: ReferralWithPromoter[];
  promoters: Promoter[];
  isLoading: boolean;
  selectedReferral: ReferralWithPromoter | null;
  initialStatusFilter?: 'all' | PaymentStatus;
  onSelectReferral: (referral: ReferralWithPromoter | null) => void;
  onReferralUpdated: (updated: ReferralWithPromoter) => void;
  onStatusUpdated: (id: string, status: PaymentStatus) => void;
  onReferralDeleted: (id: string) => void;
  onAddReferral: () => void;
}

interface EditFormState {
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

export const ReferralRecordsSection: React.FC<ReferralRecordsSectionProps> = ({
  referrals,
  promoters,
  isLoading,
  selectedReferral,
  initialStatusFilter = 'all',
  onSelectReferral,
  onReferralUpdated,
  onStatusUpdated,
  onReferralDeleted,
  onAddReferral,
}) => {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [promoterFilter, setPromoterFilter] = useState('all');
  const [commissionFilter, setCommissionFilter] = useState<'all' | CommissionType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>(initialStatusFilter);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const [editingRecord, setEditingRecord] = useState<ReferralWithPromoter | null>(null);
  const [editForm, setEditForm] = useState<EditFormState | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [copiedPhone, setCopiedPhone] = useState(false);

  useEffect(() => {
    setStatusFilter(initialStatusFilter);
  }, [initialStatusFilter]);

  useEffect(() => {
    if (!selectedReferral && !editingRecord) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingRecord) {
          setEditingRecord(null);
          setEditForm(null);
        } else if (selectedReferral) {
          onSelectReferral(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedReferral, editingRecord, onSelectReferral]);

  const statusCounts = useMemo(() => {
    let pending = 0;
    let paid = 0;
    for (const r of referrals) {
      if (r.payment_status === 'Paid') paid += 1;
      else pending += 1;
    }
    return { all: referrals.length, pending, paid };
  }, [referrals]);

  const filteredReferrals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return referrals.filter((r) => {
      if (promoterFilter !== 'all' && r.promoter_id !== promoterFilter) return false;
      if (commissionFilter !== 'all' && r.commission_type !== commissionFilter) return false;
      if (statusFilter !== 'all' && r.payment_status !== statusFilter) return false;

      if (!q) return true;
      return (
        r.referral_id.toLowerCase().includes(q) ||
        r.business_name.toLowerCase().includes(q) ||
        r.business_category.toLowerCase().includes(q) ||
        r.client_phone.toLowerCase().includes(q) ||
        (r.promoter?.full_name.toLowerCase().includes(q) ?? false) ||
        (r.promoter?.promoter_id.toLowerCase().includes(q) ?? false)
      );
    });
  }, [referrals, searchQuery, promoterFilter, commissionFilter, statusFilter]);

  const filteredSummaryAmount = useMemo(
    () =>
      filteredReferrals.reduce(
        (sum, item) => sum + (Number(item.commission_amount) || 0),
        0
      ),
    [filteredReferrals]
  );

  const openEditModal = (record: ReferralWithPromoter) => {
    setEditingRecord(record);
    setEditError(null);
    setEditForm({
      promoter_id: record.promoter_id,
      business_name: record.business_name,
      business_category: record.business_category,
      client_phone: record.client_phone,
      referral_description: record.referral_description || '',
      commission_type: record.commission_type,
      commission_percentage: String(record.commission_percentage),
      commission_amount: String(record.commission_amount),
      referral_date: record.referral_date,
      payment_status: record.payment_status,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord || !editForm || isSavingEdit) return;

    if (!editForm.promoter_id) {
      setEditError('Please select a promoter.');
      return;
    }
    if (editForm.business_name.trim().length < 2) {
      setEditError('Business / Client Name must be at least 2 characters.');
      return;
    }
    if (editForm.business_category.trim().length < 2) {
      setEditError('Business Category must be at least 2 characters.');
      return;
    }
    if (!isValidMobileNumber(editForm.client_phone)) {
      setEditError('Please enter a valid 10 to 15 digit client mobile number.');
      return;
    }

    const pct = Number(editForm.commission_percentage);
    const amt = Number(editForm.commission_amount);
    if (
      editForm.commission_percentage.trim() === '' ||
      Number.isNaN(pct) ||
      pct < 0 ||
      pct > 100
    ) {
      setEditError('Commission Percentage must be between 0 and 100.');
      return;
    }
    if (editForm.commission_amount.trim() === '' || Number.isNaN(amt) || amt < 0) {
      setEditError('Final Commission Amount must be 0 or greater.');
      return;
    }
    if (!editForm.referral_date) {
      setEditError('Please select a referral date.');
      return;
    }

    setIsSavingEdit(true);
    setEditError(null);

    try {
      const updated = await updateReferral(editingRecord.id, {
        promoter_id: editForm.promoter_id,
        business_name: editForm.business_name,
        business_category: editForm.business_category,
        client_phone: editForm.client_phone,
        referral_description: editForm.referral_description,
        commission_type: editForm.commission_type,
        commission_percentage: pct,
        commission_amount: amt,
        referral_date: editForm.referral_date,
        payment_status: editForm.payment_status,
      });
      onReferralUpdated(updated);
      setEditingRecord(null);
      setEditForm(null);
    } catch (err) {
      if (err instanceof PortalServiceError) {
        setEditError(err.message);
      } else {
        setEditError('Unable to update referral record.');
      }
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleTogglePaymentStatus = async (record: ReferralWithPromoter) => {
    if (updatingStatusId) return;
    const nextStatus: PaymentStatus = record.payment_status === 'Paid' ? 'Pending' : 'Paid';
    setUpdatingStatusId(record.id);
    setActionError(null);
    try {
      await updateReferralPaymentStatus(record.id, nextStatus);
      onStatusUpdated(record.id, nextStatus);
    } catch (err) {
      if (err instanceof PortalServiceError) {
        setActionError(err.message);
      } else {
        setActionError('Unable to update payment status right now.');
      }
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleConfirmDelete = async (id: string) => {
    if (deletingId) return;
    setDeletingId(id);
    setActionError(null);
    try {
      await deleteReferral(id);
      onReferralDeleted(id);
      setConfirmDeleteId(null);
    } catch (err) {
      if (err instanceof PortalServiceError) {
        setActionError(err.message);
      } else {
        setActionError('Unable to delete referral record right now.');
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopyClientPhone = async (phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = phone;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedPhone(true);
    window.setTimeout(() => setCopiedPhone(false), 1800);
  };

  const handleExportExcel = async () => {
    if (filteredReferrals.length === 0 || isExportingExcel) return;
    setIsExportingExcel(true);
    try {
      await exportReferralsExcel(filteredReferrals);
    } finally {
      setIsExportingExcel(false);
    }
  };

  return (
    <div className="animate-fade-up space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0B1426]">
            {t.referralRecordsHeading}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{t.referralRecordsSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={filteredReferrals.length === 0}
            onClick={() => exportReferralsCsv(filteredReferrals)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.exportCsv}</span>
          </button>

          <button
            type="button"
            disabled={filteredReferrals.length === 0 || isExportingExcel}
            onClick={handleExportExcel}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#A88232]" />
            <span>{isExportingExcel ? 'Exporting...' : t.exportExcel}</span>
          </button>

          <button
            type="button"
            onClick={onAddReferral}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0B1426] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13203B] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5 text-[#DFC073]" />
            <span>Add Referral</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Segmented Status Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter referrals by payment status"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1"
        >
          {[
            { id: 'all' as const, label: 'All Records', count: statusCounts.all },
            { id: 'Pending' as const, label: 'Pending', count: statusCounts.pending },
            { id: 'Paid' as const, label: 'Paid', count: statusCounts.paid },
          ].map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-white text-[#0B1426] shadow-xs'
                    : 'text-slate-600 hover:text-[#0B1426]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="text-[11px] font-mono text-slate-400">({tab.count})</span>
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-600 tabular-nums">
          Filtered Commission Total:{' '}
          <span className="font-semibold text-[#0B1426]">
            {formatCurrencyINR(filteredSummaryAmount)}
          </span>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative sm:col-span-2 lg:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search referral ID, promoter, business, phone..."
              aria-label="Search referrals"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={promoterFilter}
              onChange={(e) => setPromoterFilter(e.target.value)}
              aria-label="Filter by promoter"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
            >
              <option value="all">All Promoters</option>
              {promoters.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name} ({p.promoter_id})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              value={commissionFilter}
              onChange={(e) =>
                setCommissionFilter(e.target.value as 'all' | CommissionType)
              }
              aria-label="Filter by commission type"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
            >
              <option value="all">All Commission Types</option>
              <option value="Normal Commission">Normal Commission</option>
              <option value="Special Offer Commission">Special Offer Commission</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | PaymentStatus)}
              aria-label="Filter by payment status"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending</option>
              <option value="Paid">Paid</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
          <span>
            Showing {filteredReferrals.length} of {referrals.length} referral{' '}
            {referrals.length === 1 ? 'record' : 'records'}
          </span>
          {(searchQuery ||
            promoterFilter !== 'all' ||
            commissionFilter !== 'all' ||
            statusFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setPromoterFilter('all');
                setCommissionFilter('all');
                setStatusFilter('all');
              }}
              className="font-semibold text-[#0B1426] hover:text-[#A88232]"
            >
              Clear All Filters
            </button>
          )}
        </div>
      </div>

      {/* Data Table / Cards */}
      {isLoading ? (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-12 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : filteredReferrals.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <p className="font-display text-base font-semibold text-slate-800">
            {referrals.length === 0 ? 'No referral records saved yet' : 'No matching referrals'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {referrals.length === 0
              ? 'Use Referral Management to log your first partner referral and commission.'
              : 'Adjust your search query or filters to view matching entries.'}
          </p>
          {referrals.length === 0 && (
            <button
              type="button"
              onClick={onAddReferral}
              className="mt-5 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0B1426] px-4 py-2 text-xs font-semibold text-white hover:bg-[#13203B]"
            >
              <Plus className="h-4 w-4 text-[#DFC073]" />
              <span>Add First Referral</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop / Laptop Table */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white xl:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-600">
                    <th className="px-3.5 py-3.5 whitespace-nowrap">Referral ID</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">Promoter Name</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">Business / Client Name</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">Business Category</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">Client Mobile</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">Commission Type</th>
                    <th className="px-3.5 py-3.5 text-right whitespace-nowrap">Rate (%)</th>
                    <th className="px-3.5 py-3.5 text-right whitespace-nowrap">Amount</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">Referral Date</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">Payment Status</th>
                    <th className="px-3.5 py-3.5 whitespace-nowrap">Created Date &amp; Time</th>
                    <th className="px-3.5 py-3.5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredReferrals.map((r) => (
                    <tr key={r.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-3.5 py-3 font-mono text-xs font-semibold text-[#0B1426] whitespace-nowrap">
                        {r.referral_id}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <div className="font-medium text-slate-900">
                          {r.promoter?.full_name ?? 'Unknown Promoter'}
                        </div>
                        <div className="text-xs text-slate-500">
                          {r.promoter?.promoter_id ?? '—'}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 font-medium text-slate-900 whitespace-nowrap">
                        {r.business_name}
                      </td>
                      <td className="px-3.5 py-3 text-slate-600 whitespace-nowrap">
                        {r.business_category}
                      </td>
                      <td className="px-3.5 py-3 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {r.client_phone}
                      </td>
                      <td className="px-3.5 py-3 text-xs text-slate-700 whitespace-nowrap">
                        {r.commission_type}
                      </td>
                      <td className="px-3.5 py-3 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {r.commission_percentage}%
                      </td>
                      <td className="px-3.5 py-3 text-right font-semibold text-[#0B1426] tabular-nums whitespace-nowrap">
                        {formatCurrencyINR(r.commission_amount)}
                      </td>
                      <td className="px-3.5 py-3 text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatDateOnly(r.referral_date)}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          disabled={updatingStatusId === r.id}
                          onClick={() => handleTogglePaymentStatus(r)}
                          title="Click to toggle payment status"
                          className={`inline-flex min-h-[28px] items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
                            r.payment_status === 'Paid'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                          }`}
                        >
                          {updatingStatusId === r.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3" />
                          )}
                          <span>{r.payment_status}</span>
                        </button>
                      </td>
                      <td className="px-3.5 py-3 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDateTime(r.created_at)}
                      </td>
                      <td className="px-3.5 py-3 text-right whitespace-nowrap">
                        {confirmDeleteId === r.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === r.id}
                              onClick={() => handleConfirmDelete(r.id)}
                              className="rounded-md bg-red-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-700"
                            >
                              {deletingId === r.id ? '...' : 'Delete'}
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
                              onClick={() => onSelectReferral(r)}
                              aria-label={`View details for ${r.referral_id}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0B1426]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(r)}
                              aria-label={`Edit ${r.referral_id}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-[#0B1426]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(r.id)}
                              aria-label={`Delete ${r.referral_id}`}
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
          </div>

          {/* Mobile / Tablet / Small Laptop Card Layout */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:hidden">
            {filteredReferrals.map((r) => (
              <div
                key={r.id}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-[#A88232]">
                      {r.referral_id}
                    </p>
                    <h3 className="mt-0.5 truncate font-display text-base font-bold text-[#0B1426]">
                      {r.business_name}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {r.business_category} · {r.promoter?.full_name ?? 'Unknown Promoter'}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={updatingStatusId === r.id}
                    onClick={() => handleTogglePaymentStatus(r)}
                    className={`inline-flex min-h-[30px] items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold shrink-0 ${
                      r.payment_status === 'Paid'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-amber-200 bg-amber-50 text-amber-800'
                    }`}
                  >
                    {r.payment_status}
                  </button>
                </div>

                <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600 tabular-nums">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Commission</span>
                    <span className="font-semibold text-[#0B1426]">
                      {formatCurrencyINR(r.commission_amount)} ({r.commission_percentage}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Type</span>
                    <span className="text-slate-800">{r.commission_type}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Client Mobile</span>
                    <span className="font-mono text-slate-800">{r.client_phone}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Referral Date</span>
                    <span className="text-slate-700">{formatDateOnly(r.referral_date)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Created</span>
                    <span className="text-slate-600">{formatDateTime(r.created_at)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                  {confirmDeleteId === r.id ? (
                    <>
                      <button
                        type="button"
                        disabled={deletingId === r.id}
                        onClick={() => handleConfirmDelete(r.id)}
                        className="inline-flex min-h-[36px] items-center rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        {deletingId === r.id ? 'Deleting...' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="inline-flex min-h-[36px] items-center rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(r.id)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectReferral(r)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>View</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(r)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0B1426] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#13203B]"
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

      {/* Referral Details Modal */}
      {selectedReferral && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B16]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="referral-detail-title"
        >
          <div className="animate-modal-in max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-[#0B1426] px-6 py-5 text-white">
              <div>
                <p className="font-mono text-xs font-medium text-[#DFC073]">
                  {selectedReferral.referral_id}
                </p>
                <h3
                  id="referral-detail-title"
                  className="mt-1 font-display text-xl font-bold text-white"
                >
                  {selectedReferral.business_name}
                </h3>
                <p className="mt-0.5 text-xs text-slate-300">
                  {selectedReferral.business_category} · Referred by{' '}
                  {selectedReferral.promoter?.full_name ?? 'Unknown Promoter'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectReferral(null)}
                aria-label="Close referral details"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500">Promoter</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {selectedReferral.promoter?.full_name ?? 'Unknown Promoter'}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">
                    {selectedReferral.promoter?.promoter_id ?? '—'} ·{' '}
                    {selectedReferral.promoter?.instagram_id ?? ''}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <div>
                    <p className="text-xs text-slate-500">Client Mobile Number</p>
                    <p className="mt-1 font-mono text-sm font-medium text-slate-900 tabular-nums">
                      {selectedReferral.client_phone}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyClientPhone(selectedReferral.client_phone)}
                    className="inline-flex min-h-[32px] items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0"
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

                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500">Commission Terms</p>
                  <p className="mt-1 text-sm font-semibold text-[#0B1426] tabular-nums">
                    {formatCurrencyINR(selectedReferral.commission_amount)} (
                    {selectedReferral.commission_percentage}%)
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {selectedReferral.commission_type}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500">Payment Status</p>
                  <p
                    className={`mt-1 text-sm font-semibold ${
                      selectedReferral.payment_status === 'Paid'
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {selectedReferral.payment_status}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    Referral Date: {formatDateOnly(selectedReferral.referral_date)}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-xs font-medium text-slate-500">Referral Description / Notes</p>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                  {selectedReferral.referral_description || 'No additional notes recorded.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
                <span>Created: {formatDateTime(selectedReferral.created_at)}</span>
                <span>Last Updated: {formatDateTime(selectedReferral.updated_at)}</span>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedReferral;
                    onSelectReferral(null);
                    openEditModal(target);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Edit3 className="h-4 w-4" />
                  <span>Edit Record</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectReferral(null)}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#0B1426] px-5 py-2 text-sm font-semibold text-white hover:bg-[#13203B]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Referral Modal */}
      {editingRecord && editForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B16]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-referral-title"
        >
          <div className="animate-modal-in max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#0B1426] px-6 py-5 text-white">
              <div>
                <p className="font-mono text-xs text-[#DFC073]">
                  {editingRecord.referral_id}
                </p>
                <h3 id="edit-referral-title" className="font-display text-lg font-bold text-white">
                  Edit Referral Record
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingRecord(null);
                  setEditForm(null);
                }}
                aria-label="Close edit dialog"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 p-6">
              {editError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <span>{editError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Select Promoter
                  </label>
                  <select
                    value={editForm.promoter_id}
                    onChange={(e) =>
                      setEditForm((prev) =>
                        prev ? { ...prev, promoter_id: e.target.value } : prev
                      )
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none"
                  >
                    {promoters.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name} ({p.instagram_id}) — {p.promoter_id}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Business / Client Name
                  </label>
                  <input
                    type="text"
                    value={editForm.business_name}
                    onChange={(e) =>
                      setEditForm((prev) =>
                        prev ? { ...prev, business_name: e.target.value } : prev
                      )
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Business Category
                  </label>
                  <input
                    type="text"
                    value={editForm.business_category}
                    onChange={(e) =>
                      setEditForm((prev) =>
                        prev ? { ...prev, business_category: e.target.value } : prev
                      )
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Client Mobile Number
                  </label>
                  <input
                    type="tel"
                    value={editForm.client_phone}
                    onChange={(e) =>
                      setEditForm((prev) =>
                        prev ? { ...prev, client_phone: e.target.value } : prev
                      )
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Referral Date
                  </label>
                  <input
                    type="date"
                    value={editForm.referral_date}
                    onChange={(e) =>
                      setEditForm((prev) =>
                        prev ? { ...prev, referral_date: e.target.value } : prev
                      )
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Commission Type
                  </label>
                  <select
                    value={editForm.commission_type}
                    onChange={(e) =>
                      setEditForm((prev) =>
                        prev
                          ? { ...prev, commission_type: e.target.value as CommissionType }
                          : prev
                      )
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none"
                  >
                    <option value="Normal Commission">Normal Commission</option>
                    <option value="Special Offer Commission">Special Offer Commission</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Payment Status
                  </label>
                  <select
                    value={editForm.payment_status}
                    onChange={(e) =>
                      setEditForm((prev) =>
                        prev
                          ? { ...prev, payment_status: e.target.value as PaymentStatus }
                          : prev
                      )
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Paid">Paid</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Commission Percentage (%)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={editForm.commission_percentage}
                    onChange={(e) =>
                      setEditForm((prev) =>
                        prev ? { ...prev, commission_percentage: e.target.value } : prev
                      )
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-[#0B1426] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Final Commission Amount (INR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={editForm.commission_amount}
                    onChange={(e) =>
                      setEditForm((prev) =>
                        prev ? { ...prev, commission_amount: e.target.value } : prev
                      )
                    }
                    className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-[#0B1426] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Referral Description / Notes
                  </label>
                  <textarea
                    rows={3}
                    value={editForm.referral_description}
                    onChange={(e) =>
                      setEditForm((prev) =>
                        prev ? { ...prev, referral_description: e.target.value } : prev
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setEditingRecord(null);
                    setEditForm(null);
                  }}
                  disabled={isSavingEdit}
                  className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#0B1426] px-5 py-2 text-sm font-semibold text-white hover:bg-[#13203B] disabled:opacity-60"
                >
                  {isSavingEdit ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Updating...</span>
                    </>
                  ) : (
                    <span>Save Changes</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
