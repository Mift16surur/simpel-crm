'use client';

import React, { useEffect, useState } from 'react';
import {
  MessageCircle,
  Trash2,
  Save,
  Clock,
  Send,
  CalendarClock,
  User as UserIcon,
} from 'lucide-react';
import {
  FOLLOW_UP_CHANNEL_LABELS,
  FollowUpChannel,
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
import {
  buildWhatsAppUrl,
  formatDateTimeID,
  getFollowUpDueInfo,
  getInitials,
  toDateInputValue,
} from '@/utils/formatters';
import { Drawer } from '@/components/ui/Drawer';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input, Select, Textarea } from '@/components/ui/Input';

interface LeadDetailDrawerProps {
  leadId: string | null;
  users: User[];
  currentUser: User | null;
  onClose: () => void;
  onUpdated: (lead: Lead) => void;
  onDeleted: (leadId: string) => void;
}

export function LeadDetailDrawer({
  leadId,
  users,
  currentUser,
  onClose,
  onUpdated,
  onDeleted,
}: LeadDetailDrawerProps) {
  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'timeline' | 'edit'>('timeline');

  // Form edit
  const [formState, setFormState] = useState({
    name: '',
    phone: '',
    company: '',
    city: '',
    source: 'WHATSAPP' as LeadSource,
    productInterest: '',
    status: 'NEW_LEAD' as LeadStatus,
    priority: 'MEDIUM' as LeadPriority,
    estimatedValue: '0',
    nextFollowUpDate: '',
    picId: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Form follow up baru
  const [logChannel, setLogChannel] = useState<FollowUpChannel>('WHATSAPP');
  const [logNote, setLogNote] = useState('');
  const [logNextDate, setLogNextDate] = useState('');
  const [logStatus, setLogStatus] = useState<LeadStatus | ''>('');
  const [addingLog, setAddingLog] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!leadId) {
      setLead(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setFeedback('');

    apiClient
      .getLeadById(leadId)
      .then((res) => {
        if (cancelled) return;
        const item = res.data;
        setLead(item);
        setFormState({
          name: item.name,
          phone: item.phone,
          company: item.company || '',
          city: item.city || '',
          source: item.source,
          productInterest: item.productInterest || '',
          status: item.status,
          priority: item.priority,
          estimatedValue: String(item.estimatedValue || 0),
          nextFollowUpDate: toDateInputValue(item.nextFollowUpDate),
          picId: item.picId || '',
          notes: item.notes || '',
        });
        setLogNextDate(toDateInputValue(item.nextFollowUpDate));
        setLogStatus(item.status);
      })
      .catch((err) => {
        if (!cancelled) {
          setFeedback(
            err instanceof Error ? err.message : 'Gagal memuat detail pelanggan.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [leadId]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead) return;
    setSaving(true);
    setFeedback('');

    try {
      const res = await apiClient.updateLead(lead.id, {
        name: formState.name.trim(),
        phone: formState.phone.trim(),
        company: formState.company.trim() || null,
        city: formState.city.trim() || null,
        source: formState.source,
        productInterest: formState.productInterest.trim() || null,
        status: formState.status,
        priority: formState.priority,
        estimatedValue: Number(formState.estimatedValue) || 0,
        nextFollowUpDate: formState.nextFollowUpDate
          ? new Date(`${formState.nextFollowUpDate}T10:00:00`).toISOString()
          : null,
        picId: formState.picId || null,
        notes: formState.notes.trim() || null,
      });

      const refreshed = await apiClient.getLeadById(lead.id);
      setLead(refreshed.data);
      onUpdated(res.data);
      setFeedback('Perubahan data pelanggan berhasil disimpan.');
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Gagal menyimpan perubahan.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lead || !logNote.trim()) return;

    setAddingLog(true);
    setFeedback('');
    try {
      const res = await apiClient.addFollowUpLog(lead.id, {
        channel: logChannel,
        note: logNote.trim(),
        nextFollowUpDate: logNextDate
          ? new Date(`${logNextDate}T10:00:00`).toISOString()
          : null,
        status: logStatus || undefined,
      });

      const refreshed = await apiClient.getLeadById(lead.id);
      setLead(refreshed.data);
      setFormState((prev) => ({
        ...prev,
        status: refreshed.data.status,
        nextFollowUpDate: toDateInputValue(refreshed.data.nextFollowUpDate),
        notes: refreshed.data.notes || '',
      }));
      onUpdated(res.lead);
      setLogNote('');
      setFeedback('Catatan follow up berhasil ditambahkan ke timeline.');
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Gagal menambahkan catatan.'
      );
    } finally {
      setAddingLog(false);
    }
  };

  const handleDelete = async () => {
    if (!lead) return;
    const confirmed = window.confirm(
      `Yakin ingin menghapus data pelanggan "${lead.name}" (${lead.customerCode})?`
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await apiClient.deleteLead(lead.id);
      onDeleted(lead.id);
      onClose();
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Gagal menghapus data pelanggan.'
      );
    } finally {
      setDeleting(false);
    }
  };

  const due = lead
    ? getFollowUpDueInfo(lead.nextFollowUpDate, lead.status)
    : null;

  return (
    <Drawer
      open={Boolean(leadId)}
      onClose={onClose}
      title={lead ? lead.name : 'Detail Pelanggan'}
      subtitle={
        lead
          ? `${lead.customerCode} • ${lead.company || 'Perorangan'}`
          : 'Memuat informasi pelanggan...'
      }
      headerExtra={
        lead && (
          <a
            href={buildWhatsAppUrl(lead.phone, lead.name, lead.productInterest)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#047857]"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            Chat WA
          </a>
        )
      }
    >
      {loading || !lead ? (
        <div className="flex items-center justify-center py-16 text-sm text-slate-400">
          Memuat detail pelanggan...
        </div>
      ) : (
        <div className="space-y-5">
          {/* Ringkasan Cepat */}
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
            <Badge className={LEAD_STATUS_META[lead.status].badgeClass}>
              {LEAD_STATUS_META[lead.status].label}
            </Badge>
            <Badge className={LEAD_SOURCE_META[lead.source].badgeClass}>
              {LEAD_SOURCE_META[lead.source].label}
            </Badge>
            {due && due.state !== 'NONE' && (
              <Badge className={due.badgeClass}>
                <CalendarClock className="h-3 w-3" />
                {due.label}
              </Badge>
            )}
            <span className="ml-auto font-mono text-xs text-slate-500">
              +{lead.phone}
            </span>
          </div>

          {feedback && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs font-medium text-blue-700">
              {feedback}
            </div>
          )}

          {/* Switcher Tab */}
          <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('timeline')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                activeTab === 'timeline'
                  ? 'bg-white text-[#2563EB] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Timeline Follow Up ({lead.followUpLogs?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('edit')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-colors ${
                activeTab === 'edit'
                  ? 'bg-white text-[#2563EB] shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Edit Informasi Lead
            </button>
          </div>

          {activeTab === 'timeline' ? (
            <div className="space-y-5">
              {/* Form Catatan Follow Up Baru */}
              <form
                onSubmit={handleAddLog}
                className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Catat Hasil Follow Up
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Otomatis update jadwal & status
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Select
                    label="Kanal"
                    value={logChannel}
                    onChange={(e) =>
                      setLogChannel(e.target.value as FollowUpChannel)
                    }
                  >
                    <option value="WHATSAPP">WhatsApp</option>
                    <option value="PHONE">Telepon</option>
                    <option value="MEETING">Meeting / Demo</option>
                    <option value="EMAIL">Email</option>
                    <option value="NOTE">Catatan Internal</option>
                  </Select>

                  <Select
                    label="Update Status"
                    value={logStatus}
                    onChange={(e) =>
                      setLogStatus(e.target.value as LeadStatus)
                    }
                  >
                    {LEAD_STATUS_LIST.map((st) => (
                      <option key={st} value={st}>
                        {LEAD_STATUS_META[st].label}
                      </option>
                    ))}
                  </Select>

                  <Input
                    label="Follow Up Berikutnya"
                    type="date"
                    value={logNextDate}
                    onChange={(e) => setLogNextDate(e.target.value)}
                  />
                </div>

                {/* Preset Jadwal Cepat untuk Tunda Follow Up */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-400">
                    Jadwalkan cepat:
                  </span>
                  {[
                    { label: 'Besok', days: 1 },
                    { label: '+3 Hari', days: 3 },
                    { label: 'Minggu Depan', days: 7 },
                    { label: '+2 Minggu', days: 14 },
                  ].map((preset) => (
                    <button
                      key={preset.days}
                      type="button"
                      onClick={() => {
                        const d = new Date();
                        d.setDate(d.getDate() + preset.days);
                        setLogNextDate(toDateInputValue(d.toISOString()));
                      }}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-[#2563EB] hover:bg-blue-50 hover:text-[#2563EB]"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <Textarea
                  rows={3}
                  placeholder="Contoh: Sudah kirim penawaran terbaru via WA, klien minta waktu diskusi sampai besok siang..."
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  required
                />

                <div className="flex justify-end">
                  <Button type="submit" size="sm" loading={addingLog}>
                    <Send className="h-3.5 w-3.5" />
                    Simpan Follow Up
                  </Button>
                </div>
              </form>

              {/* Daftar Timeline */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Riwayat Aktivitas
                </h3>
                {!lead.followUpLogs || lead.followUpLogs.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
                    Belum ada riwayat follow up.
                  </p>
                ) : (
                  <ol className="relative space-y-4 border-l-2 border-slate-200 pl-5">
                    {lead.followUpLogs.map((log) => (
                      <li key={log.id} className="relative">
                        <span
                          style={{
                            backgroundColor:
                              log.user.avatarColor || '#2563EB',
                          }}
                          className="absolute -left-[29px] top-1 flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-white"
                        />
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                style={{
                                  backgroundColor:
                                    log.user.avatarColor || '#2563EB',
                                }}
                                className="inline-flex h-5 w-5 items-center justify-center rounded-full text-[9px] font-bold text-white"
                              >
                                {getInitials(log.user.name)}
                              </span>
                              <span className="text-xs font-semibold text-slate-800">
                                {log.user.name}
                              </span>
                              <Badge className="border-slate-200 bg-white px-2 py-0 text-[10px] text-slate-600">
                                {FOLLOW_UP_CHANNEL_LABELS[log.channel] ||
                                  log.channel}
                              </Badge>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                              <Clock className="h-3 w-3" />
                              {formatDateTimeID(log.createdAt)}
                            </span>
                          </div>
                          <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-slate-700">
                            {log.note}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Input
                  label="Nama Pelanggan"
                  value={formState.name}
                  onChange={(e) =>
                    setFormState({ ...formState, name: e.target.value })
                  }
                  required
                />
                <Input
                  label="No. WhatsApp"
                  value={formState.phone}
                  onChange={(e) =>
                    setFormState({ ...formState, phone: e.target.value })
                  }
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Input
                  label="Perusahaan / Usaha"
                  value={formState.company}
                  onChange={(e) =>
                    setFormState({ ...formState, company: e.target.value })
                  }
                />
                <Input
                  label="Kota / Domisili"
                  value={formState.city}
                  onChange={(e) =>
                    setFormState({ ...formState, city: e.target.value })
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Input
                  label="Produk / Layanan Diminati"
                  value={formState.productInterest}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      productInterest: e.target.value,
                    })
                  }
                />
                <Input
                  label="Estimasi Nilai (Rp)"
                  type="number"
                  min={0}
                  value={formState.estimatedValue}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      estimatedValue: e.target.value,
                    })
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                <Select
                  label="Sumber Lead"
                  value={formState.source}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      source: e.target.value as LeadSource,
                    })
                  }
                >
                  {(Object.keys(LEAD_SOURCE_META) as LeadSource[]).map((key) => (
                    <option key={key} value={key}>
                      {LEAD_SOURCE_META[key].label}
                    </option>
                  ))}
                </Select>

                <Select
                  label="Status Pipeline"
                  value={formState.status}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      status: e.target.value as LeadStatus,
                    })
                  }
                >
                  {LEAD_STATUS_LIST.map((st) => (
                    <option key={st} value={st}>
                      {LEAD_STATUS_META[st].label}
                    </option>
                  ))}
                </Select>

                <Select
                  label="Prioritas"
                  value={formState.priority}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      priority: e.target.value as LeadPriority,
                    })
                  }
                >
                  <option value="HIGH">Tinggi</option>
                  <option value="MEDIUM">Sedang</option>
                  <option value="LOW">Rendah</option>
                </Select>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <Input
                  label="Jadwal Follow Up"
                  type="date"
                  value={formState.nextFollowUpDate}
                  onChange={(e) =>
                    setFormState({
                      ...formState,
                      nextFollowUpDate: e.target.value,
                    })
                  }
                />

                <Select
                  label="PIC CS"
                  value={formState.picId}
                  onChange={(e) =>
                    setFormState({ ...formState, picId: e.target.value })
                  }
                  disabled={currentUser?.role !== 'ADMIN'}
                >
                  <option value="">-- Belum ditentukan --</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </Select>
              </div>

              <Textarea
                label="Catatan Terakhir"
                rows={3}
                value={formState.notes}
                onChange={(e) =>
                  setFormState({ ...formState, notes: e.target.value })
                }
              />

              <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                {currentUser?.role === 'ADMIN' ? (
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    loading={deleting}
                    onClick={handleDelete}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus Lead
                  </Button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <UserIcon className="h-3.5 w-3.5" />
                    Hanya Admin yang dapat menghapus lead
                  </span>
                )}

                <Button type="submit" loading={saving}>
                  <Save className="h-4 w-4" />
                  Simpan Perubahan
                </Button>
              </div>
            </form>
          )}
        </div>
      )}
    </Drawer>
  );
}
