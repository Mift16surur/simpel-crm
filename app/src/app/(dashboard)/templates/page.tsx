'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  MessageSquareText,
  Plus,
  CheckCircle2,
  Pencil,
  Trash2,
  Save,
  Sparkles,
  RotateCcw,
  Store,
  Lock,
  ArrowLeft,
} from 'lucide-react';
import {
  DEFAULT_WA_CONFIG,
  WaConfig,
  WaTemplate,
  getWaConfig,
  renderWaTemplateBody,
  saveWaConfig,
} from '@/utils/waTemplates';
import { getStoredUser } from '@/services/apiClient';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';

const VARIABLES = [
  { token: '{nama}', label: 'Nama Pelanggan' },
  { token: '{produk}', label: 'Produk / Minat' },
  { token: '{brand}', label: 'Nama Brand / Usaha' },
  { token: '{pic}', label: 'Nama CS Login' },
];

export default function WaTemplatesPage() {
  const [config, setConfig] = useState<WaConfig>(DEFAULT_WA_CONFIG);
  const [brandInput, setBrandInput] = useState(DEFAULT_WA_CONFIG.brandName);
  const [brandSaved, setBrandSaved] = useState(false);
  const [picName, setPicName] = useState('Nurul Karimah');
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  // Modal Tambah / Edit Template
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [tplTitle, setTplTitle] = useState('');
  const [tplCategory, setTplCategory] = useState('Follow Up');
  const [tplBody, setTplBody] = useState('');

  useEffect(() => {
    const loaded = getWaConfig();
    setConfig(loaded);
    setBrandInput(loaded.brandName);

    const user = getStoredUser();
    if (user?.name) setPicName(user.name);
    setIsAdmin(user?.role === 'ADMIN');
  }, []);

  const persist = (next: WaConfig) => {
    setConfig(next);
    saveWaConfig(next);
  };

  const handleSaveBrand = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = brandInput.trim() || 'Tim Kami';
    persist({ ...config, brandName: cleaned });
    setBrandInput(cleaned);
    setBrandSaved(true);
    setTimeout(() => setBrandSaved(false), 2000);
  };

  const handleSetActive = (id: string) => {
    persist({ ...config, activeTemplateId: id });
  };

  const openCreateModal = () => {
    setEditingId(null);
    setTplTitle('');
    setTplCategory('Follow Up');
    setTplBody(
      'Halo Kak {nama}, perkenalkan saya {pic} dari {brand}. Izin follow up terkait {produk}. Apakah ada yang bisa kami bantu hari ini?'
    );
    setModalOpen(true);
  };

  const openEditModal = (tpl: WaTemplate) => {
    setEditingId(tpl.id);
    setTplTitle(tpl.title);
    setTplCategory(tpl.category);
    setTplBody(tpl.body);
    setModalOpen(true);
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplTitle.trim() || !tplBody.trim()) return;

    if (editingId) {
      const updated = config.templates.map((t) =>
        t.id === editingId
          ? {
              ...t,
              title: tplTitle.trim(),
              category: tplCategory.trim() || 'Umum',
              body: tplBody.trim(),
            }
          : t
      );
      persist({ ...config, templates: updated });
    } else {
      const newTpl: WaTemplate = {
        id: `tpl-${Date.now()}`,
        title: tplTitle.trim(),
        category: tplCategory.trim() || 'Umum',
        body: tplBody.trim(),
      };
      persist({
        ...config,
        templates: [newTpl, ...config.templates],
      });
    }

    setModalOpen(false);
  };

  const handleDeleteTemplate = (tpl: WaTemplate) => {
    if (config.templates.length <= 1) {
      window.alert('Minimal harus ada 1 template Chat WA aktif.');
      return;
    }
    const ok = window.confirm(`Hapus template "${tpl.title}"?`);
    if (!ok) return;

    const remaining = config.templates.filter((t) => t.id !== tpl.id);
    const nextActive =
      config.activeTemplateId === tpl.id
        ? remaining[0].id
        : config.activeTemplateId;
    persist({
      ...config,
      activeTemplateId: nextActive,
      templates: remaining,
    });
  };

  const handleResetDefault = () => {
    const ok = window.confirm(
      'Kembalikan semua template Chat WA ke pengaturan bawaan?'
    );
    if (!ok) return;
    persist(DEFAULT_WA_CONFIG);
    setBrandInput(DEFAULT_WA_CONFIG.brandName);
  };

  const insertVariable = (token: string) => {
    setTplBody((prev) => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}${token}`);
  };

  const activeTemplate =
    config.templates.find((t) => t.id === config.activeTemplateId) ||
    config.templates[0];

  const livePreviewActive = renderWaTemplateBody(activeTemplate.body, {
    nama: 'Budi Antonio',
    produk: 'Paket Growth CRM',
    brand: brandInput || config.brandName,
    pic: picName,
  });

  const modalPreview = renderWaTemplateBody(tplBody, {
    nama: 'Budi Antonio',
    produk: 'Paket Growth CRM',
    brand: config.brandName,
    pic: picName,
  });

  if (isAdmin === null) return null;

  if (!isAdmin) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900">
          Akses Khusus Administrator
        </h2>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
          Pengaturan Master Template Chat WA hanya dapat diubah oleh akun{' '}
          <strong>Administrator</strong>.
        </p>
        <Link
          href="/"
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 font-sans">
      {/* Bagian Atas: Pengaturan Nama Brand / Usaha + Live Preview Template Aktif */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Pengaturan Nama Brand / Usaha */}
        <form
          onSubmit={handleSaveBrand}
          className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-6"
        >
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold tracking-tight text-slate-900">
                  Nama Brand / Usaha Pengirim
                </h2>
                <p className="text-xs text-slate-500">
                  Otomatis menggantikan variabel <code>{'{brand}'}</code> di
                  semua template Chat WA
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Input
                  label="Nama Usaha / Brand Anda"
                  placeholder="Contoh: Synergy Dynamics / Klinik Cantika / Toko Maju Jaya"
                  value={brandInput}
                  onChange={(e) => setBrandInput(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" size="md">
                {brandSaved ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Tersimpan
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Simpan Brand
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-xs text-slate-600">
            <strong className="text-[#2563EB]">Variabel Dinamis:</strong>{' '}
            Gunakan <code>{'{nama}'}</code>, <code>{'{produk}'}</code>,{' '}
            <code>{'{brand}'}</code>, dan <code>{'{pic}'}</code> agar pesan WA
            otomatis menyesuaikan tiap pelanggan &amp; CS yang login.
          </div>
        </form>

        {/* Live Preview Balon Chat WhatsApp */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm xl:col-span-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold tracking-tight text-slate-900">
                Preview Pesan WA Aktif
              </h2>
              <p className="text-xs text-slate-500">
                Template aktif saat ini:{' '}
                <strong className="text-[#059669]">
                  {activeTemplate.title}
                </strong>
              </p>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-[#059669]">
              ● Dipakai Tombol Chat WA
            </span>
          </div>

          {/* Simulasi Balon Chat WhatsApp */}
          <div className="mt-4 rounded-2xl border border-emerald-200/70 bg-[#ECE5DD] p-4">
            <div className="ml-auto max-w-lg rounded-2xl rounded-tr-sm bg-[#DCF8C6] px-4 py-3 text-xs leading-relaxed text-slate-800 shadow-sm">
              <p className="whitespace-pre-wrap">{livePreviewActive}</p>
              <p className="mt-1.5 text-right text-[10px] text-slate-500">
                23:20 ✓✓
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Daftar Master Template Chat WA */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Daftar Master Template Chat WA
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Buat beberapa variasi kata-kata follow up, lalu pilih salah satu
              sebagai template aktif untuk semua tombol Chat WA.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleResetDefault}
              title="Reset ke template bawaan"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
            <Button size="sm" onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Tambah Template
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 p-6 md:grid-cols-2 xl:grid-cols-3">
          {config.templates.map((tpl) => {
            const isActive = tpl.id === config.activeTemplateId;
            return (
              <div
                key={tpl.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 transition-all ${
                  isActive
                    ? 'border-[#059669] bg-emerald-50/30 ring-2 ring-emerald-500/15'
                    : 'border-slate-200 bg-white hover:border-[#93C5FD]'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                        {tpl.category}
                      </span>
                      <h3 className="mt-2 truncate text-sm font-bold text-slate-900">
                        {tpl.title}
                      </h3>
                    </div>
                    {isActive && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#059669] px-2.5 py-0.5 text-[10px] font-bold text-white">
                        <CheckCircle2 className="h-3 w-3" />
                        Aktif
                      </span>
                    )}
                  </div>

                  <p className="mt-3 whitespace-pre-wrap rounded-xl border border-slate-100 bg-slate-50/90 p-3 text-xs leading-relaxed text-slate-600">
                    {tpl.body}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                  {isActive ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#059669]">
                      <MessageSquareText className="h-3.5 w-3.5" />
                      Digunakan saat ini
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSetActive(tpl.id)}
                      className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#2563EB] transition-colors hover:bg-[#2563EB] hover:text-white"
                    >
                      Gunakan Template Ini
                    </button>
                  )}

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(tpl)}
                      title="Edit template"
                      className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#2563EB]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTemplate(tpl)}
                      title="Hapus template"
                      className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Tambah / Edit Template */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Template Chat WA' : 'Tambah Template Chat WA Baru'}
        subtitle="Klik tombol variabel untuk menyisipkan data pelanggan & nama brand secara otomatis."
      >
        <form onSubmit={handleSaveTemplate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Nama Template *"
              placeholder="Contoh: Follow Up Hari Ke-2"
              value={tplTitle}
              onChange={(e) => setTplTitle(e.target.value)}
              required
            />
            <Input
              label="Kategori"
              placeholder="Contoh: Follow Up / Penawaran / Closing"
              value={tplCategory}
              onChange={(e) => setTplCategory(e.target.value)}
            />
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Sisipkan Variabel Otomatis:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {VARIABLES.map((v) => (
                  <button
                    key={v.token}
                    type="button"
                    onClick={() => insertVariable(v.token)}
                    title={v.label}
                    className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#2563EB] transition-colors hover:bg-[#2563EB] hover:text-white"
                  >
                    <Sparkles className="h-3 w-3" />
                    {v.token}
                  </button>
                ))}
              </div>
            </div>

            <Textarea
              label="Isi Pesan WhatsApp *"
              rows={4}
              value={tplBody}
              onChange={(e) => setTplBody(e.target.value)}
              required
            />
          </div>

          {/* Live Preview di Modal */}
          <div className="rounded-xl border border-emerald-200 bg-[#ECE5DD] p-3">
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
              Preview Hasil Chat:
            </p>
            <div className="rounded-xl bg-[#DCF8C6] px-3.5 py-2.5 text-xs leading-relaxed text-slate-800 shadow-sm">
              {modalPreview || '...'}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit">
              <Save className="h-4 w-4" />
              Simpan Template
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
