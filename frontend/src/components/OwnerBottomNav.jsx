import { TrendingUp, Users, Gift, CreditCard, Settings, BookOpen } from 'lucide-react';

const NavButton = ({ icon: Icon, label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center justify-center gap-0.5 py-2 transition-colors ${
      isActive ? 'text-teal-600' : 'text-slate-400'
    }`}
  >
    <Icon className="w-5 h-5" />
    <span className="text-[10px] font-semibold leading-tight">{label}</span>
  </button>
);

export default function OwnerBottomNav({ currentView, onViewChange }) {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 shadow-2xl shadow-slate-900/20">
      <div className="grid grid-cols-6 h-16">
        <NavButton
          icon={TrendingUp}
          label="Home"
          isActive={currentView === 'performance'}
          onClick={() => onViewChange('performance')}
        />
        <NavButton
          icon={Users}
          label="Customers"
          isActive={currentView === 'customers'}
          onClick={() => onViewChange('customers')}
        />
        <NavButton
          icon={Gift}
          label="Reward"
          isActive={currentView === 'rewards'}
          onClick={() => onViewChange('rewards')}
        />
        <NavButton
          icon={BookOpen}
          label="Rules"
          isActive={currentView === 'rules'}
          onClick={() => onViewChange('rules')}
        />
        <NavButton
          icon={CreditCard}
          label="Billing"
          isActive={currentView === 'billing'}
          onClick={() => onViewChange('billing')}
        />
        <NavButton
          icon={Settings}
          label="Account"
          isActive={currentView === 'account'}
          onClick={() => onViewChange('account')}
        />
      </div>
    </nav>
  );
}
