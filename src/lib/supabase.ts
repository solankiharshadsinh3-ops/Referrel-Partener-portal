import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
  AdminStatus,
  AdminUser,
  PaymentStatus,
  Promoter,
  PromoterRegistrationInput,
  ReferralInput,
  ReferralWithPromoter,
} from '../types/portal';
import { normalizeEmail, normalizeInstagramHandle } from '../utils/validation';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    })
  : null;

// Session Bearer token held strictly in JS memory (never in localStorage/sessionStorage)
let adminBearerToken: string | null = null;

export class PortalServiceError extends Error {
  code?: string;
  field?: 'email' | 'phone' | 'general';

  constructor(message: string, code?: string, field?: 'email' | 'phone' | 'general') {
    super(message);
    this.name = 'PortalServiceError';
    this.code = code;
    this.field = field;
  }
}

function requireClient(): SupabaseClient {
  if (!supabase) {
    throw new PortalServiceError(
      'Supabase is not configured yet. Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable live registration.',
      'SUPABASE_NOT_CONFIGURED',
      'general'
    );
  }
  return supabase;
}

export async function registerPromoter(input: PromoterRegistrationInput): Promise<void> {
  const client = requireClient();

  const basePayload = {
    promoter_id: '',
    full_name: input.full_name.trim(),
    instagram_id: normalizeInstagramHandle(input.instagram_id),
    email: normalizeEmail(input.email),
    phone: input.phone.trim(),
    location: input.location.trim(),
    consent_accepted: input.consent_accepted,
  };

  // Public RLS allows write-only INSERT; omit .select() so anon never attempts a SELECT.
  let { error } = await client.from('promoters').insert({
    ...basePayload,
    gender: input.gender,
  });

  if (
    error &&
    (error.code === 'PGRST204' || error.code === '42703') &&
    `${error.message} ${error.details ?? ''}`.toLowerCase().includes('gender')
  ) {
    const retry = await client.from('promoters').insert(basePayload);
    error = retry.error;
  }

  if (error) {
    if (error.code === 'PGRST205' || error.code === '42P01') {
      throw new PortalServiceError(
        'Connected to Supabase, but database tables are not initialized yet. Please run supabase/schema.sql in your Supabase SQL Editor.',
        'SCHEMA_NOT_INITIALIZED',
        'general'
      );
    }
    if (error.code === '23505') {
      const msg = `${error.message} ${error.details ?? ''}`.toLowerCase();
      if (msg.includes('email')) {
        throw new PortalServiceError(
          'This email address is already registered as a DigWeb Expert Referral Partner.',
          'DUPLICATE_EMAIL',
          'email'
        );
      }
      if (msg.includes('phone')) {
        throw new PortalServiceError(
          'This mobile number is already registered as a DigWeb Expert Referral Partner.',
          'DUPLICATE_PHONE',
          'phone'
        );
      }
      throw new PortalServiceError(
        'A registration with this email or mobile number already exists.',
        'DUPLICATE_RECORD',
        'general'
      );
    }

    throw new PortalServiceError(
      error.message || 'Unable to complete your registration right now. Please try again.',
      error.code,
      'general'
    );
  }
}

async function adminFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (adminBearerToken) {
    headers.set('Authorization', `Bearer ${adminBearerToken}`);
  }

  const res = await fetch(path, {
    ...init,
    headers,
  });

  const payload = (await res.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
  } & T;

  if (!res.ok) {
    if (res.status === 401) {
      adminBearerToken = null;
    }
    throw new PortalServiceError(
      payload.error || 'Request failed. Please try again.',
      payload.code || String(res.status)
    );
  }

  return payload;
}

export async function getAdminStatus(): Promise<AdminStatus> {
  return adminFetch<AdminStatus>('/api/admin/status');
}

export async function setupFirstFounderAdmin(
  userId: string,
  password: string
): Promise<AdminUser> {
  const data = await adminFetch<{
    token: string;
    userId: string;
    role: 'founder';
    supabaseAdminReady: boolean;
  }>('/api/admin/setup', {
    method: 'POST',
    body: JSON.stringify({ userId: userId.trim(), password }),
  });

  adminBearerToken = data.token;
  return {
    userId: data.userId,
    role: data.role,
    mode: 'claimed',
    supabaseAdminReady: data.supabaseAdminReady,
  };
}

export async function loginFounderAdmin(userId: string, password: string): Promise<AdminUser> {
  const data = await adminFetch<{
    token: string;
    userId: string;
    role: 'founder';
    supabaseAdminReady: boolean;
  }>('/api/admin/login', {
    method: 'POST',
    body: JSON.stringify({ userId: userId.trim(), password }),
  });

  adminBearerToken = data.token;
  return {
    userId: data.userId,
    role: data.role,
    mode: 'claimed',
    supabaseAdminReady: data.supabaseAdminReady,
  };
}

export async function verifyAuthorizedFounder(): Promise<AdminUser | null> {
  if (!adminBearerToken) return null;
  try {
    return await adminFetch<AdminUser>('/api/admin/me');
  } catch {
    adminBearerToken = null;
    return null;
  }
}

export async function signOutFounder(): Promise<void> {
  adminBearerToken = null;
}

export async function updateFounderPassword(newPassword: string): Promise<void> {
  await adminFetch<{ ok: boolean }>('/api/admin/change-password', {
    method: 'POST',
    body: JSON.stringify({ password: newPassword }),
  });
}

export async function fetchPromoters(): Promise<Promoter[]> {
  const res = await adminFetch<{ data: Promoter[] }>('/api/admin/promoters');
  return res.data ?? [];
}

export async function fetchReferrals(): Promise<ReferralWithPromoter[]> {
  const res = await adminFetch<{ data: ReferralWithPromoter[] }>('/api/admin/referrals');
  return (res.data ?? []).map((row) => ({
    ...row,
    commission_percentage: Number(row.commission_percentage),
    commission_amount: Number(row.commission_amount),
    promoter: Array.isArray(row.promoter) ? (row.promoter[0] ?? null) : row.promoter,
  }));
}

export async function createReferral(input: ReferralInput): Promise<ReferralWithPromoter> {
  const res = await adminFetch<{ data: ReferralWithPromoter }>('/api/admin/referrals', {
    method: 'POST',
    body: JSON.stringify(input),
  });

  const row = res.data;
  return {
    ...row,
    commission_percentage: Number(row.commission_percentage),
    commission_amount: Number(row.commission_amount),
    promoter: Array.isArray(row.promoter) ? (row.promoter[0] ?? null) : row.promoter,
  };
}

export async function updateReferral(
  id: string,
  input: ReferralInput
): Promise<ReferralWithPromoter> {
  const res = await adminFetch<{ data: ReferralWithPromoter }>(`/api/admin/referrals/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });

  const row = res.data;
  return {
    ...row,
    commission_percentage: Number(row.commission_percentage),
    commission_amount: Number(row.commission_amount),
    promoter: Array.isArray(row.promoter) ? (row.promoter[0] ?? null) : row.promoter,
  };
}

export async function updateReferralPaymentStatus(
  id: string,
  paymentStatus: PaymentStatus
): Promise<void> {
  await adminFetch<{ ok: boolean }>(`/api/admin/referrals/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ payment_status: paymentStatus }),
  });
}

export async function deleteReferral(id: string): Promise<void> {
  await adminFetch<{ ok: boolean }>(`/api/admin/referrals/${id}`, {
    method: 'DELETE',
  });
}
