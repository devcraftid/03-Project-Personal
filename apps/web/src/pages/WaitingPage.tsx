import type { PriorityLevel, WaitingItemEntity, WaitingStatus } from '@mylife/shared';
import { Archive, ArrowRightCircle, Clock, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/input';
import { Modal } from '@/components/ui/modal';
import { useEntityActions, useEntityList } from '@/hooks/useEntities';
import { formatDate, toLocalDateInput } from '@/lib/utils';

export function WaitingPage() {
  const waitingItems = useEntityList('waitingItems');
  const projects = useEntityList('projects');
  const { save, remove, setArchived } = useEntityActions();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WaitingItemEntity | null>(null);
  const [title, setTitle] = useState('');
  const [waitingFor, setWaitingFor] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [requestedAt, setRequestedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [expectedAt, setExpectedAt] = useState('');
  const [priority, setPriority] = useState<PriorityLevel>('medium');
  const [status, setStatus] = useState<WaitingStatus>('waiting');
  const [projectId, setProjectId] = useState('');
  const [notes, setNotes] = useState('');

  const openNew = () => {
    setEditing(null);
    setTitle('');
    setWaitingFor('');
    setContactInfo('');
    setRequestedAt(new Date().toISOString().slice(0, 10));
    setExpectedAt('');
    setPriority('medium');
    setStatus('waiting');
    setProjectId('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (w: WaitingItemEntity) => {
    setEditing(w);
    setTitle(w.title);
    setWaitingFor(w.waitingFor);
    setContactInfo(w.contactInfo);
    setRequestedAt(toLocalDateInput(w.requestedAt));
    setExpectedAt(toLocalDateInput(w.expectedAt));
    setPriority(w.priority);
    setStatus(w.status);
    setProjectId(w.projectId || '');
    setNotes(w.notes);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !waitingFor.trim()) return;
    await save('waitingItems', {
      ...(editing ?? {}),
      title: title.trim(),
      waitingFor: waitingFor.trim(),
      contactInfo: contactInfo.trim(),
      requestedAt: new Date(`${requestedAt}T09:00:00`).toISOString(),
      expectedAt: expectedAt ? new Date(`${expectedAt}T17:00:00`).toISOString() : null,
      priority,
      status,
      projectId: projectId || null,
      notes: notes.trim(),
      isArchived: editing?.isArchived ?? false,
    });
    setModalOpen(false);
  };

  const createFollowUp = async (w: WaitingItemEntity) => {
    await save('followUps', {
      waitingItemId: w.id,
      projectId: w.projectId,
      title: `Follow up: ${w.title}`,
      contactName: w.waitingFor,
      channel: 'email',
      dueAt: new Date(Date.now() + 86400 * 1000).toISOString(),
      status: 'pending',
      notes: w.contactInfo ? `Contact: ${w.contactInfo}` : '',
      lastFollowedUpAt: null,
      isArchived: false,
    });
    await save('waitingItems', { ...w, status: 'escalated' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Waiting List</h1>
          <p className="text-sm text-muted-foreground">Track deliverables, approvals, and items you are waiting on.</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="h-4 w-4" /> Add Waiting Item
        </Button>
      </div>

      {waitingItems.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            Nothing in your waiting list.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2.5">
          {waitingItems.map((item) => (
            <Card key={item.id}>
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 cursor-pointer" onClick={() => openEdit(item)}>
                  <Clock className="h-5 w-5 text-indigo-500 mt-0.5 shrink-0" />
                  <div>
                    <p className="font-semibold text-sm">{item.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Waiting for <strong>{item.waitingFor}</strong>
                      {item.contactInfo ? ` (${item.contactInfo})` : ''}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs">
                      <Badge
                        variant={
                          item.status === 'received'
                            ? 'success'
                            : item.status === 'escalated'
                              ? 'warning'
                              : 'secondary'
                        }
                      >
                        {item.status}
                      </Badge>
                      <Badge variant="outline">{item.priority}</Badge>
                      <span className="text-muted-foreground">Requested {formatDate(item.requestedAt)}</span>
                      {item.expectedAt && <span className="text-muted-foreground">Expected {formatDate(item.expectedAt)}</span>}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {item.status === 'waiting' && (
                    <>
                      <Button size="sm" variant="outline" onClick={() => void createFollowUp(item)}>
                        <ArrowRightCircle className="h-3.5 w-3.5" /> Follow Up
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => void save('waitingItems', { ...item, status: 'received' })}
                      >
                        Mark Received
                      </Button>
                    </>
                  )}
                  <Button size="icon" variant="ghost" onClick={() => void setArchived('waitingItems', item, true)}>
                    <Archive className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => void remove('waitingItems', item.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Waiting Item' : 'New Waiting Item'}>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Item / Deliverable</Label>
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Waiting For (Person/Vendor)</Label>
              <Input required value={waitingFor} onChange={(e) => setWaitingFor(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Contact Info</Label>
              <Input value={contactInfo} onChange={(e) => setContactInfo(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Requested Date</Label>
              <Input type="date" required value={requestedAt} onChange={(e) => setRequestedAt(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Expected Date</Label>
              <Input type="date" value={expectedAt} onChange={(e) => setExpectedAt(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={priority} onChange={(e) => setPriority(e.target.value as PriorityLevel)}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as WaitingStatus)}>
                <option value="waiting">Waiting</option>
                <option value="received">Received</option>
                <option value="escalated">Escalated</option>
                <option value="cancelled">Cancelled</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Project</Label>
              <Select value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                <option value="">None</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Update' : 'Add Item'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
