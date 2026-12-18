import type { RecurrenceType, ReminderEntity, ReminderEntityType } from '@mylife/shared';
import { Archive, Bell, BellRing, Check, Clock, Plus, Trash2, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import {
  isSoundEnabled,
  playNotificationSound,
  requestMobileNotificationPermission,
  setSoundEnabled,
  showMobileNotification,
} from '@/lib/notifications';
import { formatDateTime, toLocalDateTimeInput } from '@/lib/utils';

export function RemindersPage() {
  const reminders = useEntityList('reminders');
  const { save, remove, setArchived } = useEntityActions();

  const [permStatus, setPermStatus] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported',
  );
  const [soundOn, setSoundOn] = useState<boolean>(() => isSoundEnabled());
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ReminderEntity | null>(null);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [remindAt, setRemindAt] = useState('');
  const [repeat, setRepeat] = useState<RecurrenceType>('none');
  const [entityType, setEntityType] = useState<ReminderEntityType>('general');

  const requestNotificationPermission = async () => {
    const res = await requestMobileNotificationPermission();
    setPermStatus(res);
    if (res === 'granted') {
      await playNotificationSound();
      setNotifFeedback('Notifikasi HP & suara aktif!');
    } else if (res === 'denied') {
      setNotifFeedback('Izin notifikasi diblokir browser. Aktifkan lewat Pengaturan Situs di browser HP.');
    }
  };

  const toggleSound = async () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) {
      await playNotificationSound();
    }
  };

  const testNotification = async () => {
    setNotifFeedback(null);
    if (permStatus !== 'granted' && permStatus !== 'unsupported') {
      const res = await requestMobileNotificationPermission();
      setPermStatus(res);
    }
    const result = await showMobileNotification({
      title: 'MyLife: Tes Pengingat',
      body: 'Notifikasi HP dan suara peringatan berfungsi dengan baik!',
      tag: 'mylife-test-notif',
      url: '/reminders',
      playSound: soundOn,
    });
    if (result.shown) {
      const via =
        result.method === 'native'
          ? 'Notifikasi Native Android'
          : result.method === 'sw'
            ? 'Service Worker PWA'
            : 'Browser';
      setNotifFeedback(`Notifikasi terkirim (${via})`);
    } else {
      setNotifFeedback('Suara & getar dijalankan. Untuk pop-up sistem HP, izinkan notifikasi dan install PWA ke Layar Utama.');
    }
  };

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setMessage('');
    const soon = new Date(Date.now() + 30 * 60 * 1000);
    setRemindAt(toLocalDateTimeInput(soon.toISOString()));
    setRepeat('none');
    setEntityType('general');
    setModalOpen(true);
  };

  const openEdit = (r: ReminderEntity) => {
    setEditing(r);
    setTitle(r.title);
    setMessage(r.message);
    setRemindAt(toLocalDateTimeInput(r.remindAt));
    setRepeat(r.repeat);
    setEntityType(r.entityType);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !remindAt) return;
    await save('reminders', {
      ...(editing ?? {}),
      title: title.trim(),
      message: message.trim(),
      remindAt: new Date(remindAt).toISOString(),
      repeat,
      entityType,
      entityId: editing?.entityId ?? null,
      status: editing?.status === 'completed' ? 'pending' : editing?.status ?? 'pending',
      snoozedUntil: null,
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
  };

  const snooze = async (rem: ReminderEntity, minutes: number) => {
    const snoozedUntil = new Date(Date.now() + minutes * 60 * 1000).toISOString();
    await save('reminders', { ...rem, status: 'snoozed', snoozedUntil });
  };

  const complete = async (rem: ReminderEntity) => {
    await save('reminders', { ...rem, status: 'completed' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Pengingat</h1>
          <p className="text-sm text-muted-foreground">Jadwalkan pengingat dengan notifikasi HP, suara alarm, dan fitur tunda.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => void toggleSound()}>
            {soundOn ? <Volume2 className="h-4 w-4 text-emerald-500" /> : <VolumeX className="h-4 w-4" />}
            {soundOn ? 'Suara Aktif' : 'Suara Mati'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => void testNotification()}>
            <BellRing className="h-4 w-4" /> Tes Notifikasi & Suara
          </Button>
          {permStatus !== 'granted' && permStatus !== 'unsupported' && (
            <Button variant="outline" size="sm" onClick={() => void requestNotificationPermission()}>
              <BellRing className="h-4 w-4 text-amber-500" /> Aktifkan Notifikasi HP
            </Button>
          )}
          <Button size="sm" onClick={openNew}>
            <Plus className="h-4 w-4" /> Pengingat Baru
          </Button>
        </div>
      </div>

      {notifFeedback && (
        <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-2.5 text-xs">
          {notifFeedback}
        </div>
      )}

      {reminders.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Belum ada pengingat yang dijadwalkan.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {reminders.map((rem) => {
            const statusLabel =
              rem.status === 'triggered'
                ? 'Berbunyi'
                : rem.status === 'completed'
                  ? 'Selesai'
                  : rem.status === 'snoozed'
                    ? 'Ditunda'
                    : 'Menunggu';
            const repeatLabel =
              rem.repeat === 'daily'
                ? 'Harian'
                : rem.repeat === 'weekly'
                  ? 'Mingguan'
                  : rem.repeat === 'monthly'
                    ? 'Bulanan'
                    : rem.repeat;
            return (
            <Card key={rem.id}>
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 cursor-pointer min-w-0 flex-1" onClick={() => openEdit(rem)}>
                  <Bell className="h-5 w-5 text-amber-500 mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className={`font-semibold text-sm swipe-x ${rem.status === 'completed' ? 'line-through text-muted-foreground' : ''}`}>
                      {rem.title}
                    </p>
                    {rem.message && <p className="text-xs text-muted-foreground mt-0.5 break-words">{rem.message}</p>}
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs">
                      <span className="text-muted-foreground">{formatDateTime(rem.snoozedUntil || rem.remindAt)}</span>
                      <Badge
                        variant={
                          rem.status === 'triggered'
                            ? 'destructive'
                            : rem.status === 'completed'
                              ? 'success'
                              : 'secondary'
                        }
                      >
                        {statusLabel}
                      </Badge>
                      {rem.repeat !== 'none' && <Badge variant="outline">{repeatLabel}</Badge>}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {rem.status !== 'completed' && (
                    <>
                      <Button size="sm" variant="outline" onClick={() => void snooze(rem, 15)}>
                        <Clock className="h-3.5 w-3.5" /> +15m
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => void snooze(rem, 60)}>
                        +1j
                      </Button>
                      <Button size="sm" variant="default" onClick={() => void complete(rem)}>
                        <Check className="h-3.5 w-3.5" /> Selesai
                      </Button>
                    </>
                  )}
                  <Button size="icon" variant="ghost" title="Arsipkan" onClick={() => void setArchived('reminders', rem, true)}>
                    <Archive className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" title="Hapus" onClick={() => void remove('reminders', rem.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Pengingat' : 'Pengingat Baru'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="rem-title">Judul</Label>
            <Input id="rem-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rem-msg">Pesan</Label>
            <Textarea id="rem-msg" value={message} onChange={(e) => setMessage(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="rem-at">Ingatkan Pada</Label>
              <Input
                id="rem-at"
                type="datetime-local"
                required
                value={remindAt}
                onChange={(e) => setRemindAt(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="rem-rep">Ulangi</Label>
              <Select id="rem-rep" value={repeat} onChange={(e) => setRepeat(e.target.value as RecurrenceType)}>
                <option value="none">Sekali</option>
                <option value="daily">Harian</option>
                <option value="weekly">Mingguan</option>
                <option value="monthly">Bulanan</option>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rem-type">Kategori</Label>
            <Select
              id="rem-type"
              value={entityType}
              onChange={(e) => setEntityType(e.target.value as ReminderEntityType)}
            >
              <option value="general">Umum</option>
              <option value="task">Tugas</option>
              <option value="event">Jadwal Kalender</option>
              <option value="followup">Tindak Lanjut</option>
              <option value="finance">Tagihan Keuangan</option>
            </Select>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">{editing ? 'Perbarui' : 'Buat Pengingat'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
