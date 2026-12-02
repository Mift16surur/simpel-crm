'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import {
  apiClient,
  getStoredToken,
  setAuthSession,
} from '@/services/apiClient';

const SIMPEL_ACRONYM = [
  { letter: 'S', text: 'Sistem' },
  { letter: 'I', text: 'Integrasi Kanban & Smart Table' },
  { letter: 'M', text: 'Manajemen' },
  { letter: 'P', text: 'Pelanggan' },
  { letter: 'E', text: 'Efektif Follow Up' },
  { letter: 'L', text: 'Lead & Closing' },
];

const DEMO_ACCOUNTS = [
  {
    label: 'Admin',
    name: 'Admin',
    email: 'admin@simpel.id',
    password: 'password123',
  },
  {
    label: 'Nurul Karimah',
    name: 'Nurul Karimah',
    email: 'nurul@simpel.id',
    password: 'password123',
  },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@simpel.id');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (getStoredToken()) {
      router.replace('/');
    }
  }, [router]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiClient.login(email, password);
      setAuthSession(res.token, res.user);
      router.replace('/');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal login. Periksa kembali email & kata sandi.'
      );
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError('');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F1F5F9] p-4 sm:p-6 lg:p-10">
      {/* Container Utama Terpusat */}
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-2xl shadow-slate-900/10 lg:grid-cols-12">
        {/* PANEL KIRI: Identitas Orisinal SIMPEL CRM (Terpusat) */}
        <div className="relative flex flex-col items-center justify-between overflow-hidden bg-gradient-to-br from-[#0F172A] via-[#1E3A8A] to-[#2563EB] px-8 py-12 text-center text-white lg:col-span-6 lg:px-12">
          {/* Pola Dot-Grid & Ambient Glow Halus */}
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-blue-400/25 blur-3xl" />

          {/* Konten Tengah */}
          <div className="relative z-10 my-auto flex w-full max-w-sm flex-col items-center">
            {/* Badge Pill */}
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-semibold tracking-wide text-blue-100 backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Sistem Manajemen Pelanggan &amp; Lead
            </span>

            {/* Logo & Nama Utama */}
            <div className="about-logo-surface mt-6 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-white p-2 shadow-lg shadow-blue-950/30">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/simpel-icon.png"
                alt="Logo SIMPEL"
                className="h-full w-full object-contain"
              />
            </div>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white">
              SIMPEL
            </h1>

            {/* Daftar Akronim S-I-M-P-E-L ke Bawah */}
            <div className="mt-7 w-full rounded-2xl border border-white/15 bg-white/10 p-5 text-left shadow-xl shadow-slate-950/20 backdrop-blur-md">
              <ul className="space-y-2.5">
                {SIMPEL_ACRONYM.map((item) => (
                  <li key={item.letter} className="flex items-center gap-3">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#1E3A8A] shadow-sm">
                      {item.letter}
                    </span>
                    <span className="text-sm font-semibold text-white">
                      — {item.text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Footer Kiri */}
          <p className="relative z-10 mt-8 text-[11px] text-blue-200/75">
            @2026 simpel-crm • Synergy Dynamics • Integrated Solutions
          </p>
        </div>

        {/* PANEL KANAN: Form Login Modern Terpusat */}
        <div className="flex flex-col items-center justify-center bg-white px-7 py-12 sm:px-12 lg:col-span-6">
          <div className="w-full max-w-sm">
            {/* Header Form Terpusat */}
            <div className="text-center">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                Masuk ke Workspace
              </h2>
              <p className="mt-2 text-xs font-semibold leading-relaxed text-slate-700">
                Kelola Prospek Lebih Cepat, Follow Up Lebih Tepat.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Catat, Pantau, dan Closing Tanpa Terlewat.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleLogin} className="mt-7 space-y-4">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-center text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Alamat Email
                </label>
                <div className="relative flex items-center">
                  <Mail className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
                  <input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nama@simpel.id"
                    autoComplete="email"
                    required
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Kata Sandi
                </label>
                <div className="relative flex items-center">
                  <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan kata sandi"
                    autoComplete="current-password"
                    required
                    className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 transition-all focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-4 focus:ring-blue-500/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 rounded-lg p-1 text-slate-400 transition-colors hover:text-slate-700"
                    aria-label={
                      showPassword
                        ? 'Sembunyikan kata sandi'
                        : 'Tampilkan kata sandi'
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#2563EB] to-[#1D4ED8] text-sm font-semibold text-white shadow-md shadow-blue-600/20 transition-all hover:from-[#1D4ED8] hover:to-[#1E40AF] focus:outline-none focus:ring-4 focus:ring-blue-500/25 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                ) : (
                  <>
                    Masuk Sekarang
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>

            {/* Akses Cepat Akun Demo (Gaya Pill Segment Terpusat) */}
            <div className="mt-7 border-t border-slate-100 pt-5 text-center">
              <p className="text-[11px] font-semibold text-slate-400">
                Isi Cepat Akun Demo
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const active = email === acc.email;
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => quickFill(acc.email, acc.password)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                        active
                          ? 'border-[#2563EB] bg-blue-50 text-[#2563EB] shadow-sm'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {active && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {acc.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2.5 font-mono text-[11px] text-slate-400">
                {email} • pass: password123
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
