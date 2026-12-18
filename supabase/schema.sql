-- ============================================================================
-- DigWeb Expert – Referral Partner Portal
-- Supabase PostgreSQL Schema, Triggers, Indexes & Row Level Security (RLS)
-- ============================================================================
-- Run this entire script inside your Supabase Project -> SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Sequences for human-readable unique IDs
CREATE SEQUENCE IF NOT EXISTS public.promoter_code_seq START 1001 INCREMENT 1;
CREATE SEQUENCE IF NOT EXISTS public.referral_code_seq START 1001 INCREMENT 1;

-- 2. Table: promoters
CREATE TABLE IF NOT EXISTS public.promoters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promoter_id text NOT NULL UNIQUE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  gender text CHECK (gender IS NULL OR gender IN ('Male', 'Female')),
  instagram_id text NOT NULL CHECK (char_length(trim(instagram_id)) >= 2),
  email text NOT NULL,
  phone text NOT NULL,
  location text NOT NULL CHECK (char_length(trim(location)) >= 2),
  joined_at timestamptz NOT NULL DEFAULT now(),
  consent_accepted boolean NOT NULL DEFAULT false CHECK (consent_accepted = true)
);

-- Enforce unique email (case-insensitive) and unique phone (digits-only normalized)
CREATE UNIQUE INDEX IF NOT EXISTS promoters_email_unique_idx
  ON public.promoters (lower(trim(email)));

CREATE UNIQUE INDEX IF NOT EXISTS promoters_phone_unique_idx
  ON public.promoters (regexp_replace(phone, '[^0-9]', '', 'g'));

CREATE INDEX IF NOT EXISTS promoters_joined_at_idx
  ON public.promoters (joined_at DESC);

-- Server-side normalization & automatic ID/timestamp assignment for promoters
CREATE OR REPLACE FUNCTION public.handle_promoter_before_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.promoter_id := 'DWE-P-' || nextval('public.promoter_code_seq')::text;
  NEW.joined_at := now();
  NEW.full_name := trim(NEW.full_name);
  NEW.email := lower(trim(NEW.email));
  NEW.phone := trim(NEW.phone);
  NEW.location := trim(NEW.location);
  NEW.instagram_id := '@' || regexp_replace(trim(NEW.instagram_id), '^@+', '');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_promoters_before_insert ON public.promoters;
CREATE TRIGGER trg_promoters_before_insert
  BEFORE INSERT ON public.promoters
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_promoter_before_insert();

