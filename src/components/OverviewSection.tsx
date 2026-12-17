import React from 'react';
import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  IndianRupee,
  Sparkles,
  Users,
} from 'lucide-react';
import type { DashboardMetrics, Promoter, ReferralWithPromoter } from '../types/portal';
import { formatCurrencyINR, formatDateOnly, formatTimeOnly } from '../utils/validation';

interface OverviewSectionProps {
  metrics: DashboardMetrics;
  promoters: Promoter[];
  referrals: ReferralWithPromoter[];
  isLoading: boolean;
  onNavigatePromoters: () => void;
  onNavigateReferrals: () => void;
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
  const recentPromoters = promoters.slice(0, 5);
  const recentReferrals = referrals.slice(0, 5);

  const summaryCards = [
    {
      label: 'Total Registered Promoters',
      value: metrics.totalPromoters.toLocaleString('en-IN'),
      subtext: 'Verified partner profiles',
      icon: Users,
    },
    {
      label: 'Total Referrals',
      value: metrics.totalReferrals.toLocaleString('en-IN'),
      subtext: 'Logged business introductions',
      icon: FileSpreadsheet,
    },
    {
      label: 'Total Normal Commission',
      value: formatCurrencyINR(metrics.totalNormalCommission),
      subtext: 'Standard commission tier',
      icon: Award,
    },
    {
      label: 'Total Special Offer Commission',
      value: formatCurrencyINR(metrics.totalSpecialOfferCommission),
      subtext: 'Special campaign tier',
      icon: Sparkles,
    },
    {
      label: 'Total Commission Amount',
      value: formatCurrencyINR(metrics.totalCommissionAmount),
      subtext: 'Combined payable & paid total',
      icon: IndianRupee,
    },
    {
      label: 'Pending Payments',
      value: formatCurrencyINR(metrics.pendingPaymentsAmount),
      subtext: `${metrics.pendingPaymentsCount} pending ${
        metrics.pendingPaymentsCount === 1 ? 'record' : 'records'
      }`,
      icon: Clock,
      accent: 'amber' as const,
    },
    {
      label: 'Paid Commission',
      value: formatCurrencyINR(metrics.paidCommissionAmount),
      subtext: `${metrics.paidCommissionCount} settled ${
        metrics.paidCommissionCount === 1 ? 'record' : 'records'
      }`,
      icon: CheckCircle2,
      accent: 'emerald' as const,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Header row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#0B1426]">
            Founder Overview
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Live partner registrations, referral performance, and commission settlement totals.
          </p>
        </div>

        <button
          type="button"
          onClick={onAddReferral}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg bg-[#0B1426] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#13203B] whitespace-nowrap shrink-0"
        >
          <span>Add Referral Entry</span>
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
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[#0B1426]">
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
              <p className="mt-1.5 text-xs text-slate-500 tabular-nums">{card.subtext}</p>
            </div>
          );
        })}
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
              onClick={onNavigateReferrals}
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
