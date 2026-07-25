import { BarChart3, Users, Settings, LogOut, ClipboardList, ShieldCheck } from 'lucide-react';

const NavItem = ({ icon: Icon, label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center justify-center gap-1 py-2 px-2 transition-all ${
      isActive
        ? 'text-brand-purple'
        : 'text-slate-400'
    }`}
  >
    <Icon className="w-5 h-5" />
    <span className="text-[10px] font-medium">{label}</span>
  </button>
);

export default function AdminBottomNav({ currentView, onViewChange, onLogout }) {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 z-30 safe-area-inset-bottom overflow-x-auto">
      <div className="flex justify-around items-center h-16 min-w-max px-1">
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
          label="Verifikasi"
          isActive={currentView === 'pending-registrations'}
          onClick={() => onViewChange('pending-registrations')}
        />
        <NavItem
          icon={ClipboardList}
          label="Survey"
          isActive={currentView === 'survey'}
          onClick={() => onViewChange('survey')}
        />
        <NavItem
          icon={Settings}
          label="Settings"
          isActive={currentView === 'settings'}
          onClick={() => onViewChange('settings')}
        />
        <button
          onClick={onLogout}
          className="flex flex-col items-center justify-center gap-1 py-2 px-2 text-red-500"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-[10px] font-medium">Logout</span>
        </button>
      </div>
    </nav>
  );
}
