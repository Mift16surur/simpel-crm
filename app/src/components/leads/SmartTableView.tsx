'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  MessageCircle,
  CalendarClock,
  ExternalLink,
} from 'lucide-react';
import {
  LEAD_PRIORITY_META,
  LEAD_SOURCE_META,
  LEAD_STATUS_LIST,
  LEAD_STATUS_META,
  Lead,
  LeadPriority,
  LeadStatus,
} from '@/types/crm';
import {
  buildWhatsAppUrl,
  formatDateID,
  formatRupiah,
  getFollowUpDueInfo,
  getInitials,
} from '@/utils/formatters';
import { Badge } from '@/components/ui/Badge';

interface SmartTableViewProps {
  leads: Lead[];
  onSelectLead: (lead: Lead) => void;
  onInlineUpdate: (
    leadId: string,
    payload: { status?: LeadStatus; priority?: LeadPriority }
  ) => Promise<void>;
}

type SortKey =
  | 'customerCode'
  | 'name'
  | 'estimatedValue'
  | 'nextFollowUpDate'
  | 'createdAt';

export function SmartTableView({
  leads,
  onSelectLead,
  onInlineUpdate,
}: SmartTableViewProps) {
  const [sortKey, setSortKey] = useState<SortKey>('createdAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const sortedLeads = useMemo(() => {
    return [...leads].sort((a, b) => {
      let comparison = 0;
      if (sortKey === 'estimatedValue') {
        comparison = (a.estimatedValue || 0) - (b.estimatedValue || 0);
      } else if (sortKey === 'nextFollowUpDate' || sortKey === 'createdAt') {
        const aTime = a[sortKey] ? new Date(a[sortKey] as string).getTime() : 0;
        const bTime = b[sortKey] ? new Date(b[sortKey] as string).getTime() : 0;
        comparison = aTime - bTime;
      } else {
        comparison = String(a[sortKey] || '').localeCompare(
          String(b[sortKey] || '')
        );
      }
      return sortDir === 'asc' ? comparison : -comparison;
    });
  }, [leads, sortKey, sortDir]);

  const totalValue = useMemo(
    () => leads.reduce((sum, l) => sum + (l.estimatedValue || 0), 0),
    [leads]
  );

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      {/* Info Bar ala Airtable */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-600">
        <span>
          Menampilkan <strong className="text-slate-900">{leads.length}</strong>{' '}
          pelanggan • <strong className="text-slate-900">14 Kolom</strong>{' '}
          Smart Table
        </span>
        <span>
          Akumulasi Nilai:{' '}
          <strong className="text-[#2563EB]">{formatRupiah(totalValue)}</strong>
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1680px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {/* 1. Kode Pelanggan (Sticky) */}
              <th className="sticky left-0 z-20 w-[148px] border-r border-slate-200 bg-slate-50 px-3 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort('customerCode')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  1. Kode
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              {/* 2. Nama Pelanggan (Sticky) */}
              <th className="sticky left-[148px] z-20 w-[190px] border-r border-slate-200 bg-slate-50 px-3 py-3 shadow-[2px_0_4px_rgba(15,23,42,0.04)]">
                <button
                  type="button"
                  onClick={() => toggleSort('name')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  2. Nama Pelanggan
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              {/* 3. No. WhatsApp */}
              <th className="w-[160px] px-3 py-3">3. No. WhatsApp</th>
              {/* 4. Perusahaan / Usaha */}
              <th className="w-[180px] px-3 py-3">4. Perusahaan / Usaha</th>
              {/* 5. Kota / Domisili */}
              <th className="w-[130px] px-3 py-3">5. Kota</th>
              {/* 6. Sumber Lead */}
              <th className="w-[125px] px-3 py-3">6. Sumber</th>
              {/* 7. Produk / Layanan Diminati */}
              <th className="w-[210px] px-3 py-3">7. Produk / Minat</th>
              {/* 8. Status Pipeline (Inline Select) */}
              <th className="w-[175px] px-3 py-3">8. Status Pipeline</th>
              {/* 9. Prioritas (Inline Select) */}
              <th className="w-[115px] px-3 py-3">9. Prioritas</th>
              {/* 10. Estimasi Nilai / Omzet */}
              <th className="w-[145px] px-3 py-3 text-right">
                <button
                  type="button"
                  onClick={() => toggleSort('estimatedValue')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  10. Estimasi Nilai
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              {/* 11. PIC CS */}
              <th className="w-[155px] px-3 py-3">11. PIC CS</th>
              {/* 12. Jadwal Follow Up */}
              <th className="w-[155px] px-3 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort('nextFollowUpDate')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  12. Jadwal Follow Up
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              {/* 13. Catatan Terakhir */}
              <th className="w-[240px] px-3 py-3">13. Catatan Terakhir</th>
              {/* 14. Tanggal Masuk */}
              <th className="w-[125px] px-3 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort('createdAt')}
                  className="inline-flex items-center gap-1 hover:text-slate-900"
                >
                  14. Tgl Masuk
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 text-slate-700">
            {sortedLeads.length === 0 ? (
              <tr>
                <td
                  colSpan={14}
                  className="px-6 py-12 text-center text-sm text-slate-400"
                >
                  Tidak ada data pelanggan yang sesuai dengan filter.
                </td>
              </tr>
            ) : (
              sortedLeads.map((lead) => {
                const due = getFollowUpDueInfo(lead.nextFollowUpDate, lead.status);
                const sourceMeta = LEAD_SOURCE_META[lead.source];
                const statusMeta = LEAD_STATUS_META[lead.status];
                const priorityMeta = LEAD_PRIORITY_META[lead.priority];

                return (
                  <tr
                    key={lead.id}
                    className="group transition-colors hover:bg-blue-50/40"
                  >
                    {/* 1. Kode */}
                    <td className="sticky left-0 z-10 border-r border-slate-100 bg-white px-3 py-2.5 font-mono text-[11px] font-medium text-slate-500 group-hover:bg-blue-50/40">
                      <button
                        type="button"
                        onClick={() => onSelectLead(lead)}
                        className="inline-flex items-center gap-1 hover:text-[#2563EB]"
                      >
                        {lead.customerCode}
                        <ExternalLink className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-100" />
                      </button>
                    </td>

                    {/* 2. Nama */}
                    <td className="sticky left-[148px] z-10 border-r border-slate-100 bg-white px-3 py-2.5 shadow-[2px_0_4px_rgba(15,23,42,0.03)] group-hover:bg-blue-50/40">
                      <button
                        type="button"
                        onClick={() => onSelectLead(lead)}
                        className="font-semibold text-slate-900 hover:text-[#2563EB] text-left"
                      >
                        {lead.name}
                      </button>
                    </td>

                    {/* 3. No. WhatsApp */}
                    <td className="px-3 py-2.5">
                      <a
                        href={buildWhatsAppUrl(
                          lead.phone,
                          lead.name,
                          lead.productInterest
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-1 font-mono text-[11px] font-medium text-[#059669] transition-colors hover:bg-[#059669] hover:text-white"
                      >
                        <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                        {lead.phone}
                      </a>
                    </td>

                    {/* 4. Perusahaan */}
                    <td className="px-3 py-2.5 text-slate-700">
                      {lead.company || <span className="text-slate-300">-</span>}
                    </td>

                    {/* 5. Kota */}
                    <td className="px-3 py-2.5 text-slate-600">
                      {lead.city || <span className="text-slate-300">-</span>}
                    </td>

                    {/* 6. Sumber */}
                    <td className="px-3 py-2.5">
                      <Badge className={`text-[11px] ${sourceMeta.badgeClass}`}>
                        {sourceMeta.label}
                      </Badge>
                    </td>

                    {/* 7. Produk */}
                    <td className="px-3 py-2.5">
                      <span className="line-clamp-1 text-slate-700" title={lead.productInterest || ''}>
                        {lead.productInterest || (
                          <span className="text-slate-300">-</span>
                        )}
                      </span>
                    </td>

                    {/* 8. Status Pipeline (Inline Editable) */}
                    <td className="px-3 py-2.5">
                      <select
                        value={lead.status}
                        onChange={(e) =>
                          onInlineUpdate(lead.id, {
                            status: e.target.value as LeadStatus,
                          })
                        }
                        aria-label={`Ubah status ${lead.name}`}
                        className={`w-full cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${statusMeta.badgeClass}`}
                      >
                        {LEAD_STATUS_LIST.map((st) => (
                          <option
                            key={st}
                            value={st}
                            className="bg-white text-slate-900"
                          >
                            {LEAD_STATUS_META[st].label}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* 9. Prioritas (Inline Editable) */}
                    <td className="px-3 py-2.5">
                      <select
                        value={lead.priority}
                        onChange={(e) =>
                          onInlineUpdate(lead.id, {
                            priority: e.target.value as LeadPriority,
                          })
                        }
                        aria-label={`Ubah prioritas ${lead.name}`}
                        className={`w-full cursor-pointer rounded-full border px-2 py-1 text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/30 ${priorityMeta.badgeClass}`}
                      >
                        <option value="HIGH" className="bg-white text-slate-900">
                          Tinggi
                        </option>
                        <option value="MEDIUM" className="bg-white text-slate-900">
                          Sedang
                        </option>
                        <option value="LOW" className="bg-white text-slate-900">
                          Rendah
                        </option>
                      </select>
                    </td>

                    {/* 10. Estimasi Nilai */}
                    <td className="px-3 py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                      {formatRupiah(lead.estimatedValue)}
                    </td>

                    {/* 11. PIC CS */}
                    <td className="px-3 py-2.5">
                      {lead.pic ? (
                        <div className="flex items-center gap-2">
                          <span
                            style={{
                              backgroundColor: lead.pic.avatarColor || '#2563EB',
                            }}
                            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
                          >
                            {getInitials(lead.pic.name)}
                          </span>
                          <span className="truncate text-slate-700">
                            {lead.pic.name}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">Belum ada PIC</span>
                      )}
                    </td>

                    {/* 12. Jadwal Follow Up */}
                    <td className="px-3 py-2.5">
                      {due.state !== 'NONE' ? (
                        <Badge className={`text-[11px] ${due.badgeClass}`}>
                          <CalendarClock className="h-3 w-3" />
                          {due.label}
                        </Badge>
                      ) : (
                        <span className="text-slate-300">-</span>
                      )}
                    </td>

                    {/* 13. Catatan Terakhir */}
                    <td className="px-3 py-2.5">
                      <p
                        className="line-clamp-1 max-w-[230px] text-slate-500"
                        title={lead.notes || ''}
                      >
                        {lead.notes || <span className="text-slate-300">-</span>}
                      </p>
                    </td>

                    {/* 14. Tanggal Masuk */}
                    <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                      {formatDateID(lead.createdAt)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
