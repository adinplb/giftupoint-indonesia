import { Info, Clock, Gift, Shield, Check } from 'lucide-react';

export default function PointRulesView() {
  return (
    <div className="max-w-4xl mx-auto space-y-4 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="text-center md:text-left px-2 sm:px-4">
        <h3 className="text-xl sm:text-3xl font-black text-slate-800 tracking-tight uppercase">POINT RULES</h3>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 sm:mt-2 font-medium">
          Ketentuan program loyalti GiftuPoint.
        </p>
      </div>

      {/* Point Information Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-6">
        {/* Cara Mendapatkan Point */}
        <div className="bg-white rounded-2xl sm:rounded-[2rem] border-4 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[8px_8px_0_#1e1e1e] p-4 sm:p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-2 sm:w-3 h-full bg-brand-teal"></div>
          <h5 className="text-base sm:text-lg font-black text-slate-800 uppercase mb-3 sm:mb-4 pl-3 sm:pl-4">CARA MENDAPATKAN POINT</h5>
          <ul className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-slate-600 pl-3 sm:pl-4">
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
        <div className="bg-white rounded-2xl sm:rounded-[2rem] border-4 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[8px_8px_0_#1e1e1e] p-4 sm:p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-2 sm:w-3 h-full bg-emerald-500"></div>
          <h5 className="text-base sm:text-lg font-black text-slate-800 uppercase mb-3 sm:mb-4 pl-3 sm:pl-4">MASA BERLAKU POINT</h5>
          <ul className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-slate-600 pl-3 sm:pl-4">
            <li className="flex items-start gap-2">
              <span className="text-emerald-500 font-black">•</span>
              <span>Point <strong>tidak pernah hangus</strong> selama akun aktif</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-500 font-black">•</span>
              <span>Point dapat digunakan kapan saja tanpa batas waktu</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-emerald-500 font-black">•</span>
              <span>Point akan hangus jika akun pelanggan dinonaktifkan</span>
            </li>
          </ul>
          <div className="mt-3 sm:mt-4 pl-3 sm:pl-4 p-2 sm:p-3 bg-emerald-50 rounded-xl border-2 border-emerald-200">
            <p className="text-[10px] sm:text-xs font-bold text-emerald-700 uppercase flex items-center gap-1"><Check className="w-3 h-3" /> Point Aman!</p>
            <p className="text-[10px] sm:text-xs text-emerald-600">Selama akun aktif, point Anda aman tersimpan</p>
          </div>
        </div>

        {/* Cara Menukarkan Point */}
        <div className="bg-white rounded-2xl sm:rounded-[2rem] border-4 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[8px_8px_0_#1e1e1e] p-4 sm:p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-2 sm:w-3 h-full bg-brand-purple"></div>
          <h5 className="text-base sm:text-lg font-black text-slate-800 uppercase mb-3 sm:mb-4 pl-3 sm:pl-4">CARA MENUKARKAN POINT</h5>
          <ul className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-slate-600 pl-3 sm:pl-4">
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
        <div className="bg-white rounded-2xl sm:rounded-[2rem] border-4 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[8px_8px_0_#1e1e1e] p-4 sm:p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-2 sm:w-3 h-full bg-slate-700"></div>
          <h5 className="text-base sm:text-lg font-black text-slate-800 uppercase mb-3 sm:mb-4 pl-3 sm:pl-4">KEAMANAN & PRIVASI</h5>
          <ul className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-slate-600 pl-3 sm:pl-4">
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
