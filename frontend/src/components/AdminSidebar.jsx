import { BarChart3, Users, Settings, ClipboardList, ShieldCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const NavItem = ({ icon: Icon, label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-bold transition-all ${
      isActive
        ? 'bg-brand-purple text-white'
        : 'text-slate-400 hover:bg-slate-700/50 hover:text-white'
    }`}
  >
    <Icon className="w-5 h-5" />
    <span>{label}</span>
  </button>
);

export default function AdminSidebar({ currentView, onViewChange, onLogout }) {
  const navigate = useNavigate();

  return (
    <aside className="hidden md:flex md:flex-col w-[250px] bg-[#0F172A] min-h-screen fixed h-full z-30 border-r border-white/5">
      {/* Logo */}
      <div className="p-6 flex items-center gap-3 group cursor-pointer">
        <img 
          src="/img/logo-full-dark.png" 
          alt="GiftuPoint" 
          className="h-10 w-auto"
        />
      </div>

      {/* Admin Badge */}
      <div className="px-8 pb-6 border-b border-white/5">
        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">ADMIN PANEL</p>
        <p className="text-sm font-bold text-white truncate mt-1">GiftuPoint Admin</p>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-4 py-6 space-y-1">
        <NavItem
          icon={BarChart3}
          label="Dashboard"
          isActive={currentView === 'dashboard'}
          onClick={() => onViewChange('dashboard')}
        />
        <NavItem
          icon={Users}
          label="Merchants"
          isActive={currentView === 'merchants'}
          onClick={() => onViewChange('merchants')}
        />
        <NavItem
          icon={ShieldCheck}
          label="Verifikasi Pembayaran"
          isActive={currentView === 'pending-registrations'}
          onClick={() => onViewChange('pending-registrations')}
        />
        <NavItem
          icon={ClipboardList}
          label="Survey Results"
          isActive={currentView === 'survey'}
          onClick={() => onViewChange('survey')}
        />
        <NavItem
          icon={Settings}
          label="Settings"
          isActive={currentView === 'settings'}
          onClick={() => onViewChange('settings')}
        />
      </nav>

    </aside>
  );
}
