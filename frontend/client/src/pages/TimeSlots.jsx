import { useEffect, useState, useCallback } from 'react';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Plus, Trash2, Coffee, Clock, Save, AlertTriangle } from 'lucide-react';
import { timeSlotApi } from '../api';
import { LoadingSpinner, PageHeader } from '../components/ui';
import toast from 'react-hot-toast';

function fmt12(time24) {
  if (!time24) return '';
  let [h, m] = time24.split(':').map(Number);
  const ampm = h < 12 ? 'AM' : 'PM';
  h = h % 12 || 12;
  return `${h}:${String(m).padStart(2, '0')} ${ampm}`;
}

function parse12(raw) {
  const match = raw.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let h = Number(match[1]);
  const m = Number(match[2]);
  const ampm = match[3].toUpperCase();
  if (h < 1 || h > 12 || m > 59) return null;
  h = h % 12 + (ampm === 'PM' ? 12 : 0);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function TimePicker({ value, onChange }) {
  const [raw, setRaw] = useState(() => fmt12(value));
  const [invalid, setInvalid] = useState(false);
  useEffect(() => { setRaw(fmt12(value)); setInvalid(false); }, [value]);
  const handleChange = (e) => {
    const text = e.target.value; setRaw(text);
    const parsed = parse12(text);
    if (parsed) { setInvalid(false); onChange(parsed); } else setInvalid(true);
  };
  const handleBlur = () => {
    const parsed = parse12(raw);
    if (parsed) { setRaw(fmt12(parsed)); setInvalid(false); }
    else { setRaw(fmt12(value)); setInvalid(false); }
  };
  return (
    <input className="input py-1.5 text-sm w-32"
      style={invalid ? { borderColor: '#fca5a5', boxShadow: '0 0 0 3px rgba(239,68,68,0.08)' } : {}}
      value={raw} onChange={handleChange} onBlur={handleBlur} placeholder="e.g. 8:00 AM" spellCheck={false} />
  );
}

function SortableRow({ slot, index, onChange, onRemove, canRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: slot._dndId });
  const style = {
    transform: CSS.Transform.toString(transform), transition,
    opacity: isDragging ? 0.5 : 1,
    borderBottom: '1px solid #f1f5f9',
    background: slot.isBreak ? '#fffbeb' : 'transparent',
  };
  return (
    <tr ref={setNodeRef} style={style}>
      <td className="py-2 px-3 w-8">
        <button {...attributes} {...listeners} className="cursor-grab active:cursor-grabbing touch-none" style={{ color: '#cbd5e1' }}>
          <GripVertical size={16} />
        </button>
      </td>
      <td className="py-2 px-2 text-xs w-8 text-center text-slate-400">{index + 1}</td>
      <td className="py-2 px-2"><TimePicker value={slot.startTime} onChange={(v) => onChange(index, 'startTime', v)} /></td>
      <td className="py-2 px-2"><TimePicker value={slot.endTime} onChange={(v) => onChange(index, 'endTime', v)} /></td>
      <td className="py-2 px-2">
        <input className="input py-1.5 text-sm" placeholder={slot.isBreak ? 'e.g. Lunch Break' : 'optional label'}
          value={slot.label || ''} onChange={(e) => onChange(index, 'label', e.target.value)} />
      </td>
      <td className="py-2 px-3 text-center">
        <button onClick={() => onChange(index, 'isBreak', !slot.isBreak)} className="p-1.5 rounded-lg transition-colors"
          style={slot.isBreak ? { background: '#fef3c7', color: '#d97706' } : { color: '#cbd5e1' }}
          title={slot.isBreak ? 'Mark as teaching slot' : 'Mark as break'}>
          <Coffee size={15} />
        </button>
      </td>
      <td className="py-2 px-3 text-center">
        <button onClick={() => onRemove(index)} disabled={!canRemove}
          className="p-1.5 rounded-lg transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          style={{ color: '#fca5a5' }} onMouseEnter={(e) => e.currentTarget.style.color = '#e11d48'}
          onMouseLeave={(e) => e.currentTarget.style.color = '#fca5a5'}>
          <Trash2 size={15} />
        </button>
      </td>
    </tr>
  );
}

let _id = 0;
const mkId = () => `slot_${++_id}`;
const toDisplay = (slots) => slots.map((s) => ({ ...s, _dndId: mkId() }));

