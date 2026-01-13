import { LogOut, Store } from 'lucide-react';

export default function CashierAccountView({ businessName, onLogout }) {
  return (
    <div className="max-w-lg mx-auto animate-in fade-in duration-500">
      <div className="bg-white rounded-3xl shadow-xl border-2 border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-br from-[#0F172A] to-slate-900 p-6 text-center">
          <div className="w-20 h-20 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Store className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-xl font-black text-white">{businessName}</h2>
          <p className="text-brand-teal text-sm font-bold mt-1">Cashier Terminal</p>
        </div>

        {/* Info */}
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
          <div className="text-center">
            <p className="text-sm text-slate-500">
              Anda login sebagai <span className="font-bold text-brand-purple">Kasir</span>
            </p>
          </div>
        </div>

        {/* Logout Button */}
        <div className="p-6">
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-3 py-4 bg-red-50 text-red-600 rounded-2xl font-bold hover:bg-red-100 transition-all border-2 border-red-100"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
