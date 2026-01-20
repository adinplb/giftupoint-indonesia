import { Info, Clock, Gift, Shield } from 'lucide-react';

export default function PointRulesView() {
  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="text-center md:text-left px-4">
        <h3 className="text-3xl font-black text-slate-800 tracking-tight uppercase">POINT RULES</h3>
        <p className="text-sm text-slate-500 mt-2 font-medium">
          Ketentuan program loyalti GiftuPoint.
        </p>
      </div>

      {/* Default Rule Notice */}
      <div className="bg-[#0F172A] rounded-[2rem] border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h5 className="text-xl font-black tracking-tight uppercase">BASE RULE ALWAYS ACTIVE</h5>
          <p className="text-slate-400 text-sm mt-1">
            Setiap transaksi Rp 10.000 otomatis mendapatkan 1 Poin Dasar.
          </p>
        </div>
        <div className="bg-brand-teal/20 px-6 py-4 rounded-2xl border-2 border-brand-teal/50 text-center">
          <p className="text-[10px] font-black uppercase tracking-widest text-brand-teal">Base Rate</p>
          <p className="text-2xl font-black">1 Point / 10K</p>
        </div>
      </div>

      {/* Point Information Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Cara Mendapatkan Point */}
        <div className="bg-white rounded-[2rem] border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-3 h-full bg-brand-teal"></div>
          <h5 className="text-lg font-black text-slate-800 uppercase mb-4 pl-4">CARA MENDAPATKAN POINT</h5>
          <ul className="space-y-2 text-sm text-slate-600 pl-4">
            <li className="flex items-start gap-2">
              <span className="text-brand-teal font-black">•</span>
              <span>Pembulatan ke bawah (contoh: Rp 25.000 = 2 point, Rp 29.000 = 2 point)</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-teal font-black">•</span>
              <span>Minimum transaksi untuk mendapat point: <strong>Rp 10.000</strong></span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-teal font-black">•</span>
              <span>Point diberikan setelah transaksi selesai dan pembayaran lunas</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-teal font-black">•</span>
              <span>Transaksi yang dibatalkan atau refund tidak mendapatkan point</span>
            </li>
          </ul>
        </div>

        {/* Masa Berlaku Point */}
        <div className="bg-white rounded-[2rem] border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-3 h-full bg-amber-500"></div>
          <h5 className="text-lg font-black text-slate-800 uppercase mb-4 pl-4">MASA BERLAKU POINT</h5>
          <ul className="space-y-2 text-sm text-slate-600 pl-4">
            <li className="flex items-start gap-2">
              <span className="text-amber-500 font-black">•</span>
              <span>Point berlaku selama <strong>12 bulan</strong> sejak perolehan</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-500 font-black">•</span>
              <span>Point hangus otomatis setelah masa berlaku</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-amber-500 font-black">•</span>
              <span>Point expired tidak dapat dikembalikan</span>
            </li>
          </ul>
          <div className="mt-4 pl-4 p-3 bg-amber-50 rounded-xl border-2 border-amber-200">
            <p className="text-xs font-bold text-amber-700 uppercase">WhatsApp Reminder:</p>
            <p className="text-xs text-amber-600">30 hari & 7 hari sebelum hangus</p>
          </div>
        </div>

        {/* Cara Menukarkan Point */}
        <div className="bg-white rounded-[2rem] border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-3 h-full bg-brand-purple"></div>
          <h5 className="text-lg font-black text-slate-800 uppercase mb-4 pl-4">CARA MENUKARKAN POINT</h5>
          <ul className="space-y-2 text-sm text-slate-600 pl-4">
            <li className="flex items-start gap-2">
              <span className="text-brand-purple font-black">•</span>
              <span>Minimum penukaran: <strong>25 point</strong></span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-purple font-black">•</span>
              <span>Nilai tukar point ditentukan oleh masing-masing merchant</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-purple font-black">•</span>
              <span>Penukaran point tidak dapat dibatalkan setelah dikonfirmasi</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-purple font-black">•</span>
              <span>Point tidak dapat ditukar dengan uang tunai</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-purple font-black">•</span>
              <span>Sisa point tetap tersimpan di akun member</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-brand-purple font-black">•</span>
              <span>Penukaran point tidak dapat digabungkan dengan promo/diskon lain</span>
            </li>
          </ul>
        </div>

        {/* Keamanan & Privasi */}
        <div className="bg-white rounded-[2rem] border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-3 h-full bg-slate-700"></div>
          <h5 className="text-lg font-black text-slate-800 uppercase mb-4 pl-4">KEAMANAN & PRIVASI</h5>
          <ul className="space-y-2 text-sm text-slate-600 pl-4">
            <li className="flex items-start gap-2">
              <span className="text-slate-700 font-black">•</span>
              <span>GiftuPoint berhak membatalkan point jika ditemukan kecurangan atau manipulasi transaksi</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-slate-700 font-black">•</span>
              <span>Data member disimpan aman dan hanya digunakan untuk komunikasi loyalitas terkait</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
