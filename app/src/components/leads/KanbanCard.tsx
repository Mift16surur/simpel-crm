'use client';

import React from 'react';
import {
  Building2,
  CalendarClock,
  MessageCircle,
  MessageSquareText,
} from 'lucide-react';
import {
  LEAD_PRIORITY_META,
  LEAD_SOURCE_META,
  Lead,
} from '@/types/crm';
import {
  buildWhatsAppUrl,
  formatRupiahCompact,
  getFollowUpDueInfo,
  getInitials,
} from '@/utils/formatters';
import { Badge } from '@/components/ui/Badge';

interface KanbanCardProps {
  lead: Lead;
  onSelect: (lead: Lead) => void;
  onDragStart: (e: React.DragEvent<HTMLDivElement>, leadId: string) => void;
}

export function KanbanCard({ lead, onSelect, onDragStart }: KanbanCardProps) {
  const due = getFollowUpDueInfo(lead.nextFollowUpDate, lead.status);
  const priorityMeta = LEAD_PRIORITY_META[lead.priority];
  const sourceMeta = LEAD_SOURCE_META[lead.source];

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, lead.id)}
      onClick={() => onSelect(lead)}
      className="group cursor-pointer rounded-xl border border-slate-200 bg-white p-4 shadow-[0_2px_8px_rgba(15,23,42,0.06)] transition-all hover:-translate-y-0.5 hover:border-[#2563EB]/60 hover:shadow-[0_6px_16px_rgba(37,99,235,0.12)] active:cursor-grabbing"
    >
      {/* Baris Atas: Kode + Prioritas */}
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-medium text-slate-400">
          {lead.customerCode}
        </span>
        <Badge className={`px-2 py-0 text-[10px] ${priorityMeta.badgeClass}`}>
          {priorityMeta.label}
        </Badge>
      </div>

      {/* Nama & Perusahaan */}
      <h4 className="mt-1.5 text-sm font-semibold text-slate-900 group-hover:text-[#2563EB]">
        {lead.name}
      </h4>
      {(lead.company || lead.city) && (
        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
          <Building2 className="h-3 w-3 shrink-0 text-slate-400" />
          <span className="truncate">
            {[lead.company, lead.city].filter(Boolean).join(' • ')}
          </span>
        </p>
      )}

      {/* Produk Diminati */}
      {lead.productInterest && (
        <p className="mt-2 line-clamp-1 rounded-md bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600">
          {lead.productInterest}
        </p>
      )}

      {/* Nilai Estimasi & Sumber */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-slate-900">
          {formatRupiahCompact(lead.estimatedValue)}
        </span>
        <Badge className={`px-2 py-0 text-[10px] ${sourceMeta.badgeClass}`}>
          {sourceMeta.label}
        </Badge>
      </div>

      {/* Footer: Badge Jatuh Tempo, PIC, & Quick WA */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
        <div className="flex items-center gap-1.5 min-w-0">
          {due.state !== 'NONE' ? (
            <Badge className={`px-2 py-0 text-[10px] ${due.badgeClass}`}>
              <CalendarClock className="h-3 w-3" />
              {due.label}
            </Badge>
          ) : (
            <span className="text-[11px] text-slate-400">Tanpa jadwal</span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {(lead._count?.followUpLogs ?? 0) > 0 && (
            <span
              title={`${lead._count?.followUpLogs} riwayat follow up`}
              className="inline-flex items-center gap-0.5 text-[11px] text-slate-400"
            >
              <MessageSquareText className="h-3 w-3" />
              {lead._count?.followUpLogs}
            </span>
          )}

          <a
            href={buildWhatsAppUrl(lead.phone, lead.name, lead.productInterest)}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            title={`Chat WhatsApp ${lead.name}`}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-emerald-50 text-[#059669] transition-colors hover:bg-[#059669] hover:text-white"
          >
            <MessageCircle className="h-3.5 w-3.5" />
          </a>

          {lead.pic && (
            <span
              title={`PIC: ${lead.pic.name}`}
              style={{ backgroundColor: lead.pic.avatarColor || '#2563EB' }}
              className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-semibold text-white"
            >
              {getInitials(lead.pic.name)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
