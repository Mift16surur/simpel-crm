'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Shield,
  Users,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
  Lock,
  Headphones,
  RefreshCw,
  ArrowLeft,
} from 'lucide-react';
import { User, UserRole } from '@/types/crm';
import { apiClient, getStoredUser } from '@/services/apiClient';
import { formatDateID, getInitials } from '@/utils/formatters';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input, Select } from '@/components/ui/Input';

const AVATAR_COLORS = [
  '#2563EB',
  '#059669',
  '#7C3AED',
  '#D97706',
  '#DC2626',
  '#0891B2',
];

const RBAC_MATRIX = [
  {
    feature: 'Dashboard & Antrean Follow Up',
    admin: 'Semua data seluruh tim',
    cs: 'Hanya prospek miliknya / unassigned',
  },
  {
    feature: 'Master Pelanggan (Profil Permanen)',
    admin: 'Lihat, Tambah, Edit, & Hapus',
    cs: 'Lihat, Tambah, & Edit (tanpa Hapus)',
  },
  {
    feature: 'Workspace Leads (Kanban & Smart Table)',
    admin: 'Kelola & Hapus semua prospek, ganti PIC',
    cs: 'Kelola prospek miliknya (tanpa Hapus & ganti PIC)',
  },
  {
    feature: 'Laporan Harian (Excel, CSV, PDF, WA)',
    admin: 'Rekap seluruh tim & performa semua CS',
    cs: 'Rekap & performa miliknya sendiri',
  },
  {
    feature: 'Pengaturan, Manajemen Pengguna & RBAC',
    admin: 'Akses Penuh (Tambah, Edit, Role, Nonaktifkan)',
    cs: 'Tidak diizinkan (Khusus Administrator)',
  },
  {
    feature: 'Master Template Chat WA',
    admin: 'Atur nama brand & template global',
    cs: 'Otomatis memakai template aktif',
  },
  {
    feature: 'Edit Profil & Ubah Password Sendiri',
    admin: 'Diizinkan',
    cs: 'Diizinkan',
  },
];

type SettingsTab = 'users' | 'rbac';

