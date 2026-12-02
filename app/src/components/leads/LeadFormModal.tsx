'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, UserCheck } from 'lucide-react';
import {
  Customer,
  LEAD_SOURCE_META,
  LEAD_STATUS_LIST,
  LEAD_STATUS_META,
  Lead,
  LeadPriority,
  LeadSource,
  LeadStatus,
  User,
} from '@/types/crm';
import { apiClient } from '@/services/apiClient';
import { Modal } from '@/components/ui/Modal';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface LeadFormModalProps {
  open: boolean;
  onClose: () => void;
  users: User[];
  currentUser: User | null;
  defaultStatus?: LeadStatus;
  defaultCustomerId?: string;
  onCreated: (lead: Lead) => void;
}

export function LeadFormModal({
  open,
  onClose,
  users,
  currentUser,
  defaultStatus = 'NEW_LEAD',
  defaultCustomerId = '',
  onCreated,
}: LeadFormModalProps) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customerId, setCustomerId] = useState(defaultCustomerId);
  const [source, setSource] = useState<LeadSource>('WHATSAPP');
  const [productInterest, setProductInterest] = useState('');
  const [status, setStatus] = useState<LeadStatus>(defaultStatus);
  const [priority, setPriority] = useState<LeadPriority>('MEDIUM');
  const [estimatedValue, setEstimatedValue] = useState('');
  const [nextFollowUpDate, setNextFollowUpDate] = useState('');
  const [picId, setPicId] = useState(currentUser?.id || '');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setStatus(defaultStatus);
      setCustomerId(defaultCustomerId);
      setPicId(currentUser?.id || '');
      setCustomerSearch('');
      setError('');

      apiClient
        .getCustomers()
        .then((res) => setCustomers(res.data))
        .catch(() => {});
    }
  }, [open, defaultStatus, defaultCustomerId, currentUser]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.customerCode.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.company || '').toLowerCase().includes(q)
    );
  }, [customers, customerSearch]);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === customerId) || null,
    [customers, customerId]
  );

  const resetForm = () => {
    setCustomerId('');
    setCustomerSearch('');
    setSource('WHATSAPP');
    setProductInterest('');
    setStatus(defaultStatus);
    setPriority('MEDIUM');
    setEstimatedValue('');
    setNextFollowUpDate('');
    setNotes('');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!customerId) {
      setError('Silakan pilih pelanggan dari Master Pelanggan terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.createLead({
        customerId,
        source,
        productInterest: productInterest.trim() || null,
        status,
        priority,
        estimatedValue: Number(estimatedValue.replace(/\D/g, '')) || 0,
        nextFollowUpDate: nextFollowUpDate
          ? new Date(`${nextFollowUpDate}T10:00:00`).toISOString()
          : null,
        picId: picId || null,
        notes: notes.trim() || null,
      });

      onCreated(res.data);
      resetForm();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan prospek baru.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Buat Prospek / Penawaran Baru"
      subtitle="Pilih profil dari Master Pelanggan (dapat dipakai berkali-kali untuk repeat order / penawaran baru)."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {/* Pilih Pelanggan dari Master Pelanggan */}
        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-800">
              Pilih Pelanggan (dari Master Pelanggan) *
            </label>
            <Link
              href="/customers"
              onClick={onClose}
              className="text-[11px] font-semibold text-[#2563EB] hover:underline"
            >
              + Belum terdaftar? Input di Master
            </Link>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              placeholder="Filter cepat nama, kode, WA, atau usaha..."
              className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <select
            value={customerId}
            onChange={(e) => setCustomerId(e.target.value)}
            required
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            <option value="">-- Pilih Pelanggan Terdaftar --</option>
            {filteredCustomers.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {selectedCustomer && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-xs text-slate-700">
              <UserCheck className="h-4 w-4 shrink-0 text-[#059669]" />
              <span className="truncate">
                <strong>{selectedCustomer.name}</strong> • +
                {selectedCustomer.phone}
                {selectedCustomer.company
                  ? ` • ${selectedCustomer.company}`
                  : ''}
                {selectedCustomer.city ? ` (${selectedCustomer.city})` : ''}
              </span>
            </div>
          )}
        </div>

        {/* Field Prospek / Tawar-Menawar (sesuai permintaan user) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Produk / Layanan Diminati"
            placeholder="Contoh: Paket Growth CRM"
            value={productInterest}
            onChange={(e) => setProductInterest(e.target.value)}
          />
          <Input
            label="Estimasi Nilai / Omzet (Rp)"
            type="number"
            min={0}
            step={100000}
            placeholder="Contoh: 15000000"
            value={estimatedValue}
            onChange={(e) => setEstimatedValue(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Select
            label="Sumber Lead"
            value={source}
            onChange={(e) => setSource(e.target.value as LeadSource)}
          >
            {(Object.keys(LEAD_SOURCE_META) as LeadSource[]).map((key) => (
              <option key={key} value={key}>
                {LEAD_SOURCE_META[key].label}
              </option>
            ))}
          </Select>

          <Select
            label="Status Pipeline"
            value={status}
            onChange={(e) => setStatus(e.target.value as LeadStatus)}
          >
            {LEAD_STATUS_LIST.map((st) => (
              <option key={st} value={st}>
                {LEAD_STATUS_META[st].label}
              </option>
            ))}
          </Select>

          <Select
            label="Prioritas"
            value={priority}
            onChange={(e) => setPriority(e.target.value as LeadPriority)}
          >
            <option value="HIGH">Tinggi</option>
            <option value="MEDIUM">Sedang</option>
            <option value="LOW">Rendah</option>
          </Select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Jadwal Follow Up Berikutnya"
            type="date"
            value={nextFollowUpDate}
            onChange={(e) => setNextFollowUpDate(e.target.value)}
          />

          <Select
            label="PIC CS Penanggung Jawab"
            value={picId}
            onChange={(e) => setPicId(e.target.value)}
            disabled={currentUser?.role === 'PIC_CS'}
          >
            <option value="">-- Belum ditentukan --</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.role === 'ADMIN' ? 'Admin' : 'CS'})
              </option>
            ))}
          </Select>
        </div>

        <Textarea
          label="Catatan Awal"
          rows={3}
          placeholder="Tulis kebutuhan pelanggan, pertanyaan awal, atau hasil percakapan singkat..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" loading={submitting}>
            Simpan Prospek ke Workspace
          </Button>
        </div>
      </form>
    </Modal>
  );
}
