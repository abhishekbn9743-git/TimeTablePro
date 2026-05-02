import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, BookOpen } from 'lucide-react';
import { subjectApi } from '../api';
import { Modal, ConfirmDialog, EmptyState, LoadingSpinner, PageHeader } from '../components/ui';
import toast from 'react-hot-toast';

const EMPTY = { name: '', code: '', type: 'theory', hoursPerWeek: 3 };

function IconBtn({ onClick, children, danger }) {
  const [hov, setHov] = useState(false);
  return (
    <button onClick={onClick} className="p-1.5 rounded-lg transition-colors"
      style={{ background: hov ? (danger ? '#fff1f2' : '#f1f5f9') : 'transparent' }}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}>
      {children}
    </button>
  );
}

function TableRow({ s, onEdit, onDelete }) {
  const [hov, setHov] = useState(false);
  return (
    <tr style={{ borderBottom: '1px solid #f8fafc', background: hov ? '#f8fafc' : 'transparent', transition: 'background 0.15s' }}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}>
      <td className="py-3.5 px-4 font-semibold text-slate-900">{s.name}</td>
      <td className="py-3.5 px-4 text-center font-mono text-xs text-slate-400">{s.code}</td>
      <td className="py-3.5 px-4 text-center">
        <span className={s.type === 'lab' ? 'badge-lab' : 'badge-theory'}>{s.type}</span>
      </td>
      <td className="py-3.5 px-4 text-center font-bold" style={{ color: '#4f46e5' }}>{s.hoursPerWeek}</td>
      <td className="py-3.5 px-4">
        <div className="flex gap-1 justify-end">
          <IconBtn onClick={onEdit}><Pencil size={14} style={{ color: '#6366f1' }} /></IconBtn>
          <IconBtn onClick={onDelete} danger><Trash2 size={14} style={{ color: '#e11d48' }} /></IconBtn>
        </div>
      </td>
    </tr>
  );
}

export default function Subjects() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => { subjectApi.getAll().then((r) => setSubjects(r.data)).finally(() => setLoading(false)); }, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY); setModal(true); };
  const openEdit = (s) => { setEditing(s); setForm({ name: s.name, code: s.code, type: s.type, hoursPerWeek: s.hoursPerWeek }); setModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (editing) {
        const res = await subjectApi.update(editing._id, form);
        setSubjects(subjects.map((s) => (s._id === editing._id ? res.data : s)));
        toast.success('Subject updated');
      } else {
        const res = await subjectApi.create(form);
        setSubjects([...subjects, res.data]);
        toast.success('Subject added');
      }
      setModal(false);
    } catch (err) { toast.error(err.response?.data?.message || 'Error saving subject'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await subjectApi.remove(deleteTarget._id);
      setSubjects(subjects.filter((s) => s._id !== deleteTarget._id));
      toast.success('Subject deleted'); setDeleteTarget(null);
    } catch { toast.error('Failed to delete'); }
    finally { setDeleting(false); }
  };

  if (loading) return <LoadingSpinner size="lg" />;
  const theory = subjects.filter((s) => s.type === 'theory');
  const labs = subjects.filter((s) => s.type === 'lab');

  return (
    <div className="animate-fade-in">
      <PageHeader title="Subjects" subtitle={`${theory.length} theory · ${labs.length} lab`}
        action={<button className="btn-primary" onClick={openCreate}><Plus size={16} /> Add Subject</button>} />

      {subjects.length === 0 ? (
        <EmptyState icon={BookOpen} title="No subjects yet" description="Add subjects to assign to faculty and classes."
          action={<button className="btn-primary" onClick={openCreate}><Plus size={16} /> Add Subject</button>} />
      ) : (
        <div className="card overflow-hidden p-0">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid #f1f5f9', background: '#fafafa' }}>
                {['Subject', 'Code', 'Type', 'Hrs/Week', ''].map((h, i) => (
                  <th key={i} className={`py-3.5 px-4 text-xs font-bold tracking-widest uppercase ${i === 0 ? 'text-left' : i < 4 ? 'text-center' : ''}`}
                    style={{ color: '#94a3b8' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {subjects.map((s) => <TableRow key={s._id} s={s} onEdit={() => openEdit(s)} onDelete={() => setDeleteTarget(s)} />)}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Subject' : 'Add Subject'} size="sm">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div><label className="label">Subject Name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Subject Code</label>
              <input className="input font-mono" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} required /></div>
            <div><label className="label">Hours/Week</label>
              <input type="number" min="1" max="10" className="input" value={form.hoursPerWeek}
                onChange={(e) => setForm({ ...form, hoursPerWeek: Number(e.target.value) })} required /></div>
          </div>
          <div>
            <label className="label">Type</label>
            <div className="flex gap-3">
              {['theory', 'lab'].map((t) => (
                <label key={t} className="flex-1 flex items-center justify-center gap-2 p-3 rounded-xl cursor-pointer transition-all"
                  style={{
                    background: form.type === t ? '#eef2ff' : '#f9fafb',
                    border: `1px solid ${form.type === t ? '#c7d2fe' : '#e5e7eb'}`,
                    color: form.type === t ? '#4f46e5' : '#6b7280',
                  }}>
                  <input type="radio" name="type" value={t} checked={form.type === t} onChange={() => setForm({ ...form, type: t })} className="hidden" />
                  <span className="text-sm font-semibold capitalize">{t}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Update' : 'Add Subject'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        loading={deleting} title="Delete Subject" message={`Delete "${deleteTarget?.name}"?`} />
    </div>
  );
}
