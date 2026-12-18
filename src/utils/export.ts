import writeXlsxFile, { type Row } from 'write-excel-file/browser';
import type { Promoter, ReferralWithPromoter } from '../types/portal';
import { formatDateOnly, formatDateTime, formatTimeOnly } from './validation';

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportPromotersCsv(promoters: Promoter[]): void {
  const headers = [
    'Promoter ID',
    'Full Name',
    'Gender',
    'Instagram ID',
    'Email Address',
    'Mobile Number',
    'Location',
    'Joining Date',
    'Joining Time',
  ];

  const rows = promoters.map((p) => [
    p.promoter_id,
    p.full_name,
    p.gender ?? '—',
    p.instagram_id,
    p.email,
    p.phone,
    p.location,
    formatDateOnly(p.joined_at),
    formatTimeOnly(p.joined_at),
  ]);

  const stamp = new Date().toISOString().slice(0, 10);
  downloadCsv(`digweb-expert-promoters-${stamp}.csv`, headers, rows);
}

export async function exportPromotersExcel(promoters: Promoter[]): Promise<void> {
  const headerRow: Row = [
    { value: 'Promoter ID', fontWeight: 'bold' },
    { value: 'Full Name', fontWeight: 'bold' },
    { value: 'Gender', fontWeight: 'bold' },
    { value: 'Instagram ID', fontWeight: 'bold' },
    { value: 'Email Address', fontWeight: 'bold' },
    { value: 'Mobile Number', fontWeight: 'bold' },
    { value: 'Location', fontWeight: 'bold' },
    { value: 'Joining Date', fontWeight: 'bold' },
    { value: 'Joining Time', fontWeight: 'bold' },
  ];

  const dataRows: Row[] = promoters.map((p) => [
    { type: String, value: p.promoter_id },
    { type: String, value: p.full_name },
    { type: String, value: p.gender ?? '—' },
    { type: String, value: p.instagram_id },
    { type: String, value: p.email },
    { type: String, value: p.phone },
    { type: String, value: p.location },
    { type: String, value: formatDateOnly(p.joined_at) },
    { type: String, value: formatTimeOnly(p.joined_at) },
  ]);

  const stamp = new Date().toISOString().slice(0, 10);
  await writeXlsxFile([headerRow, ...dataRows], {
    sheet: 'Registered Promoters',
    stickyRowsCount: 1,
    columns: [
      { width: 16 },
      { width: 24 },
      { width: 12 },
      { width: 22 },
      { width: 28 },
      { width: 18 },
      { width: 24 },
      { width: 16 },
      { width: 16 },
    ],
  }).toFile(`digweb-expert-promoters-${stamp}.xlsx`);
}

export function exportReferralsCsv(referrals: ReferralWithPromoter[]): void {
  const headers = [
    'Referral ID',
    'Promoter Name',
    'Promoter ID',
    'Business / Client Name',
    'Business Category',
    'Client Mobile Number',
    'Commission Type',
    'Commission Percentage (%)',
    'Commission Amount (INR)',
    'Referral Date',
    'Payment Status',
    'Notes',
    'Created Date & Time',
  ];

  const rows = referrals.map((r) => [
    r.referral_id,
    r.promoter?.full_name ?? 'Unknown Promoter',
    r.promoter?.promoter_id ?? '—',
    r.business_name,
    r.business_category,
    r.client_phone,
    r.commission_type,
    r.commission_percentage,
    r.commission_amount,
    formatDateOnly(r.referral_date),
    r.payment_status,
    r.referral_description || '',
    formatDateTime(r.created_at),
  ]);

  const stamp = new Date().toISOString().slice(0, 10);
  downloadCsv(`digweb-expert-referrals-${stamp}.csv`, headers, rows);
}

export async function exportReferralsExcel(referrals: ReferralWithPromoter[]): Promise<void> {
  const headerRow: Row = [
    { value: 'Referral ID', fontWeight: 'bold' },
    { value: 'Promoter Name', fontWeight: 'bold' },
    { value: 'Promoter ID', fontWeight: 'bold' },
    { value: 'Business / Client Name', fontWeight: 'bold' },
    { value: 'Business Category', fontWeight: 'bold' },
    { value: 'Client Mobile Number', fontWeight: 'bold' },
    { value: 'Commission Type', fontWeight: 'bold' },
    { value: 'Commission Percentage (%)', fontWeight: 'bold' },
    { value: 'Commission Amount (INR)', fontWeight: 'bold' },
    { value: 'Referral Date', fontWeight: 'bold' },
    { value: 'Payment Status', fontWeight: 'bold' },
    { value: 'Notes', fontWeight: 'bold' },
    { value: 'Created Date & Time', fontWeight: 'bold' },
  ];

  const dataRows: Row[] = referrals.map((r) => [
    { type: String, value: r.referral_id },
    { type: String, value: r.promoter?.full_name ?? 'Unknown Promoter' },
    { type: String, value: r.promoter?.promoter_id ?? '—' },
    { type: String, value: r.business_name },
    { type: String, value: r.business_category },
    { type: String, value: r.client_phone },
    { type: String, value: r.commission_type },
    { type: Number, value: Number(r.commission_percentage), format: '0.00' },
    { type: Number, value: Number(r.commission_amount), format: '#,##0.00' },
    { type: String, value: formatDateOnly(r.referral_date) },
    { type: String, value: r.payment_status },
    { type: String, value: r.referral_description || '' },
    { type: String, value: formatDateTime(r.created_at) },
  ]);

  const stamp = new Date().toISOString().slice(0, 10);
  await writeXlsxFile([headerRow, ...dataRows], {
    sheet: 'Referral Records',
    stickyRowsCount: 1,
    columns: [
      { width: 16 },
      { width: 22 },
      { width: 15 },
      { width: 26 },
      { width: 20 },
      { width: 18 },
      { width: 24 },
      { width: 18 },
      { width: 20 },
      { width: 15 },
      { width: 15 },
      { width: 32 },
      { width: 24 },
    ],
  }).toFile(`digweb-expert-referrals-${stamp}.xlsx`);
}