export default function TimeSlots() {
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  useEffect(() => { timeSlotApi.getAll().then((r) => setSlots(toDisplay(r.data))).finally(() => setLoading(false)); }, []);

  const mark = useCallback(() => { setDirty(true); setError(''); }, []);
  const handleChange = (index, key, value) => { setSlots((prev) => prev.map((s, i) => i === index ? { ...s, [key]: value } : s)); mark(); };
  const handleAdd = () => { const last = slots[slots.length - 1]; setSlots((prev) => [...prev, { _dndId: mkId(), startTime: last?.endTime || '08:00', endTime: '', isBreak: false, label: '' }]); mark(); };
  const handleRemove = (index) => { setSlots((prev) => prev.filter((_, i) => i !== index)); mark(); };
  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    setSlots((prev) => { const from = prev.findIndex((s) => s._dndId === active.id); const to = prev.findIndex((s) => s._dndId === over.id); return arrayMove(prev, from, to); });
    mark();
  };

  const validate = () => {
    if (!slots.some((s) => !s.isBreak)) return 'At least one teaching slot is required';
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      if (!s.startTime || !s.endTime) return `Slot ${i + 1}: start and end time are required`;
      if (s.startTime >= s.endTime) return `Slot ${i + 1}: start time must be before end time`;
      if (i > 0 && s.startTime < slots[i - 1].endTime) return `Slot ${i + 1} overlaps with slot ${i}`;
    }
    return '';
  };

  const handleSave = async () => {
    const err = validate(); if (err) { setError(err); return; }
    setSaving(true);
    try {
      const payload = slots.map(({ _dndId, ...s }) => s);
      const res = await timeSlotApi.bulkUpdate(payload);
      setSlots(toDisplay(res.data)); setDirty(false);
      toast.success('Time slots saved — regenerate timetables to apply changes');
    } catch (e) { toast.error(e.response?.data?.message || 'Failed to save'); }
    finally { setSaving(false); }
  };

  if (loading) return <LoadingSpinner size="lg" />;
  const teachingCount = slots.filter((s) => !s.isBreak).length;
  const breakCount = slots.filter((s) => s.isBreak).length;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Time Slot Settings" subtitle={`${teachingCount} teaching · ${breakCount} break · drag to reorder`}
        action={<button className="btn-primary" onClick={handleSave} disabled={saving || !dirty}><Save size={16} /> {saving ? 'Saving...' : 'Save Changes'}</button>} />

      {dirty && (
        <div className="flex items-center gap-2 mb-4 p-3 rounded-xl text-sm"
          style={{ background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e' }}>
          <AlertTriangle size={15} /> Unsaved changes — existing timetables will need to be regenerated after saving.
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 mb-4 p-3 rounded-xl text-sm"
          style={{ background: '#fff1f2', border: '1px solid #fecdd3', color: '#9f1239' }}>
          <AlertTriangle size={15} /> {error}
        </div>
      )}

      <div className="card overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[600px]">
            <thead style={{ background: '#fafafa', borderBottom: '1px solid #f1f5f9' }}>
              <tr>
                <th className="py-3.5 px-3 w-8" />
                <th className="py-3.5 px-2 text-xs w-8 font-bold tracking-widest uppercase text-slate-400">#</th>
                <th className="py-3.5 px-2 text-left text-xs font-bold tracking-widest uppercase text-slate-400">Start</th>
                <th className="py-3.5 px-2 text-left text-xs font-bold tracking-widest uppercase text-slate-400">End</th>
                <th className="py-3.5 px-2 text-left text-xs font-bold tracking-widest uppercase text-slate-400">Label</th>
                <th className="py-3.5 px-3 text-center text-slate-400"><Coffee size={14} className="inline" /></th>
                <th className="py-3.5 px-3 w-10" />
              </tr>
            </thead>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
              <SortableContext items={slots.map((s) => s._dndId)} strategy={verticalListSortingStrategy}>
                <tbody>
                  {slots.map((slot, i) => (
                    <SortableRow key={slot._dndId} slot={slot} index={i} onChange={handleChange} onRemove={handleRemove} canRemove={slots.length > 1} />
                  ))}
                </tbody>
              </SortableContext>
            </DndContext>
          </table>
        </div>
        <div className="p-4" style={{ borderTop: '1px solid #f1f5f9' }}>
          <button className="btn-secondary text-sm" onClick={handleAdd}><Plus size={15} /> Add Slot</button>
        </div>
      </div>

      <div className="card mt-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="p-2 rounded-lg" style={{ background: '#eef2ff' }}>
            <Clock size={15} style={{ color: '#6366f1' }} />
          </div>
          <h2 className="font-bold text-slate-900">Preview</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          {slots.map((s, i) => (
            <div key={s._dndId} className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold"
              style={s.isBreak
                ? { background: '#fffbeb', border: '1px solid #fde68a', color: '#92400e' }
                : { background: '#eef2ff', border: '1px solid #c7d2fe', color: '#4f46e5' }}>
              {s.isBreak ? <Coffee size={12} /> : <span>P{i + 1 - slots.slice(0, i + 1).filter((x) => x.isBreak).length}</span>}
              <span>{fmt12(s.startTime)} – {fmt12(s.endTime)}</span>
              {s.label && <span className="text-slate-400">({s.label})</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
