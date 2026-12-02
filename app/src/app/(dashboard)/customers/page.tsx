'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  UserPlus,
  CalendarDays,
  CalendarRange,
  Search,
  Plus,
  RefreshCw,
  MessageCircle,
  Building2,
  MapPin,
  FilterX,
  Pencil,
  Briefcase,
  Trash2,
} from 'lucide-react';
import {
  Customer,
  LEAD_STATUS_META,
  MasterCustomerAnalytics,
  User,
} from '@/types/crm';
import { apiClient, getStoredUser } from '@/services/apiClient';
import {
  buildWhatsAppUrl,
  formatDateID,
  formatDateTimeID,
  formatRupiahCompact,
  getInitials,
} from '@/utils/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { CustomerFormModal } from '@/components/customers/CustomerFormModal';
import { LeadFormModal } from '@/components/leads/LeadFormModal';
import { LeadDetailDrawer } from '@/components/leads/LeadDetailDrawer';

type PeriodFilter = 'ALL' | 'TODAY' | 'WEEK' | 'MONTH';

export default function MasterCustomersPage() {
  const [analytics, setAnalytics] = useState<MasterCustomerAnalytics | null>(
    null
  );
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // Filter State
  const [period, setPeriod] = useState<PeriodFilter>('ALL');
  const [search, setSearch] = useState('');

  // Modals & Drawer
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [leadModalCustomerId, setLeadModalCustomerId] = useState<string | null>(
    null
  );
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  const loadAnalytics = useCallback(async () => {
    try {
      const res = await apiClient.getMasterCustomerAnalytics();
      setAnalytics(res);
    } catch (err) {
      console.error('Gagal memuat statistik master pelanggan:', err);
    }
  }, []);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.getCustomers({
        period,
        search: search.trim() || undefined,
      });
      setCustomers(res.data);
    } catch (err) {
      console.error('Gagal memuat master pelanggan:', err);
    } finally {
      setLoading(false);
    }
  }, [period, search]);

  useEffect(() => {
    setCurrentUser(getStoredUser());
    loadAnalytics();
    apiClient
      .getUsers()
      .then((res) => setUsers(res.data))
      .catch(() => {});
  }, [loadAnalytics]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCustomers();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadCustomers]);

  const handleDeleteCustomer = async (customer: Customer) => {
    const ok = window.confirm(
      `Yakin ingin menghapus Master Pelanggan "${customer.name}" (${customer.customerCode}) beserta seluruh prospek terkait?`
    );
    if (!ok) return;
    try {
      await apiClient.deleteCustomer(customer.id);
      await Promise.all([loadCustomers(), loadAnalytics()]);
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : 'Gagal menghapus pelanggan.'
      );
    }
  };

  const hasFilters = period !== 'ALL' || Boolean(search.trim());

  const statCards: Array<{
    key: PeriodFilter;
    title: string;
    value: number;
    subtext: string;
    icon: typeof Users;
    accentBorder: string;
    iconBg: string;
  }> = [
    {
      key: 'TODAY',
      title: 'Pelanggan Baru Hari Ini',
      value: analytics?.todayNewCount ?? 0,
      subtext: 'Klik untuk lihat yang masuk hari ini',
      icon: UserPlus,
      accentBorder: 'border-l-[#059669]',
      iconBg: 'bg-emerald-50 text-[#059669]',
    },
    {
      key: 'WEEK',
      title: 'Pelanggan Baru Minggu Ini',
      value: analytics?.weekNewCount ?? 0,
      subtext: 'Akumulasi sejak Senin minggu ini',
      icon: CalendarDays,
      accentBorder: 'border-l-[#2563EB]',
      iconBg: 'bg-blue-50 text-[#2563EB]',
    },
    {
      key: 'MONTH',
      title: 'Pelanggan Baru Bulan Ini',
      value: analytics?.monthNewCount ?? 0,
      subtext: 'Akumulasi masuk bulan berjalan',
      icon: CalendarRange,
      accentBorder: 'border-l-indigo-500',
      iconBg: 'bg-indigo-50 text-indigo-600',
    },
    {
      key: 'ALL',
      title: 'Total Master Pelanggan',
      value: analytics?.totalCustomers ?? 0,
      subtext: `${analytics?.activeLeadsCount ?? 0} prospek aktif di Workspace`,
      icon: Users,
      accentBorder: 'border-l-slate-700',
      iconBg: 'bg-slate-100 text-slate-700',
    },
  ];

  return (
    <div className="w-full space-y-6 font-sans">
      {/* 4 Kartu Statistik Pertumbuhan Pelanggan */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          const isActive = period === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setPeriod(card.key)}
              className={`rounded-2xl border border-l-4 ${card.accentBorder} bg-white p-5 text-left shadow-sm transition-all hover:shadow-md ${
                isActive
                  ? 'border-[#2563EB] ring-2 ring-blue-500/20'
                  : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold tracking-tight text-slate-500">
                    {card.title}
                  </p>
                  <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                    {card.value}
                  </p>
                  <p className="mt-1 truncate text-xs font-medium text-slate-500">
                    {card.subtext}
                  </p>
                </div>
                <div className={`rounded-xl p-2.5 shrink-0 ${card.iconBg}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Toolbar Pencarian & Tambah Master Pelanggan */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, kode, WA, usaha, kota..."
              className="h-9 w-72 rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setPeriod('ALL');
                setSearch('');
              }}
              className="inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
            >
              <FilterX className="h-3.5 w-3.5" />
              Reset Filter
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              loadCustomers();
              loadAnalytics();
            }}
            loading={loading}
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>

          <Button
            size="sm"
            onClick={() => {
              setEditingCustomer(null);
              setCustomerModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Catat Pelanggan Baru
          </Button>
        </div>
      </div>

      {/* Tabel Master Pelanggan */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-bold tracking-tight text-slate-900">
            Buku Induk Master Pelanggan
          </h2>
          <span className="text-xs font-medium text-slate-500">
            Menampilkan{' '}
            <strong className="font-bold text-slate-900">
              {customers.length}
            </strong>{' '}
            pelanggan
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1320px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold tracking-tight text-slate-500">
                <th className="w-12 px-4 py-3.5 text-center">No</th>
                <th className="px-4 py-3.5">Nama Pelanggan</th>
                <th className="px-4 py-3.5">No. WA</th>
                <th className="px-4 py-3.5">Perusahaan / Usaha</th>
                <th className="px-4 py-3.5">Domisili</th>
                <th className="px-4 py-3.5">Catatan</th>
                <th className="px-4 py-3.5">Riwayat Prospek</th>
                <th className="px-4 py-3.5">Diinput</th>
                <th className="px-4 py-3.5">Diupdate</th>
                <th className="px-5 py-3.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && customers.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-6 py-12 text-center text-sm text-slate-400"
                  >
                    Memuat data master pelanggan...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="px-6 py-12 text-center text-sm text-slate-400"
                  >
                    Belum ada data pelanggan untuk filter ini.
                  </td>
                </tr>
              ) : (
                customers.map((customer, index) => {
                  const totalLeads = customer._count?.leads ?? 0;

                  return (
                    <tr
                      key={customer.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      {/* 1. No Otomatis */}
                      <td className="px-4 py-4 text-center font-bold text-slate-500 tabular-nums">
                        {index + 1}
                      </td>

                      {/* 2. Nama Pelanggan */}
                      <td className="px-4 py-4">
                        <p className="text-sm font-bold text-slate-900">
                          {customer.name}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-slate-400 tabular-nums">
                          {customer.customerCode}
                        </p>
                      </td>

                      {/* 3. No. WA */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <a
                          href={buildWhatsAppUrl(customer.phone, customer.name)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-[#059669] transition-colors hover:bg-[#059669] hover:text-white"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />+
                          {customer.phone}
                        </a>
                      </td>

                      {/* 4. Perusahaan / Usaha */}
                      <td className="px-4 py-4 text-slate-700">
                        {customer.company ? (
                          <span className="inline-flex items-center gap-1.5 font-medium">
                            <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            {customer.company}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>

                      {/* 5. Domisili */}
                      <td className="px-4 py-4 text-slate-700 whitespace-nowrap">
                        {customer.city ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            {customer.city}
                          </span>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </td>

                      {/* 6. Catatan Profil */}
                      <td className="max-w-[220px] px-4 py-4">
                        <p
                          className="line-clamp-2 text-xs text-slate-600"
                          title={customer.notes || ''}
                        >
                          {customer.notes || (
                            <span className="text-slate-400">-</span>
                          )}
                        </p>
                      </td>

                      {/* 7. Riwayat Prospek */}
                      <td className="max-w-[260px] px-4 py-4">
                        <p className="text-[11px] font-bold text-slate-700">
                          {totalLeads} Prospek
                        </p>
                        {customer.leads && customer.leads.length > 0 ? (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {customer.leads.map((l) => (
                              <button
                                key={l.id}
                                type="button"
                                onClick={() => setSelectedLeadId(l.id)}
                                title="Klik untuk melihat detail & histori follow up prospek ini"
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] transition-colors hover:border-[#2563EB] hover:bg-blue-50"
                              >
                                <span className="max-w-[110px] truncate font-medium text-slate-800">
                                  {l.productInterest || 'Prospek'}
                                </span>
                                <Badge
                                  className={`px-1.5 py-0 text-[9px] ${
                                    LEAD_STATUS_META[l.status].badgeClass
                                  }`}
                                >
                                  {LEAD_STATUS_META[l.status].label}
                                </Badge>
                                <span className="text-[10px] font-semibold text-slate-500">
                                  {formatRupiahCompact(l.estimatedValue)}
                                </span>
                              </button>
                            ))}
                          </div>
                        ) : (
                          <p className="mt-1 text-[11px] text-slate-400">
                            Belum ada prospek
                          </p>
                        )}
                      </td>

                      {/* 8. Diinput */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        {customer.createdBy ? (
                          <div className="flex items-center gap-2">
                            <span
                              style={{
                                backgroundColor:
                                  customer.createdBy.avatarColor || '#2563EB',
                              }}
                              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                            >
                              {getInitials(customer.createdBy.name)}
                            </span>
                            <div>
                              <p className="text-xs font-semibold text-slate-800">
                                {customer.createdBy.name}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                {formatDateID(customer.createdAt)}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <div>
                            <p className="text-xs text-slate-400">-</p>
                            <p className="text-[10px] text-slate-400">
                              {formatDateID(customer.createdAt)}
                            </p>
                          </div>
                        )}
                      </td>

                      {/* 9. Diupdate */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        {customer.updatedBy ? (
                          <div className="flex items-center gap-2">
                            <span
                              style={{
                                backgroundColor:
                                  customer.updatedBy.avatarColor || '#059669',
                              }}
                              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                            >
                              {getInitials(customer.updatedBy.name)}
                            </span>
                            <div>
                              <p className="text-xs font-semibold text-slate-800">
                                {customer.updatedBy.name}
                              </p>
                              <p className="text-[10px] text-slate-400">
                                {formatDateTimeID(customer.updatedAt)}
                              </p>
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Belum diubah
                          </span>
                        )}
                      </td>

                      {/* 10. Aksi */}
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setLeadModalCustomerId(customer.id)}
                            title="Buat Prospek / Penawaran Baru di Workspace untuk pelanggan ini"
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#2563EB] px-2.5 text-[11px] font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8]"
                          >
                            <Briefcase className="h-3.5 w-3.5" />+ Prospek
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingCustomer(customer);
                              setCustomerModalOpen(true);
                            }}
                            title="Edit Profil Pelanggan"
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-[#2563EB]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>

                          {currentUser?.role === 'ADMIN' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomer(customer)}
                              title="Hapus Master Pelanggan"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Profil Master Pelanggan (Tambah / Edit) */}
      <CustomerFormModal
        open={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        editingCustomer={editingCustomer}
        onSaved={() => {
          loadCustomers();
          loadAnalytics();
        }}
      />

      {/* Modal Buat Prospek Baru di Workspace untuk Pelanggan Terpilih */}
      <LeadFormModal
        open={Boolean(leadModalCustomerId)}
        onClose={() => setLeadModalCustomerId(null)}
        users={users}
        currentUser={currentUser}
        defaultCustomerId={leadModalCustomerId || ''}
        onCreated={() => {
          loadCustomers();
          loadAnalytics();
        }}
      />

      {/* Drawer Detail & Histori Follow Up Prospek */}
      <LeadDetailDrawer
        leadId={selectedLeadId}
        users={users}
        currentUser={currentUser}
        onClose={() => setSelectedLeadId(null)}
        onUpdated={() => {
          loadCustomers();
          loadAnalytics();
        }}
        onDeleted={() => {
          loadCustomers();
          loadAnalytics();
        }}
      />
    </div>
  );
}
