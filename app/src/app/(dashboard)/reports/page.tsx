'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Copy,
  Check,
  Printer,
  ChevronLeft,
  ChevronRight,
  UserPlus,
  MessageSquareText,
  Trophy,
  AlertTriangle,
  Calendar,
  MessageCircle,
  RefreshCw,
  PhoneCall,
  Video,
  Mail,
  FileText,
  Clock,
  ArrowUpRight,
} from 'lucide-react';
import {
  DailyReportResponse,
  FOLLOW_UP_CHANNEL_LABELS,
  FollowUpChannel,
  LEAD_SOURCE_META,
  LEAD_STATUS_META,
  User,
} from '@/types/crm';
import { apiClient, getStoredUser } from '@/services/apiClient';
import {
  buildWhatsAppUrl,
  formatDateID,
  formatDateTimeID,
  formatRupiah,
  formatRupiahCompact,
  getInitials,
} from '@/utils/formatters';
import {
  buildWhatsAppDailySummaryText,
  exportDailyReportToCsv,
  exportDailyReportToExcel,
  exportDailyReportToPdf,
} from '@/utils/reportExport';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { LeadDetailDrawer } from '@/components/leads/LeadDetailDrawer';

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDate(dateStr: string, offsetDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + offsetDays);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

type DetailTab = 'logs' | 'new_leads' | 'won';

const CHANNEL_STYLE_META: Record<
  FollowUpChannel,
  {
    badgeClass: string;
    iconBg: string;
    icon: typeof MessageCircle;
  }
> = {
  WHATSAPP: {
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    iconBg: 'bg-emerald-100 text-[#059669]',
    icon: MessageCircle,
  },
  PHONE: {
    badgeClass: 'bg-blue-100 text-blue-800 border-blue-300',
    iconBg: 'bg-blue-100 text-[#2563EB]',
    icon: PhoneCall,
  },
  MEETING: {
    badgeClass: 'bg-violet-100 text-violet-800 border-violet-300',
    iconBg: 'bg-violet-100 text-violet-700',
    icon: Video,
  },
  EMAIL: {
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
    iconBg: 'bg-amber-100 text-amber-700',
    icon: Mail,
  },
  NOTE: {
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-300',
    iconBg: 'bg-sky-100 text-sky-700',
    icon: FileText,
  },
};

