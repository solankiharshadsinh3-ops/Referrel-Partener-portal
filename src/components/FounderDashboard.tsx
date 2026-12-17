import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  FilePlus2,
  FileSpreadsheet,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';
import {
  fetchPromoters,
  fetchReferrals,
  PortalServiceError,
  signOutFounder,
} from '../lib/supabase';
import type {
  AdminUser,
  DashboardMetrics,
  PaymentStatus,
  Promoter,
  ReferralWithPromoter,
} from '../types/portal';
import { OverviewSection } from './OverviewSection';
import { ReferralManagementSection } from './ReferralManagementSection';
import { ReferralRecordsSection } from './ReferralRecordsSection';
import { RegisteredPromotersSection } from './RegisteredPromotersSection';

type DashboardTab = 'overview' | 'promoters' | 'referral-management' | 'referral-records';

interface FounderDashboardProps {
  adminUser: AdminUser;
  onSignedOut: () => void;
  onOpenPublicSite: () => void;
}

export const FounderDashboard: React.FC<FounderDashboardProps> = ({
  adminUser,
  onSignedOut,
  onOpenPublicSite,
}) => {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [promoters, setPromoters] = useState<Promoter[]>([]);
  const [referrals, setReferrals] = useState<ReferralWithPromoter[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedPromoter, setSelectedPromoter] = useState<Promoter | null>(null);
  const [selectedReferral, setSelectedReferral] = useState<ReferralWithPromoter | null>(null);

  const loadData = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    setLoadError(null);

    try {
      const [promotersData, referralsData] = await Promise.all([
        fetchPromoters(),
        fetchReferrals(),
      ]);
      setPromoters(promotersData);
      setReferrals(referralsData);
    } catch (err) {
      if (err instanceof PortalServiceError) {
        setLoadError(err.message);
      } else {
        setLoadError('Failed to load dashboard data from Supabase.');
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const metrics: DashboardMetrics = useMemo(() => {
    let totalNormalCommission = 0;
    let totalSpecialOfferCommission = 0;
    let pendingPaymentsAmount = 0;
    let pendingPaymentsCount = 0;
    let paidCommissionAmount = 0;
    let paidCommissionCount = 0;

    for (const r of referrals) {
      const amount = Number(r.commission_amount) || 0;
      if (r.commission_type === 'Normal Commission') {
        totalNormalCommission += amount;
      } else {
        totalSpecialOfferCommission += amount;
      }

      if (r.payment_status === 'Paid') {
        paidCommissionAmount += amount;
        paidCommissionCount += 1;
      } else {
        pendingPaymentsAmount += amount;
        pendingPaymentsCount += 1;
      }
    }

    return {
      totalPromoters: promoters.length,
      totalReferrals: referrals.length,
      totalNormalCommission,
      totalSpecialOfferCommission,
      totalCommissionAmount: totalNormalCommission + totalSpecialOfferCommission,
      pendingPaymentsAmount,
      pendingPaymentsCount,
      paidCommissionAmount,
      paidCommissionCount,
    };
  }, [promoters, referrals]);

  const handleSignOut = async () => {
    await signOutFounder();
    onSignedOut();
  };

  const handleReferralCreated = (created: ReferralWithPromoter) => {
    setReferrals((prev) => [created, ...prev]);
  };

  const handleReferralUpdated = (updated: ReferralWithPromoter) => {
    setReferrals((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  };

  const handleStatusUpdated = (id: string, status: PaymentStatus) => {
    setReferrals((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, payment_status: status, updated_at: new Date().toISOString() }
          : item
      )
    );
  };

  const navItems: { id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'promoters', label: 'Registered Promoters', icon: Users },
    { id: 'referral-management', label: 'Referral Management', icon: FilePlus2 },
    { id: 'referral-records', label: 'Referral Records', icon: FileSpreadsheet },
  ];

  const activeLabel = navItems.find((item) => item.id === activeTab)?.label ?? 'Overview';

  const switchTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between bg-[#080F1E] text-white lg:flex">
        <div>
          <div className="border-b border-white/10 px-6 py-5">
            <p className="font-display text-lg font-bold tracking-tight text-white">
              DigWeb Expert
            </p>
            <p className="mt-0.5 text-xs text-[#DFC073]">Founder Admin Console</p>
          </div>

          <nav aria-label="Dashboard navigation" className="space-y-1 p-4">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchTab(item.id)}
                  className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-[#C9A24A] text-[#080F1E] font-semibold'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-white/10 p-4">
          <div className="px-3 py-1.5 text-xs text-slate-400">
            <p className="font-medium text-slate-200 capitalize">{adminUser.role.replace('_', ' ')}</p>
            <p className="mt-0.5">Authorized Session</p>
          </div>

          <button
            type="button"
            onClick={onOpenPublicSite}
            className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            <span>Public Registration Site</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/15 hover:text-red-200"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#060B16]/70 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col justify-between bg-[#080F1E] text-white shadow-2xl">
            <div>
              <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div>
                  <p className="font-display text-base font-bold text-white">DigWeb Expert</p>
                  <p className="text-xs text-[#DFC073]">Founder Admin Console</p>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav className="space-y-1 p-4">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => switchTab(item.id)}
                      className={`flex min-h-[44px] w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-[#C9A24A] text-[#080F1E] font-semibold'
                          : 'text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="space-y-2 border-t border-white/10 p-4">
              <button
                type="button"
                onClick={onOpenPublicSite}
                className="flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <ExternalLink className="h-4 w-4" />
                <span>Public Registration Site</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-500/15 hover:text-red-200"
              >
                <LogOut className="h-4 w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 min-w-0">
              <span className="hidden sm:inline whitespace-nowrap">Founder Console</span>
              <span className="hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="truncate font-semibold text-[#0B1426]">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={isRefreshing || isLoading}
              onClick={() => loadData(true)}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 lg:hidden whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            {loadError && (
              <div
                role="alert"
                className="mb-6 flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                  <span>{loadError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => loadData(true)}
                  className="rounded-md bg-red-100 px-3 py-1 text-xs font-semibold text-red-900 hover:bg-red-200 shrink-0"
                >
                  Retry
                </button>
              </div>
            )}

            {activeTab === 'overview' && (
              <OverviewSection
                metrics={metrics}
                promoters={promoters}
                referrals={referrals}
                isLoading={isLoading}
                onNavigatePromoters={() => switchTab('promoters')}
                onNavigateReferrals={() => switchTab('referral-records')}
                onAddReferral={() => switchTab('referral-management')}
                onSelectPromoter={(promoter) => {
                  setSelectedPromoter(promoter);
                  switchTab('promoters');
                }}
                onSelectReferral={(referral) => {
                  setSelectedReferral(referral);
                  switchTab('referral-records');
                }}
              />
            )}

            {activeTab === 'promoters' && (
              <RegisteredPromotersSection
                promoters={promoters}
                referrals={referrals}
                isLoading={isLoading}
                selectedPromoter={selectedPromoter}
                onSelectPromoter={setSelectedPromoter}
              />
            )}

            {activeTab === 'referral-management' && (
              <ReferralManagementSection
                promoters={promoters}
                onReferralCreated={handleReferralCreated}
                onViewRecords={() => switchTab('referral-records')}
              />
            )}

            {activeTab === 'referral-records' && (
              <ReferralRecordsSection
                referrals={referrals}
                promoters={promoters}
                isLoading={isLoading}
                selectedReferral={selectedReferral}
                onSelectReferral={setSelectedReferral}
                onReferralUpdated={handleReferralUpdated}
                onStatusUpdated={handleStatusUpdated}
                onAddReferral={() => switchTab('referral-management')}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
