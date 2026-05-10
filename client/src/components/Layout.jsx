import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, BookOpen, School, Calendar,
  LogOut, Menu, X, GraduationCap, Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/subjects', icon: BookOpen, label: 'Subjects' },
  { to: '/faculty', icon: Users, label: 'Faculties' },
  { to: '/classes', icon: School, label: 'Classes' },
  { to: '/timetable', icon: Calendar, label: 'Timetable' },
  { to: '/timeslots', icon: Clock, label: 'TimeSlots' },
  { to: '/settings', icon: Calendar, label: 'Settings' },
];

export default function Layout({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="flex h-screen overflow-hidden" style={{ background: '#f5f6fa' }}>
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 lg:hidden"
          style={{ background: 'rgba(15,23,42,0.3)', backdropFilter: 'blur(4px)' }}
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-30 w-64 flex flex-col ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
        style={{
          background: '#ffffff',
          borderRight: '1px solid #e8eaf0',
          boxShadow: '2px 0 12px rgba(15,23,42,0.06)',
          transition: 'transform 0.25s cubic-bezier(0.4,0,0.2,1)',
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 py-5" style={{ borderBottom: '1px solid #f1f5f9' }}>
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)', boxShadow: '0 4px 12px rgba(99,102,241,0.3)' }}
          >
            <GraduationCap size={18} className="text-white" />
          </div>
          <div>
            <p className="font-bold text-slate-900 text-sm tracking-tight">TimeTable Pro</p>
            <p className="text-[10px] font-semibold tracking-widest uppercase" style={{ color: '#94a3b8' }}>
              Academic Scheduler
            </p>
          </div>
          <button
            className="ml-auto lg:hidden p-1.5 rounded-lg"
            style={{ color: '#94a3b8' }}
            onClick={() => setSidebarOpen(false)}
          >
            <X size={16} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-5 space-y-0.5 overflow-y-auto">
          <p className="text-[10px] font-bold tracking-widest uppercase px-3 mb-3" style={{ color: '#cbd5e1' }}>
            Navigation
          </p>
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink key={to} to={to} end={to === '/'} onClick={() => setSidebarOpen(false)}>
              {({ isActive }) => (
                <div
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium relative"
                  style={{
                    background: isActive ? '#eef2ff' : 'transparent',
                    color: isActive ? '#4f46e5' : '#64748b',
                    transition: 'background 0.15s ease, color 0.15s ease',
                    cursor: 'pointer',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = '#f8fafc';
                      e.currentTarget.style.color = '#1e293b';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = '#64748b';
                    }
                  }}
                >
                  {/* Active indicator bar */}
                  <div
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-full"
                    style={{
                      background: 'linear-gradient(180deg, #818cf8, #4f46e5)',
                      opacity: isActive ? 1 : 0,
                      transition: 'opacity 0.15s ease',
                    }}
                  />
                  <Icon
                    size={17}
                    style={{
                      color: isActive ? '#6366f1' : '#94a3b8',
                      transition: 'color 0.15s ease',
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ flex: 1 }}>{label}</span>

                </div>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="p-3" style={{ borderTop: '1px solid #f1f5f9' }}>
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl" style={{ background: '#f8fafc' }}>
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
              style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}
            >
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{user?.name}</p>
              <p className="text-[11px] truncate" style={{ color: '#94a3b8' }}>{user?.email}</p>
            </div>
            <LogoutBtn onClick={handleLogout} />
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile top bar */}
        <header
          className="lg:hidden flex items-center gap-3 px-4 py-3"
          style={{ background: '#ffffff', borderBottom: '1px solid #e8eaf0', boxShadow: '0 1px 4px rgba(15,23,42,0.06)' }}
        >
          <button onClick={() => setSidebarOpen(true)} className="p-2 rounded-xl" style={{ color: '#64748b' }}>
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2">
            <div
              className="w-7 h-7 rounded-lg flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)' }}
            >
              <GraduationCap size={14} className="text-white" />
            </div>
            <span className="font-bold text-slate-900 text-sm">TimeTable Pro</span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}

function LogoutBtn({ onClick }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      className="p-1.5 rounded-lg transition-colors"
      style={{ background: hov ? '#fff1f2' : 'transparent' }}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
    >
      <LogOut size={15} style={{ color: hov ? '#e11d48' : '#94a3b8', transition: 'color 0.15s' }} />
    </button>
  );
}
