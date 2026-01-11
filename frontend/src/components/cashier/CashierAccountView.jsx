import { LogOut, Copy, Check, Store, Key } from 'lucide-react';
import { useState } from 'react';

export default function CashierAccountView({ businessName, accessCode, onLogout }) {
  const [copied, setCopied] = useState(false);

  const handleCopyAccessCode = () => {
    navigator.clipboard.writeText(accessCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-lg mx-auto animate-in fade-in duration-500">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-6 text-center">
          <div className="w-20 h-20 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Store className="w-10 h-10 text-white" />
          </div>
          <h2 className="text-xl font-black text-white">{businessName}</h2>
          <p className="text-slate-400 text-sm mt-1">Cashier Terminal</p>
        </div>

        {/* Access Code Section */}
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-3 mb-3">
            <Key className="w-5 h-5 text-teal-600" />
            <span className="text-sm font-bold text-slate-700">Access Code</span>
          </div>
          <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between">
            <span className="text-2xl font-black tracking-widest text-slate-800">
              {accessCode || '------'}
            </span>
            <button
              onClick={handleCopyAccessCode}
              className="p-2 bg-white rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition-all"
              title="Copy Access Code"
            >
              {copied ? (
                <Check className="w-5 h-5 text-emerald-600" />
              ) : (
                <Copy className="w-5 h-5" />
              )}
            </button>
          </div>
          <p className="text-xs text-slate-400 mt-2">
            Gunakan kode ini untuk login ke kasir terminal dari perangkat lain
          </p>
        </div>

        {/* Info */}
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
          <div className="text-center">
            <p className="text-sm text-slate-500">
              Anda login sebagai <span className="font-bold text-slate-700">Kasir</span>
            </p>
          </div>
        </div>

        {/* Logout Button */}
        <div className="p-6">
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-3 py-4 bg-red-50 text-red-600 rounded-2xl font-bold hover:bg-red-100 transition-all border border-red-100"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
