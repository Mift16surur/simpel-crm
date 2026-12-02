import { prisma } from './prisma';

/**
 * Normalisasi nomor WhatsApp ke format internasional Indonesia (628...)
 * Contoh:
 * - "0812-3456-7890" -> "6281234567890"
 * - "+62 812 3456 7890" -> "6281234567890"
 * - "81234567890" -> "6281234567890"
 */
export function normalizeWhatsAppNumber(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';

  if (digits.startsWith('62')) {
    return digits;
  }
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith('8')) {
    return `62${digits}`;
  }
  return digits;
}

/**
 * Auto-Generate kode pelanggan unik dengan format CUST-YYYYMM-XXXX
 */
export async function generateCustomerCode(): Promise<string> {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const prefix = `CUST-${year}${month}-`;

  const lastCustomer = await prisma.customer.findFirst({
    where: {
      customerCode: {
        startsWith: prefix,
      },
    },
    orderBy: {
      customerCode: 'desc',
    },
    select: {
      customerCode: true,
    },
  });

  let nextNumber = 1;
  if (lastCustomer?.customerCode) {
    const parts = lastCustomer.customerCode.split('-');
    const lastSeq = parseInt(parts[2] || '0', 10);
    if (!Number.isNaN(lastSeq)) {
      nextNumber = lastSeq + 1;
    }
  }

  return `${prefix}${String(nextNumber).padStart(4, '0')}`;
}