export default function AdminSettingsPage() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [activeTab, setActiveTab] = useState<SettingsTab>('users');

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal Tambah / Edit User
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('PIC_CS');
  const [phone, setPhone] = useState('');
  const [avatarColor, setAvatarColor] = useState('#059669');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.getUsers(true);
      setUsers(res.data);
    } catch (err) {
      console.error('Gagal memuat pengguna:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const u = getStoredUser();
    setCurrentUser(u);
    setAuthChecked(true);
    if (u?.role === 'ADMIN') {
      loadUsers();
    } else {
      setLoading(false);
    }
  }, [loadUsers]);

  const openCreateModal = () => {
    setEditingUser(null);
    setName('');
    setEmail('');
    setPassword('');
    setRole('PIC_CS');
    setPhone('');
    setAvatarColor('#059669');
    setIsActive(true);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (u: User) => {
    setEditingUser(u);
    setName(u.name);
    setEmail(u.email);
    setPassword('');
    setRole(u.role);
    setPhone(u.phone || '');
    setAvatarColor(u.avatarColor || '#2563EB');
    setIsActive(u.isActive !== false);
    setFormError('');
    setModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!name.trim() || !email.trim()) {
      setFormError('Nama dan email wajib diisi.');
      return;
    }
    if (!editingUser && password.length < 6) {
      setFormError('Kata sandi pengguna baru minimal 6 karakter.');
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        await apiClient.updateUser(editingUser.id, {
          name: name.trim(),
          email: email.trim(),
          role,
          phone: phone.trim() || null,
          avatarColor,
          isActive,
          ...(password.trim() ? { password: password.trim() } : {}),
        });
      } else {
        await apiClient.createUser({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
          phone: phone.trim() || null,
          avatarColor,
        });
      }
      setModalOpen(false);
      await loadUsers();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal menyimpan pengguna.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u: User) => {
    try {
      await apiClient.updateUser(u.id, { isActive: !(u.isActive !== false) });
      await loadUsers();
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : 'Gagal mengubah status akun.'
      );
    }
  };

  const handleDeleteUser = async (u: User) => {
    const ok = window.confirm(
      `Yakin ingin menghapus akun "${u.name}" (${u.email})?`
    );
    if (!ok) return;
    try {
      await apiClient.deleteUser(u.id);
      await loadUsers();
    } catch (err) {
      window.alert(
        err instanceof Error ? err.message : 'Gagal menghapus pengguna.'
      );
    }
  };

  if (!authChecked) return null;

  // Proteksi RBAC di sisi Frontend (selain proteksi API di Backend)
  if (currentUser?.role !== 'ADMIN') {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <Lock className="h-7 w-7" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900">
          Akses Khusus Administrator
        </h2>
        <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
          Menu Pengaturan, Manajemen Pengguna, dan RBAC hanya dapat diakses oleh
          akun dengan peran <strong>Administrator</strong>.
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

  const activeCount = users.filter((u) => u.isActive !== false).length;
  const adminCount = users.filter((u) => u.role === 'ADMIN').length;
  const csCount = users.filter((u) => u.role === 'PIC_CS').length;

  return (
    <div className="w-full space-y-6 font-sans">
      {/* Ringkasan Akun & Peran */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Total Akun Terdaftar</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">
            {users.length}
          </p>
          <p className="mt-1 text-xs text-slate-400">{activeCount} akun aktif</p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">Administrator (ADMIN)</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#2563EB] tabular-nums">
            {adminCount}
          </p>
          <p className="mt-1 text-xs text-slate-400">Akses penuh &amp; kelola RBAC</p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <p className="text-xs font-semibold text-slate-500">PIC Customer Service</p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#059669] tabular-nums">
            {csCount}
          </p>
          <p className="mt-1 text-xs text-slate-400">Fokus prospek &amp; follow up</p>
        </div>
      </div>

      {/* Kontainer Tab: Manajemen Pengguna & Matriks RBAC */}
      <div className="overflow-hidden rounded-2xl border border-[#D4E0F0] bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE8FF] bg-[#F1F6FE] px-6 py-4">
          <div className="inline-flex gap-1.5 rounded-xl border border-[#DCE8FF] bg-white/90 p-1 shadow-sm">
            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                activeTab === 'users'
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-blue-50 hover:text-[#2563EB]'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Manajemen Pengguna ({users.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('rbac')}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                activeTab === 'rbac'
                  ? 'bg-[#2563EB] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-blue-50 hover:text-[#2563EB]'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              Matriks Hak Akses (RBAC)
            </button>
          </div>

          {activeTab === 'users' && (
            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={loadUsers}
                loading={loading}
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                Tambah Pengguna
              </Button>
            </div>
          )}
        </div>

        {activeTab === 'users' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50 text-[11px] font-bold tracking-tight text-slate-500">
                  <th className="px-6 py-3.5">Pengguna</th>
                  <th className="px-4 py-3.5">Peran (RBAC)</th>
                  <th className="px-4 py-3.5">No. WhatsApp</th>
                  <th className="px-4 py-3.5 text-center">Prospek Ditangani</th>
                  <th className="px-4 py-3.5">Status Akun</th>
                  <th className="px-4 py-3.5">Terdaftar</th>
                  <th className="px-6 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const isSelf = u.id === currentUser?.id;
                  const active = u.isActive !== false;
                  return (
                    <tr key={u.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span
                            style={{
                              backgroundColor: u.avatarColor || '#2563EB',
                            }}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold text-white shadow-sm"
                          >
                            {getInitials(u.name)}
                          </span>
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {u.name}{' '}
                              {isSelf && (
                                <span className="ml-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#2563EB]">
                                  Anda
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4">
                        {u.role === 'ADMIN' ? (
                          <Badge className="border-blue-300 bg-blue-100 text-blue-800 font-semibold">
                            <Shield className="h-3 w-3" />
                            Administrator
                          </Badge>
                        ) : (
                          <Badge className="border-emerald-300 bg-emerald-100 text-emerald-800 font-semibold">
                            <Headphones className="h-3 w-3" />
                            PIC CS
                          </Badge>
                        )}
                      </td>

                      <td className="px-4 py-4 font-medium text-slate-600 tabular-nums">
                        {u.phone ? `+${u.phone}` : '-'}
                      </td>

                      <td className="px-4 py-4 text-center text-sm font-bold text-slate-800 tabular-nums">
                        {u._count?.leads ?? 0}
                      </td>

                      <td className="px-4 py-4">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => handleToggleActive(u)}
                          title={
                            isSelf
                              ? 'Akun sendiri selalu aktif'
                              : 'Klik untuk ubah status aktif/nonaktif'
                          }
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${
                            active
                              ? 'border-emerald-300 bg-emerald-50 text-[#059669] hover:bg-emerald-100'
                              : 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                          }`}
                        >
                          {active ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              Aktif
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3 w-3" />
                              Nonaktif
                            </>
                          )}
                        </button>
                      </td>

                      <td className="px-4 py-4 text-slate-500 whitespace-nowrap">
                        {formatDateID(u.createdAt)}
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(u)}
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:border-[#2563EB] hover:bg-blue-50 hover:text-[#2563EB]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u)}
                              title="Hapus pengguna"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="overflow-x-auto p-6">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-600">
                  <th className="px-4 py-3">Modul / Fitur SIMPEL</th>
                  <th className="px-4 py-3 text-[#2563EB]">Administrator (ADMIN)</th>
                  <th className="px-4 py-3 text-[#059669]">PIC Customer Service (PIC_CS)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {RBAC_MATRIX.map((row) => (
                  <tr key={row.feature} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      {row.feature}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-700">
                      {row.admin}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{row.cs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Pengguna (Khusus Admin) */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingUser ? `Edit Pengguna — ${editingUser.name}` : 'Tambah Pengguna Baru'}
        subtitle="Tentukan identitas akun dan peran RBAC (Administrator atau PIC CS)"
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSaveUser} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Nama Lengkap *"
              placeholder="Contoh: Nurul Karimah"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Email Login *"
              type="email"
              placeholder="nama@simpel.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label={
                editingUser
                  ? 'Reset Kata Sandi (Opsional)'
                  : 'Kata Sandi Awal *'
              }
              type="password"
              placeholder={
                editingUser
                  ? 'Kosongkan jika tidak diubah'
                  : 'Minimal 6 karakter'
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required={!editingUser}
            />
            <Select
              label="Peran (RBAC) *"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              disabled={editingUser?.id === currentUser?.id}
            >
              <option value="PIC_CS">PIC Customer Service (PIC_CS)</option>
              <option value="ADMIN">Administrator (ADMIN)</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="No. WhatsApp"
              placeholder="Contoh: 081234567890"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-700">
                Warna Avatar
              </p>
              <div className="flex items-center gap-2 pt-1">
                {AVATAR_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setAvatarColor(color)}
                    style={{ backgroundColor: color }}
                    className={`h-7 w-7 rounded-full transition-transform ${
                      avatarColor === color
                        ? 'scale-110 ring-2 ring-slate-900 ring-offset-2'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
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
            <Button type="submit" loading={saving}>
              {editingUser ? 'Simpan Perubahan' : 'Buat Akun Pengguna'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