export default function DailyReportPage() {
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());
  const [report, setReport] = useState<DailyReportResponse | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<DetailTab>('logs');
  const [copiedWa, setCopiedWa] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.getDailyReport(selectedDate);
      setReport(res);
    } catch (err) {
      console.error('Gagal memuat laporan harian:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedDate]);

  useEffect(() => {
    setCurrentUser(getStoredUser());
    apiClient
      .getUsers()
      .then((res) => setUsers(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleCopyWaSummary = async () => {
    if (!report) return;
    const text = buildWhatsAppDailySummaryText(report);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedWa(true);
      setTimeout(() => setCopiedWa(false), 2500);
    } catch {
      window.prompt('Salin teks laporan WhatsApp di bawah ini:', text);
    }
  };

  const todayStr = getTodayDateString();
  const maxSourceCount = report
    ? Math.max(1, ...report.bySource.map((s) => s.count))
    : 1;

  return (
    <div className="w-full space-y-6 font-sans">
      {/* Header Khusus Print */}
      <div className="hidden print:mb-4 print:block">
        <h1 className="text-xl font-bold tracking-tight text-slate-900">
          Laporan Harian SIMPEL CRM
        </h1>
        <p className="text-xs text-slate-500">
          Tanggal: {formatDateID(selectedDate)}
        </p>
      </div>

      {/* Toolbar Tanggal & Ekspor */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
        {/* Pemilih Tanggal */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDate(d, -1))}
              className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-white hover:text-slate-900"
              title="Hari sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div className="relative flex items-center px-2.5">
              <Calendar className="mr-2 h-4 w-4 text-[#2563EB]" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) setSelectedDate(e.target.value);
                }}
                className="bg-transparent text-xs font-semibold text-slate-800 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setSelectedDate((d) => shiftDate(d, 1))}
              className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-white hover:text-slate-900"
              title="Hari berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {selectedDate !== todayStr && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSelectedDate(todayStr)}
            >
              Hari Ini
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={loadReport}
            loading={loading}
            title="Muat ulang laporan"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>

        {/* Tombol Ekspor & Aksi */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="whatsapp"
            size="sm"
            disabled={!report}
            onClick={() => report && exportDailyReportToExcel(report)}
          >
            <FileSpreadsheet className="h-4 w-4" />
            Download Excel (.xlsx)
          </Button>

          <Button
            variant="secondary"
            size="sm"
            disabled={!report}
            onClick={() => report && exportDailyReportToCsv(report)}
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </Button>

          <Button
            variant="secondary"
            size="sm"
            disabled={!report}
            onClick={handleCopyWaSummary}
          >
            {copiedWa ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#059669]" />
                <span className="text-[#059669]">Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Salin Rekap WA
              </>
            )}
          </Button>

          <Button
            variant="secondary"
            size="sm"
            disabled={!report}
            onClick={() => report && exportDailyReportToPdf(report)}
          >
            <Printer className="h-3.5 w-3.5" />
            Download PDF (.pdf)
          </Button>
        </div>
      </div>

      {/* Ringkasan KPI Harian */}
      {!report ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 border-l-4 border-l-[#2563EB] bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold tracking-tight text-slate-500">
                    Lead Masuk ({formatDateID(report.date)})
                  </p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {report.summary.newLeadsCount}
                  </p>
                  <p className="mt-1 truncate text-xs font-medium text-slate-500">
                    Potensi {formatRupiahCompact(report.summary.newLeadsValue)}
                  </p>
                </div>
                <div className="rounded-xl bg-blue-50 p-2.5 text-[#2563EB] shrink-0">
                  <UserPlus className="h-5 w-5" />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 border-l-4 border-l-indigo-500 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold tracking-tight text-slate-500">
                    Aktivitas Follow Up
                  </p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {report.summary.followUpsCount}
                  </p>
                  <p className="mt-1 truncate text-xs font-medium text-slate-500">
                    Total interaksi &amp; catatan dicatat
                  </p>
                </div>
                <div className="rounded-xl bg-indigo-50 p-2.5 text-indigo-600 shrink-0">
                  <MessageSquareText className="h-5 w-5" />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 border-l-4 border-l-[#059669] bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold tracking-tight text-slate-500">
                    Closing (Won) Hari Ini
                  </p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {formatRupiahCompact(report.summary.wonValue)}
                  </p>
                  <p className="mt-1 truncate text-xs font-medium text-slate-500">
                    {report.summary.wonCount} deal berhasil •{' '}
                    {report.summary.lostCount} batal
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50 p-2.5 text-[#059669] shrink-0">
                  <Trophy className="h-5 w-5" />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 border-l-4 border-l-amber-500 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold tracking-tight text-slate-500">
                    Antrean Jatuh Tempo
                  </p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {report.summary.overdueCount}
                  </p>
                  <p className="mt-1 truncate text-xs font-medium text-slate-500">
                    Perlu ditindaklanjuti segera
                  </p>
                </div>
                <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600 shrink-0">
                  <AlertTriangle className="h-5 w-5" />
                </div>
              </div>
            </div>
          </div>

          {/* Grid Tengah: Performa Per PIC CS & Sebaran Sumber */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Tabel Performa PIC CS */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-8">
              <div className="border-b border-slate-100 px-6 py-4">
                <h2 className="text-base font-bold tracking-tight text-slate-900">
                  Rekap Performa per PIC CS
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Ringkasan produktivitas harian masing-masing anggota tim pada{' '}
                  {formatDateID(report.date)}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold tracking-tight text-slate-500">
                      <th className="px-6 py-3.5">PIC CS</th>
                      <th className="px-4 py-3.5 text-center">Lead Masuk</th>
                      <th className="px-4 py-3.5 text-center">Follow Up</th>
                      <th className="px-4 py-3.5 text-center">Closing</th>
                      <th className="px-6 py-3.5 text-right">Omzet Closing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.byPic.map((pic) => (
                      <tr key={pic.userId} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3.5">
                          <div className="flex items-center gap-3">
                            <span
                              style={{
                                backgroundColor: pic.avatarColor || '#2563EB',
                              }}
                              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                            >
                              {getInitials(pic.name)}
                            </span>
                            <div>
                              <p className="text-sm font-bold text-slate-900">
                                {pic.name}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {pic.role === 'ADMIN'
                                  ? 'Administrator'
                                  : 'PIC Customer Service'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-center text-sm font-bold text-slate-800 tabular-nums">
                          {pic.newLeadsCount}
                        </td>
                        <td className="px-4 py-3.5 text-center text-sm font-bold text-[#2563EB] tabular-nums">
                          {pic.followUpsCount}
                        </td>
                        <td className="px-4 py-3.5 text-center text-sm font-bold text-[#059669] tabular-nums">
                          {pic.wonCount}
                        </td>
                        <td className="px-6 py-3.5 text-right text-sm font-bold text-slate-900 tabular-nums">
                          {formatRupiah(pic.wonValue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Sumber Lead Masuk */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-4">
              <h2 className="text-base font-bold tracking-tight text-slate-900">
                Sumber Lead Masuk
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Asal kanal prospek pada {formatDateID(report.date)}
              </p>

              <div className="mt-5 space-y-3.5">
                {report.bySource.map((item) => {
                  const meta = LEAD_SOURCE_META[item.source];
                  const pct =
                    item.count > 0
                      ? Math.max(8, Math.round((item.count / maxSourceCount) * 100))
                      : 0;
                  return (
                    <div key={item.source}>
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <Badge className={`text-[11px] ${meta.badgeClass}`}>
                          {meta.label}
                        </Badge>
                        <span className="text-slate-500 tabular-nums">
                          <strong className="font-bold text-slate-900">
                            {item.count} lead
                          </strong>
                          {item.totalValue > 0 && (
                            <span className="ml-1.5">
                              • {formatRupiahCompact(item.totalValue)}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-[#2563EB] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Detail Rincian Harian (Tab) */}
          <div className="overflow-hidden rounded-2xl border border-[#D4E0F0] bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE8FF] bg-[#F1F6FE] px-6 py-4">
              <div className="inline-flex flex-wrap gap-1.5 rounded-xl bg-white/80 p-1 shadow-sm border border-[#DCE8FF] print:hidden">
                <button
                  type="button"
                  onClick={() => setActiveTab('logs')}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                    activeTab === 'logs'
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-blue-50 hover:text-[#2563EB]'
                  }`}
                >
                  Aktivitas Follow Up
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      activeTab === 'logs'
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {report.followUpLogs.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('new_leads')}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                    activeTab === 'new_leads'
                      ? 'bg-[#2563EB] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-blue-50 hover:text-[#2563EB]'
                  }`}
                >
                  Lead Masuk
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      activeTab === 'new_leads'
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {report.newLeads.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('won')}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                    activeTab === 'won'
                      ? 'bg-[#059669] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-emerald-50 hover:text-[#059669]'
                  }`}
                >
                  Closing Won
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      activeTab === 'won'
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {report.wonLeads.length}
                  </span>
                </button>
              </div>
              <span className="text-xs font-medium text-[#4A6699]">
                Klik nama pelanggan atau tombol Detail untuk membuka histori lengkap
              </span>
            </div>

            {activeTab === 'logs' && (
              <div className="bg-[#F8FAFC] p-4 sm:p-5">
                {report.followUpLogs.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center text-xs text-slate-400">
                    Belum ada aktivitas follow up yang dicatat pada tanggal ini.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {report.followUpLogs.map((log) => {
                      const channelStyle =
                        CHANNEL_STYLE_META[log.channel] ||
                        CHANNEL_STYLE_META.NOTE;
                      const ChannelIcon = channelStyle.icon;
                      const statusMeta = LEAD_STATUS_META[log.lead.status];

                      return (
                        <div
                          key={log.id}
                          className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_8px_rgba(15,23,42,0.04)] transition-all hover:border-[#93C5FD] hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 flex-1 items-start gap-3.5">
                            {/* Ikon Kanal Berwarna Jelas */}
                            <div
                              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${channelStyle.iconBg}`}
                            >
                              <ChannelIcon className="h-5 w-5" />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 tabular-nums">
                                  {log.lead.customerCode}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setSelectedLeadId(log.lead.id)}
                                  className="text-sm font-bold tracking-tight text-slate-900 hover:text-[#2563EB]"
                                >
                                  {log.lead.name}
                                </button>
                                <Badge
                                  className={`text-[11px] font-semibold ${channelStyle.badgeClass}`}
                                >
                                  {FOLLOW_UP_CHANNEL_LABELS[log.channel] ||
                                    log.channel}
                                </Badge>
                                <Badge
                                  className={`text-[11px] font-semibold ${statusMeta.badgeClass}`}
                                >
                                  {statusMeta.label}
                                </Badge>
                              </div>

                              <p className="mt-2 rounded-xl border border-slate-100 bg-slate-50/90 px-3 py-2 text-xs leading-relaxed text-slate-700">
                                {log.note}
                              </p>

                              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                                <span className="inline-flex items-center gap-1.5">
                                  <span
                                    style={{
                                      backgroundColor:
                                        log.user.avatarColor || '#2563EB',
                                    }}
                                    className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[8px] font-bold text-white"
                                  >
                                    {getInitials(log.user.name)}
                                  </span>
                                  <strong className="font-semibold text-slate-700">
                                    {log.user.name}
                                  </strong>
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="h-3 w-3 text-slate-400" />
                                  {formatDateTimeID(log.createdAt)}
                                </span>
                                {log.lead.company && (
                                  <span className="text-slate-500">
                                    • {log.lead.company}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Sisi Kanan: Nilai Prospek + Tombol Aksi */}
                          <div className="flex shrink-0 flex-row items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                            <div className="text-left sm:text-right">
                              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                                Estimasi Nilai
                              </p>
                              <p className="text-sm font-bold text-slate-900 tabular-nums">
                                {formatRupiah(log.lead.estimatedValue)}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 print:hidden">
                              <button
                                type="button"
                                onClick={() => setSelectedLeadId(log.lead.id)}
                                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#2563EB] hover:bg-blue-50 hover:text-[#2563EB]"
                              >
                                Detail
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </button>
                              <a
                                href={buildWhatsAppUrl(
                                  log.lead.phone,
                                  log.lead.name
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#047857]"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                                Chat WA
                              </a>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'new_leads' && (
              <div className="overflow-x-auto">
                {report.newLeads.length === 0 ? (
                  <p className="px-6 py-12 text-center text-xs text-slate-400">
                    Tidak ada lead baru yang masuk pada tanggal ini.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold tracking-tight text-slate-500">
                        <th className="px-6 py-3.5">Kode &amp; Nama</th>
                        <th className="px-4 py-3.5">Perusahaan / Kota</th>
                        <th className="px-4 py-3.5">Sumber</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5">PIC CS</th>
                        <th className="px-6 py-3.5 text-right">
                          Estimasi Nilai
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.newLeads.map((lead) => (
                        <tr key={lead.id} className="hover:bg-slate-50/70">
                          <td className="px-6 py-3.5">
                            <p className="text-[11px] font-semibold text-slate-400 tabular-nums">
                              {lead.customerCode}
                            </p>
                            <button
                              type="button"
                              onClick={() => setSelectedLeadId(lead.id)}
                              className="text-sm font-bold text-slate-900 hover:text-[#2563EB]"
                            >
                              {lead.name}
                            </button>
                          </td>
                          <td className="px-4 py-3.5 text-slate-600">
                            {[lead.company, lead.city]
                              .filter(Boolean)
                              .join(' • ') || '-'}
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge
                              className={`text-[11px] ${
                                LEAD_SOURCE_META[lead.source].badgeClass
                              }`}
                            >
                              {LEAD_SOURCE_META[lead.source].label}
                            </Badge>
                          </td>
                          <td className="px-4 py-3.5">
                            <Badge
                              className={`text-[11px] ${
                                LEAD_STATUS_META[lead.status].badgeClass
                              }`}
                            >
                              {LEAD_STATUS_META[lead.status].label}
                            </Badge>
                          </td>
                          <td className="px-4 py-3.5 font-medium text-slate-700">
                            {lead.pic?.name || '-'}
                          </td>
                          <td className="px-6 py-3.5 text-right text-sm font-bold text-slate-900 tabular-nums">
                            {formatRupiah(lead.estimatedValue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {activeTab === 'won' && (
              <div className="overflow-x-auto">
                {report.wonLeads.length === 0 ? (
                  <p className="px-6 py-12 text-center text-xs text-slate-400">
                    Belum ada transaksi Closing (Won) pada tanggal ini.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold tracking-tight text-slate-500">
                        <th className="px-6 py-3.5">Kode &amp; Pelanggan</th>
                        <th className="px-4 py-3.5">Perusahaan</th>
                        <th className="px-4 py-3.5">Produk / Layanan</th>
                        <th className="px-4 py-3.5">PIC CS</th>
                        <th className="px-6 py-3.5 text-right">
                          Omzet Closing
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {report.wonLeads.map((lead) => (
                        <tr key={lead.id} className="hover:bg-slate-50/70">
                          <td className="px-6 py-3.5">
                            <p className="text-[11px] font-semibold text-slate-400 tabular-nums">
                              {lead.customerCode}
                            </p>
                            <button
                              type="button"
                              onClick={() => setSelectedLeadId(lead.id)}
                              className="text-sm font-bold text-slate-900 hover:text-[#2563EB]"
                            >
                              {lead.name}
                            </button>
                          </td>
                          <td className="px-4 py-3.5 text-slate-600">
                            {lead.company || '-'}
                          </td>
                          <td className="px-4 py-3.5 text-slate-700">
                            {lead.productInterest || '-'}
                          </td>
                          <td className="px-4 py-3.5 font-medium text-slate-700">
                            {lead.pic?.name || '-'}
                          </td>
                          <td className="px-6 py-3.5 text-right text-sm font-bold text-[#059669] tabular-nums">
                            {formatRupiah(lead.estimatedValue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {/* Drawer Detail Pelanggan */}
      <LeadDetailDrawer
        leadId={selectedLeadId}
        users={users}
        currentUser={currentUser}
        onClose={() => setSelectedLeadId(null)}
        onUpdated={() => loadReport()}
        onDeleted={() => loadReport()}
      />
    </div>
  );
}
