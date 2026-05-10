import { useEffect, useState } from 'react';
import { Users, BookOpen, School, Calendar, AlertTriangle, TrendingUp, CheckCircle2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { dashboardApi } from '../api';
import { StatCard, LoadingSpinner, PageHeader } from '../components/ui';

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl px-4 py-3 text-sm"
      style={{ background: '#fff', border: '1px solid #e8eaf0', boxShadow: '0 4px 16px rgba(15,23,42,0.1)' }}>
      <p className="font-semibold text-slate-900 mb-1">{label}</p>
      <p style={{ color: '#4f46e5' }}>{payload[0].value} hrs assigned</p>
    </div>
  );
};

function WorkloadRow({ w }) {
  const [hov, setHov] = useState(false);
  const pct = Math.min(100, Math.round((w.hours / w.maxHours) * 100));
  const barColor = pct > 100 ? '#e11d48' : pct > 80 ? '#ea580c' : '#6366f1';
  return (
    <tr
      style={{ borderBottom: '1px solid #f8fafc', background: hov ? '#f8fafc' : 'transparent', transition: 'background 0.15s' }}
      onMouseEnter={() => setHov(true)} onMouseLeave={() => setHov(false)}
    >
      <td className="py-3 px-3 font-semibold text-slate-900">{w.name}</td>
      <td className="py-3 px-3 text-center font-medium" style={{ color: '#4f46e5' }}>{w.hours}</td>
      <td className="py-3 px-3 text-center text-slate-400">{w.maxHours}</td>
      <td className="py-3 px-3">
        <div className="flex items-center gap-2">
          <div className="flex-1 rounded-full h-1.5 bg-slate-100">
            <div className="h-1.5 rounded-full transition-all" style={{ width: `${pct}%`, background: barColor }} />
          </div>
          <span className="text-xs w-8 text-right text-slate-400">{pct}%</span>
        </div>
      </td>
    </tr>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi.getStats().then((r) => setStats(r.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner size="lg" />;
  const { counts, workloads, conflicts } = stats || {};

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Dashboard"
        subtitle={`Academic Year ${new Date().getFullYear()}–${new Date().getFullYear() + 1}`}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Users}    label="Faculty"    value={counts?.faculty    ?? 0} color="primary" />
        <StatCard icon={BookOpen} label="Subjects"   value={counts?.subjects   ?? 0} color="purple"  />
        <StatCard icon={School}   label="Classes"    value={counts?.classes    ?? 0} color="green"   />
        <StatCard icon={Calendar} label="Timetables" value={counts?.timetables ?? 0} color="orange"  />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Chart */}
        <div className="card lg:col-span-2">
          <div className="flex items-center gap-2 mb-6">
            <div className="p-2 rounded-lg" style={{ background: '#eef2ff' }}>
              <TrendingUp size={16} style={{ color: '#6366f1' }} />
            </div>
            <h2 className="font-bold text-slate-900">Faculty Workload</h2>
            <span className="ml-auto text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-500">
              hrs / week
            </span>
          </div>
          {workloads?.length ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={workloads} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#818cf8" />
                    <stop offset="100%" stopColor="#4f46e5" />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }}
                  tickFormatter={(v) => v.split(' ').pop()} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(99,102,241,0.04)' }} />
                <Bar dataKey="hours" radius={[6, 6, 0, 0]} maxBarSize={40}>
                  {workloads.map((w, i) => (
                    <Cell key={i} fill={w.hours > w.maxHours ? '#e11d48' : w.hours > w.maxHours * 0.8 ? '#ea580c' : 'url(#barGrad)'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[220px] text-sm text-slate-400">
              Generate timetables to see workload data
            </div>
          )}
        </div>

        {/* Conflicts */}
        <div className="card">
          <div className="flex items-center gap-2 mb-5">
            <div className="p-2 rounded-lg" style={{ background: conflicts?.length ? '#fff1f2' : '#f0fdf4' }}>
              <AlertTriangle size={16} style={{ color: conflicts?.length ? '#e11d48' : '#16a34a' }} />
            </div>
            <h2 className="font-bold text-slate-900">Conflicts</h2>
            {conflicts?.length > 0 && (
              <span className="ml-auto text-xs font-bold px-2 py-0.5 rounded-full"
                style={{ background: '#fff1f2', color: '#e11d48', border: '1px solid #fecdd3' }}>
                {conflicts.length}
              </span>
            )}
          </div>
          {conflicts?.length ? (
            <div className="space-y-2.5">
              {conflicts.map((c, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-xl"
                  style={{ background: '#fff1f2', border: '1px solid #fecdd3' }}>
                  <AlertTriangle size={13} style={{ color: '#e11d48', marginTop: 2 }} className="shrink-0" />
                  <div>
                    <p className="text-sm font-semibold" style={{ color: '#9f1239' }}>{c.name}</p>
                    <p className="text-xs mt-0.5" style={{ color: '#e11d48' }}>{c.hours} hrs / {c.maxHours} max</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-32 text-center">
              <div className="p-3 rounded-xl mb-3" style={{ background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
                <CheckCircle2 size={22} style={{ color: '#16a34a' }} />
              </div>
              <p className="text-sm font-semibold text-slate-900">No conflicts</p>
              <p className="text-xs mt-1 text-slate-400">All schedules within limits</p>
            </div>
          )}
        </div>
      </div>

      {workloads?.length > 0 && (
        <div className="card mt-6">
          <h2 className="font-bold text-slate-900 mb-5">Workload Summary</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                  {['Faculty', 'Assigned', 'Max', 'Utilization'].map((h, i) => (
                    <th key={h} className={`py-2.5 px-3 text-xs font-bold tracking-widest uppercase ${i === 0 ? 'text-left' : 'text-center'}`}
                      style={{ color: '#94a3b8' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {workloads.map((w, i) => <WorkloadRow key={i} w={w} />)}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
