import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Load environment files (.env.local takes precedence in local dev, matching Vite)
dotenv.config({ path: '.env.local' });
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

// In-memory signing secret fallback when SESSION_SECRET env var is unset
const SESSION_SIGNING_KEY =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface ClaimedAdminRecord {
  userId: string;
  passwordHash: string;
}

// In-memory first-run claimed admin credential (overridden whenever ADMIN_PASSCODE env var is set)
let claimedAdmin: ClaimedAdminRecord | null = null;

function getEnvAdminConfig(): { userId: string; passcode: string } | null {
  const passcode = process.env.ADMIN_PASSCODE?.trim() ?? '';
  if (!passcode) return null;
  const userId = (process.env.ADMIN_USER_ID?.trim() || 'founder').toLowerCase();
  return { userId, passcode };
}

function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const expected = Buffer.from(keyHex, 'hex');
  const actual = crypto.scryptSync(password, salt, 64);
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

function constantTimeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

interface TokenPayload {
  sub: string;
  role: 'founder';
  exp: number;
}

function signAdminToken(userId: string): string {
  const payload: TokenPayload = {
    sub: userId,
    role: 'founder',
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifyAdminToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encodedPayload)
    .digest('base64url');

  if (!constantTimeStringEqual(providedSig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as TokenPayload;
    if (!parsed.sub || parsed.role !== 'founder' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

interface AuthenticatedRequest extends Request {
  adminSession?: TokenPayload;
}

function requireAdminAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  req.adminSession = payload;
  next();
}

function getSupabaseAdminClient(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function getSupabasePublicClient(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  if (!url || !anonKey) return null;
  return createClient(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}

function isSupabaseUrlConfigured(): boolean {
  return Boolean((process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim());
}

function isValidMobile(phone: string): boolean {
  const trimmed = phone.trim();
  if (!/^[+\d\s()-]+$/.test(trimmed)) return false;
  const digits = trimmed.replace(/[^0-9]/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Runtime public configuration for environments where Vite build didn't embed VITE_* env vars
  app.get('/api/public/config', (_req: Request, res: Response) => {
    const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim();
    const supabaseAnonKey = (
      process.env.VITE_SUPABASE_ANON_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      ''
    ).trim();
    const hasServiceRole = Boolean((process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim());
    const configured = Boolean(supabaseUrl && supabaseAnonKey);
    const serverRegistrationReady = Boolean(supabaseUrl && (supabaseAnonKey || hasServiceRole));

    res.json({
      configured,
      serverRegistrationReady,
      supabaseUrl,
      supabaseAnonKey,
    });
  });

  // Public Partner registration proxy (used when runtime secrets are only available on the server)
  app.post('/api/public/register', async (req: Request, res: Response) => {
    const client = getSupabaseAdminClient() ?? getSupabasePublicClient();
    if (!client) {
      res.status(503).json({
        code: 'SUPABASE_NOT_CONFIGURED',
        error:
          'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Settings → Secrets.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const fullName = typeof body.full_name === 'string' ? body.full_name.trim() : '';
    const gender = body.gender === 'Male' || body.gender === 'Female' ? body.gender : '';
    const rawIg = typeof body.instagram_id === 'string' ? body.instagram_id.trim() : '';
    const igClean = rawIg.replace(/^@+/, '').trim();
    const instagramId = igClean ? `@${igClean}` : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const location = typeof body.location === 'string' ? body.location.trim() : '';
    const consentAccepted = body.consent_accepted === true;

    if (fullName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
      return;
    }
    if (!gender) {
      res.status(400).json({ error: 'Please select Male or Female.' });
      return;
    }
    if (!/^[a-zA-Z0-9._]{2,30}$/.test(igClean)) {
      res.status(400).json({ error: 'Enter a valid Instagram handle.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!isValidMobile(phone)) {
      res.status(400).json({ error: 'Please enter a valid 10 to 15 digit mobile number.' });
      return;
    }
    if (location.length < 3) {
      res.status(400).json({ error: 'Please enter your city and state.' });
      return;
    }
    if (!consentAccepted) {
      res.status(400).json({ error: 'Please accept the consent agreement.' });
      return;
    }

    const basePayload = {
      promoter_id: '',
      full_name: fullName,
      instagram_id: instagramId,
      email,
      phone,
      location,
      consent_accepted: true,
    };

    let { error } = await client.from('promoters').insert({
      ...basePayload,
      gender,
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
        res.status(503).json({
          code: 'SCHEMA_NOT_INITIALIZED',
          error:
            'Connected to Supabase, but database tables are not initialized yet. Please run supabase/schema.sql in your Supabase SQL Editor.',
        });
        return;
      }
      if (error.code === '23505') {
        const msg = `${error.message} ${error.details ?? ''}`.toLowerCase();
        if (msg.includes('email')) {
          res.status(409).json({
            code: 'DUPLICATE_EMAIL',
            field: 'email',
            error: 'This email address is already registered as a DigWeb Expert Referral Partner.',
          });
          return;
        }
        if (msg.includes('phone')) {
          res.status(409).json({
            code: 'DUPLICATE_PHONE',
            field: 'phone',
            error: 'This mobile number is already registered as a DigWeb Expert Referral Partner.',
          });
          return;
        }
        res.status(409).json({
          code: 'DUPLICATE_RECORD',
          error: 'A registration with this email or mobile number already exists.',
        });
        return;
      }

      res.status(500).json({
        code: error.code,
        error: error.message || 'Unable to complete your registration right now.',
      });
      return;
    }

    res.status(201).json({ ok: true });
  });

  // Admin auth status
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const envConfig = getEnvAdminConfig();
    const supabaseAdminReady = Boolean(getSupabaseAdminClient());

    if (envConfig) {
      res.json({
        mode: 'env',
        userIdHint: envConfig.userId,
        supabaseAdminReady,
        supabaseUrlConfigured: isSupabaseUrlConfigured(),
      });
      return;
    }

    if (claimedAdmin) {
      res.json({
        mode: 'claimed',
        userIdHint: claimedAdmin.userId,
        supabaseAdminReady,
        supabaseUrlConfigured: isSupabaseUrlConfigured(),
      });
      return;
    }

    res.json({
      mode: 'setup',
      userIdHint: '',
      supabaseAdminReady,
      supabaseUrlConfigured: isSupabaseUrlConfigured(),
    });
  });

  // One-time first-run Founder setup (locks immediately once claimed or when ADMIN_PASSCODE is configured)
  app.post('/api/admin/setup', (req: Request, res: Response) => {
    if (getEnvAdminConfig()) {
      res.status(409).json({
        error: 'Admin credentials are already configured in server environment variables.',
      });
      return;
    }

    if (claimedAdmin) {
      res.status(409).json({
        error: 'Founder Admin account has already been claimed. Please sign in.',
      });
      return;
    }

    const body = req.body as { userId?: unknown; password?: unknown };
    const userId = typeof body.userId === 'string' ? body.userId.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!/^[a-z0-9._-]{3,40}$/.test(userId)) {
      res.status(400).json({
        error:
          'User ID must be 3–40 characters using lowercase letters, numbers, dots, underscores, or hyphens.',
      });
      return;
    }

    if (password.length < 8) {
      res.status(400).json({
        error: 'Please choose a strong password with at least 8 characters.',
      });
      return;
    }

    claimedAdmin = {
      userId,
      passwordHash: hashPasswordScrypt(password),
    };

    const token = signAdminToken(userId);
    res.status(201).json({
      token,
      userId,
      role: 'founder',
      supabaseAdminReady: Boolean(getSupabaseAdminClient()),
    });
  });

  // Admin Login (independent of Supabase Auth)
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const body = req.body as { userId?: unknown; password?: unknown };
    const userId = typeof body.userId === 'string' ? body.userId.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!userId || !password) {
      res.status(400).json({ error: 'Founder User ID and Password are required.' });
      return;
    }

    const envConfig = getEnvAdminConfig();
    if (envConfig) {
      const userMatches = constantTimeStringEqual(userId, envConfig.userId);
      const passMatches = constantTimeStringEqual(password, envConfig.passcode);
      if (!userMatches || !passMatches) {
        res.status(401).json({ error: 'Invalid Founder User ID or Password.' });
        return;
      }
      const token = signAdminToken(envConfig.userId);
      res.json({
        token,
        userId: envConfig.userId,
        role: 'founder',
        supabaseAdminReady: Boolean(getSupabaseAdminClient()),
      });
      return;
    }

    if (!claimedAdmin) {
      res.status(409).json({
        error: 'No Founder Admin credentials have been set up yet. Complete first-time setup.',
      });
      return;
    }

    const userMatches = constantTimeStringEqual(userId, claimedAdmin.userId);
    const passMatches = verifyPasswordScrypt(password, claimedAdmin.passwordHash);
    if (!userMatches || !passMatches) {
      res.status(401).json({ error: 'Invalid Founder User ID or Password.' });
      return;
    }

    const token = signAdminToken(claimedAdmin.userId);
    res.json({
      token,
      userId: claimedAdmin.userId,
      role: 'founder',
      supabaseAdminReady: Boolean(getSupabaseAdminClient()),
    });
  });

  // Verify active Bearer session
  app.get('/api/admin/me', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({
      userId: req.adminSession!.sub,
      role: req.adminSession!.role,
      mode: getEnvAdminConfig() ? 'env' : 'claimed',
      supabaseAdminReady: Boolean(getSupabaseAdminClient()),
    });
  });

  // Change password for claimed admin
  app.post(
    '/api/admin/change-password',
    requireAdminAuth,
    (req: AuthenticatedRequest, res: Response) => {
      if (getEnvAdminConfig()) {
        res.status(400).json({
          error:
            'Password is managed by the ADMIN_PASSCODE server secret. Update it in Settings → Secrets.',
        });
        return;
      }

      if (!claimedAdmin) {
        res.status(409).json({ error: 'Admin account is not initialized.' });
        return;
      }

      const body = req.body as { password?: unknown };
      const password = typeof body.password === 'string' ? body.password : '';
      if (password.length < 8) {
        res.status(400).json({
          error: 'Password must be at least 8 characters long.',
        });
        return;
      }

      claimedAdmin = {
        userId: claimedAdmin.userId,
        passwordHash: hashPasswordScrypt(password),
      };

      res.json({ ok: true });
    }
  );

  // Protected Supabase Data Routes (requires Bearer Admin token + server-side SUPABASE_SERVICE_ROLE_KEY)
  app.get(
    '/api/admin/promoters',
    requireAdminAuth,
    async (_req: AuthenticatedRequest, res: Response) => {
      const sb = getSupabaseAdminClient();
      if (!sb) {
        res.status(503).json({
          code: 'MISSING_SERVICE_ROLE_KEY',
          error:
            'SUPABASE_SERVICE_ROLE_KEY is not configured on the server. Add your Supabase service_role key in Settings → Secrets to load private promoter records.',
        });
        return;
      }

      let { data, error } = await sb
        .from('promoters')
        .select(
          'id, promoter_id, full_name, gender, instagram_id, email, phone, location, joined_at, consent_accepted'
        )
        .order('joined_at', { ascending: false });

      if (
        error &&
        (error.code === 'PGRST204' || error.code === '42703') &&
        `${error.message} ${error.details ?? ''}`.toLowerCase().includes('gender')
      ) {
        const retry = await sb
          .from('promoters')
          .select(
            'id, promoter_id, full_name, instagram_id, email, phone, location, joined_at, consent_accepted'
          )
          .order('joined_at', { ascending: false });
        data = retry.data as typeof data;
        error = retry.error;
      }

      if (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch promoters.' });
        return;
      }

      res.json({ data: data ?? [] });
    }
  );

  app.get(
    '/api/admin/referrals',
    requireAdminAuth,
    async (_req: AuthenticatedRequest, res: Response) => {
      const sb = getSupabaseAdminClient();
      if (!sb) {
        res.status(503).json({
          code: 'MISSING_SERVICE_ROLE_KEY',
          error:
            'SUPABASE_SERVICE_ROLE_KEY is not configured on the server. Add your Supabase service_role key in Settings → Secrets to load private referral records.',
        });
        return;
      }

      const { data, error } = await sb
        .from('referrals')
        .select(
          `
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
        `
        )
        .order('created_at', { ascending: false });

      if (error) {
        res.status(500).json({ error: error.message || 'Failed to fetch referrals.' });
        return;
      }

      res.json({ data: data ?? [] });
    }
  );

  app.post(
    '/api/admin/referrals',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const sb = getSupabaseAdminClient();
      if (!sb) {
        res.status(503).json({
          code: 'MISSING_SERVICE_ROLE_KEY',
          error:
            'SUPABASE_SERVICE_ROLE_KEY is not configured on the server. Add it in Settings → Secrets to save referrals.',
        });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const promoterId = typeof body.promoter_id === 'string' ? body.promoter_id.trim() : '';
      const businessName =
        typeof body.business_name === 'string' ? body.business_name.trim() : '';
      const businessCategory =
        typeof body.business_category === 'string' ? body.business_category.trim() : '';
      const clientPhone =
        typeof body.client_phone === 'string' ? body.client_phone.trim() : '';
      const referralDescription =
        typeof body.referral_description === 'string' ? body.referral_description.trim() : '';
      const commissionType = body.commission_type;
      const commissionPercentage = Number(body.commission_percentage);
      const commissionAmount = Number(body.commission_amount);
      const referralDate =
        typeof body.referral_date === 'string' ? body.referral_date.trim() : '';
      const paymentStatus = body.payment_status;

      if (!isUuid(promoterId)) {
        res.status(400).json({ error: 'Valid promoter selection is required.' });
        return;
      }
      if (businessName.length < 2 || businessCategory.length < 2) {
        res.status(400).json({ error: 'Business name and category are required.' });
        return;
      }
      if (!isValidMobile(clientPhone)) {
        res.status(400).json({ error: 'Valid 10–15 digit client mobile number is required.' });
        return;
      }
      if (
        commissionType !== 'Normal Commission' &&
        commissionType !== 'Special Offer Commission'
      ) {
        res.status(400).json({ error: 'Invalid commission type.' });
        return;
      }
      if (
        Number.isNaN(commissionPercentage) ||
        commissionPercentage < 0 ||
        commissionPercentage > 100
      ) {
        res.status(400).json({ error: 'Commission percentage must be between 0 and 100.' });
        return;
      }
      if (Number.isNaN(commissionAmount) || commissionAmount < 0) {
        res.status(400).json({ error: 'Commission amount must be 0 or greater.' });
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(referralDate)) {
        res.status(400).json({ error: 'Valid referral date (YYYY-MM-DD) is required.' });
        return;
      }
      if (paymentStatus !== 'Pending' && paymentStatus !== 'Paid') {
        res.status(400).json({ error: 'Invalid payment status.' });
        return;
      }

      const { data, error } = await sb
        .from('referrals')
        .insert({
          referral_id: '',
          promoter_id: promoterId,
          business_name: businessName,
          business_category: businessCategory,
          client_phone: clientPhone,
          referral_description: referralDescription,
          commission_type: commissionType,
          commission_percentage: commissionPercentage,
          commission_amount: commissionAmount,
          referral_date: referralDate,
          payment_status: paymentStatus,
        })
        .select(
          `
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
        `
        )
        .single();

      if (error || !data) {
        res.status(500).json({ error: error?.message || 'Failed to save referral record.' });
        return;
      }

      res.status(201).json({ data });
    }
  );

  app.put(
    '/api/admin/referrals/:id',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const sb = getSupabaseAdminClient();
      if (!sb) {
        res.status(503).json({
          code: 'MISSING_SERVICE_ROLE_KEY',
          error:
            'SUPABASE_SERVICE_ROLE_KEY is not configured on the server. Add it in Settings → Secrets to update referrals.',
        });
        return;
      }

      const id = String(req.params.id || '').trim();
      if (!isUuid(id)) {
        res.status(400).json({ error: 'Invalid referral ID.' });
        return;
      }

      const body = req.body as Record<string, unknown>;
      const promoterId = typeof body.promoter_id === 'string' ? body.promoter_id.trim() : '';
      const businessName =
        typeof body.business_name === 'string' ? body.business_name.trim() : '';
      const businessCategory =
        typeof body.business_category === 'string' ? body.business_category.trim() : '';
      const clientPhone =
        typeof body.client_phone === 'string' ? body.client_phone.trim() : '';
      const referralDescription =
        typeof body.referral_description === 'string' ? body.referral_description.trim() : '';
      const commissionType = body.commission_type;
      const commissionPercentage = Number(body.commission_percentage);
      const commissionAmount = Number(body.commission_amount);
      const referralDate =
        typeof body.referral_date === 'string' ? body.referral_date.trim() : '';
      const paymentStatus = body.payment_status;

      if (!isUuid(promoterId)) {
        res.status(400).json({ error: 'Valid promoter selection is required.' });
        return;
      }
      if (businessName.length < 2 || businessCategory.length < 2) {
        res.status(400).json({ error: 'Business name and category are required.' });
        return;
      }
      if (!isValidMobile(clientPhone)) {
        res.status(400).json({ error: 'Valid 10–15 digit client mobile number is required.' });
        return;
      }
      if (
        commissionType !== 'Normal Commission' &&
        commissionType !== 'Special Offer Commission'
      ) {
        res.status(400).json({ error: 'Invalid commission type.' });
        return;
      }
      if (
        Number.isNaN(commissionPercentage) ||
        commissionPercentage < 0 ||
        commissionPercentage > 100
      ) {
        res.status(400).json({ error: 'Commission percentage must be between 0 and 100.' });
        return;
      }
      if (Number.isNaN(commissionAmount) || commissionAmount < 0) {
        res.status(400).json({ error: 'Commission amount must be 0 or greater.' });
        return;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(referralDate)) {
        res.status(400).json({ error: 'Valid referral date (YYYY-MM-DD) is required.' });
        return;
      }
      if (paymentStatus !== 'Pending' && paymentStatus !== 'Paid') {
        res.status(400).json({ error: 'Invalid payment status.' });
        return;
      }

      const { data, error } = await sb
        .from('referrals')
        .update({
          promoter_id: promoterId,
          business_name: businessName,
          business_category: businessCategory,
          client_phone: clientPhone,
          referral_description: referralDescription,
          commission_type: commissionType,
          commission_percentage: commissionPercentage,
          commission_amount: commissionAmount,
          referral_date: referralDate,
          payment_status: paymentStatus,
        })
        .eq('id', id)
        .select(
          `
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
        `
        )
        .single();

      if (error || !data) {
        res.status(500).json({ error: error?.message || 'Failed to update referral record.' });
        return;
      }

      res.json({ data });
    }
  );

  app.patch(
    '/api/admin/referrals/:id/status',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const sb = getSupabaseAdminClient();
      if (!sb) {
        res.status(503).json({
          code: 'MISSING_SERVICE_ROLE_KEY',
          error:
            'SUPABASE_SERVICE_ROLE_KEY is not configured on the server. Add it in Settings → Secrets.',
        });
        return;
      }

      const id = String(req.params.id || '').trim();
      if (!isUuid(id)) {
        res.status(400).json({ error: 'Invalid referral ID.' });
        return;
      }

      const body = req.body as { payment_status?: unknown };
      if (body.payment_status !== 'Pending' && body.payment_status !== 'Paid') {
        res.status(400).json({ error: 'Invalid payment status.' });
        return;
      }

      const { error } = await sb
        .from('referrals')
        .update({ payment_status: body.payment_status })
        .eq('id', id);

      if (error) {
        res.status(500).json({ error: error.message || 'Failed to update payment status.' });
        return;
      }

      res.json({ ok: true });
    }
  );

  app.delete(
    '/api/admin/referrals/:id',
    requireAdminAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      const sb = getSupabaseAdminClient();
      if (!sb) {
        res.status(503).json({
          code: 'MISSING_SERVICE_ROLE_KEY',
          error:
            'SUPABASE_SERVICE_ROLE_KEY is not configured on the server. Add it in Settings → Secrets.',
        });
        return;
      }

      const id = String(req.params.id || '').trim();
      if (!isUuid(id)) {
        res.status(400).json({ error: 'Invalid referral ID.' });
        return;
      }

      const { error } = await sb.from('referrals').delete().eq('id', id);

      if (error) {
        res.status(500).json({ error: error.message || 'Failed to delete referral record.' });
        return;
      }

      res.json({ ok: true });
    }
  );

  // Vite dev middleware OR production static files
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DigWeb Expert server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
