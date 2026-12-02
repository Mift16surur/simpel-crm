'use client';

import React, { useState } from 'react';
import {
  LEAD_STATUS_LIST,
  LEAD_STATUS_META,
  Lead,
  LeadStatus,
} from '@/types/crm';
import { formatRupiahCompact } from '@/utils/formatters';
import { KanbanCard } from './KanbanCard';

interface KanbanBoardProps {
  leads: Lead[];
  onSelectLead: (lead: Lead) => void;
  onMoveStatus: (leadId: string, newStatus: LeadStatus) => Promise<void>;
}

export function KanbanBoard({
  leads,
  onSelectLead,
  onMoveStatus,
}: KanbanBoardProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<LeadStatus | null>(null);

  const handleDragStart = (
    e: React.DragEvent<HTMLDivElement>,
    leadId: string
  ) => {
    setDraggingId(leadId);
    e.dataTransfer.setData('text/plain', leadId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (
    e: React.DragEvent<HTMLDivElement>,
    status: LeadStatus
  ) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStatus !== status) {
      setDragOverStatus(status);
    }
  };

  const handleDrop = async (
    e: React.DragEvent<HTMLDivElement>,
    targetStatus: LeadStatus
  ) => {
    e.preventDefault();
    const leadId = e.dataTransfer.getData('text/plain') || draggingId;
    setDraggingId(null);
    setDragOverStatus(null);

    if (!leadId) return;
    const lead = leads.find((item) => item.id === leadId);
    if (!lead || lead.status === targetStatus) return;

    await onMoveStatus(leadId, targetStatus);
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {LEAD_STATUS_LIST.map((status) => {
        const meta = LEAD_STATUS_META[status];
        const columnLeads = leads.filter((lead) => lead.status === status);
        const columnTotal = columnLeads.reduce(
          (sum, lead) => sum + (lead.estimatedValue || 0),
          0
        );
        const isOver = dragOverStatus === status;

        return (
          <div
            key={status}
            onDragOver={(e) => handleDragOver(e, status)}
            onDragLeave={() => setDragOverStatus(null)}
            onDrop={(e) => handleDrop(e, status)}
            className={`kanban-column flex w-[308px] shrink-0 flex-col rounded-2xl border border-t-4 ${meta.columnAccent} transition-colors ${
              isOver
                ? 'border-[#2563EB] bg-blue-100/70 shadow-md'
                : 'border-[#D4E0F0] bg-[#E8EFF8]'
            }`}
          >
            {/* Header Kolom */}
            <div className="flex items-center justify-between border-b border-[#D8E3F2]/80 px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${meta.dotColor}`} />
                  <h3 className="truncate text-sm font-semibold text-slate-800">
                    {meta.label}
                  </h3>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600 shadow-sm">
                    {columnLeads.length}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                  Total: {formatRupiahCompact(columnTotal)}
                </p>
              </div>
            </div>

            {/* Daftar Kartu */}
            <div className="flex min-h-[420px] flex-1 flex-col gap-3 p-3">
              {columnLeads.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-300/80 p-4 text-center text-xs text-slate-400">
                  Tarik kartu ke tahap ini
                </div>
              ) : (
                columnLeads.map((lead) => (
                  <KanbanCard
                    key={lead.id}
                    lead={lead}
                    onSelect={onSelectLead}
                    onDragStart={handleDragStart}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
