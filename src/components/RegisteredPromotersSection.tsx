import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Calendar,
  Check,
  Copy,
  Download,
  Eye,
  FileSpreadsheet,
  Search,
  X,
} from 'lucide-react';
import type { Promoter, ReferralWithPromoter } from '../types/portal';
import { exportPromotersCsv, exportPromotersExcel } from '../utils/export';
import {
  formatCurrencyINR,
  formatDateOnly,
  formatTimeOnly,
  normalizePhoneDigits,
  toLocalIsoDateKey,
} from '../utils/validation';

interface RegisteredPromotersSectionProps {
  promoters: Promoter[];
  referrals: ReferralWithPromoter[];
  isLoading: boolean;
  selectedPromoter: Promoter | null;
  onSelectPromoter: (promoter: Promoter | null) => void;
}

export const RegisteredPromotersSection: React.FC<RegisteredPromotersSectionProps> = ({
  promoters,
  referrals,
  isLoading,
  selectedPromoter,
  onSelectPromoter,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [joiningDateFilter, setJoiningDateFilter] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const filteredPromoters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = normalizePhoneDigits(searchQuery);

    const list = promoters.filter((p) => {
      if (joiningDateFilter) {
        const joinedDateKey = toLocalIsoDateKey(p.joined_at);
        if (joinedDateKey !== joiningDateFilter) return false;
      }

      if (!q) return true;
      const matchesName = p.full_name.toLowerCase().includes(q);
      const matchesInstagram = p.instagram_id.toLowerCase().includes(q);
      const matchesPhone =
        p.phone.toLowerCase().includes(q) ||
        (qDigits.length > 0 && normalizePhoneDigits(p.phone).includes(qDigits));
      const matchesId = p.promoter_id.toLowerCase().includes(q);
      return matchesName || matchesInstagram || matchesPhone || matchesId;
    });

    return [...list].sort((a, b) => {
      const timeA = new Date(a.joined_at).getTime();
      const timeB = new Date(b.joined_at).getTime();
      return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, [promoters, searchQuery, joiningDateFilter, sortOrder]);

  const handleCopyPhone = async (id: string, phone: string) => {
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = phone;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    }
  };

  const handleExportExcel = async () => {
    if (filteredPromoters.length === 0 || isExportingExcel) return;
    setIsExportingExcel(true);
    try {
      await exportPromotersExcel(filteredPromoters);
    } finally {
      setIsExportingExcel(false);
    }
  };

  const selectedPromoterReferrals = useMemo(() => {
    if (!selectedPromoter) return [];
    return referrals.filter((r) => r.promoter_id === selectedPromoter.id);
  }, [selectedPromoter, referrals]);

  return (
    <div className="space-y-6">
      {/* Header & Exports */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0B1426]">
            Registered Promoters
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Search, filter, inspect, and export verified DigWeb Expert Referral Partners.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={filteredPromoters.length === 0}
            onClick={() => exportPromotersCsv(filteredPromoters)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            disabled={filteredPromoters.length === 0 || isExportingExcel}
            onClick={handleExportExcel}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0B1426] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13203B] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#DFC073]" />
            <span>{isExportingExcel ? 'Exporting...' : 'Export Excel'}</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by full name, mobile number, or Instagram ID..."
              aria-label="Search promoters"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
            />
          </div>

          <div className="relative md:col-span-3">
            <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              value={joiningDateFilter}
              onChange={(e) => setJoiningDateFilter(e.target.value)}
              aria-label="Filter by joining date"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
            />
          </div>

          <div className="flex items-center gap-2 md:col-span-3">
            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))
              }
              className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
            >
              <ArrowUpDown className="h-3.5 w-3.5 text-slate-500" />
              <span>{sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}</span>
            </button>

            {(searchQuery || joiningDateFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setJoiningDateFilter('');
                }}
                className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
          <span>
            Showing {filteredPromoters.length} of {promoters.length} registered{' '}
            {promoters.length === 1 ? 'promoter' : 'promoters'}
          </span>
          {joiningDateFilter && (
            <span>Filtered by date: {formatDateOnly(joiningDateFilter)}</span>
          )}
        </div>
      </div>

      {/* Data View */}
      {isLoading ? (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
          {[1, 2, 3, 4].map((row) => (
            <div key={row} className="h-12 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : filteredPromoters.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <p className="font-display text-base font-semibold text-slate-800">
            {promoters.length === 0
              ? 'No registered promoters yet'
              : 'No matching promoters found'}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {promoters.length === 0
              ? 'Registrations submitted through the public portal will appear here automatically.'
              : 'Try adjusting your search query or joining date filter.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop / Laptop Table */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200 bg-white lg:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-600">
                    <th className="px-4 py-3.5 whitespace-nowrap">Promoter ID</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Full Name</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Instagram ID</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Email Address</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Mobile Number</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Location</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Joining Date</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Joining Time</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPromoters.map((p) => (
                    <tr key={p.id} className="transition-colors hover:bg-slate-50/80">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0B1426] whitespace-nowrap">
                        {p.promoter_id}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                        {p.full_name}
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        {p.instagram_id}
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{p.email}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-2 font-mono text-xs text-slate-800 tabular-nums">
                          <span>{p.phone}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyPhone(p.id, p.phone)}
                            title="Copy mobile number"
                            aria-label={`Copy phone number for ${p.full_name}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded border border-slate-200 bg-white text-slate-500 transition-colors hover:border-slate-300 hover:text-[#0B1426]"
                          >
                            {copiedId === p.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{p.location}</td>
                      <td className="px-4 py-3 text-slate-700 tabular-nums whitespace-nowrap">
                        {formatDateOnly(p.joined_at)}
                      </td>
                      <td className="px-4 py-3 text-slate-500 tabular-nums whitespace-nowrap">
                        {formatTimeOnly(p.joined_at)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSelectPromoter(p)}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Details</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Card Layout */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:hidden">
            {filteredPromoters.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-semibold text-[#A88232]">
                      {p.promoter_id}
                    </p>
                    <h3 className="mt-0.5 truncate font-display text-base font-bold text-[#0B1426]">
                      {p.full_name}
                    </h3>
                    <p className="text-xs text-slate-600">{p.instagram_id}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectPromoter(p)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 shrink-0"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Details</span>
                  </button>
                </div>

                <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Mobile</span>
                    <div className="flex items-center gap-2 font-mono text-slate-800 tabular-nums">
                      <span>{p.phone}</span>
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(p.id, p.phone)}
                        className="inline-flex h-7 items-center gap-1 rounded border border-slate-200 px-2 text-[11px] font-sans font-medium text-slate-600 hover:bg-slate-50"
                      >
                        {copiedId === p.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            <span className="text-emerald-700">Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Email</span>
                    <span className="truncate text-slate-800">{p.email}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-400">Location</span>
                    <span className="text-slate-800">{p.location}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 tabular-nums">
                    <span className="text-slate-400">Joined</span>
                    <span className="text-slate-700">
                      {formatDateOnly(p.joined_at)} · {formatTimeOnly(p.joined_at)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Promoter Details Modal */}
      {selectedPromoter && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B16]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="promoter-detail-title"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 bg-[#0B1426] px-6 py-5 text-white">
              <div>
                <p className="font-mono text-xs font-medium text-[#DFC073]">
                  {selectedPromoter.promoter_id}
                </p>
                <h3
                  id="promoter-detail-title"
                  className="mt-1 font-display text-xl font-bold text-white"
                >
                  {selectedPromoter.full_name}
                </h3>
                <p className="mt-0.5 text-xs text-slate-300">
                  {selectedPromoter.instagram_id} · {selectedPromoter.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectPromoter(null)}
                aria-label="Close promoter details"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-6 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500">Email Address</p>
                  <p className="mt-1 text-sm font-medium text-slate-900 break-all">
                    {selectedPromoter.email}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500">Mobile Number</p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="font-mono text-sm font-medium text-slate-900 tabular-nums">
                      {selectedPromoter.phone}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyPhone(selectedPromoter.id, selectedPromoter.phone)
                      }
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {copiedId === selectedPromoter.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500">Joining Date &amp; Time</p>
                  <p className="mt-1 text-sm font-medium text-slate-900 tabular-nums">
                    {formatDateOnly(selectedPromoter.joined_at)} at{' '}
                    {formatTimeOnly(selectedPromoter.joined_at)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                  <p className="text-xs text-slate-500">Partnership Consent</p>
                  <p className="mt-1 text-sm font-medium text-emerald-700">
                    {selectedPromoter.consent_accepted ? 'Confirmed & Recorded' : 'Pending'}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-display text-sm font-semibold text-[#0B1426]">
                  Linked Referrals ({selectedPromoterReferrals.length})
                </h4>
                {selectedPromoterReferrals.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">
                    No referral records have been logged for this promoter yet.
                  </p>
                ) : (
                  <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {selectedPromoterReferrals.map((refItem) => (
                      <div
                        key={refItem.id}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-slate-900">{refItem.business_name}</p>
                          <p className="text-slate-500">
                            {refItem.referral_id} · {refItem.commission_type} (
                            {refItem.commission_percentage}%)
                          </p>
                        </div>
                        <div className="text-right tabular-nums">
                          <p className="font-semibold text-[#0B1426]">
                            {formatCurrencyINR(refItem.commission_amount)}
                          </p>
                          <p
                            className={
                              refItem.payment_status === 'Paid'
                                ? 'font-medium text-emerald-700'
                                : 'font-medium text-amber-700'
                            }
                          >
                            {refItem.payment_status}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => onSelectPromoter(null)}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-lg bg-[#0B1426] px-5 py-2 text-sm font-semibold text-white hover:bg-[#13203B]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
