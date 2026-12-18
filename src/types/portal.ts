export type PromoterGender = 'Male' | 'Female';
export type CommissionType = 'Normal Commission' | 'Special Offer Commission';
export type PaymentStatus = 'Pending' | 'Paid';

export interface Promoter {
  id: string;
  promoter_id: string;
  full_name: string;
  gender?: PromoterGender | null;
  instagram_id: string;
  email: string;
  phone: string;
  location: string;
  joined_at: string;
  consent_accepted: boolean;
}

export interface Referral {
  id: string;
  referral_id: string;
  promoter_id: string;
  business_name: string;
  business_category: string;
  client_phone: string;
  referral_description: string;
  commission_type: CommissionType;
  commission_percentage: number;
  commission_amount: number;
  referral_date: string;
  payment_status: PaymentStatus;
  created_at: string;
  updated_at: string;
}

export interface ReferralWithPromoter extends Referral {
  promoter?: {
    id: string;
    promoter_id: string;
    full_name: string;
    instagram_id: string;
    phone: string;
    location: string;
  } | null;
}

export interface AdminUser {
  userId: string;
  role: 'founder';
  mode: 'env' | 'claimed';
  supabaseAdminReady: boolean;
}

export interface AdminStatus {
  mode: 'env' | 'claimed' | 'setup';
  userIdHint: string;
  supabaseAdminReady: boolean;
  supabaseUrlConfigured: boolean;
}

export interface PromoterRegistrationInput {
  full_name: string;
  gender: PromoterGender;
  instagram_id: string;
  email: string;
  phone: string;
  location: string;
  consent_accepted: boolean;
}

export interface ReferralInput {
  promoter_id: string;
  business_name: string;
  business_category: string;
  client_phone: string;
  referral_description: string;
  commission_type: CommissionType;
  commission_percentage: number;
  commission_amount: number;
  referral_date: string;
  payment_status: PaymentStatus;
}

export interface DashboardMetrics {
  totalPromoters: number;
  totalReferrals: number;
  totalNormalCommission: number;
  totalSpecialOfferCommission: number;
  totalCommissionAmount: number;
  pendingPaymentsAmount: number;
  pendingPaymentsCount: number;
  paidCommissionAmount: number;
  paidCommissionCount: number;
}
