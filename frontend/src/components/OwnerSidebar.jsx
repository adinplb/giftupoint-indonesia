import { Gift, Users, TrendingUp, LogOut } from 'lucide-react';

const NavItem = ({ icon: Icon, label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
      isActive
        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-900/50 scale-[1.02]'
        : 'text-slate-300 hover:bg-slate-700/50 hover:text-white'
    }`}
  >
    <Icon className="w-5 h-5" />
    <span>{label}</span>
  </button>
);

export default function OwnerSidebar({ currentView, onViewChange, onLogout, businessName }) {
  return (
    <aside className="hidden md:flex md:flex-col w-64 bg-slate-900 min-h-screen p-4">
      {/* Logo & Business Name */}
      <div className="mb-8 px-2">
        <div className="flex items-center gap-2 mb-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
          </svg>
          <span className="text-xl font-black text-white">GiftuPoint</span>
        </div>
        <p className="text-xs text-slate-400 truncate">{businessName}</p>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 space-y-2">
        <NavItem
          icon={TrendingUp}
          label="Performance"
          isActive={currentView === 'performance'}
          onClick={() => onViewChange('performance')}
        />
        <NavItem
          icon={Users}
          label="Customers"
          isActive={currentView === 'customers'}
          onClick={() => onViewChange('customers')}
        />
        <NavItem
          icon={Gift}
          label="Reward & Loyalty"
          isActive={currentView === 'rewards'}
          onClick={() => onViewChange('rewards')}
        />
      </nav>

      {/* Logout Button */}
      <button
        onClick={onLogout}
        className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all mt-4"
      >
        <LogOut className="w-5 h-5" />
        <span>Logout</span>
      </button>
    </aside>
  );
}
