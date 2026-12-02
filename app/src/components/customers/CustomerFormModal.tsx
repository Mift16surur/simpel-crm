'use client';

import React, { useEffect, useState } from 'react';
import { Customer } from '@/types/crm';
import { apiClient } from '@/services/apiClient';
import { Modal } from '@/components/ui/Modal';
import { Input, Textarea } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';

interface CustomerFormModalProps {
  open: boolean;
  onClose: () => void;
  editingCustomer?: Customer | null;
  onSaved: (customer: Customer) => void;
}

export function CustomerFormModal({
  open,
  onClose,
  editingCustomer = null,
  onSaved,
}: CustomerFormModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [city, setCity] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      if (editingCustomer) {
        setName(editingCustomer.name);
        setPhone(editingCustomer.phone);
        setCompany(editingCustomer.company || '');
        setCity(editingCustomer.city || '');
        setNotes(editingCustomer.notes || '');
      } else {
        setName('');
        setPhone('');
        setCompany('');
        setCity('');
        setNotes('');
      }
      setError('');
    }
  }, [open, editingCustomer]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !phone.trim()) {
      setError('Nama pelanggan dan nomor WhatsApp wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        phone: phone.trim(),
        company: company.trim() || null,
        city: city.trim() || null,
        notes: notes.trim() || null,
      };

      const res = editingCustomer
        ? await apiClient.updateCustomer(editingCustomer.id, payload)
        : await apiClient.createCustomer(payload);

      onSaved(res.data);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal menyimpan data pelanggan.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        editingCustomer
          ? `Edit Profil Pelanggan (${editingCustomer.customerCode})`
          : 'Catat Master Pelanggan Baru'
      }
      subtitle="Simpan profil permanen pelanggan. Profil ini dapat dipakai berkali-kali untuk prospek baru di Workspace Leads."
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Nama Pelanggan *"
            placeholder="Contoh: Budi Santoso"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <Input
            label="No. WhatsApp *"
            placeholder="Contoh: 081234567890"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            helperText="Otomatis dinormalisasi ke 628... & dicek anti-duplikat"
            required
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Perusahaan / Usaha"
            placeholder="Contoh: CV Maju Jaya"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
          <Input
            label="Kota / Domisili"
            placeholder="Contoh: Surabaya"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
        </div>

        <Textarea
          label="Catatan Profil Pelanggan"
          rows={3}
          placeholder="Catatan umum tentang pelanggan (misal: preferensi waktu dihubungi, pengambil keputusan, dll.)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" loading={submitting}>
            {editingCustomer ? 'Simpan Perubahan' : 'Simpan ke Master Pelanggan'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
