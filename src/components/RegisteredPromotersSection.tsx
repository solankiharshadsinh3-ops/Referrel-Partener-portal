import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Search,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { PaymentStatus, Promoter, ReferralWithPromoter } from '../types/portal';
import { exportPromotersCsv, exportPromotersExcel } from '../utils/export';
import {
  formatCurrencyINR,
  formatDateOnly,
  formatTimeOnly,
  normalizePhoneDigits,
  toLocalIsoDateKey,
} from '../utils/validation';
import { PromoterProfileView } from './PromoterProfileView';

interface RegisteredPromotersSectionProps {
  promoters: Promoter[];
  referrals: ReferralWithPromoter[];
  isLoading: boolean;
  selectedPromoter: Promoter | null;
  onSelectPromoter: (promoter: Promoter | null) => void;
  onReferralCreated: (referral: ReferralWithPromoter) => void;
  onReferralUpdated: (referral: ReferralWithPromoter) => void;
  onStatusUpdated: (id: string, status: PaymentStatus) => void;
  onReferralDeleted: (id: string) => void;
}

type ActivityFilter = 'all' | 'with-referrals' | 'pending-payouts' | 'no-referrals';
type SortOption = 'newest' | 'oldest' | 'most-referrals' | 'highest-commission';

export const RegisteredPromotersSection: React.FC<RegisteredPromotersSectionProps> = ({
  promoters,
  referrals,
  isLoading,
  selectedPromoter,
  onSelectPromoter,
  onReferralCreated,
  onReferralUpdated,
  onStatusUpdated,
  onReferralDeleted,
}) => {
  const { t } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [joiningDateFilter, setJoiningDateFilter] = useState('');
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('all');
  const [sortOrder, setSortOrder] = useState<SortOption>('newest');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const promoterStatsMap = useMemo(() => {
    const map = new Map<
      string,
      { count: number; totalAmount: number; paidAmount: number; pendingAmount: number }
    >();
    for (const r of referrals) {
      const prev = map.get(r.promoter_id) ?? {
        count: 0,
        totalAmount: 0,
        paidAmount: 0,
        pendingAmount: 0,
      };
      const amt = Number(r.commission_amount) || 0;
      prev.count += 1;
      prev.totalAmount += amt;
      if (r.payment_status === 'Paid') {
        prev.paidAmount += amt;
      } else {
        prev.pendingAmount += amt;
      }
      map.set(r.promoter_id, prev);
    }
    return map;
  }, [referrals]);

  const filteredPromoters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qDigits = normalizePhoneDigits(searchQuery);

    const list = promoters.filter((p) => {
      if (joiningDateFilter) {
        const joinedDateKey = toLocalIsoDateKey(p.joined_at);
        if (joinedDateKey !== joiningDateFilter) return false;
      }

      const stats = promoterStatsMap.get(p.id) ?? {
        count: 0,
        totalAmount: 0,
        paidAmount: 0,
        pendingAmount: 0,
      };

      if (activityFilter === 'with-referrals' && stats.count === 0) return false;
      if (activityFilter === 'pending-payouts' && stats.pendingAmount <= 0) return false;
      if (activityFilter === 'no-referrals' && stats.count > 0) return false;

      if (!q) return true;
      const matchesName = p.full_name.toLowerCase().includes(q);
      const matchesInstagram = p.instagram_id.toLowerCase().includes(q);
      const matchesEmail = p.email.toLowerCase().includes(q);
      const matchesLocation = p.location.toLowerCase().includes(q);
      const matchesPhone =
        p.phone.toLowerCase().includes(q) ||
        (qDigits.length > 0 && normalizePhoneDigits(p.phone).includes(qDigits));
      const matchesId = p.promoter_id.toLowerCase().includes(q);
      return (
        matchesName ||
        matchesInstagram ||
        matchesEmail ||
        matchesLocation ||
        matchesPhone ||
        matchesId
      );
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'most-referrals') {
        const countA = promoterStatsMap.get(a.id)?.count ?? 0;
        const countB = promoterStatsMap.get(b.id)?.count ?? 0;
        if (countB !== countA) return countB - countA;
      } else if (sortOrder === 'highest-commission') {
        const amtA = promoterStatsMap.get(a.id)?.totalAmount ?? 0;
        const amtB = promoterStatsMap.get(b.id)?.totalAmount ?? 0;
        if (amtB !== amtA) return amtB - amtA;
      }
      const timeA = new Date(a.joined_at).getTime();
      const timeB = new Date(b.joined_at).getTime();
      return sortOrder === 'oldest' ? timeA - timeB : timeB - timeA;
    });
  }, [promoters, promoterStatsMap, searchQuery, joiningDateFilter, activityFilter, sortOrder]);

  const handleCopyPhone = async (e: React.MouseEvent, id: string, phone: string) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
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

  // Dedicated Promoter Profile & Referral Management Workspace
  if (selectedPromoter) {
    return (
      <PromoterProfileView
        promoter={selectedPromoter}
        referrals={referrals}
        onBack={() => onSelectPromoter(null)}
        onReferralCreated={onReferralCreated}
        onReferralUpdated={onReferralUpdated}
        onStatusUpdated={onStatusUpdated}
        onReferralDeleted={onReferralDeleted}
      />
    );
  }

  return (
    <div className="animate-fade-up space-y-6">
      {/* Header & Exports */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0B1426]">
            {t.registeredPromotersHeading}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{t.registeredPromotersSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={filteredPromoters.length === 0}
            onClick={() => exportPromotersCsv(filteredPromoters)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.exportCsv}</span>
          </button>

          <button
            type="button"
            disabled={filteredPromoters.length === 0 || isExportingExcel}
            onClick={handleExportExcel}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0B1426] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#13203B] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-[#DFC073]" />
            <span>{isExportingExcel ? 'Exporting...' : t.exportExcel}</span>
          </button>
        </div>
      </div>

      {/* Search & Filters Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative sm:col-span-2 lg:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, Instagram ID, email, phone, location..."
              aria-label="Search promoters"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
            />
          </div>

          <div className="relative lg:col-span-3">
            <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="date"
              value={joiningDateFilter}
              onChange={(e) => setJoiningDateFilter(e.target.value)}
              aria-label="Filter by joining date"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={activityFilter}
              onChange={(e) => setActivityFilter(e.target.value as ActivityFilter)}
              aria-label="Filter by referral activity"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
            >
              <option value="all">All Promoters</option>
              <option value="with-referrals">With Referrals</option>
              <option value="pending-payouts">Pending Commission Due</option>
              <option value="no-referrals">No Referrals Yet</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOption)}
              aria-label="Sort promoters"
              className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none focus:ring-2 focus:ring-[#0B1426]/15"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="most-referrals">Most Referrals</option>
              <option value="highest-commission">Highest Commission</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
          <span>
            Showing {filteredPromoters.length} of {promoters.length} registered{' '}
            {promoters.length === 1 ? 'promoter' : 'promoters'}
          </span>
          {(searchQuery || joiningDateFilter || activityFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setJoiningDateFilter('');
                setActivityFilter('all');
              }}
              className="font-semibold text-[#0B1426] hover:text-[#A88232]"
            >
              Clear Filters
            </button>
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
              : 'Try adjusting your search query or filters.'}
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
                    <th className="px-4 py-3.5 whitespace-nowrap">Promoter Name</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Instagram ID</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Email Address</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Mobile Number</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Location</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Joining Date &amp; Time</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">Referrals</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">Commission</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPromoters.map((p) => {
                    const stats = promoterStatsMap.get(p.id) ?? {
                      count: 0,
                      totalAmount: 0,
                      paidAmount: 0,
                      pendingAmount: 0,
                    };
                    return (
                      <tr
                        key={p.id}
                        onClick={() => onSelectPromoter(p)}
                        className="cursor-pointer transition-colors hover:bg-slate-50"
                      >
                        <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0B1426] whitespace-nowrap">
                          {p.promoter_id}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-semibold text-slate-900">{p.full_name}</div>
                          {p.gender && (
                            <div className="text-xs text-slate-500">{p.gender}</div>
                          )}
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
                              onClick={(e) => handleCopyPhone(e, p.id, p.phone)}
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
                        <td className="px-4 py-3 text-xs text-slate-700 tabular-nums whitespace-nowrap">
                          <div>{formatDateOnly(p.joined_at)}</div>
                          <div className="text-slate-500">{formatTimeOnly(p.joined_at)}</div>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-[#0B1426] tabular-nums whitespace-nowrap">
                          {stats.count}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                          <div className="font-semibold text-[#0B1426]">
                            {formatCurrencyINR(stats.totalAmount)}
                          </div>
                          {stats.pendingAmount > 0 && (
                            <div className="text-[11px] font-medium text-amber-700">
                              {formatCurrencyINR(stats.pendingAmount)} pending
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectPromoter(p);
                            }}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#0B1426] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#13203B]"
                          >
                            <span>Manage</span>
                            <ArrowRight className="h-3.5 w-3.5 text-[#DFC073]" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Card Layout */}
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:hidden">
            {filteredPromoters.map((p) => {
              const stats = promoterStatsMap.get(p.id) ?? {
                count: 0,
                totalAmount: 0,
                paidAmount: 0,
                pendingAmount: 0,
              };
              return (
                <div
                  key={p.id}
                  onClick={() => onSelectPromoter(p)}
                  className="cursor-pointer rounded-xl border border-slate-200 bg-white p-4 space-y-3 transition-colors hover:border-slate-300"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-[#A88232]">
                        {p.promoter_id}
                      </p>
                      <h3 className="mt-0.5 truncate font-display text-base font-bold text-[#0B1426]">
                        {p.full_name}
                      </h3>
                      <p className="text-xs text-slate-600">
                        {p.instagram_id}
                        {p.gender ? ` · ${p.gender}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectPromoter(p);
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#0B1426] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#13203B] shrink-0"
                    >
                      <span>Manage</span>
                      <ArrowRight className="h-3.5 w-3.5 text-[#DFC073]" />
                    </button>
                  </div>

                  <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">Mobile</span>
                      <div className="flex items-center gap-2 font-mono text-slate-800 tabular-nums">
                        <span>{p.phone}</span>
                        <button
                          type="button"
                          onClick={(e) => handleCopyPhone(e, p.id, p.phone)}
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
                    <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2 tabular-nums">
                      <span className="text-slate-400">Referrals / Commission</span>
                      <span className="font-semibold text-[#0B1426]">
                        {stats.count} · {formatCurrencyINR(stats.totalAmount)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
