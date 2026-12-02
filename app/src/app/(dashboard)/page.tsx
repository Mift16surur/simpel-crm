'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Users, Calendar } from 'lucide-react';
import {
  DashboardStatsResponse,
  LEAD_STATUS_META,
  Lead,
  User,
} from '@/types/crm';
import { apiClient, getStoredUser } from '@/services/apiClient';
import { formatRupiah, formatRupiahCompact } from '@/utils/formatters';
import { KpiCards } from '@/components/dashboard/KpiCards';
import { TodayFollowUpList } from '@/components/dashboard/TodayFollowUpList';
import { LeadDetailDrawer } from '@/components/leads/LeadDetailDrawer';

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [todayLabel, setTodayLabel] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [statsRes, usersRes] = await Promise.all([
        apiClient.getDashboardStats(),
        apiClient.getUsers(),
      ]);
      setStats(statsRes);
      setUsers(usersRes.data);
    } catch (err) {
      console.error('Gagal memuat dashboard:', err);
    }
  }, []);

  useEffect(() => {
    setCurrentUser(getStoredUser());
    setTodayLabel(
      new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date())
    );
    loadData();
  }, [loadData]);

  const maxStatusCount = stats
    ? Math.max(1, ...stats.byStatus.map((item) => item.count))
    : 1;

  return (
    <div className="w-full space-y-6 font-sans">
      {/* Header Ringkas & Profesional */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            Selamat datang, {currentUser?.name || 'Tim SIMPEL'}
          </h2>
          {todayLabel && (
            <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-[#2563EB]" />
              {todayLabel}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/customers"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-[#2563EB] hover:bg-blue-50 hover:text-[#2563EB]"
          >
            <Users className="h-4 w-4" />
            Master Pelanggan
          </Link>
          <Link
            href="/leads"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8]"
          >
            Buka Workspace
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      {stats ? (
        <>
          <KpiCards summary={stats.summary} />

          {/* Grid Konten: Antrean Follow Up & Distribusi Pipeline */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-8">
              <TodayFollowUpList
                leads={stats.todayFollowUps}
                onSelectLead={(lead: Lead) => setSelectedLeadId(lead.id)}
              />
            </div>

            {/* Ringkasan Pipeline per Status */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)] xl:col-span-4">
              <div>
                <h2 className="text-base font-bold tracking-tight text-slate-900">
                  Distribusi Pipeline
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Sebaran prospek &amp; nilai per tahap
                </p>

                <div className="mt-5 space-y-4">
                  {stats.byStatus.map((item) => {
                    const meta = LEAD_STATUS_META[item.status];
                    const widthPercent =
                      item.count > 0
                        ? Math.max(
                            6,
                            Math.round((item.count / maxStatusCount) * 100)
                          )
                        : 0;

                    return (
                      <div key={item.status}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="flex items-center gap-2 font-medium text-slate-700">
                            <span
                              className={`h-2 w-2 rounded-full ${meta.dotColor}`}
                            />
                            {meta.label}
                          </span>
                          <span className="text-slate-500 tabular-nums">
                            <strong className="font-bold text-slate-900">
                              {item.count}
                            </strong>
                            {item.totalValue > 0 && (
                              <span className="ml-1.5 text-slate-400">
                                • {formatRupiahCompact(item.totalValue)}
                              </span>
                            )}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all ${meta.dotColor}`}
                            style={{ width: `${widthPercent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Ringkasan Total Bawah */}
              <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] font-medium text-slate-500">
                    Potensi Aktif
                  </p>
                  <p
                    className="mt-1 truncate text-sm font-bold text-slate-900 tabular-nums"
                    title={formatRupiah(stats.summary.totalPotentialValue)}
                  >
                    {formatRupiahCompact(stats.summary.totalPotentialValue)}
                  </p>
                </div>
                <div className="rounded-xl bg-emerald-50/70 p-3">
                  <p className="text-[11px] font-medium text-[#059669]">
                    Total Closing
                  </p>
                  <p
                    className="mt-1 truncate text-sm font-bold text-[#059669] tabular-nums"
                    title={formatRupiah(stats.summary.totalWonValue)}
                  >
                    {formatRupiahCompact(stats.summary.totalWonValue)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      )}

      {/* Drawer Detail & Timeline Follow Up */}
      <LeadDetailDrawer
        leadId={selectedLeadId}
        users={users}
        currentUser={currentUser}
        onClose={() => setSelectedLeadId(null)}
        onUpdated={() => loadData()}
        onDeleted={() => loadData()}
      />
    </div>
  );
}
