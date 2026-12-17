import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type {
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
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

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
      'Supabase is not configured yet. Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable live database operations.',
      'SUPABASE_NOT_CONFIGURED',
      'general'
    );
  }
  return supabase;
}

export async function registerPromoter(input: PromoterRegistrationInput): Promise<void> {
  const client = requireClient();

  // Public RLS allows write-only INSERT; omit .select() so anon never attempts a SELECT.
  const { error } = await client.from('promoters').insert({
    promoter_id: '',
    full_name: input.full_name.trim(),
    instagram_id: normalizeInstagramHandle(input.instagram_id),
    email: normalizeEmail(input.email),
    phone: input.phone.trim(),
    location: input.location.trim(),
    consent_accepted: input.consent_accepted,
  });

  if (error) {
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

export async function verifyAuthorizedFounder(): Promise<AdminUser | null> {
  if (!supabase) return null;

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const { data, error } = await supabase
    .from('admin_users')
    .select('id, auth_user_id, role, created_at')
    .eq('auth_user_id', user.id)
    .in('role', ['founder', 'super_admin'])
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data as AdminUser;
}

export async function signInFounder(email: string, password: string): Promise<AdminUser> {
  const client = requireClient();

  const { data, error } = await client.auth.signInWithPassword({
    email: normalizeEmail(email),
    password,
  });

  if (error || !data.user) {
    throw new PortalServiceError(
      error?.message || 'Invalid Founder email or password.',
      error?.code || 'AUTH_FAILED'
    );
  }

  const { data: adminRecord, error: adminError } = await client
    .from('admin_users')
    .select('id, auth_user_id, role, created_at')
    .eq('auth_user_id', data.user.id)
    .in('role', ['founder', 'super_admin'])
    .maybeSingle();

  if (adminError || !adminRecord) {
    await client.auth.signOut();
    throw new PortalServiceError(
      'Access denied. This account is not authorized for the Founder Admin Panel.',
      'NOT_AUTHORIZED'
    );
  }

  return adminRecord as AdminUser;
}

export async function signOutFounder(): Promise<void> {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function fetchPromoters(): Promise<Promoter[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('promoters')
    .select('id, promoter_id, full_name, instagram_id, email, phone, location, joined_at, consent_accepted')
    .order('joined_at', { ascending: false });

  if (error) {
    throw new PortalServiceError(error.message || 'Failed to load registered promoters.', error.code);
  }

  return (data ?? []) as Promoter[];
}

export async function fetchReferrals(): Promise<ReferralWithPromoter[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('referrals')
    .select(`
      id,
      referral_id,
      promoter_id,
      business_name,
      business_category,
      client_phone,
      referral_description,
      commission_type,
      commission_percentage,
      commission_amount,
      referral_date,
      payment_status,
      created_at,
      updated_at,
      promoter:promoters (
        id,
        promoter_id,
        full_name,
        instagram_id,
        phone,
        location
      )
    `)
    .order('created_at', { ascending: false });

  if (error) {
    throw new PortalServiceError(error.message || 'Failed to load referral records.', error.code);
  }

  return ((data ?? []) as unknown as ReferralWithPromoter[]).map((row) => ({
    ...row,
    commission_percentage: Number(row.commission_percentage),
    commission_amount: Number(row.commission_amount),
    promoter: Array.isArray(row.promoter) ? (row.promoter[0] ?? null) : row.promoter,
  }));
}

export async function createReferral(input: ReferralInput): Promise<ReferralWithPromoter> {
  const client = requireClient();

  const { data, error } = await client
    .from('referrals')
    .insert({
      referral_id: '',
      promoter_id: input.promoter_id,
      business_name: input.business_name.trim(),
      business_category: input.business_category.trim(),
      client_phone: input.client_phone.trim(),
      referral_description: input.referral_description.trim(),
      commission_type: input.commission_type,
      commission_percentage: input.commission_percentage,
      commission_amount: input.commission_amount,
      referral_date: input.referral_date,
      payment_status: input.payment_status,
    })
    .select(`
      id,
      referral_id,
      promoter_id,
      business_name,
      business_category,
      client_phone,
      referral_description,
      commission_type,
      commission_percentage,
      commission_amount,
      referral_date,
      payment_status,
      created_at,
      updated_at,
      promoter:promoters (
        id,
        promoter_id,
        full_name,
        instagram_id,
        phone,
        location
      )
    `)
    .single();

  if (error || !data) {
    throw new PortalServiceError(error?.message || 'Failed to save referral record.', error?.code);
  }

  const row = data as unknown as ReferralWithPromoter;
  return {
    ...row,
    commission_percentage: Number(row.commission_percentage),
    commission_amount: Number(row.commission_amount),
    promoter: Array.isArray(row.promoter) ? (row.promoter[0] ?? null) : row.promoter,
  };
}

export async function updateReferral(id: string, input: ReferralInput): Promise<ReferralWithPromoter> {
  const client = requireClient();

  const { data, error } = await client
    .from('referrals')
    .update({
      promoter_id: input.promoter_id,
      business_name: input.business_name.trim(),
      business_category: input.business_category.trim(),
      client_phone: input.client_phone.trim(),
      referral_description: input.referral_description.trim(),
      commission_type: input.commission_type,
      commission_percentage: input.commission_percentage,
      commission_amount: input.commission_amount,
      referral_date: input.referral_date,
      payment_status: input.payment_status,
    })
    .eq('id', id)
    .select(`
      id,
      referral_id,
      promoter_id,
      business_name,
      business_category,
      client_phone,
      referral_description,
      commission_type,
      commission_percentage,
      commission_amount,
      referral_date,
      payment_status,
      created_at,
      updated_at,
      promoter:promoters (
        id,
        promoter_id,
        full_name,
        instagram_id,
        phone,
        location
      )
    `)
    .single();

  if (error || !data) {
    throw new PortalServiceError(error?.message || 'Failed to update referral record.', error?.code);
  }

  const row = data as unknown as ReferralWithPromoter;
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
  const client = requireClient();

  const { error } = await client
    .from('referrals')
    .update({ payment_status: paymentStatus })
    .eq('id', id);

  if (error) {
    throw new PortalServiceError(error.message || 'Failed to update payment status.', error.code);
  }
}
