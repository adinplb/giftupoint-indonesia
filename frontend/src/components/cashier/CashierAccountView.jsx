import { LogOut, Store, User } from 'lucide-react';

export default function CashierAccountView({ businessName, onLogout, onOpenSupport }) {
  return (
    <div className="max-w-md mx-auto animate-in fade-in duration-500">
      <div className="rounded-[2rem] border-4 border-slate-900 shadow-[12px_12px_0_#1e1e1e] bg-white overflow-hidden">
        {/* Header */}
        <div className="section-brutalist-header p-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 bg-brand-teal rounded-2xl flex items-center justify-center border-2 border-white/20">
              <Store className="w-7 h-7 text-slate-900" />
            </div>
            <div>
              <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Logged in as Cashier</p>
              <h3 className="font-black text-white text-xl uppercase tracking-tight">{businessName}</h3>
            </div>
          </div>
        </div>

        {/* Menu Items */}
        <div className="p-6 space-y-4">
          {/* Profile Info */}
          <div className="p-5 bg-slate-50 rounded-2xl border-4 border-slate-200">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 bg-brand-purple rounded-xl flex items-center justify-center">
                <User className="w-6 h-6 text-white" />
              </div>
              <div className="text-left">
                <p className="font-black text-slate-800 uppercase">Cashier Terminal</p>
                <p className="text-xs text-slate-500 font-bold">Anda login sebagai kasir</p>
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="border-t-4 border-slate-200 my-2"></div>

          {/* Logout Button */}
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-3 p-4 bg-red-500 text-white rounded-2xl border-4 border-slate-900 shadow-[6px_6px_0_#1e1e1e] hover:shadow-[4px_4px_0_#1e1e1e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all font-black uppercase tracking-wide"
          >
            <LogOut className="w-5 h-5" />
            Log Out
          </button>
        </div>
      </div>
    </div>
  );
}
