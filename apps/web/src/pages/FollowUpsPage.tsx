import type { FollowUpChannel, FollowUpEntity, FollowUpStatus } from '@mylife/shared';
import { Activity, Archive, Check, Plus, Send, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { formatDateTime, toLocalDateTimeInput } from '@/lib/utils';

export function FollowUpsPage() {
  const followUps = useEntityList('followUps');
  const projects = useEntityList('projects');
  const { save, remove, setArchived } = useEntityActions();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FollowUpEntity | null>(null);
  const [title, setTitle] = useState('');
  const [contactName, setContactName] = useState('');
  const [channel, setChannel] = useState<FollowUpChannel>('email');
  const [dueAt, setDueAt] = useState(() => toLocalDateTimeInput(new Date(Date.now() + 86400000).toISOString()));
  const [status, setStatus] = useState<FollowUpStatus>('pending');
  const [projectId, setProjectId] = useState('');
  const [notes, setNotes] = useState('');

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setContactName('');
    setChannel('email');
    setDueAt(toLocalDateTimeInput(new Date(Date.now() + 86400000).toISOString()));
    setStatus('pending');
    setProjectId('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (f: FollowUpEntity) => {
    setEditing(f);
    setTitle(f.title);
    setContactName(f.contactName);
    setChannel(f.channel);
    setDueAt(toLocalDateTimeInput(f.dueAt));
    setStatus(f.status);
    setProjectId(f.projectId || '');
    setNotes(f.notes);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !contactName.trim()) return;
    await save('followUps', {
      ...(editing ?? {}),
      title: title.trim(),
      contactName: contactName.trim(),
      channel,
      dueAt: new Date(dueAt).toISOString(),
      status,
      projectId: projectId || null,
      waitingItemId: editing?.waitingItemId ?? null,
      notes: notes.trim(),
      lastFollowedUpAt: editing?.lastFollowedUpAt ?? null,
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tindak Lanjut</h1>
          <p className="text-sm text-muted-foreground">Kelola pengingat kontak melalui email, WhatsApp, telepon, dan rapat.</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> Tindak Lanjut Baru
        </Button>
      </div>

      {followUps.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Belum ada jadwal tindak lanjut.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {followUps.map((f) => {
            const statusLabel =
              f.status === 'completed'
                ? 'Selesai'
                : f.status === 'sent'
                  ? 'Terkirim'
                  : f.status === 'snoozed'
                    ? 'Ditunda'
                    : 'Menunggu';
            const channelLabel =
              f.channel === 'call'
                ? 'Telepon'
                : f.channel === 'meeting'
                  ? 'Rapat'
                  : f.channel === 'other'
                    ? 'Lainnya'
                    : f.channel.toUpperCase();
            return (
            <Card key={f.id}>
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 cursor-pointer min-w-0 flex-1" onClick={() => openEdit(f)}>
                  <Activity className="h-5 w-5 text-sky-500 mt-0.5 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm swipe-x">{f.title}</p>
                    <p className="text-xs text-muted-foreground break-words">
                      Kontak: <strong>{f.contactName}</strong> via <span>{channelLabel}</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs">
                      <Badge
                        variant={
                          f.status === 'completed'
                            ? 'success'
                            : f.status === 'sent'
                              ? 'default'
                              : 'warning'
                        }
                      >
                        {statusLabel}
                      </Badge>
                      <span className="text-muted-foreground">Jatuh tempo {formatDateTime(f.dueAt)}</span>
                      {f.lastFollowedUpAt && (
                        <span className="text-muted-foreground">Terakhir dikirim {formatDateTime(f.lastFollowedUpAt)}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {f.status !== 'completed' && (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          void save('followUps', {
                            ...f,
                            status: 'sent',
                            lastFollowedUpAt: new Date().toISOString(),
                          })
                        }
                      >
                        <Send className="h-3.5 w-3.5" /> Catat Terkirim
                      </Button>
                      <Button
                        size="sm"
                        onClick={() =>
                          void save('followUps', {
                            ...f,
                            status: 'completed',
                            lastFollowedUpAt: f.lastFollowedUpAt ?? new Date().toISOString(),
                          })
                        }
                      >
                        <Check className="h-3.5 w-3.5" /> Selesai
                      </Button>
                    </>
                  )}
                  <Button size="icon" variant="ghost" title="Arsipkan" onClick={() => void setArchived('followUps', f, true)}>
                    <Archive className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" title="Hapus" onClick={() => void remove('followUps', f.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Tindak Lanjut' : 'Tindak Lanjut Baru'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Subjek / Tindakan</Label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Nama Kontak</Label>
              <Input required value={contactName} onChange={(e) => setContactName(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Saluran</Label>
              <Select value={channel} onChange={(e) => setChannel(e.target.value as FollowUpChannel)}>
                <option value="email">Email</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="call">Telepon</option>
                <option value="meeting">Rapat</option>
                <option value="other">Lainnya</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Jatuh Tempo</Label>
              <Input type="datetime-local" required value={dueAt} onChange={(e) => setDueAt(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as FollowUpStatus)}>
                <option value="pending">Menunggu</option>
                <option value="sent">Terkirim</option>
                <option value="completed">Selesai</option>
                <option value="snoozed">Ditunda</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Proyek</Label>
              <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                <option value="">Tidak ada</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Catatan</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit">{editing ? 'Perbarui' : 'Buat Tindak Lanjut'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
