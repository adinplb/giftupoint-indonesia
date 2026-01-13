import { Gift, Users, BookOpen, FileText, UserCircle } from 'lucide-react';

const NavItem = ({ icon: Icon, label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-bold transition-colors ${
      isActive
        ? 'bg-brand-teal text-slate-900'
        : 'text-slate-300 hover:bg-slate-700'
    }`}
  >
    <Icon className="w-4 h-4" />
    <span>{label}</span>
  </button>
);

export default function CashierSidebar({ currentView, setView, cashierName }) {
  const navItems = [
    { id: 'new', label: 'New Member', icon: FileText },
    { id: 'registered', label: 'Member List', icon: Users },
    { id: 'rules', label: 'Rules', icon: BookOpen },
  ];

  return (
    <aside className="hidden md:flex w-56 bg-[#0F172A] text-white flex-col fixed h-full z-30">
      {/* Logo */}
      <div className="p-6 flex items-center gap-3 border-b border-slate-700">
        <div className="p-1.5 bg-brand-purple rounded-lg">
          <Gift className="w-5 h-5 text-white" />
        </div>
        <span className="text-xl font-serif-elegant font-bold tracking-tight">GiftuPoint</span>
      </div>

      {/* Navigation */}
      <nav className="flex-grow p-4 space-y-2">
        {navItems.map(item => (
          <NavItem
            key={item.id}
            icon={item.icon}
            label={item.label}
            isActive={currentView === item.id}
            onClick={() => setView(item.id)}
          />
        ))}
      </nav>

      {/* User Info */}
      <div className="border-t border-slate-700 p-4">
        <div className="flex items-center gap-3 px-4 py-2">
          <UserCircle className="w-8 h-8 text-slate-500" />
          <div>
            <p className="font-bold text-sm text-white">{cashierName || 'Cashier'}</p>
            <p className="text-xs text-slate-400">Cashier</p>
          </div>
        </div>
      </div>
    </aside>
  );
}
