import React, { useMemo } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  IndianRupee,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { DashboardMetrics, PaymentStatus, Promoter, ReferralWithPromoter } from '../types/portal';
import { formatCurrencyINR, formatDateOnly, formatTimeOnly } from '../utils/validation';

interface OverviewSectionProps {
  metrics: DashboardMetrics;
  promoters: Promoter[];
  referrals: ReferralWithPromoter[];
  isLoading: boolean;
  onNavigatePromoters: () => void;
  onNavigateReferrals: (statusFilter?: 'all' | PaymentStatus) => void;
  onAddReferral: () => void;
  onSelectPromoter: (promoter: Promoter) => void;
  onSelectReferral: (referral: ReferralWithPromoter) => void;
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  metrics,
  promoters,
  referrals,
  isLoading,
  onNavigatePromoters,
  onNavigateReferrals,
  onAddReferral,
  onSelectPromoter,
  onSelectReferral,
}) => {
  const { t } = useLanguage();
  const recentPromoters = promoters.slice(0, 5);
  const recentReferrals = referrals.slice(0, 5);

  const settlementPercent =
    metrics.totalCommissionAmount > 0
      ? Math.round((metrics.paidCommissionAmount / metrics.totalCommissionAmount) * 100)
      : 0;

  const normalSharePercent =
    metrics.totalCommissionAmount > 0
      ? Math.round((metrics.totalNormalCommission / metrics.totalCommissionAmount) * 100)
      : 0;

  const topPromoters = useMemo(() => {
    const map = new Map<
      string,
      { promoter: Promoter; count: number; totalAmount: number; paidAmount: number; pendingAmount: number }
    >();

    for (const p of promoters) {
      map.set(p.id, { promoter: p, count: 0, totalAmount: 0, paidAmount: 0, pendingAmount: 0 });
    }

    for (const r of referrals) {
      const entry = map.get(r.promoter_id);
      if (!entry) continue;
      const amt = Number(r.commission_amount) || 0;
      entry.count += 1;
      entry.totalAmount += amt;
      if (r.payment_status === 'Paid') {
        entry.paidAmount += amt;
      } else {
        entry.pendingAmount += amt;
      }
    }

    return Array.from(map.values())
      .filter((item) => item.count > 0)
      .sort((a, b) => b.totalAmount - a.totalAmount || b.count - a.count)
      .slice(0, 5);
  }, [promoters, referrals]);

  const summaryCards: {
    label: string;
    value: string;
    subtext: string;
    icon: React.ComponentType<{ className?: string }>;
    accent?: 'amber' | 'emerald';
    onClick?: () => void;
  }[] = [
    {
      label: 'Total Registered Promoters',
      value: metrics.totalPromoters.toLocaleString('en-IN'),
      subtext: 'Verified partner profiles',
      icon: Users,
      onClick: onNavigatePromoters,
    },
    {
      label: 'Total Referrals',
      value: metrics.totalReferrals.toLocaleString('en-IN'),
      subtext: 'Logged business introductions',
      icon: FileSpreadsheet,
      onClick: () => onNavigateReferrals('all'),
    },
    {
      label: 'Total Normal Commission',
      value: formatCurrencyINR(metrics.totalNormalCommission),
      subtext: 'Standard commission tier',
      icon: Award,
      onClick: () => onNavigateReferrals('all'),
    },
    {
      label: 'Total Special Offer Commission',
      value: formatCurrencyINR(metrics.totalSpecialOfferCommission),
      subtext: 'Special campaign tier',
      icon: Sparkles,
      onClick: () => onNavigateReferrals('all'),
    },
    {
      label: 'Total Commission Amount',
      value: formatCurrencyINR(metrics.totalCommissionAmount),
      subtext: 'Combined payable & paid total',
      icon: IndianRupee,
      onClick: () => onNavigateReferrals('all'),
    },
    {
      label: 'Pending Payments',
      value: formatCurrencyINR(metrics.pendingPaymentsAmount),
      subtext: `${metrics.pendingPaymentsCount} pending ${
        metrics.pendingPaymentsCount === 1 ? 'record' : 'records'
      }`,
      icon: Clock,
      accent: 'amber',
      onClick: () => onNavigateReferrals('Pending'),
    },
    {
      label: 'Paid Commission',
      value: formatCurrencyINR(metrics.paidCommissionAmount),
      subtext: `${metrics.paidCommissionCount} settled ${
        metrics.paidCommissionCount === 1 ? 'record' : 'records'
      }`,
      icon: CheckCircle2,
      accent: 'emerald',
      onClick: () => onNavigateReferrals('Paid'),
    },
  ];

  return (
    <div className="animate-fade-up space-y-8">
      {/* Header row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0B1426]">
            {t.overviewHeading}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{t.overviewSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={onAddReferral}
          className="btn-gold-shine inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#0B1426] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#13203B] whitespace-nowrap shrink-0"
        >
          <span>{t.addReferralEntryBtn}</span>
          <ArrowUpRight className="h-4 w-4 text-[#DFC073]" />
        </button>
      </div>

      {/* 7 Summary Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const valueColor =
            card.accent === 'amber'
              ? 'text-amber-700'
              : card.accent === 'emerald'
              ? 'text-emerald-700'
              : 'text-[#0B1426]';

          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className="card-interactive group rounded-xl border border-slate-200 bg-white p-5 text-left hover:border-slate-300 hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#0B1426] transition-colors group-hover:bg-[#0B1426] group-hover:text-[#DFC073]">
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              {isLoading ? (
                <div className="mt-3 h-8 w-28 animate-pulse rounded bg-slate-200" />
              ) : (
                <p className={`mt-3 font-display text-2xl font-bold tabular-nums ${valueColor}`}>
                  {card.value}
                </p>
              )}
              <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
                <span>{card.subtext}</span>
                <ArrowRight className="h-3.5 w-3.5 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0B1426]" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Settlement & Commission Tier Analytics Strip */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#0B1426]">
                Payout Settlement Progress
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {formatCurrencyINR(metrics.paidCommissionAmount)} paid of{' '}
                {formatCurrencyINR(metrics.totalCommissionAmount)} total
              </p>
            </div>
            <span className="font-mono text-sm font-bold text-emerald-700 tabular-nums">
              {settlementPercent}%
            </span>
          </div>
          <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-amber-100">
            <div
              className="h-full origin-left bg-emerald-600 transition-transform duration-300"
              style={{ transform: `scaleX(${settlementPercent / 100})` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 tabular-nums">
            <span>Paid: {metrics.paidCommissionCount} entries</span>
            <span>Pending: {metrics.pendingPaymentsCount} entries</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-[#0B1426]">
                Commission Tier Mix
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                Normal ({formatCurrencyINR(metrics.totalNormalCommission)}) vs. Special Offer (
                {formatCurrencyINR(metrics.totalSpecialOfferCommission)})
              </p>
            </div>
            <span className="font-mono text-sm font-bold text-[#0B1426] tabular-nums">
              {normalSharePercent}% / {metrics.totalCommissionAmount > 0 ? 100 - normalSharePercent : 0}%
            </span>
          </div>
          <div className="mt-3.5 h-2.5 w-full overflow-hidden rounded-full bg-[#C9A24A]/35">
            <div
              className="h-full origin-left bg-[#0B1426] transition-transform duration-300"
              style={{ transform: `scaleX(${normalSharePercent / 100})` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 tabular-nums">
            <span>Normal Commission ({normalSharePercent}%)</span>
            <span>
              Special Offer ({metrics.totalCommissionAmount > 0 ? 100 - normalSharePercent : 0}%)
            </span>
          </div>
        </div>
      </div>

      {/* Top Performing Promoters */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-4 w-4 text-[#A88232]" />
            <div>
              <h3 className="font-display text-base font-semibold text-[#0B1426]">
                Top Performing Promoters
              </h3>
              <p className="text-xs text-slate-500">
                Ranked by total commission earned from saved referrals — click to manage
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onNavigatePromoters}
            className="text-xs font-semibold text-[#0B1426] hover:text-[#A88232] whitespace-nowrap shrink-0"
          >
            All Promoters
          </button>
        </div>

        {isLoading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-12 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : topPromoters.length === 0 ? (
          <div className="px-5 py-9 text-center">
            <p className="text-sm font-medium text-slate-700">No promoter referrals logged yet</p>
            <p className="mt-1 text-xs text-slate-500">
              Once referrals are added for registered promoters, top earners will appear here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {topPromoters.map((item, idx) => (
              <button
                key={item.promoter.id}
                type="button"
                onClick={() => onSelectPromoter(item.promoter)}
                className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-slate-50"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-bold text-[#0B1426]">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {item.promoter.full_name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                      <span className="font-mono text-slate-700">{item.promoter.promoter_id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{item.promoter.instagram_id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {item.count} {item.count === 1 ? 'referral' : 'referrals'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right tabular-nums">
                  <p className="text-sm font-bold text-[#0B1426]">
                    {formatCurrencyINR(item.totalAmount)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Paid {formatCurrencyINR(item.paidAmount)}
                    {item.pendingAmount > 0
                      ? ` · Pending ${formatCurrencyINR(item.pendingAmount)}`
                      : ''}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Recent Activity Columns */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Recent Registrations */}
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#0B1426]">
                Recent Registrations
              </h3>
              <p className="text-xs text-slate-500">Latest partners joined via public portal</p>
            </div>
            <button
              type="button"
              onClick={onNavigatePromoters}
              className="text-xs font-semibold text-[#0B1426] hover:text-[#A88232] whitespace-nowrap shrink-0"
            >
              View All Promoters
            </button>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3].map((item) => (
                <div key={item} className="h-12 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : recentPromoters.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm font-medium text-slate-700">No registered promoters yet</p>
              <p className="mt-1 text-xs text-slate-500">
                New partner submissions from the public portal will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentPromoters.map((promoter) => (
                <button
                  key={promoter.id}
                  type="button"
                  onClick={() => onSelectPromoter(promoter)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {promoter.full_name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                      <span className="font-mono text-slate-700">{promoter.promoter_id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{promoter.instagram_id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{promoter.location}</span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right text-xs text-slate-500 tabular-nums">
                    <p className="font-medium text-slate-700">
                      {formatDateOnly(promoter.joined_at)}
                    </p>
                    <p className="mt-0.5">{formatTimeOnly(promoter.joined_at)}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Recent Referral Entries */}
        <div className="rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#0B1426]">
                Recent Referral Entries
              </h3>
              <p className="text-xs text-slate-500">Latest manually logged partner referrals</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateReferrals('all')}
              className="text-xs font-semibold text-[#0B1426] hover:text-[#A88232] whitespace-nowrap shrink-0"
            >
              View All Referrals
            </button>
          </div>

          {isLoading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3].map((item) => (
                <div key={item} className="h-12 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : recentReferrals.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <p className="text-sm font-medium text-slate-700">No referral records logged yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Add a referral entry for any registered promoter to track commission payouts.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentReferrals.map((referral) => (
                <button
                  key={referral.id}
                  type="button"
                  onClick={() => onSelectReferral(referral)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {referral.business_name}
                    </p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                      <span className="font-mono text-slate-700">{referral.referral_id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{referral.promoter?.full_name ?? 'Unknown Promoter'}</span>
                      <span aria-hidden="true">·</span>
                      <span>{referral.commission_type}</span>
                    </div>
                  </div>
                  <div className="shrink-0 text-right tabular-nums">
                    <p className="text-sm font-semibold text-[#0B1426]">
                      {formatCurrencyINR(referral.commission_amount)}
                    </p>
                    <p
                      className={`mt-0.5 text-xs font-medium ${
                        referral.payment_status === 'Paid' ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {referral.payment_status}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
