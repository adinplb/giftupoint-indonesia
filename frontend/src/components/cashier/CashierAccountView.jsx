import { LogOut, Store, User, HelpCircle } from 'lucide-react';

export default function CashierAccountView({ businessName, onLogout, onOpenSupport }) {
  return (
    <div className="max-w-md mx-auto animate-in fade-in duration-500">
      <div className="rounded-[2rem] border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] sm:shadow-[12px_12px_0_#1e1e1e] bg-white overflow-hidden">
        {/* Header */}
        <div className="section-brutalist-header p-4 sm:p-6">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="h-12 w-12 sm:h-14 sm:w-14 bg-brand-teal rounded-2xl flex items-center justify-center border-2 border-white/20">
              <Store className="w-6 h-6 sm:w-7 sm:h-7 text-slate-900" />
            </div>
            <div>
              <p className="text-[10px] sm:text-xs text-slate-400 font-bold uppercase tracking-widest">Logged in as Cashier</p>
              <h3 className="font-black text-white text-lg sm:text-xl uppercase tracking-tight">{businessName}</h3>
            </div>
          </div>
        </div>

        {/* Menu Items */}
        <div className="p-4 sm:p-6 space-y-3 sm:space-y-4">
          {/* Profile Info */}
          <div className="p-4 sm:p-5 bg-slate-50 rounded-2xl border-4 border-slate-200">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="h-10 w-10 sm:h-12 sm:w-12 bg-brand-purple rounded-xl flex items-center justify-center">
                <User className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
              </div>
              <div className="text-left">
                <p className="font-black text-slate-800 uppercase text-sm sm:text-base">Cashier Terminal</p>
                <p className="text-[10px] sm:text-xs text-slate-500 font-bold">Anda login sebagai kasir</p>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t-4 border-slate-200 my-2"></div>

          {/* Support Button */}
          {onOpenSupport && (
            <button
              onClick={onOpenSupport}
              className="w-full flex items-center justify-center gap-3 p-3 sm:p-4 bg-teal-500 text-white rounded-2xl border-4 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[6px_6px_0_#1e1e1e] hover:shadow-[2px_2px_0_#1e1e1e] sm:hover:shadow-[4px_4px_0_#1e1e1e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all font-black uppercase tracking-wide text-sm sm:text-base"
            >
              <HelpCircle className="w-5 h-5" />
              Support Center
            </button>
          )}

          {/* Logout Button */}
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-3 p-3 sm:p-4 bg-red-500 text-white rounded-2xl border-4 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[6px_6px_0_#1e1e1e] hover:shadow-[2px_2px_0_#1e1e1e] sm:hover:shadow-[4px_4px_0_#1e1e1e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all font-black uppercase tracking-wide text-sm sm:text-base"
          >
            <LogOut className="w-5 h-5" />
            Log Out
          </button>
        </div>
      </div>
    </div>
  );
}
