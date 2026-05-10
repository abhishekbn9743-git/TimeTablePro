import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, School, X } from 'lucide-react';
import { classApi, subjectApi, facultyApi } from '../api';
import { Modal, ConfirmDialog, EmptyState, LoadingSpinner, PageHeader } from '../components/ui';
import toast from 'react-hot-toast';

const EMPTY = { name: '', semester: 1, department: '', subjectAssignments: [] };
const SEM_THEMES = [
  { bg: '#eef2ff', color: '#4f46e5' }, { bg: '#faf5ff', color: '#7c3aed' },
  { bg: '#f0f9ff', color: '#0284c7' }, { bg: '#ecfdf5', color: '#059669' },
  { bg: '#fff7ed', color: '#ea580c' }, { bg: '#fff1f2', color: '#e11d48' },
  { bg: '#fdf2f8', color: '#db2777' }, { bg: '#f0fdfa', color: '#0d9488' },
];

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

function ClassCard({ c, theme, onEdit, onDelete }) {
  const [hov, setHov] = useState(false);
  return (
    <div className="rounded-2xl p-5 animate-slide-up transition-all duration-300"
      style={{
        background: '#ffffff',
        border: `1px solid ${hov ? '#c7d2fe' : '#e8eaf0'}`,
        boxShadow: hov ? '0 4px 20px rgba(99,102,241,0.12)' : '0 1px 4px rgba(15,23,42,0.06)',
        transform: hov ? 'translateY(-2px)' : 'none',
      }}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: theme.bg }}>
            <School size={18} style={{ color: theme.color }} />
          </div>
          <div>
            <p className="font-bold text-slate-900">{c.name}</p>
            <p className="text-xs mt-0.5 text-slate-400">Sem {c.semester} · {c.department}</p>
          </div>
        </div>
        <div className="flex gap-1">
          <IconBtn onClick={onEdit}><Pencil size={14} style={{ color: '#6366f1' }} /></IconBtn>
          <IconBtn onClick={onDelete} danger><Trash2 size={14} style={{ color: '#e11d48' }} /></IconBtn>
        </div>
      </div>
      <div className="space-y-1.5">
        {c.subjectAssignments?.map((a, i) => (
          <div key={i} className="flex items-center justify-between text-xs px-3 py-2 rounded-lg"
            style={{ background: '#f8fafc', border: '1px solid #f1f5f9' }}>
            <span className="font-semibold text-slate-700">{a.subject?.name}</span>
            <span className="text-slate-400">{a.faculty?.name?.split(' ').pop()}</span>
          </div>
        ))}
      </div>
      <p className="text-xs mt-3 text-slate-400">
        {c.subjectAssignments?.length} subject{c.subjectAssignments?.length !== 1 ? 's' : ''} assigned
      </p>
    </div>
  );
}

export default function Classes() {
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    Promise.all([classApi.getAll(), subjectApi.getAll(), facultyApi.getAll()])
      .then(([c, s, f]) => { setClasses(c.data); setSubjects(s.data); setFaculty(f.data); })
      .finally(() => setLoading(false));
  }, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY); setModal(true); };
  const openEdit = (c) => {
    setEditing(c);
    setForm({ name: c.name, semester: c.semester, department: c.department,
      subjectAssignments: c.subjectAssignments.map((a) => ({ subject: a.subject._id, faculty: a.faculty._id })) });
    setModal(true);
  };

  const addAssignment = () => setForm((f) => ({ ...f, subjectAssignments: [...f.subjectAssignments, { subject: '', faculty: '' }] }));
  const removeAssignment = (i) => setForm((f) => ({ ...f, subjectAssignments: f.subjectAssignments.filter((_, idx) => idx !== i) }));
  const updateAssignment = (i, key, val) => setForm((f) => {
    const arr = [...f.subjectAssignments]; arr[i] = { ...arr[i], [key]: val }; return { ...f, subjectAssignments: arr };
  });

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const payload = { ...form, subjectAssignments: form.subjectAssignments.filter((a) => a.subject && a.faculty) };
      if (editing) {
        const res = await classApi.update(editing._id, payload);
        setClasses(classes.map((c) => (c._id === editing._id ? res.data : c)));
        toast.success('Class updated');
      } else {
        const res = await classApi.create(payload);
        setClasses([...classes, res.data]);
        toast.success('Class added');
      }
      setModal(false);
    } catch (err) { toast.error(err.response?.data?.message || 'Error saving class'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await classApi.remove(deleteTarget._id);
      setClasses(classes.filter((c) => c._id !== deleteTarget._id));
      toast.success('Class deleted'); setDeleteTarget(null);
    } catch { toast.error('Failed to delete'); }
    finally { setDeleting(false); }
  };

  if (loading) return <LoadingSpinner size="lg" />;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Classes & Sections" subtitle={`${classes.length} class${classes.length !== 1 ? 'es' : ''} configured`}
        action={<button className="btn-primary" onClick={openCreate}><Plus size={16} /> Add Class</button>} />

      {classes.length === 0 ? (
        <EmptyState icon={School} title="No classes yet" description="Add classes and map subjects to faculty."
          action={<button className="btn-primary" onClick={openCreate}><Plus size={16} /> Add Class</button>} />
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {classes.map((c) => (
            <ClassCard key={c._id} c={c} theme={SEM_THEMES[(c.semester - 1) % SEM_THEMES.length]}
              onEdit={() => openEdit(c)} onDelete={() => setDeleteTarget(c)} />
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Class' : 'Add Class'} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div><label className="label">Class Name</label>
              <input className="input" placeholder="e.g. CSE-A" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div><label className="label">Semester</label>
              <input type="number" min="1" max="8" className="input" value={form.semester} onChange={(e) => setForm({ ...form, semester: Number(e.target.value) })} required /></div>
            <div><label className="label">Department</label>
              <input className="input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} required /></div>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="label mb-0">Subject → Faculty Assignments</label>
              <button type="button" className="text-xs font-semibold flex items-center gap-1 text-indigo-600 hover:text-indigo-700" onClick={addAssignment}>
                <Plus size={12} /> Add
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {form.subjectAssignments.map((a, i) => (
                <div key={i} className="flex gap-2 items-center">
                  <select className="input flex-1" value={a.subject} onChange={(e) => updateAssignment(i, 'subject', e.target.value)}>
                    <option value="">Select Subject</option>
                    {subjects.map((s) => <option key={s._id} value={s._id}>{s.name} ({s.type})</option>)}
                  </select>
                  <select className="input flex-1" value={a.faculty} onChange={(e) => updateAssignment(i, 'faculty', e.target.value)}>
                    <option value="">Select Faculty</option>
                    {faculty.map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
                  </select>
                  <IconBtn onClick={() => removeAssignment(i)} danger><X size={14} style={{ color: '#e11d48' }} /></IconBtn>
                </div>
              ))}
              {form.subjectAssignments.length === 0 && (
                <p className="text-sm text-center py-4 text-slate-400">No assignments yet. Click "Add" to begin.</p>
              )}
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Update' : 'Add Class'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        loading={deleting} title="Delete Class" message={`Delete class "${deleteTarget?.name}"?`} />
    </div>
  );
}
