'use client';

import React from 'react';
import {
  Users,
  TrendingUp,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { DashboardStatsResponse } from '@/types/crm';
import { formatRupiah, formatRupiahCompact } from '@/utils/formatters';

interface KpiCardsProps {
  summary: DashboardStatsResponse['summary'];
}

export function KpiCards({ summary }: KpiCardsProps) {
  const cards = [
    {
      title: 'Total Prospek & Lead',
      value: summary.totalLeads.toString(),
      pillText: `${summary.activeLeadsCount} aktif di pipeline`,
      pillClass: 'bg-blue-50 text-[#2563EB]',
      subtext: 'Seluruh prospek terdaftar',
      icon: Users,
      iconBg: 'bg-blue-50 text-[#2563EB]',
    },
    {
      title: 'Potensi Omzet Aktif',
      value: formatRupiahCompact(summary.totalPotentialValue),
      pillText: 'Pipeline berjalan',
      pillClass: 'bg-slate-100 text-slate-600',
      subtext: formatRupiah(summary.totalPotentialValue),
      icon: TrendingUp,
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
    {
      title: 'Total Closing (Won)',
      value: formatRupiahCompact(summary.totalWonValue),
      pillText: `Konversi ${summary.conversionRate}%`,
      pillClass: 'bg-emerald-50 text-[#059669]',
      subtext: `${summary.wonCount} transaksi berhasil deal`,
      icon: CheckCircle2,
      iconBg: 'bg-emerald-50 text-[#059669]',
    },
    {
      title: 'Wajib Follow Up Hari Ini',
      value: summary.todayFollowUpCount.toString(),
      pillText:
        summary.overdueCount > 0
          ? `${summary.overdueCount} terlambat`
          : 'Terkendali',
      pillClass:
        summary.overdueCount > 0
          ? 'bg-rose-50 text-rose-600'
          : 'bg-emerald-50 text-[#059669]',
      subtext:
        summary.overdueCount > 0
          ? 'Segera hubungi yang terlambat'
          : 'Tidak ada jadwal terlewat',
      icon: Clock,
      iconBg:
        summary.overdueCount > 0
          ? 'bg-rose-50 text-rose-600'
          : 'bg-amber-50 text-amber-600',
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4 font-sans">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] transition-all hover:border-[#BBD4FF] hover:shadow-[0_6px_20px_rgba(37,99,235,0.07)]"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500">
                {card.title}
              </p>
              <div className={`rounded-xl p-2 shrink-0 ${card.iconBg}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-2">
              <p className="truncate text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                {card.value}
              </p>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${card.pillClass}`}
              >
                {card.pillText}
              </span>
            </div>

            <p className="mt-2 truncate text-xs text-slate-400">
              {card.subtext}
            </p>
          </div>
        );
      })}
    </div>
  );
}
