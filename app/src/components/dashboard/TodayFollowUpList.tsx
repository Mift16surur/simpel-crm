'use client';

import React from 'react';
import {
  MessageCircle,
  Clock,
  ArrowUpRight,
  CheckCircle2,
  Building2,
} from 'lucide-react';
import { LEAD_STATUS_META, Lead } from '@/types/crm';
import {
  buildWhatsAppUrl,
  formatDateID,
  formatRupiahCompact,
  getFollowUpDueInfo,
  getInitials,
} from '@/utils/formatters';

interface TodayFollowUpListProps {
  leads: Lead[];
  onSelectLead: (lead: Lead) => void;
}

export function TodayFollowUpList({
  leads,
  onSelectLead,
}: TodayFollowUpListProps) {
  if (leads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/90 bg-white px-6 py-16 text-center shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
        <div className="rounded-2xl bg-emerald-50 p-3.5 text-[#059669]">
          <CheckCircle2 className="h-6 w-6" />
        </div>
        <h3 className="mt-3.5 text-sm font-bold text-slate-900">
          Semua Antrean Follow Up Selesai
        </h3>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
          Tidak ada pelanggan yang jatuh tempo hari ini atau terlambat. Anda
          dapat melanjutkan pemantauan prospek di Workspace Leads.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_2px_10px_rgba(15,23,42,0.03)] font-sans">
      <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
        <div>
          <h2 className="text-base font-bold tracking-tight text-slate-900">
            Antrean Wajib Follow Up Hari Ini
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Fokus hubungi pelanggan yang terlambat &amp; terjadwal hari ini
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-[#2563EB]">
          <Clock className="h-3.5 w-3.5" />
          {leads.length} Pelanggan
        </span>
      </div>

      <div className="divide-y divide-slate-100">
        {leads.map((lead) => {
          const due = getFollowUpDueInfo(lead.nextFollowUpDate, lead.status);
          const statusMeta = LEAD_STATUS_META[lead.status];
          const isOverdue = due.state === 'OVERDUE';

          return (
            <div
              key={lead.id}
              className="group flex flex-col gap-3 px-6 py-4 transition-colors hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
            >
              {/* Zona Kiri: Avatar + Identitas Pelanggan + Catatan Ringkas */}
              <div
                onClick={() => onSelectLead(lead)}
                className="flex min-w-0 flex-1 cursor-pointer items-start gap-3.5"
              >
                <div
                  className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                    isOverdue
                      ? 'bg-rose-50 text-rose-600'
                      : 'bg-blue-50 text-[#2563EB]'
                  }`}
                >
                  {getInitials(lead.name)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="truncate text-sm font-bold text-slate-900 transition-colors group-hover:text-[#2563EB]">
                      {lead.name}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${statusMeta.dotColor}`}
                      />
                      {statusMeta.label}
                    </span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                    {lead.company && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="h-3 w-3 text-slate-400" />
                        {lead.company}
                      </span>
                    )}
                    {lead.productInterest && (
                      <span className="truncate text-slate-400">
                        • {lead.productInterest}
                      </span>
                    )}
                  </div>

                  {lead.notes && (
                    <p className="mt-1 line-clamp-1 text-xs text-slate-400">
                      {lead.notes}
                    </p>
                  )}
                </div>
              </div>

              {/* Zona Kanan: Nilai + Status Jatuh Tempo + Aksi */}
              <div className="flex shrink-0 items-center justify-between gap-4 border-t border-slate-100 pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
                <div className="text-left sm:text-right">
                  <p className="text-sm font-bold text-slate-900 tabular-nums">
                    {formatRupiahCompact(lead.estimatedValue)}
                  </p>
                  <div className="mt-0.5 flex items-center gap-1.5 sm:justify-end">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isOverdue
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {due.label}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {formatDateID(lead.nextFollowUpDate)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <a
                    href={buildWhatsAppUrl(
                      lead.phone,
                      lead.name,
                      lead.productInterest
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-[#059669] px-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#047857]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    Chat WA
                  </a>
                  <button
                    type="button"
                    onClick={() => onSelectLead(lead)}
                    title="Lihat detail & histori"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition-colors hover:border-[#2563EB] hover:bg-blue-50 hover:text-[#2563EB]"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