-- 3. Table: referrals
CREATE TABLE IF NOT EXISTS public.referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referral_id text NOT NULL UNIQUE,
  promoter_id uuid NOT NULL REFERENCES public.promoters(id) ON DELETE RESTRICT,
  business_name text NOT NULL CHECK (char_length(trim(business_name)) >= 2),
  business_category text NOT NULL CHECK (char_length(trim(business_category)) >= 2),
  client_phone text NOT NULL CHECK (char_length(trim(client_phone)) >= 7),
  referral_description text NOT NULL DEFAULT '',
  commission_type text NOT NULL CHECK (commission_type IN ('Normal Commission', 'Special Offer Commission')),
  commission_percentage numeric(5,2) NOT NULL CHECK (commission_percentage >= 0 AND commission_percentage <= 100),
  commission_amount numeric(12,2) NOT NULL CHECK (commission_amount >= 0),
  referral_date date NOT NULL,
  payment_status text NOT NULL DEFAULT 'Pending' CHECK (payment_status IN ('Pending', 'Paid')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS referrals_promoter_id_idx ON public.referrals (promoter_id);
CREATE INDEX IF NOT EXISTS referrals_commission_type_idx ON public.referrals (commission_type);
CREATE INDEX IF NOT EXISTS referrals_payment_status_idx ON public.referrals (payment_status);
CREATE INDEX IF NOT EXISTS referrals_referral_date_idx ON public.referrals (referral_date DESC);
CREATE INDEX IF NOT EXISTS referrals_created_at_idx ON public.referrals (created_at DESC);

-- Server-side ID & timestamp triggers for referrals
CREATE OR REPLACE FUNCTION public.handle_referral_before_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.referral_id := 'DWE-R-' || nextval('public.referral_code_seq')::text;
  NEW.created_at := now();
  NEW.updated_at := now();
  NEW.business_name := trim(NEW.business_name);
  NEW.business_category := trim(NEW.business_category);
  NEW.client_phone := trim(NEW.client_phone);
  NEW.referral_description := COALESCE(trim(NEW.referral_description), '');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_referrals_before_insert ON public.referrals;
CREATE TRIGGER trg_referrals_before_insert
  BEFORE INSERT ON public.referrals
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_referral_before_insert();

CREATE OR REPLACE FUNCTION public.handle_referral_before_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.referral_id := OLD.referral_id;
  NEW.created_at := OLD.created_at;
  NEW.updated_at := now();
  NEW.business_name := trim(NEW.business_name);
  NEW.business_category := trim(NEW.business_category);
  NEW.client_phone := trim(NEW.client_phone);
  NEW.referral_description := COALESCE(trim(NEW.referral_description), '');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_referrals_before_update ON public.referrals;
CREATE TRIGGER trg_referrals_before_update
  BEFORE UPDATE ON public.referrals
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_referral_before_update();

-- 4. Table: admin_users (Authorized Founder / Super Admin only)
CREATE TABLE IF NOT EXISTS public.admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'founder' CHECK (role IN ('founder', 'super_admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. Security Helper Function
CREATE OR REPLACE FUNCTION public.is_founder()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE auth_user_id = auth.uid()
      AND role IN ('founder', 'super_admin')
  );
$$;

-- 6. Row Level Security (RLS)
ALTER TABLE public.promoters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Clean existing policies if re-running
DROP POLICY IF EXISTS "Public can register as promoter" ON public.promoters;
DROP POLICY IF EXISTS "Founders can read promoters" ON public.promoters;
DROP POLICY IF EXISTS "Founders can update promoters" ON public.promoters;
DROP POLICY IF EXISTS "Founders can delete promoters" ON public.promoters;

-- Public visitors can ONLY insert valid registrations (no public SELECT/UPDATE/DELETE)
CREATE POLICY "Public can register as promoter"
  ON public.promoters
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    consent_accepted = true
    AND char_length(trim(full_name)) >= 2
    AND (gender IS NULL OR gender IN ('Male', 'Female'))
    AND char_length(trim(instagram_id)) >= 2
    AND char_length(trim(email)) >= 5
    AND char_length(trim(phone)) >= 7
    AND char_length(trim(location)) >= 2
  );

CREATE POLICY "Founders can read promoters"
  ON public.promoters
  FOR SELECT
  TO authenticated
  USING (public.is_founder());

CREATE POLICY "Founders can update promoters"
  ON public.promoters
  FOR UPDATE
  TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

CREATE POLICY "Founders can delete promoters"
  ON public.promoters
  FOR DELETE
  TO authenticated
  USING (public.is_founder());

-- Referrals: Strictly Founder-only access
DROP POLICY IF EXISTS "Founders can read referrals" ON public.referrals;
DROP POLICY IF EXISTS "Founders can insert referrals" ON public.referrals;
DROP POLICY IF EXISTS "Founders can update referrals" ON public.referrals;
DROP POLICY IF EXISTS "Founders can delete referrals" ON public.referrals;

CREATE POLICY "Founders can read referrals"
  ON public.referrals
  FOR SELECT
  TO authenticated
  USING (public.is_founder());

CREATE POLICY "Founders can insert referrals"
  ON public.referrals
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_founder());

CREATE POLICY "Founders can update referrals"
  ON public.referrals
  FOR UPDATE
  TO authenticated
  USING (public.is_founder())
  WITH CHECK (public.is_founder());

CREATE POLICY "Founders can delete referrals"
  ON public.referrals
  FOR DELETE
  TO authenticated
  USING (public.is_founder());

-- Admin Users: Authenticated users can only verify their own admin record
DROP POLICY IF EXISTS "Users can read own admin status" ON public.admin_users;

CREATE POLICY "Users can read own admin status"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (auth_user_id = auth.uid());

-- ============================================================================
-- HOW TO AUTHORIZE YOUR FOUNDER ACCOUNT (Run after creating the user in
-- Supabase Authentication -> Users -> Add User):
--
-- INSERT INTO public.admin_users (auth_user_id, role)
-- SELECT id, 'founder'
-- FROM auth.users
-- WHERE email = 'your-founder-email@example.com'
-- ON CONFLICT (auth_user_id) DO NOTHING;
--
-- Also disable "Allow new users to sign up" in Supabase Auth -> Providers -> Email
-- (or Auth Settings) so no unauthorized public admin accounts can be created.
-- ============================================================================
