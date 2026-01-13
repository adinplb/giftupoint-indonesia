import { Gift, Users, BarChart3, LogOut } from 'lucide-react';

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

export default function OwnerSidebar({ currentView, onViewChange, onLogout, businessName }) {
  return (
    <aside className="hidden md:flex md:flex-col w-[250px] bg-[#0F172A] min-h-screen fixed h-full z-30 border-r border-white/5">
      {/* Logo & Business Name */}
      <div className="p-8 flex items-center gap-3 group cursor-pointer">
        <div className="p-2 bg-brand-purple rounded-lg">
          <Gift className="w-5 h-5 text-white" />
        </div>
        <span className="text-xl font-serif-elegant font-bold text-white tracking-tighter">GiftuPoint</span>
      </div>

      {/* Business Name */}
      <div className="px-8 pb-6 border-b border-white/5">
        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">MERCHANT</p>
        <p className="text-sm font-bold text-white truncate mt-1">{businessName}</p>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-4 py-6 space-y-1">
        <NavItem
          icon={BarChart3}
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
      <div className="p-4 border-t border-white/5">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-bold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-all"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
