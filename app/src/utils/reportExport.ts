import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  DailyReportResponse,
  FOLLOW_UP_CHANNEL_LABELS,
  LEAD_PRIORITY_META,
  LEAD_SOURCE_META,
  LEAD_STATUS_META,
} from '@/types/crm';
import { formatDateID, formatDateTimeID, formatRupiah } from './formatters';

/**
 * Download Laporan Harian ke file Excel (.xlsx) multi-sheet
 */
export function exportDailyReportToExcel(report: DailyReportResponse): void {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Ringkasan & Performa PIC CS
  const summaryRows: Array<Record<string, string | number>> = [
    { Metrik: 'Tanggal Laporan', Nilai: formatDateID(report.date) },
    { Metrik: 'Lead Masuk Hari Ini', Nilai: report.summary.newLeadsCount },
    {
      Metrik: 'Potensi Omzet Lead Baru',
      Nilai: formatRupiah(report.summary.newLeadsValue),
    },
    {
      Metrik: 'Aktivitas Follow Up Dicatat',
      Nilai: report.summary.followUpsCount,
    },
    { Metrik: 'Closing (Won) Hari Ini', Nilai: report.summary.wonCount },
    {
      Metrik: 'Total Omzet Closing',
      Nilai: formatRupiah(report.summary.wonValue),
    },
    { Metrik: 'Lead Batal (Lost)', Nilai: report.summary.lostCount },
    {
      Metrik: 'Antrean Jatuh Tempo / Overdue',
      Nilai: report.summary.overdueCount,
    },
  ];
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 30 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan Harian');

  // Sheet 2: Performa Per PIC CS
  const picRows = report.byPic.map((p, idx) => ({
    No: idx + 1,
    'Nama PIC CS': p.name,
    Peran: p.role === 'ADMIN' ? 'Admin' : 'PIC CS',
    'Lead Masuk': p.newLeadsCount,
    'Follow Up Dicatat': p.followUpsCount,
    'Closing (Won)': p.wonCount,
    'Omzet Closing (Rp)': p.wonValue,
  }));
  const wsPic = XLSX.utils.json_to_sheet(
    picRows.length > 0 ? picRows : [{ Info: 'Belum ada data PIC CS' }]
  );
  wsPic['!cols'] = [
    { wch: 5 },
    { wch: 26 },
    { wch: 12 },
    { wch: 12 },
    { wch: 18 },
    { wch: 14 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, wsPic, 'Performa PIC CS');

  // Sheet 3: Lead Masuk Hari Ini
  const newLeadRows = report.newLeads.map((l, idx) => ({
    No: idx + 1,
    'Kode Pelanggan': l.customerCode,
    'Nama Pelanggan': l.name,
    'No. WhatsApp': l.phone,
    Perusahaan: l.company || '-',
    Kota: l.city || '-',
    Sumber: LEAD_SOURCE_META[l.source]?.label || l.source,
    'Produk Diminati': l.productInterest || '-',
    Status: LEAD_STATUS_META[l.status]?.label || l.status,
    Prioritas: LEAD_PRIORITY_META[l.priority]?.label || l.priority,
    'Estimasi Nilai (Rp)': l.estimatedValue,
    'PIC CS': l.pic?.name || '-',
    'Jadwal Follow Up': formatDateID(l.nextFollowUpDate),
    Catatan: l.notes || '-',
  }));
  const wsNewLeads = XLSX.utils.json_to_sheet(
    newLeadRows.length > 0
      ? newLeadRows
      : [{ Info: 'Tidak ada lead baru pada tanggal ini' }]
  );
  wsNewLeads['!cols'] = [
    { wch: 5 },
    { wch: 18 },
    { wch: 22 },
    { wch: 16 },
    { wch: 24 },
    { wch: 16 },
    { wch: 14 },
    { wch: 26 },
    { wch: 18 },
    { wch: 12 },
    { wch: 18 },
    { wch: 20 },
    { wch: 16 },
    { wch: 36 },
  ];
  XLSX.utils.book_append_sheet(wb, wsNewLeads, 'Lead Masuk');

  // Sheet 4: Log Aktivitas Follow Up
  const logRows = report.followUpLogs.map((log, idx) => ({
    No: idx + 1,
    Waktu: formatDateTimeID(log.createdAt),
    'Kode Pelanggan': log.lead.customerCode,
    'Nama Pelanggan': log.lead.name,
    'No. WhatsApp': log.lead.phone,
    Kanal: FOLLOW_UP_CHANNEL_LABELS[log.channel] || log.channel,
    'PIC CS': log.user.name,
    'Catatan Follow Up': log.note,
    'Jadwal Berikutnya': formatDateID(log.nextFollowUpDate),
  }));
  const wsLogs = XLSX.utils.json_to_sheet(
    logRows.length > 0
      ? logRows
      : [{ Info: 'Belum ada aktivitas follow up pada tanggal ini' }]
  );
  wsLogs['!cols'] = [
    { wch: 5 },
    { wch: 20 },
    { wch: 18 },
    { wch: 22 },
    { wch: 16 },
    { wch: 14 },
    { wch: 22 },
    { wch: 45 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, wsLogs, 'Aktivitas Follow Up');

  // Sheet 5: Closing (Won) Hari Ini
  const wonRows = report.wonLeads.map((l, idx) => ({
    No: idx + 1,
    'Kode Pelanggan': l.customerCode,
    'Nama Pelanggan': l.name,
    Perusahaan: l.company || '-',
    'Produk Diminati': l.productInterest || '-',
    'Omzet Closing (Rp)': l.estimatedValue,
    'PIC CS': l.pic?.name || '-',
    Catatan: l.notes || '-',
  }));
  const wsWon = XLSX.utils.json_to_sheet(
    wonRows.length > 0
      ? wonRows
      : [{ Info: 'Belum ada closing pada tanggal ini' }]
  );
  wsWon['!cols'] = [
    { wch: 5 },
    { wch: 18 },
    { wch: 22 },
    { wch: 24 },
    { wch: 26 },
    { wch: 20 },
    { wch: 20 },
    { wch: 36 },
  ];
  XLSX.utils.book_append_sheet(wb, wsWon, 'Closing Won');

  XLSX.writeFile(wb, `Laporan_Harian_SIMPEL_${report.date}.xlsx`);
}

/**
 * Download Laporan Harian dalam format CSV (UTF-8 BOM agar rapi di Excel Indonesia)
 */
export function exportDailyReportToCsv(report: DailyReportResponse): void {
  const headers = [
    'Tipe',
    'Kode Pelanggan',
    'Nama Pelanggan',
    'No. WhatsApp',
    'Perusahaan',
    'Status/Kanal',
    'Nilai (Rp)',
    'PIC CS',
    'Waktu',
    'Catatan',
  ];

  const escapeCsv = (val: string | number | null | undefined) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows: Array<Array<string | number>> = [];

  report.newLeads.forEach((l) => {
    rows.push([
      'LEAD_BARU',
      l.customerCode,
      l.name,
      l.phone,
      l.company || '-',
      LEAD_STATUS_META[l.status]?.label || l.status,
      l.estimatedValue,
      l.pic?.name || '-',
      formatDateTimeID(l.createdAt),
      l.notes || '-',
    ]);
  });

  report.followUpLogs.forEach((log) => {
    rows.push([
      'FOLLOW_UP',
      log.lead.customerCode,
      log.lead.name,
      log.lead.phone,
      log.lead.company || '-',
      FOLLOW_UP_CHANNEL_LABELS[log.channel] || log.channel,
      log.lead.estimatedValue,
      log.user.name,
      formatDateTimeID(log.createdAt),
      log.note,
    ]);
  });

  const csvContent =
    '\uFEFF' +
    [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `Laporan_Harian_SIMPEL_${report.date}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Bangun teks rekap Laporan Harian siap tempel ke WhatsApp Grup Tim / Owner
 */
export function buildWhatsAppDailySummaryText(
  report: DailyReportResponse
): string {
  const picLines = report.byPic
    .map(
      (p) =>
        `• ${p.name}: ${p.newLeadsCount} lead baru | ${p.followUpsCount} follow up | ${p.wonCount} closing (${formatRupiah(p.wonValue)})`
    )
    .join('\n');

  const sourceLines = report.bySource
    .filter((s) => s.count > 0)
    .map(
      (s) =>
        `• ${LEAD_SOURCE_META[s.source]?.label || s.source}: ${s.count} lead`
    )
    .join('\n');

  return [
    `*LAPORAN HARIAN SIMPEL CRM*`,
    `Tanggal: ${formatDateID(report.date)}`,
    ``,
    `*RINGKASAN UTAMA*`,
    `• Lead Masuk: ${report.summary.newLeadsCount} (${formatRupiah(report.summary.newLeadsValue)})`,
    `• Aktivitas Follow Up: ${report.summary.followUpsCount} catatan`,
    `• Closing (Won): ${report.summary.wonCount} deal (${formatRupiah(report.summary.wonValue)})`,
    `• Batal (Lost): ${report.summary.lostCount}`,
    `• Antrean Jatuh Tempo: ${report.summary.overdueCount} pelanggan`,
    ``,
    `*PERFORMA PER PIC CS*`,
    picLines || '• Belum ada aktivitas',
    ...(sourceLines ? ['', '*SUMBER LEAD MASUK*', sourceLines] : []),
    ``,
    `_Digenerate otomatis dari SIMPEL CRM_`,
  ].join('\n');
}

/**
 * Download Laporan Harian dalam format dokumen PDF (.pdf) siap cetak
 */
export function exportDailyReportToPdf(report: DailyReportResponse): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner Biru Royal Blue
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('SIMPEL CRM — LAPORAN HARIAN', 14, 13);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Sistem Manajemen Pelanggan & Lead  |  Tanggal: ${formatDateID(report.date)}`,
    14,
    21
  );

  let currentY = 36;

  // 1. Ringkasan Utama
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Ringkasan Utama', 14, currentY);
  currentY += 3;

  autoTable(doc, {
    startY: currentY,
    head: [['Metrik Harian', 'Hasil']],
    body: [
      [
        'Lead Masuk Hari Ini',
        `${report.summary.newLeadsCount} lead (${formatRupiah(report.summary.newLeadsValue)})`,
      ],
      [
        'Aktivitas Follow Up Dicatat',
        `${report.summary.followUpsCount} catatan`,
      ],
      [
        'Closing (Won) Hari Ini',
        `${report.summary.wonCount} deal (${formatRupiah(report.summary.wonValue)})`,
      ],
      ['Lead Batal (Lost)', `${report.summary.lostCount} lead`],
      [
        'Antrean Jatuh Tempo / Overdue',
        `${report.summary.overdueCount} pelanggan`,
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontSize: 9 },
    styles: { fontSize: 8.5, cellPadding: 2.5 },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 75 } },
  });

  currentY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY
    ? (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
    : currentY + 45;

  // 2. Performa per PIC CS
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Rekap Performa per PIC CS', 14, currentY);
  currentY += 3;

  autoTable(doc, {
    startY: currentY,
    head: [['No', 'Nama PIC CS', 'Peran', 'Lead Masuk', 'Follow Up', 'Closing', 'Omzet Closing']],
    body:
      report.byPic.length > 0
        ? report.byPic.map((p, i) => [
            i + 1,
            p.name,
            p.role === 'ADMIN' ? 'Admin' : 'PIC CS',
            p.newLeadsCount,
            p.followUpsCount,
            p.wonCount,
            formatRupiah(p.wonValue),
          ])
        : [['-', 'Belum ada data PIC CS', '-', 0, 0, 0, 'Rp 0']],
    theme: 'striped',
    headStyles: { fillColor: [30, 58, 138], textColor: 255, fontSize: 8.5 },
    styles: { fontSize: 8, cellPadding: 2.2 },
  });

  currentY = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY
    ? (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 8
    : currentY + 35;

  // 3. Aktivitas Follow Up Hari Ini
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`3. Aktivitas Follow Up (${report.followUpLogs.length})`, 14, currentY);
  currentY += 3;

  autoTable(doc, {
    startY: currentY,
    head: [['Waktu', 'Pelanggan', 'Kanal', 'Status', 'PIC CS', 'Catatan']],
    body:
      report.followUpLogs.length > 0
        ? report.followUpLogs.map((log) => [
            formatDateTimeID(log.createdAt),
            log.lead.name,
            FOLLOW_UP_CHANNEL_LABELS[log.channel] || log.channel,
            LEAD_STATUS_META[log.lead.status]?.label || log.lead.status,
            log.user.name,
            log.note,
          ])
        : [['-', 'Belum ada aktivitas follow up pada tanggal ini', '-', '-', '-', '-']],
    theme: 'striped',
    headStyles: { fillColor: [5, 150, 105], textColor: 255, fontSize: 8.5 },
    styles: { fontSize: 7.5, cellPadding: 2.2 },
    columnStyles: { 5: { cellWidth: 60 } },
  });

  // Footer di setiap halaman
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.text('@2026 simpel-crm', 14, pageHeight - 8);
    doc.text(
      `Halaman ${i} dari ${pageCount}`,
      pageWidth - 14,
      pageHeight - 8,
      { align: 'right' }
    );
  }

  doc.save(`Laporan_Harian_SIMPEL_${report.date}.pdf`);
}
