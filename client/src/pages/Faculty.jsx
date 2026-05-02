import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Users, Mail, Building2 } from 'lucide-react';
import { facultyApi, subjectApi } from '../api';
import { Modal, ConfirmDialog, EmptyState, LoadingSpinner, PageHeader } from '../components/ui';
import toast from 'react-hot-toast';

const EMPTY = { name: '', email: '', department: '', subjects: [] };
const AVATAR_COLORS = [
  { bg: '#eef2ff', text: '#4f46e5', shadow: 'rgba(99,102,241,0.2)' },
  { bg: '#faf5ff', text: '#7c3aed', shadow: 'rgba(124,58,237,0.2)' },
  { bg: '#ecfdf5', text: '#059669', shadow: 'rgba(5,150,105,0.2)' },
  { bg: '#fff7ed', text: '#ea580c', shadow: 'rgba(234,88,12,0.2)' },
  { bg: '#fdf2f8', text: '#db2777', shadow: 'rgba(219,39,119,0.2)' },
  { bg: '#f0f9ff', text: '#0284c7', shadow: 'rgba(2,132,199,0.2)' },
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

function FacultyCard({ f, theme, onEdit, onDelete }) {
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
          <div className="w-11 h-11 rounded-xl flex items-center justify-center text-sm font-bold shrink-0"
            style={{ background: theme.bg, color: theme.text, boxShadow: `0 2px 8px ${theme.shadow}` }}>
            {f.name[0]}
          </div>
          <div>
            <p className="font-bold text-slate-900">{f.name}</p>
            <p className="text-xs flex items-center gap-1 mt-0.5 text-slate-400">
              <Building2 size={10} /> {f.department}
            </p>
          </div>
        </div>
        <div className="flex gap-1">
          <IconBtn onClick={onEdit}><Pencil size={14} style={{ color: '#6366f1' }} /></IconBtn>
          <IconBtn onClick={onDelete} danger><Trash2 size={14} style={{ color: '#e11d48' }} /></IconBtn>
        </div>
      </div>
      <p className="text-xs flex items-center gap-1.5 mb-3 text-slate-400">
        <Mail size={11} /> {f.email}
      </p>
      <div className="flex flex-wrap gap-1.5 mb-4">
        {f.subjects?.map((s) => (
          <span key={s._id} className={s.type === 'lab' ? 'badge-lab' : 'badge-theory'}>{s.name}</span>
        ))}
      </div>
      <div className="flex items-center justify-between pt-3" style={{ borderTop: '1px solid #f1f5f9' }}>
        <span className="text-xs text-slate-400">Max hrs/week</span>
        <span className="text-xs font-bold px-2.5 py-1 rounded-full"
          style={{ background: theme.bg, color: theme.text }}>
          {f.maxHoursPerWeek} hrs
        </span>
      </div>
    </div>
  );
}

export default function Faculty() {
  const [faculty, setFaculty] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = () =>
    Promise.all([facultyApi.getAll(), subjectApi.getAll()])
      .then(([f, s]) => { setFaculty(f.data); setSubjects(s.data); })
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const openCreate = () => { setEditing(null); setForm(EMPTY); setModal(true); };
  const openEdit = (f) => {
    setEditing(f);
    setForm({ name: f.name, email: f.email, department: f.department, subjects: f.subjects.map((s) => s._id) });
    setModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      if (editing) {
        const res = await facultyApi.update(editing._id, form);
        setFaculty(faculty.map((f) => (f._id === editing._id ? res.data : f)));
        toast.success('Faculty updated');
      } else {
        const res = await facultyApi.create(form);
        setFaculty([...faculty, res.data]);
        toast.success('Faculty added');
      }
      setModal(false);
    } catch (err) { toast.error(err.response?.data?.message || 'Error saving faculty'); }
    finally { setSaving(false); }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await facultyApi.remove(deleteTarget._id);
      setFaculty(faculty.filter((f) => f._id !== deleteTarget._id));
      toast.success('Faculty deleted'); setDeleteTarget(null);
    } catch { toast.error('Failed to delete'); }
    finally { setDeleting(false); }
  };

  const toggleSubject = (id) =>
    setForm((f) => ({ ...f, subjects: f.subjects.includes(id) ? f.subjects.filter((s) => s !== id) : [...f.subjects, id] }));

  if (loading) return <LoadingSpinner size="lg" />;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Faculty" subtitle={`${faculty.length} member${faculty.length !== 1 ? 's' : ''}`}
        action={<button className="btn-primary" onClick={openCreate}><Plus size={16} /> Add Faculty</button>} />

      {faculty.length === 0 ? (
        <EmptyState icon={Users} title="No faculty added yet"
          description="Add faculty members and assign subjects to get started."
          action={<button className="btn-primary" onClick={openCreate}><Plus size={16} /> Add Faculty</button>} />
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {faculty.map((f, idx) => (
            <FacultyCard key={f._id} f={f} theme={AVATAR_COLORS[idx % AVATAR_COLORS.length]}
              onEdit={() => openEdit(f)} onDelete={() => setDeleteTarget(f)} />
          ))}
        </div>
      )}

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Faculty' : 'Add Faculty'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div><label className="label">Full Name</label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div><label className="label">Department</label>
              <input className="input" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} required /></div>
          </div>
          <div><label className="label">Email</label>
            <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
          <div>
            <label className="label">Assign Subjects</label>
            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
              {subjects.map((s) => (
                <label key={s._id} className="flex items-center gap-2 p-2.5 rounded-xl cursor-pointer transition-all"
                  style={{
                    background: form.subjects.includes(s._id) ? '#eef2ff' : '#f9fafb',
                    border: `1px solid ${form.subjects.includes(s._id) ? '#c7d2fe' : '#e5e7eb'}`,
                  }}>
                  <input type="checkbox" className="accent-indigo-600" checked={form.subjects.includes(s._id)} onChange={() => toggleSubject(s._id)} />
                  <div>
                    <p className="text-xs font-semibold text-slate-800">{s.name}</p>
                    <span className={s.type === 'lab' ? 'badge-lab' : 'badge-theory'}>{s.type}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" className="btn-secondary" onClick={() => setModal(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : editing ? 'Update' : 'Add Faculty'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete}
        loading={deleting} title="Delete Faculty"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`} />
    </div>
  );
}
