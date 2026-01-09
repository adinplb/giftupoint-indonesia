import { useToast } from '../components/Toast';

export default function AccountView({ user, businessName, accessCode, onLogout }) {
  const toast = useToast();

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="h-12 w-12 bg-slate-800 text-white rounded-full flex items-center justify-center">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </div>
        <div>
          <h2 className="text-xl font-black text-slate-800">Account</h2>
          <p className="text-sm text-slate-500">Informasi akun dan pengaturan kasir</p>
        </div>
      </div>

      {/* Access Code Card */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-2xl text-white shadow-2xl">
        <div className="flex items-start justify-between mb-4">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">
              🔑 Kode Akses Kasir
            </p>
            <p className="text-xs text-slate-300">
              Berikan kode ini kepada kasir untuk login ke sistem
            </p>
          </div>
          <div className="bg-emerald-500/10 p-2 rounded-xl flex-shrink-0 ml-3">
            <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-2xl md:text-3xl font-black tracking-widest text-emerald-400">
            {accessCode || 'Loading...'}
          </span>
          <button
            onClick={() => {
              navigator.clipboard.writeText(accessCode || '');
              toast.success('Token disalin ke clipboard!');
            }}
            className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-all flex-shrink-0"
            title="Salin token"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
            </svg>
          </button>
        </div>
      </div>

      {/* Account Info Grid */}
      <div className="space-y-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
            Nama Bisnis
          </p>
          <p className="text-lg font-black text-slate-800 truncate" title={businessName}>{businessName}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
            Email Owner
          </p>
          <p className="text-sm font-bold text-slate-800 break-all" title={user?.email || '-'}>{user?.email || '-'}</p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
            Tipe Akun
          </p>
          <span className="inline-flex px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-black uppercase">
            {user?.role || 'Owner'}
          </span>
        </div>
      </div>

      {/* Info Section */}
      <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6">
        <h4 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
          <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          💡 Tips Keamanan
        </h4>
        <ul className="space-y-2 text-sm text-slate-700">
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-1">•</span>
            <span>Token akses digunakan oleh kasir untuk login ke sistem</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-1">•</span>
            <span>Jangan bagikan token ke orang yang tidak berkepentingan</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-blue-500 mt-1">•</span>
            <span>Untuk mengubah informasi akun, hubungi support kami</span>
          </li>
        </ul>
      </div>

      {/* Logout Button */}
      <button
        onClick={onLogout}
        className="w-full flex items-center justify-center gap-3 p-4 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl border border-red-200 transition-all font-bold"
      >
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
        Keluar dari Akun
      </button>
    </div>
  );
}
