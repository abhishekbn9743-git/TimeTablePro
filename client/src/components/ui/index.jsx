import { AlertTriangle } from 'lucide-react';
import Modal from './Modal';

export { Modal };
export default Modal;

// ── StatCard ───────────────────────────────────────────────────────────────
export function StatCard({ icon: Icon, label, value, color = 'primary', trend }) {
  const themes = {
    primary: { bg: '#eef2ff', iconBg: '#e0e7ff', iconColor: '#4f46e5', border: '#c7d2fe' },
    green:   { bg: '#f0fdf4', iconBg: '#dcfce7', iconColor: '#16a34a', border: '#bbf7d0' },
    orange:  { bg: '#fff7ed', iconBg: '#ffedd5', iconColor: '#ea580c', border: '#fed7aa' },
    red:     { bg: '#fff1f2', iconBg: '#ffe4e6', iconColor: '#e11d48', border: '#fecdd3' },
    purple:  { bg: '#faf5ff', iconBg: '#f3e8ff', iconColor: '#7c3aed', border: '#ddd6fe' },
  };
  const t = themes[color] || themes.primary;

  return (
    <div
      className="rounded-2xl p-5 animate-fade-in transition-all duration-300 hover:-translate-y-1 cursor-default"
      style={{ background: t.bg, border: `1px solid ${t.border}`, boxShadow: '0 1px 4px rgba(15,23,42,0.06)' }}
    >
      <div className="flex items-start justify-between mb-3">
        <div className="p-2.5 rounded-xl" style={{ background: t.iconBg }}>
          <Icon size={20} style={{ color: t.iconColor }} />
        </div>
        {trend && (
          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
            {trend}
          </span>
        )}
      </div>
      <p className="text-3xl font-bold text-slate-900 mb-0.5">{value}</p>
      <p className="text-xs font-semibold tracking-widest uppercase text-slate-400">{label}</p>
    </div>
  );
}

// ── ConfirmDialog ──────────────────────────────────────────────────────────
export function ConfirmDialog({ open, onClose, onConfirm, title, message, loading }) {
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <div className="flex gap-4 mb-6">
        <div className="p-2.5 rounded-xl shrink-0" style={{ background: '#fff1f2', border: '1px solid #fecdd3' }}>
          <AlertTriangle size={20} style={{ color: '#e11d48' }} />
        </div>
        <p className="text-sm leading-relaxed text-slate-600">{message}</p>
      </div>
      <div className="flex gap-3 justify-end">
        <button className="btn-secondary" onClick={onClose}>Cancel</button>
        <button
          onClick={onConfirm}
          disabled={loading}
          className="font-semibold px-5 py-2.5 rounded-xl transition-all duration-200 flex items-center gap-2 text-sm disabled:opacity-40 text-white"
          style={{ background: 'linear-gradient(135deg, #e11d48, #be123c)', boxShadow: '0 2px 8px rgba(225,29,72,0.3)' }}
        >
          {loading ? 'Deleting...' : 'Delete'}
        </button>
      </div>
    </Modal>
  );
}

// ── EmptyState ─────────────────────────────────────────────────────────────
export function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
      <div className="p-5 rounded-2xl mb-5" style={{ background: '#eef2ff', border: '1px solid #c7d2fe' }}>
        <Icon size={32} style={{ color: '#6366f1' }} />
      </div>
      <h3 className="text-base font-bold text-slate-900 mb-2">{title}</h3>
      <p className="text-sm mb-6 max-w-xs text-slate-500">{description}</p>
      {action}
    </div>
  );
}

// ── LoadingSpinner ─────────────────────────────────────────────────────────
export function LoadingSpinner({ size = 'md' }) {
  const s = { sm: 'h-5 w-5', md: 'h-8 w-8', lg: 'h-12 w-12' };
  return (
    <div className="flex items-center justify-center p-12">
      <div
        className={`${s[size]} animate-spin rounded-full`}
        style={{ border: '2px solid #e0e7ff', borderTopColor: '#6366f1' }}
      />
    </div>
  );
}

// ── PageHeader ─────────────────────────────────────────────────────────────
export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm mt-1 text-slate-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}
