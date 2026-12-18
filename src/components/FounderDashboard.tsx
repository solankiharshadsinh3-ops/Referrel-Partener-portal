import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FilePlus2,
  FileSpreadsheet,
  KeyRound,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  RefreshCw,
  Users,
  X,
} from 'lucide-react';
import { SoundToggle } from '../context/SoundContext';
import { LanguageSwitcher, useLanguage } from '../i18n/LanguageContext';
import {
  fetchPromoters,
  fetchReferrals,
  PortalServiceError,
  signOutFounder,
  updateFounderPassword,
} from '../lib/supabase';
import type {
  AdminUser,
  DashboardMetrics,
  PaymentStatus,
  Promoter,
  ReferralWithPromoter,
} from '../types/portal';
import { getPasswordStrengthChecks, isStrongPassword } from '../utils/validation';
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
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [promoters, setPromoters] = useState<Promoter[]>([]);
  const [referrals, setReferrals] = useState<ReferralWithPromoter[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedPromoter, setSelectedPromoter] = useState<Promoter | null>(null);
  const [selectedReferral, setSelectedReferral] = useState<ReferralWithPromoter | null>(null);
  const [referralStatusPreset, setReferralStatusPreset] = useState<'all' | PaymentStatus>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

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

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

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
    showToast(`Added referral ${created.referral_id} (${created.business_name}).`);
  };

  const handleReferralUpdated = (updated: ReferralWithPromoter) => {
    setReferrals((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    showToast(`Updated referral ${updated.referral_id}.`);
  };

  const handleStatusUpdated = (id: string, status: PaymentStatus) => {
    setReferrals((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, payment_status: status, updated_at: new Date().toISOString() }
          : item
      )
    );
    showToast(`Payment status marked as ${status}.`);
  };

  const handleReferralDeleted = (id: string) => {
    setReferrals((prev) => prev.filter((item) => item.id !== id));
    showToast('Referral record removed.');
  };

  const navItems: { id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: t.navOverview, icon: LayoutDashboard },
    { id: 'promoters', label: t.navPromoters, icon: Users },
    { id: 'referral-management', label: t.navReferralMgmt, icon: FilePlus2 },
    { id: 'referral-records', label: t.navReferralRecords, icon: FileSpreadsheet },
  ];

  const activeLabel = navItems.find((item) => item.id === activeTab)?.label ?? t.navOverview;

  const switchTab = (tab: DashboardTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const openPasswordModal = () => {
    setMobileMenuOpen(false);
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError(null);
    setPasswordSuccess(false);
    setPasswordModalOpen(true);
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUpdatingPassword) return;

    if (!isStrongPassword(newPassword)) {
      setPasswordError(
        'Meet all strong password requirements: 8+ characters, uppercase, lowercase, number, and symbol.'
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      return;
    }

    setIsUpdatingPassword(true);
    setPasswordError(null);

    try {
      await updateFounderPassword(newPassword);
      setPasswordSuccess(true);
      setNewPassword('');
      setConfirmPassword('');
      showToast('Founder Admin password updated successfully.');
    } catch (err) {
      if (err instanceof PortalServiceError) {
        setPasswordError(err.message);
      } else {
        setPasswordError('Unable to update password right now.');
      }
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const strengthChecks = getPasswordStrengthChecks(newPassword);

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
            <p className="font-mono font-medium text-slate-200">{adminUser.userId}</p>
            <p className="mt-0.5 capitalize">{adminUser.role} · Active Session</p>
          </div>

          {adminUser.mode === 'claimed' && (
            <button
              type="button"
              onClick={openPasswordModal}
              className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <KeyRound className="h-4 w-4 shrink-0 text-[#DFC073]" />
              <span>{t.changePasswordBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenPublicSite}
            className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ExternalLink className="h-4 w-4 shrink-0" />
            <span>{t.publicSiteBtn}</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex min-h-[38px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/15 hover:text-red-200"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>{t.signOutBtn}</span>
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
              {adminUser.mode === 'claimed' && (
                <button
                  type="button"
                  onClick={openPasswordModal}
                  className="flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
                >
                  <KeyRound className="h-4 w-4 text-[#DFC073]" />
                  <span>{t.changePasswordBtn}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenPublicSite}
                className="flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <ExternalLink className="h-4 w-4" />
                <span>{t.publicSiteBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex min-h-[42px] w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-500/15 hover:text-red-200"
              >
                <LogOut className="h-4 w-4" />
                <span>{t.signOutBtn}</span>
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
            <SoundToggle variant="light" />
            <LanguageSwitcher variant="light" />
            <button
              type="button"
              disabled={isRefreshing || isLoading}
              onClick={() => loadData(true)}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{t.refreshBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 lg:hidden whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{t.signOutBtn}</span>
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
                onNavigatePromoters={() => {
                  setSelectedPromoter(null);
                  switchTab('promoters');
                }}
                onNavigateReferrals={(statusPreset = 'all') => {
                  setReferralStatusPreset(statusPreset);
                  switchTab('referral-records');
                }}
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
                onReferralCreated={handleReferralCreated}
                onReferralUpdated={handleReferralUpdated}
                onStatusUpdated={handleStatusUpdated}
                onReferralDeleted={handleReferralDeleted}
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
                initialStatusFilter={referralStatusPreset}
                onSelectReferral={setSelectedReferral}
                onReferralUpdated={handleReferralUpdated}
                onStatusUpdated={handleStatusUpdated}
                onReferralDeleted={handleReferralDeleted}
                onAddReferral={() => switchTab('referral-management')}
              />
            )}
          </div>
        </main>
      </div>

      {/* Change Founder Portal Password Modal */}
      {passwordModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B16]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="change-password-title"
        >
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-[#0B1426] px-6 py-5 text-white">
              <div>
                <p className="text-xs text-[#DFC073]">Founder Security</p>
                <h3 id="change-password-title" className="font-display text-lg font-bold">
                  Set Custom Portal Password
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                aria-label="Close password modal"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePasswordUpdate} className="space-y-4 p-6">
              <p className="text-xs leading-relaxed text-slate-600">
                Choose any strong password for signing into this Founder Console using your
                Founder User ID.
              </p>

              {passwordError && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <span>{passwordError}</span>
                </div>
              )}

              {passwordSuccess && (
                <div
                  role="status"
                  className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>Your new strong Founder password has been saved.</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  New Strong Password
                </label>
                <div className="relative mt-1">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (passwordError) setPasswordError(null);
                      if (passwordSuccess) setPasswordSuccess(false);
                    }}
                    placeholder="Create a strong password"
                    className="min-h-[42px] w-full rounded-lg border border-slate-300 px-3 pr-10 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:text-slate-700"
                  >
                    {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11px]">
                  {[
                    { ok: strengthChecks.minLength, label: '8+ characters' },
                    { ok: strengthChecks.hasUppercase, label: '1 uppercase letter' },
                    { ok: strengthChecks.hasLowercase, label: '1 lowercase letter' },
                    { ok: strengthChecks.hasNumber, label: '1 number' },
                    { ok: strengthChecks.hasSpecial, label: '1 special symbol' },
                  ].map((rule) => (
                    <div
                      key={rule.label}
                      className={`flex items-center gap-1.5 ${
                        rule.ok ? 'text-emerald-700 font-medium' : 'text-slate-500'
                      }`}
                    >
                      <Check
                        className={`h-3 w-3 ${rule.ok ? 'text-emerald-600' : 'text-slate-300'}`}
                      />
                      <span>{rule.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Confirm New Password
                </label>
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (passwordError) setPasswordError(null);
                  }}
                  placeholder="Re-enter your strong password"
                  className="mt-1 min-h-[42px] w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#0B1426] focus:outline-none"
                />
              </div>

              <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isUpdatingPassword}
                  className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-[#0B1426] px-5 py-2 text-sm font-semibold text-white hover:bg-[#13203B] disabled:opacity-60"
                >
                  {isUpdatingPassword ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save New Password</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Global Admin Action Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="animate-fade-up fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-xl border border-[#C9A24A]/40 bg-[#0B1426] px-4 py-3 text-xs font-medium text-white shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#DFC073]" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
