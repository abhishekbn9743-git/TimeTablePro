import { useEffect, useState } from 'react';
import { Zap, RefreshCw, Calendar, Users, Trash2 } from 'lucide-react';
import { timetableApi, classApi, facultyApi, subjectApi, timeSlotApi } from '../api';
import TimetableGrid from '../components/TimetableGrid';
import { Modal, LoadingSpinner, PageHeader, ConfirmDialog } from '../components/ui';
import toast from 'react-hot-toast';

export default function Timetable() {
  const [classes, setClasses] = useState([]);
  const [faculty, setFaculty] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [view, setView] = useState('class');
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedFaculty, setSelectedFaculty] = useState('');
  const [timetable, setTimetable] = useState(null);
  const [ttLoading, setTtLoading] = useState(false);
  const [editSlot, setEditSlot] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [clearConfirm, setClearConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [timeSlots, setTimeSlots] = useState([]);

  useEffect(() => {
    Promise.all([classApi.getAll(), facultyApi.getAll(), subjectApi.getAll(), timeSlotApi.getAll()])
      .then(([c, f, s, ts]) => { setClasses(c.data); setFaculty(f.data); setSubjects(s.data); setTimeSlots(ts.data); })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (view === 'class' && selectedClass) loadClassTimetable(selectedClass);
    if (view === 'faculty' && selectedFaculty) loadFacultyTimetable(selectedFaculty);
  }, [selectedClass, selectedFaculty, view]);

  const loadClassTimetable = async (id) => {
    setTtLoading(true);
    try { const res = await timetableApi.getByClass(id); setTimetable(res.data); }
    catch { setTimetable(null); } finally { setTtLoading(false); }
  };

  const loadFacultyTimetable = async (id) => {
    setTtLoading(true);
    try {
      const res = await timetableApi.getByFaculty(id);
      const allSlots = res.data.flatMap((tt) => tt.slots.map((s) => ({ ...s, className: tt.class?.name })));
      setTimetable({ slots: allSlots });
    } catch { setTimetable(null); } finally { setTtLoading(false); }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await timetableApi.generate([]);
      toast.success(`Generated ${res.data.timetables.length} timetable(s)!`);
      if (selectedClass) loadClassTimetable(selectedClass);
    } catch (err) { toast.error(err.response?.data?.message || 'Generation failed'); }
    finally { setGenerating(false); }
  };

  const handleClearAll = async () => {
    setClearing(true);
    try {
      await timetableApi.clearAll(); setTimetable(null);
      toast.success('All timetables cleared'); setClearConfirm(false);
    } catch { toast.error('Failed to clear'); } finally { setClearing(false); }
  };

  const openEditSlot = (day, period, slot) => {
    if (view !== 'class') return;
    setEditSlot({ day, period });
    setEditForm({ subject: slot?.subject?._id || '', faculty: slot?.faculty?._id || '', room: slot?.room || '', isLab: slot?.isLab || false });
  };

  const handleSaveSlot = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      await timetableApi.updateSlot(selectedClass, editSlot.day, editSlot.period, editForm);
      toast.success('Slot updated'); setEditSlot(null); loadClassTimetable(selectedClass);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to update slot'); }
    finally { setSaving(false); }
  };

  if (loading) return <LoadingSpinner size="lg" />;

  const selectedClassName = classes.find((c) => c._id === selectedClass)?.name;
  const selectedFacultyName = faculty.find((f) => f._id === selectedFaculty)?.name;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Timetable"
        subtitle="Generate and manage academic schedules"
        action={
          <div className="flex gap-2">
            <button className="btn-danger" onClick={() => setClearConfirm(true)}>
              <Trash2 size={14} /> Clear All
            </button>
            <button className="btn-primary" onClick={handleGenerate} disabled={generating}>
              {generating ? <><RefreshCw size={16} className="animate-spin" /> Generating...</> : <><Zap size={16} /> Generate</>}
            </button>
          </div>
        }
      />

      {/* View Toggle + Selector */}
      <div className="card mb-6">
        <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
          <div className="flex rounded-xl p-1 gap-1" style={{ background: '#f1f5f9' }}>
            {[{ key: 'class', icon: Calendar, label: 'Class View' }, { key: 'faculty', icon: Users, label: 'Faculty View' }].map(({ key, icon: Icon, label }) => (
              <button key={key}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all"
                style={view === key
                  ? { background: '#ffffff', color: '#4f46e5', boxShadow: '0 1px 4px rgba(15,23,42,0.1)' }
                  : { color: '#94a3b8' }}
                onClick={() => { setView(key); setTimetable(null); }}>
                <Icon size={15} /> {label}
              </button>
            ))}
          </div>
          {view === 'class' ? (
            <select className="input max-w-xs" value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
              <option value="">Select a class...</option>
              {classes.map((c) => <option key={c._id} value={c._id}>{c.name} — Sem {c.semester}</option>)}
            </select>
          ) : (
            <select className="input max-w-xs" value={selectedFaculty} onChange={(e) => setSelectedFaculty(e.target.value)}>
              <option value="">Select faculty...</option>
              {faculty.map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
            </select>
          )}
        </div>
      </div>

      {ttLoading ? <LoadingSpinner /> : timetable ? (
        <div className="card">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="font-bold text-slate-900">{view === 'class' ? selectedClassName : selectedFacultyName}</h2>
              <p className="text-xs mt-0.5 text-slate-400">{view === 'class' ? 'Click any slot to edit' : 'Read-only faculty view'}</p>
            </div>
            {timetable.generatedAt && (
              <span className="text-xs text-slate-400">Generated {new Date(timetable.generatedAt).toLocaleDateString()}</span>
            )}
          </div>
          <TimetableGrid timetable={timetable} title={view === 'class' ? selectedClassName : selectedFacultyName}
            onSlotClick={view === 'class' ? openEditSlot : undefined} timeSlots={timeSlots} />
        </div>
      ) : (
        <div className="card flex flex-col items-center justify-center py-20 text-center">
          <div className="p-5 rounded-2xl mb-5" style={{ background: '#eef2ff', border: '1px solid #c7d2fe' }}>
            <Calendar size={32} style={{ color: '#6366f1' }} />
          </div>
          <h3 className="font-bold text-slate-900 mb-2">No timetable yet</h3>
          <p className="text-sm mb-6 max-w-xs text-slate-500">
            {view === 'class' && !selectedClass ? 'Select a class to view its timetable'
              : view === 'faculty' && !selectedFaculty ? 'Select a faculty member to view their schedule'
              : 'Click "Generate" to create timetables automatically'}
          </p>
          <button className="btn-primary" onClick={handleGenerate} disabled={generating}>
            <Zap size={16} /> Generate Timetables
          </button>
        </div>
      )}

      <Modal open={!!editSlot} onClose={() => setEditSlot(null)} title={`Edit Slot — ${editSlot?.day} P${editSlot?.period}`} size="sm">
        <form onSubmit={handleSaveSlot} className="space-y-4">
          <div><label className="label">Subject</label>
            <select className="input" value={editForm.subject} onChange={(e) => setEditForm({ ...editForm, subject: e.target.value })}>
              <option value="">— Free Slot —</option>
              {subjects.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
            </select></div>
          <div><label className="label">Faculty</label>
            <select className="input" value={editForm.faculty} onChange={(e) => setEditForm({ ...editForm, faculty: e.target.value })}>
              <option value="">— None —</option>
              {faculty.map((f) => <option key={f._id} value={f._id}>{f.name}</option>)}
            </select></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="label">Room</label>
              <input className="input" value={editForm.room} onChange={(e) => setEditForm({ ...editForm, room: e.target.value })} /></div>
            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="accent-indigo-600 w-4 h-4" checked={editForm.isLab}
                  onChange={(e) => setEditForm({ ...editForm, isLab: e.target.checked })} />
                <span className="text-sm font-medium text-slate-700">Lab session</span>
              </label>
            </div>
          </div>
          <div className="flex gap-3 justify-end pt-2">
            <button type="button" className="btn-secondary" onClick={() => setEditSlot(null)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving...' : 'Save Slot'}</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={clearConfirm} onClose={() => setClearConfirm(false)} onConfirm={handleClearAll}
        loading={clearing} title="Clear All Timetables"
        message="This will permanently delete all generated timetables. Are you sure?" />
    </div>
  );
}
