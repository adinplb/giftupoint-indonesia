import { LogOut, Store, User, HelpCircle } from 'lucide-react';

export default function CashierAccountView({ businessName, onLogout, onOpenSupport }) {
  return (
    <div className="max-w-md mx-auto animate-in fade-in duration-500">
      <div className="bg-white rounded-3xl shadow-xl border-2 border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 bg-purple-50 rounded-t-3xl">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 bg-brand-purple text-white rounded-full flex items-center justify-center">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500">Logged in as Cashier</p>
              <h3 className="font-black text-slate-800">{businessName}</h3>
            </div>
          </div>
        </div>

        {/* Menu Items */}
        <div className="p-6 space-y-3">
          {/* Profile Info */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-brand-purple text-white rounded-xl flex items-center justify-center">
                <User className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="font-bold text-slate-800">Cashier Terminal</p>
                <p className="text-xs text-slate-500">Anda login sebagai kasir</p>
              </div>
            </div>
          </div>

          {/* Support Center */}
          <button
            onClick={onOpenSupport}
            className="w-full flex items-center justify-between p-4 bg-slate-50 hover:bg-slate-100 rounded-2xl border border-slate-200 transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-blue-500 text-white rounded-xl flex items-center justify-center">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div className="text-left">
                <p className="font-bold text-slate-800">Support Center</p>
                <p className="text-xs text-slate-500">Bantuan & FAQ</p>
              </div>
            </div>
            <svg className="w-5 h-5 text-slate-400 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {/* Divider */}
          <div className="border-t border-slate-200 my-2"></div>

          {/* Logout Button */}
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-3 p-4 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl border border-red-200 transition-all font-bold"
          >
            <LogOut className="w-5 h-5" />
            Log Out
          </button>
        </div>
      </div>
    </div>
  );
}
