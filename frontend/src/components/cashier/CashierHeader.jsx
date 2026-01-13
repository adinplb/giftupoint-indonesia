import { HelpCircle, User, Gift } from 'lucide-react';

export default function CashierHeader({ businessName, onOpenSupport, onOpenAccount }) {
  return (
    <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-20 border-b border-slate-100">
      <div className="container mx-auto px-6 sm:px-8">
        <div className="flex justify-between items-center py-5">
          <div className="flex items-center gap-3">
            <div className="bg-brand-purple p-2 rounded-xl text-white shadow-lg shadow-brand-purple/30">
              <Gift className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-lg font-black text-slate-800 leading-none">{businessName}</h1>
              <p className="text-[10px] font-black text-brand-purple uppercase tracking-widest mt-1">
                Cashier Terminal Active
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center px-4 py-2 bg-slate-50 rounded-full border border-slate-100">
              <span className="w-2 h-2 bg-brand-teal rounded-full animate-pulse mr-2"></span>
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                System Online
              </span>
            </div>
            
            {/* Support & Account Buttons - Desktop Only */}
            <div className="hidden md:flex items-center gap-2 ml-2">
              <button
                onClick={onOpenSupport}
                className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-brand-purple transition-colors"
                title="Support Center"
              >
                <HelpCircle className="w-5 h-5" />
              </button>
              <button
                onClick={onOpenAccount}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-brand-purple/10 border border-brand-purple/20 hover:bg-brand-purple/20 transition-colors"
                title="My Account"
              >
                <div className="w-7 h-7 rounded-full bg-brand-purple flex items-center justify-center">
                  <User className="w-4 h-4 text-white" />
                </div>
                <span className="text-xs font-bold text-slate-900">Account</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
