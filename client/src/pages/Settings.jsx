import { useEffect, useMemo, useState } from 'react';
import { Settings as SettingsIcon, Save, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal, LoadingSpinner, PageHeader } from '../components/ui';
import { settingsApi } from '../api';


const DEFAULTS = {
  // Example setting keys. Replace/extend as needed by product requirements.
  // These settings are persisted in MongoDB via /api/settings.
  academicYear: { key: 'academicYear', value: null, description: 'Academic year label displayed in UI' },
  regenPreserveByDefault: { key: 'regenPreserveByDefault', value: true, description: 'When generating timetables, preserve existing by default' },
};

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [settings, setSettings] = useState([]);

  const initialMap = useMemo(() => {
    const m = new Map(Object.values(DEFAULTS).map((s) => [s.key, s]));
    for (const s of settings) {
      m.set(s.key, { key: s.key, value: s.value, description: s.description });
    }
    return m;
  }, [settings]);

  const [form, setForm] = useState(() => Object.values(DEFAULTS).reduce((acc, s) => {
    acc[s.key] = s.value;
    return acc;
  }, {}));

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      setError('');
      try {
        // settingsApi is added by backend change
        const res = await settingsApi.getAll();
        if (!alive) return;
        setSettings(res.data || []);
      } catch (e) {
        if (!alive) return;
        setError(e.response?.data?.message || 'Failed to load settings');
      } finally {
        if (!alive) return;
        setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    // After loading, sync form defaults/values from persisted settings
    if (!settings.length) return;
    setForm((prev) => {
      const next = { ...prev };
      for (const s of settings) next[s.key] = s.value;
      return next;
    });
  }, [settings]);

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const payload = [
        { key: 'academicYear', value: form.academicYear ?? null },
        { key: 'regenPreserveByDefault', value: !!form.regenPreserveByDefault },
      ];
      await settingsApi.bulkUpsert(payload);
      toast.success('Settings saved');
      // refresh
      const res = await settingsApi.getAll();
      setSettings(res.data || []);
    } catch (e) {
      const msg = e.response?.data?.message || 'Failed to save settings';
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (key) => {
    try {
      await settingsApi.remove(key);
      toast.success('Setting deleted');
      const res = await settingsApi.getAll();
      setSettings(res.data || []);
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to delete');
    }
  };

  if (loading) return <LoadingSpinner size="lg" />;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Settings"
        subtitle="Persistent configuration stored in MongoDB"
        action={
          <button className="btn-primary" onClick={handleSave} disabled={saving}>
            <Save size={16} /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        }
      />

      {error && (
        <div className="mb-4 p-3 rounded-xl" style={{ background: '#fff1f2', border: '1px solid #fecdd3', color: '#9f1239' }}>
          {error}
        </div>
      )}

      <div className="card p-6 max-w-2xl">
        <div className="flex items-center gap-2 mb-6">
          <div className="p-2 rounded-lg" style={{ background: '#eef2ff' }}>
            <SettingsIcon size={18} style={{ color: '#6366f1' }} />
          </div>
          <h2 className="font-bold text-slate-900">Configuration</h2>
        </div>

        <div className="space-y-4">
          <div>
            <label className="label">Academic year label</label>
            <input
              className="input"
              value={form.academicYear ?? ''}
              onChange={(e) => setForm((p) => ({ ...p, academicYear: e.target.value }))}
              placeholder="e.g. 2026-2027"
            />
          </div>

          <div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                className="accent-indigo-600 w-4 h-4"
                checked={!!form.regenPreserveByDefault}
                onChange={(e) => setForm((p) => ({ ...p, regenPreserveByDefault: e.target.checked }))}
              />
              <span className="text-sm font-semibold text-slate-700">When generating timetables, preserve existing by default</span>
            </label>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4">
            <button className="btn-secondary" type="button" onClick={handleSave} disabled={saving}>
              <Save size={14} /> Save
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mt-6">
        <div className="text-xs font-bold tracking-widest uppercase text-slate-400 mb-2">Persisted keys</div>
        <div className="space-y-2">
          {settings.map((s) => (
            <div key={s.key} className="flex items-center justify-between p-3 rounded-xl" style={{ background: '#f8fafc', border: '1px solid #f1f5f9' }}>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-800 truncate">{s.key}</div>
                <div className="text-xs text-slate-500 truncate">{typeof s.value === 'string' ? s.value : JSON.stringify(s.value)}</div>
              </div>
              <button className="p-2 rounded-lg" style={{ color: '#e11d48' }} onClick={() => handleDelete(s.key)} title="Delete">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          {!settings.length && <div className="text-sm text-slate-400">No settings saved yet.</div>}
        </div>
      </div>
    </div>
  );
}

