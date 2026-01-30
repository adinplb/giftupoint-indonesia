export default function SupportView() {
  return (
    <div className="space-y-4 sm:space-y-6 max-w-4xl mx-auto">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-r from-teal-500 via-emerald-500 to-teal-600 p-4 sm:p-6 text-white shadow-xl">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-emerald-400/20 blur-2xl"></div>
        <div className="relative flex items-center gap-3 sm:gap-4">
          <div className="bg-white/20 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl backdrop-blur-sm">
            <svg className="w-6 h-6 sm:w-7 sm:h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">Support Center</h2>
            <p className="text-teal-100 mt-0.5 text-sm sm:text-base">Ada pertanyaan? Tim kami siap membantu!</p>
          </div>
        </div>
      </div>

      {/* Contact Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        <div className="relative overflow-hidden p-4 sm:p-6 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-xl sm:rounded-2xl text-white shadow-lg shadow-teal-500/20">
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-2xl"></div>
          <div className="relative">
            <h4 className="font-bold text-lg mb-2">Chat via WhatsApp</h4>
            <p className="text-sm text-teal-50 mb-4">Respon cepat dalam hitungan menit! 💬</p>
            <a
              href="https://wa.me/6281255411444"
              target="_blank"
              rel="noopener noreferrer"
              className="btn-modern inline-flex items-center gap-2 bg-white text-teal-600 px-4 py-2.5 rounded-xl font-bold text-sm hover:bg-teal-50 transition-all shadow-lg"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
              Chat Support
            </a>
          </div>
        </div>

        <div className="p-4 sm:p-6 bg-white rounded-xl sm:rounded-2xl border border-slate-200/80 shadow-sm stat-card" style={{'--stat-color': '#64748B'}}>
          <h4 className="font-bold text-base sm:text-lg mb-2 text-slate-800">Kirim Email</h4>
          <p className="text-xs sm:text-sm text-slate-600 mb-4">Untuk pertanyaan teknis atau detail lainnya</p>
          <a
            href="mailto:nexaops.app@gmail.com"
            className="btn-modern inline-flex items-center gap-2 bg-gradient-to-r from-slate-700 to-slate-800 text-white px-4 py-2.5 rounded-xl font-bold text-sm hover:from-slate-800 hover:to-slate-900 transition-all shadow-md"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            Kirim Email
          </a>
        </div>
      </div>

      {/* FAQ Section */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-xl sm:rounded-2xl p-4 sm:p-6">
        <h4 className="font-black text-slate-800 mb-3 sm:mb-4 flex items-center gap-2 text-sm sm:text-base">❓ Pertanyaan yang Sering Ditanyakan</h4>
        <div className="space-y-2 sm:space-y-3 text-sm">
          <details className="group bg-white rounded-lg sm:rounded-xl p-3 sm:p-4 shadow-sm border border-slate-100">
            <summary className="font-bold text-slate-700 cursor-pointer list-none flex justify-between items-center">
              Bagaimana cara menambahkan kasir?
              <svg className="w-5 h-5 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </summary>
            <p className="text-slate-600 mt-3 leading-relaxed">Bagikan Access Code yang ada di dashboard ke kasir Anda. Mereka bisa login menggunakan token tersebut.</p>
          </details>
          <details className="group bg-white rounded-xl p-4 shadow-sm border border-slate-100">
            <summary className="font-bold text-slate-700 cursor-pointer list-none flex justify-between items-center">
              Bagaimana cara customer mendapat poin?
              <svg className="w-5 h-5 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </summary>
            <p className="text-slate-600 mt-3 leading-relaxed">Setiap transaksi yang dicatat, customer otomatis mendapat poin. Poin dikirim via WhatsApp secara otomatis.</p>
          </details>
          <details className="group bg-white rounded-xl p-4 shadow-sm border border-slate-100">
            <summary className="font-bold text-slate-700 cursor-pointer list-none flex justify-between items-center">
              Bagaimana cara redeem reward?
              <svg className="w-5 h-5 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </summary>
            <p className="text-slate-600 mt-3 leading-relaxed">Customer bisa redeem reward langsung via WhatsApp atau melalui kasir di toko Anda.</p>
          </details>
        </div>
      </div>

      {/* Important Info */}
      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl p-6">
        <h4 className="font-black text-slate-800 mb-3 flex items-center gap-2">
          <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          Important Info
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
            <span>Untuk mengubah informasi akun, klik tombol Account di header</span>
          </li>
        </ul>
      </div>

      {/* Security Tips Section */}
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6">
        <h4 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
          <svg className="w-5 h-5 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
          </svg>
          Security Tips
        </h4>
        <ul className="space-y-3 text-sm text-slate-700">
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-5 h-5 bg-amber-200 text-amber-700 rounded-full flex items-center justify-center text-xs font-bold">1</span>
            <span><strong>Jaga Kerahasiaan Token:</strong> Token akses (Access Code) digunakan kasir untuk login. Hanya berikan kepada staff yang berwenang.</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-5 h-5 bg-amber-200 text-amber-700 rounded-full flex items-center justify-center text-xs font-bold">2</span>
            <span><strong>Password Aman:</strong> Gunakan password yang kuat dan berbeda dari akun lainnya.</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-5 h-5 bg-amber-200 text-amber-700 rounded-full flex items-center justify-center text-xs font-bold">3</span>
            <span><strong>Logout Setelah Selesai:</strong> Selalu logout dari perangkat bersama atau publik.</span>
          </li>
          <li className="flex items-start gap-3">
            <span className="flex-shrink-0 w-5 h-5 bg-amber-200 text-amber-700 rounded-full flex items-center justify-center text-xs font-bold">4</span>
            <span><strong>Perbarui Data Kontak:</strong> Pastikan email dan nomor WhatsApp selalu up-to-date untuk menerima notifikasi penting.</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
