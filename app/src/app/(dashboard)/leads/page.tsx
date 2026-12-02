'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  KanbanSquare,
  Table2,
  Plus,
  Search,
  RefreshCw,
  FilterX,
  Users,
} from 'lucide-react';
import {
  LEAD_SOURCE_META,
  LEAD_STATUS_LIST,
  LEAD_STATUS_META,
  Lead,
  LeadPriority,
  LeadSource,
  LeadStatus,
  User,
} from '@/types/crm';
import { apiClient, getStoredUser } from '@/services/apiClient';
import { KanbanBoard } from '@/components/leads/KanbanBoard';
import { SmartTableView } from '@/components/leads/SmartTableView';
import { LeadFormModal } from '@/components/leads/LeadFormModal';
import { LeadDetailDrawer } from '@/components/leads/LeadDetailDrawer';
import { Button } from '@/components/ui/Button';

type WorkspaceView = 'kanban' | 'table';

export default function LeadsWorkspacePage() {
  const [view, setView] = useState<WorkspaceView>('kanban');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Filter State
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [picFilter, setPicFilter] = useState('ALL');
  const [dueFilter, setDueFilter] = useState('ALL');

  // Modal Buat Prospek & Drawer Detail
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.getLeads({
        search: search.trim() || undefined,
        status: statusFilter,
        source: sourceFilter,
        priority: priorityFilter,
        picId: picFilter,
        due: dueFilter,
      });
      setLeads(res.data);
    } catch (err) {
      console.error('Gagal memuat daftar lead:', err);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, sourceFilter, priorityFilter, picFilter, dueFilter]);

  useEffect(() => {
    setCurrentUser(getStoredUser());
    apiClient
      .getUsers()
      .then((res) => setUsers(res.data))
      .catch((err) => console.error('Gagal memuat daftar PIC:', err));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchLeads();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchLeads]);

  const handleMoveStatus = async (leadId: string, newStatus: LeadStatus) => {
    // Optimistic update agar drag-and-drop terasa instan
    const prevLeads = leads;
    setLeads((current) =>
      current.map((item) =>
        item.id === leadId ? { ...item, status: newStatus } : item
      )
    );

    try {
      const res = await apiClient.updateLead(leadId, { status: newStatus });
      setLeads((current) =>
        current.map((item) => (item.id === leadId ? res.data : item))
      );
    } catch (err) {
      console.error('Gagal memindahkan kartu Kanban:', err);
      setLeads(prevLeads);
    }
  };

  const handleInlineUpdate = async (
    leadId: string,
    payload: { status?: LeadStatus; priority?: LeadPriority }
  ) => {
    const prevLeads = leads;
    setLeads((current) =>
      current.map((item) =>
        item.id === leadId ? { ...item, ...payload } : item
      )
    );

    try {
      const res = await apiClient.updateLead(leadId, payload);
      setLeads((current) =>
        current.map((item) => (item.id === leadId ? res.data : item))
      );
    } catch (err) {
      console.error('Gagal update inline Smart Table:', err);
      setLeads(prevLeads);
    }
  };

  const hasActiveFilters =
    Boolean(search.trim()) ||
    statusFilter !== 'ALL' ||
    sourceFilter !== 'ALL' ||
    priorityFilter !== 'ALL' ||
    picFilter !== 'ALL' ||
    dueFilter !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setSourceFilter('ALL');
    setPriorityFilter('ALL');
    setPicFilter('ALL');
    setDueFilter('ALL');
  };

  return (
    <div className="space-y-4">
      {/* Toolbar Utama: View Switcher (Notion Kanban vs Airtable Smart Table) + CTA */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
        {/* View Switcher */}
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setView('kanban')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
              view === 'kanban'
                ? 'bg-white text-[#2563EB] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <KanbanSquare className="h-4 w-4" />
            Kanban Board
          </button>
          <button
            type="button"
            onClick={() => setView('table')}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
              view === 'table'
                ? 'bg-white text-[#2563EB] shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Table2 className="h-4 w-4" />
            Smart Table (14 Kolom)
          </button>
        </div>

        {/* Pencarian & Aksi */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, kode, WA, usaha..."
              className="h-9 w-60 rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={fetchLeads}
            loading={loading}
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>

          <Link
            href="/customers"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-[#2563EB] transition-colors hover:bg-blue-100"
          >
            <Users className="h-3.5 w-3.5" />
            Master Pelanggan
          </Link>

          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Buat Prospek
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-[#2563EB] focus:outline-none"
        >
          <option value="ALL">Semua Status</option>
          {LEAD_STATUS_LIST.map((st) => (
            <option key={st} value={st}>
              {LEAD_STATUS_META[st].label}
            </option>
          ))}
        </select>

        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-[#2563EB] focus:outline-none"
        >
          <option value="ALL">Semua Sumber</option>
          {(Object.keys(LEAD_SOURCE_META) as LeadSource[]).map((key) => (
            <option key={key} value={key}>
              {LEAD_SOURCE_META[key].label}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-[#2563EB] focus:outline-none"
        >
          <option value="ALL">Semua Prioritas</option>
          <option value="HIGH">Prioritas Tinggi</option>
          <option value="MEDIUM">Prioritas Sedang</option>
          <option value="LOW">Prioritas Rendah</option>
        </select>

        {currentUser?.role === 'ADMIN' && (
          <select
            value={picFilter}
            onChange={(e) => setPicFilter(e.target.value)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-[#2563EB] focus:outline-none"
          >
            <option value="ALL">Semua PIC CS</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        )}

        <select
          value={dueFilter}
          onChange={(e) => setDueFilter(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 focus:border-[#2563EB] focus:outline-none"
        >
          <option value="ALL">Semua Jadwal Follow Up</option>
          <option value="TODAY_OR_OVERDUE">Wajib Hari Ini & Terlambat</option>
          <option value="OVERDUE">Hanya Terlambat</option>
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
          >
            <FilterX className="h-3.5 w-3.5" />
            Reset Filter
          </button>
        )}

        <span className="ml-auto text-xs text-slate-500">
          Total: <strong className="text-slate-800">{leads.length}</strong> lead
        </span>
      </div>

      {/* Konten Workspace */}
      {loading && leads.length === 0 ? (
        <div className="flex h-80 items-center justify-center rounded-xl border border-slate-200 bg-white text-sm text-slate-400">
          Memuat data pelanggan...
        </div>
      ) : view === 'kanban' ? (
        <KanbanBoard
          leads={leads}
          onSelectLead={(lead) => setSelectedLeadId(lead.id)}
          onMoveStatus={handleMoveStatus}
        />
      ) : (
        <SmartTableView
          leads={leads}
          onSelectLead={(lead) => setSelectedLeadId(lead.id)}
          onInlineUpdate={handleInlineUpdate}
        />
      )}

      {/* Modal Buat Prospek Baru (pilih profil dari Master Pelanggan) */}
      <LeadFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        users={users}
        currentUser={currentUser}
        onCreated={(newLead) => {
          setLeads((prev) => [newLead, ...prev]);
        }}
      />

      {/* Drawer Detail, Edit, Timeline & WA */}
      <LeadDetailDrawer
        leadId={selectedLeadId}
        users={users}
        currentUser={currentUser}
        onClose={() => setSelectedLeadId(null)}
        onUpdated={(updated) => {
          setLeads((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item))
          );
        }}
        onDeleted={(deletedId) => {
          setLeads((prev) => prev.filter((item) => item.id !== deletedId));
        }}
      />
    </div>
  );
}
