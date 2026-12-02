import { LeadStatus } from '@/types/crm';
import {
  getActiveWaTemplate,
  getWaConfig,
  renderWaTemplateBody,
} from './waTemplates';

/**
 * Format angka menjadi Rupiah Indonesia (contoh: Rp 25.000.000)
 */
export function formatRupiah(amount: number | null | undefined): string {
  const safeAmount = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(safeAmount);
}

/**
 * Format Rupiah ringkas untuk kartu Kanban/KPI (contoh: Rp 45 jt)
 */
export function formatRupiahCompact(amount: number | null | undefined): string {
  const value = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  if (value >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toFixed(1).replace('.0', '')} M`;
  }
  if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toFixed(1).replace('.0', '')} jt`;
  }
  return formatRupiah(value);
}

/**
 * Normalisasi nomor WA ke format 628...
 */
export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

/**
 * Bangun URL WhatsApp (wa.me) menggunakan Master Template Chat WA yang sedang aktif
 */
export function buildWhatsAppUrl(
  phone: string,
  customerName?: string,
  productInterest?: string | null,
  customTemplateBody?: string
): string {
  const normalized = normalizePhone(phone);
  const config = getWaConfig();
  const activeTemplate = getActiveWaTemplate(config);

  let picName = 'Tim CS';
  if (typeof window !== 'undefined') {
    try {
      const rawUser = localStorage.getItem('simpel_crm_user');
      if (rawUser) {
        const parsed = JSON.parse(rawUser) as { name?: string };
        if (parsed.name) picName = parsed.name;
      }
    } catch {
      // ignore
    }
  }

  const message = renderWaTemplateBody(
    customTemplateBody ?? activeTemplate.body,
    {
      nama: customerName,
      produk: productInterest,
      brand: config.brandName,
      pic: picName,
    }
  );

  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

/**
 * Format tanggal lokal Indonesia (contoh: 30 Nov 2026)
 */
export function formatDateID(dateStr?: string | null): string {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/**
 * Format tanggal & jam (contoh: 30 Nov 2026, 14:30)
 */
export function formatDateTimeID(dateStr?: string | null): string {
  if (!dateStr) return '-';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/**
 * Konversi ISO date ke format input type="date" (YYYY-MM-DD)
 */
export function toDateInputValue(dateStr?: string | null): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export type FollowUpDueStatus = 'OVERDUE' | 'TODAY' | 'UPCOMING' | 'NONE';

export interface FollowUpDueInfo {
  state: FollowUpDueStatus;
  label: string;
  badgeClass: string;
}

/**
 * Cek status jatuh tempo Follow Up (Terlambat / Hari Ini / Terjadwal)
 */
export function getFollowUpDueInfo(
  nextFollowUpDate?: string | null,
  status?: LeadStatus
): FollowUpDueInfo {
  if (!nextFollowUpDate || status === 'CLOSED_WON' || status === 'CLOSED_LOST') {
    return {
      state: 'NONE',
      label: '-',
      badgeClass: 'bg-slate-100 text-slate-500 border-slate-200',
    };
  }

  const target = new Date(nextFollowUpDate);
  if (Number.isNaN(target.getTime())) {
    return {
      state: 'NONE',
      label: '-',
      badgeClass: 'bg-slate-100 text-slate-500 border-slate-200',
    };
  }

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  if (target < startOfToday) {
    const diffDays = Math.max(
      1,
      Math.ceil((startOfToday.getTime() - target.getTime()) / (1000 * 60 * 60 * 24))
    );
    return {
      state: 'OVERDUE',
      label: `Terlambat ${diffDays} hr`,
      badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    };
  }

  if (target <= endOfToday) {
    return {
      state: 'TODAY',
      label: 'Wajib Hari Ini',
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-300',
    };
  }

  return {
    state: 'UPCOMING',
    label: formatDateID(nextFollowUpDate),
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
  };
}

/**
 * Ambil inisial nama untuk avatar kecil (contoh: "Siti Rahmawati" -> "SR")
 */
export function getInitials(name?: string | null): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
