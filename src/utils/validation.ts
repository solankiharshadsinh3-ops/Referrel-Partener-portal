export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function normalizeInstagramHandle(handle: string): string {
  const cleaned = handle.trim().replace(/^@+/, '');
  return cleaned ? `@${cleaned}` : '';
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/[^0-9]/g, '');
}

export function formatPhoneDisplay(phone: string): string {
  return phone.trim();
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  // Strict pragmatic RFC-compatible email check
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed) && trimmed.length <= 254;
}

export function isValidMobileNumber(phone: string): boolean {
  const trimmed = phone.trim();
  if (!/^[+\d\s()-]+$/.test(trimmed)) {
    return false;
  }
  const digits = normalizePhoneDigits(trimmed);
  // 10 digits (e.g. Indian mobile) up to 15 digits (E.164 international)
  return digits.length >= 10 && digits.length <= 15;
}

export function isValidInstagramId(handle: string): boolean {
  const cleaned = handle.trim().replace(/^@+/, '');
  // Instagram usernames: 1-30 chars, letters, numbers, periods, underscores
  return /^[a-zA-Z0-9._]{2,30}$/.test(cleaned) && !cleaned.includes('..') && !cleaned.endsWith('.');
}

export function formatCurrencyINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function formatDateOnly(isoOrDate: string): string {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function formatTimeOnly(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(d);
}

export function formatDateTime(iso: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}

export function toLocalIsoDateKey(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface PasswordStrengthChecks {
  minLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
}

export function getPasswordStrengthChecks(password: string): PasswordStrengthChecks {
  return {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  };
}

export function isStrongPassword(password: string): boolean {
  const c = getPasswordStrengthChecks(password);
  return c.minLength && c.hasUppercase && c.hasLowercase && c.hasNumber && c.hasSpecial;
}

