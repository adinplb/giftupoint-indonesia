import React from 'react';
import { useNavigate } from 'react-router-dom';
import BusinessSimulator from '../components/BusinessSimulator';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-white font-body">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-giftu-purple via-accent-mint to-expressive-blue text-gray-900 py-16 sm:py-20 md:py-28 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-heading font-extrabold mb-4 sm:mb-6 tracking-tight">
            GiftuPoint
          </h1>
          <p className="text-xl sm:text-2xl md:text-3xl font-heading font-medium mb-4 text-gray-800">
            Program Loyalitas Berbasis WhatsApp
          </p>
          <p className="text-base sm:text-lg md:text-xl mb-10 sm:mb-14 text-gray-700 max-w-xl mx-auto font-body">
            Personal • Simple • Automated • Human
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center px-4 sm:px-0">
            <button
              onClick={() => navigate('/get-started')}
              className="w-full sm:w-auto bg-gray-900 hover:bg-gray-800 text-white font-semibold py-4 px-10 rounded-full text-lg transition-all transform hover:scale-105 shadow-xl active:scale-95"
            >
              Mulai Sekarang
            </button>
            <button
              onClick={() => navigate('/login')}
              className="w-full sm:w-auto bg-white/90 hover:bg-white text-gray-900 font-semibold py-4 px-10 rounded-full text-lg transition-all transform hover:scale-105 shadow-lg active:scale-95"
            >
              Login Dashboard
            </button>
          </div>
        </div>
      </section>

      {/* Why Loyalty Program Section */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-bold text-center mb-8 sm:mb-12 text-gray-800 px-2">
            Mengapa Loyalty Program Adalah Investasi Terbaik?
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 md:gap-8 mb-10 sm:mb-14">
            <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg border-t-4 border-emerald-500 hover:shadow-xl transition-all hover:-translate-y-1">
              <div className="text-5xl sm:text-6xl font-extrabold text-emerald-500 mb-3">90%</div>
              <p className="text-gray-800 font-bold mb-2 text-base sm:text-lg">ROI Positif</p>
              <p className="text-sm text-gray-600">Program loyalitas rata-rata menghasilkan ROI 4.8x dari investasi</p>
            </div>

            <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg border-t-4 border-amber-400 hover:shadow-xl transition-all hover:-translate-y-1">
              <div className="text-5xl sm:text-6xl font-extrabold text-amber-500 mb-3">5x</div>
              <p className="text-gray-800 font-bold mb-2 text-base sm:text-lg">Lebih Mahal</p>
              <p className="text-sm text-gray-600">Biaya mendapatkan customer baru vs mempertahankan yang sudah ada</p>
            </div>

            <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-lg border-t-4 border-blue-500 hover:shadow-xl transition-all hover:-translate-y-1">
              <div className="text-5xl sm:text-6xl font-extrabold text-blue-500 mb-3">67%</div>
              <p className="text-gray-800 font-bold mb-2 text-base sm:text-lg">Lebih Banyak Belanja</p>
              <p className="text-sm text-gray-600">Returning customer vs customer baru dalam pengeluaran</p>
            </div>
          </div>

          <div className="bg-gradient-to-r from-gray-900 to-gray-800 text-white p-8 sm:p-10 rounded-2xl text-center shadow-xl">
            <p className="text-lg sm:text-xl md:text-2xl font-heading italic leading-relaxed">
              "80% revenue masa depan akan datang dari 20% customer yang sudah ada."
            </p>
            <p className="text-sm mt-4 text-gray-400 font-medium">— Gartner Research</p>
          </div>
        </div>
      </section>

      {/* App Fatigue Problem Section */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-8 sm:mb-12 text-gray-800 px-2">
            Masalah Aplikasi Loyalitas Tradisional: <span className="text-red-600 block sm:inline mt-1 sm:mt-0">App Fatigue</span>
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 mb-8 sm:mb-12">
            <div className="border-l-4 border-red-500 pl-4 sm:pl-6 py-2">
              <h3 className="text-lg sm:text-xl font-bold text-red-600 mb-2 sm:mb-3">"Download Aplikasi Lagi?"</h3>
              <p className="text-sm sm:text-base text-gray-700">
                <span className="font-bold">62%</span> pengguna smartphone menolak mengunduh aplikasi hanya untuk
                menyelesaikan transaksi. Memakan memori, kuota, dan waktu.
              </p>
            </div>

            <div className="border-l-4 border-red-500 pl-4 sm:pl-6 py-2">
              <h3 className="text-lg sm:text-xl font-bold text-red-600 mb-2 sm:mb-3">"Poin yang Terlupakan"</h3>
              <p className="text-sm sm:text-base text-gray-700">
                <span className="font-bold">25%</span> aplikasi hanya digunakan sekali setelah download.
                Retention rate setelah 30 hari hanya <span className="font-bold">2.6%</span> untuk Android.
              </p>
            </div>

            <div className="border-l-4 border-red-500 pl-4 sm:pl-6 py-2">
              <h3 className="text-lg sm:text-xl font-bold text-red-600 mb-2 sm:mb-3">"Notifikasi Diabaikan"</h3>
              <p className="text-sm sm:text-base text-gray-700">
                Push notification dari aplikasi biasa memiliki open rate hanya <span className="font-bold">~20%</span>.
                Customer lupa membuka aplikasi = kesempatan hilang.
              </p>
            </div>
          </div>

          <div className="bg-gradient-to-r from-teal-100 to-accent-mint p-6 sm:p-8 rounded-xl text-center">
            <div className="text-5xl sm:text-6xl font-bold text-teal-700 mb-3 sm:mb-4">97%</div>
            <p className="text-lg sm:text-xl text-gray-800 font-semibold">
              Konsumen sudah memiliki WhatsApp di handphone mereka
            </p>
            <p className="text-sm sm:text-base text-teal-700 mt-2">Tidak perlu download apapun lagi</p>
          </div>
        </div>
      </section>

      {/* Subscription Trap Section */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-center mb-8 sm:mb-12 text-gray-800 px-2">
            Masalah Model Berlangganan: <span className="text-red-600 block sm:inline mt-1 sm:mt-0">The Subscription Trap</span>
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
            {/* Traditional Model */}
            <div className="bg-white border-2 border-red-500 rounded-xl p-6 sm:p-8 hover:shadow-lg transition-shadow">
              <div className="flex items-center mb-4 sm:mb-6">
                <span className="text-3xl sm:text-4xl mr-3">❌</span>
                <h3 className="text-xl sm:text-2xl font-bold text-red-600">Model Tradisional</h3>
              </div>
              <ul className="space-y-2 sm:space-y-3 mb-4 sm:mb-6 text-sm sm:text-base">
                <li className="flex items-start">
                  <span className="text-red-500 mr-2 mt-1">•</span>
                  <span>Biaya tetap Rp 500K - 2Jt/bulan</span>
                </li>
                <li className="flex items-start">
                  <span className="text-red-500 mr-2 mt-1">•</span>
                  <span>Kontrak 6-12 bulan wajib</span>
                </li>
                <li className="flex items-start">
                  <span className="text-red-500 mr-2 mt-1">•</span>
                  <span>Bayar meski tidak ada transaksi</span>
                </li>
                <li className="flex items-start">
                  <span className="text-red-500 mr-2 mt-1">•</span>
                  <span>Data pelanggan tidak dimiliki</span>
                </li>
              </ul>
              <div className="bg-red-100 p-3 sm:p-4 rounded-lg text-center">
                <p className="font-bold text-red-700 text-sm sm:text-base">Total: Rp 6-24 Juta/tahun (FIXED)</p>
              </div>
            </div>

            {/* GiftuPoint Model */}
            <div className="bg-white border-2 border-green-500 rounded-xl p-6 sm:p-8 hover:shadow-lg transition-shadow">
              <div className="flex items-center mb-4 sm:mb-6">
                <span className="text-3xl sm:text-4xl mr-3">✓</span>
                <h3 className="text-xl sm:text-2xl font-bold text-green-600">Model GiftuPoint</h3>
              </div>
              <ul className="space-y-2 sm:space-y-3 mb-4 sm:mb-6 text-sm sm:text-base">
                <li className="flex items-start">
                  <span className="text-green-500 mr-2 mt-1">•</span>
                  <span className="font-semibold">Hanya 2% dari transaksi</span>
                </li>
                <li className="flex items-start">
                  <span className="text-green-500 mr-2 mt-1">•</span>
                  <span>Tanpa kontrak jangka panjang</span>
                </li>
                <li className="flex items-start">
                  <span className="text-green-500 mr-2 mt-1">•</span>
                  <span>Tidak ada transaksi = tidak bayar</span>
                </li>
                <li className="flex items-start">
                  <span className="text-green-500 mr-2 mt-1">•</span>
                  <span>Data pelanggan milik Anda 100%</span>
                </li>
              </ul>
              <div className="bg-green-600 p-3 sm:p-4 rounded-lg text-center">
                <p className="font-bold text-white text-base sm:text-lg">Bayar hanya saat ada hasil!</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Solution Section */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-bold text-center mb-3 sm:mb-4 text-giftu-purple">
            Solusi: GiftuPoint
          </h2>
          <p className="text-center font-body text-base sm:text-lg md:text-xl text-gray-600 mb-8 sm:mb-12 px-2">
            Program loyalitas via WhatsApp - model pay-per-success
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {/* For Customers */}
            <div className="bg-gradient-to-br from-expressive-green/20 to-accent-mint/30 p-6 sm:p-8 rounded-xl border-2 border-expressive-green hover:shadow-lg transition-shadow">
              <div className="text-3xl sm:text-4xl mb-3 sm:mb-4">💚</div>
              <h3 className="text-xl sm:text-2xl font-heading font-bold text-expressive-green mb-4 sm:mb-6">Untuk Pelanggan Anda</h3>
              <div className="space-y-3 sm:space-y-4">
                <div>
                  <h4 className="font-bold text-gray-800 text-sm sm:text-base">Tanpa Download</h4>
                  <p className="text-xs sm:text-sm text-gray-600">Cukup pakai WhatsApp yang sudah ada</p>
                </div>
                <div>
                  <h4 className="font-bold text-gray-800 text-sm sm:text-base">Hadiah Instan</h4>
                  <p className="text-xs sm:text-sm text-gray-600">Notifikasi poin real-time = dopamine hit</p>
                </div>
                <div>
                  <h4 className="font-bold text-gray-800 text-sm sm:text-base">Rasa Dihargai</h4>
                  <p className="text-xs sm:text-sm text-gray-600">Apresiasi personal, bukan sekadar transaksi</p>
                </div>
              </div>
              <div className="mt-4 sm:mt-6 bg-expressive-green/30 p-3 rounded-lg text-center">
                <p className="font-body font-bold text-gray-800 text-sm sm:text-base">98% open rate vs 21% email</p>
              </div>
            </div>

            {/* For Business Owners */}
            <div className="bg-gradient-to-br from-giftu-purple/20 to-accent-mint/30 p-6 sm:p-8 rounded-xl border-2 border-giftu-purple hover:shadow-lg transition-shadow">
              <div className="text-3xl sm:text-4xl mb-3 sm:mb-4">📊</div>
              <h3 className="text-xl sm:text-2xl font-heading font-bold text-giftu-purple mb-4 sm:mb-6">Untuk Business Owner</h3>
              <div className="space-y-3 sm:space-y-4">
                <div>
                  <h4 className="font-bold text-gray-800 text-sm sm:text-base">Data 100% Milik Anda</h4>
                  <p className="text-xs sm:text-sm text-gray-600">Nama, No. WA, histori transaksi</p>
                </div>
                <div>
                  <h4 className="font-bold text-gray-800 text-sm sm:text-base">Biaya Fair: Hanya 2%</h4>
                  <p className="text-xs sm:text-sm text-gray-600">Bayar saat ada hasil. No result = no fee.</p>
                </div>
                <div>
                  <h4 className="font-bold text-gray-800 text-sm sm:text-base">Retensi Otomatis</h4>
                  <p className="text-xs sm:text-sm text-gray-600">Sistem bekerja 24/7 menarik pelanggan kembali</p>
                </div>
              </div>
              <div className="mt-4 sm:mt-6 bg-giftu-purple p-3 rounded-lg text-center">
                <p className="font-body font-bold text-white text-sm sm:text-base">68% repeat purchase rate</p>
              </div>
            </div>

            {/* Owner-Customer Relationship */}
            <div className="bg-gradient-to-br from-expressive-yellow/30 to-expressive-coral/20 p-6 sm:p-8 rounded-xl border-2 border-expressive-yellow hover:shadow-lg transition-shadow">
              <div className="text-3xl sm:text-4xl mb-3 sm:mb-4">📱</div>
              <h3 className="text-xl sm:text-2xl font-heading font-bold text-gray-800 mb-4 sm:mb-6">Relasi Owner-Customer</h3>
              <div className="space-y-3 sm:space-y-4">
                <div>
                  <h4 className="font-bold text-gray-800 text-sm sm:text-base">Broadcast Satu Arah</h4>
                  <p className="text-xs sm:text-sm text-gray-600">Kirim promo massal tanpa ribet balas chat</p>
                </div>
                <div>
                  <h4 className="font-bold text-gray-800 text-sm sm:text-base">Tombol Aksi (CTA)</h4>
                  <p className="text-xs sm:text-sm text-gray-600">1 klik untuk lihat info atau klaim reward</p>
                </div>
                <div>
                  <h4 className="font-bold text-gray-800 text-sm sm:text-base">Tanpa Spam Chat</h4>
                  <p className="text-xs sm:text-sm text-gray-600">Info penting saja, tidak bisa chat balik</p>
                </div>
              </div>
              <div className="mt-4 sm:mt-6 bg-expressive-yellow p-3 rounded-lg text-center">
                <p className="font-body font-bold text-gray-900 text-sm sm:text-base">45-60% conversion rate</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Business Simulator */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-gradient-to-br from-gray-50 to-giftu-purple/10">
        <div className="max-w-6xl mx-auto">
          <BusinessSimulator />
        </div>
      </section>

      {/* Business Impact Simulation */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-bold text-center mb-8 sm:mb-12 text-gray-800">
            Simulasi Dampak Bisnis
          </h2>
          <p className="text-center font-body text-sm sm:text-base text-gray-600 mb-6 sm:mb-8">
            Contoh: Coffee Shop omzet Rp 50 juta/bulan
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 mb-6 sm:mb-8">
            <div className="bg-white p-6 sm:p-8 rounded-xl shadow-md">
              <h3 className="text-lg sm:text-xl font-bold text-red-600 mb-4">Tanpa Program Loyalitas</h3>
              <div className="space-y-3 text-sm sm:text-base">
                <div className="flex justify-between">
                  <span className="text-gray-600">Repeat Rate</span>
                  <span className="font-bold">~20%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Revenue dari Repeat</span>
                  <span className="font-bold">Rp 10 Jt</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Data Pelanggan</span>
                  <span className="font-bold text-red-600">Tidak Ada</span>
                </div>
              </div>
            </div>

            <div className="bg-white p-6 sm:p-8 rounded-xl shadow-md border-2 border-green-500">
              <h3 className="text-lg sm:text-xl font-bold text-green-600 mb-4">Dengan GiftuPoint (6 bulan)</h3>
              <div className="space-y-3 text-sm sm:text-base">
                <div className="flex justify-between">
                  <span className="text-gray-600">Repeat Rate</span>
                  <span className="font-bold text-green-600">~45%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Revenue dari Repeat</span>
                  <span className="font-bold text-green-600">Rp 22.5Jt</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Database</span>
                  <span className="font-bold text-green-600">500+ kontak</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-teal-700 text-white p-6 sm:p-8 rounded-xl">
            <h3 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-center">KALKULASI ROI:</h3>
            <div className="space-y-3 max-w-2xl mx-auto text-sm sm:text-base">
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-0">
                <span>(A) Tambahan Revenue/Tahun</span>
                <span className="font-bold">+ Rp 150.000.000</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-0">
                <span>(B) Biaya GiftuPoint/Tahun</span>
                <span className="font-bold">Rp 15.000.000</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between border-t-2 border-teal-500 pt-3 gap-1 sm:gap-0">
                <span>(C) Net Profit Tambahan (A-B)</span>
                <span className="font-bold">= Rp 135.000.000</span>
              </div>
            </div>
            <div className="mt-6 sm:mt-8 bg-yellow-500 p-4 sm:p-6 rounded-xl text-center">
              <p className="text-gray-900 font-semibold mb-2 text-sm sm:text-base">ROI = Revenue / Biaya</p>
              <p className="text-5xl sm:text-6xl font-bold text-gray-900">10x</p>
              <p className="text-gray-900 mt-2 text-sm sm:text-base">Setiap Rp 1 yang dikeluarkan menghasilkan Rp 10</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-bold text-center mb-8 sm:mb-12 text-gray-800">
            Cara Kerja GiftuPoint
          </h2>
          <p className="text-center font-body text-sm sm:text-base text-gray-600 mb-8 sm:mb-12">
            Sederhana, otomatis dan terintegrasi dengan WhatsApp
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 mb-8 sm:mb-12">
            <div className="text-center">
              <div className="w-14 h-14 sm:w-20 sm:h-20 bg-giftu-purple text-white rounded-full flex items-center justify-center text-xl sm:text-3xl font-body font-bold mx-auto mb-3 sm:mb-4">
                1
              </div>
              <h3 className="font-heading font-bold text-sm sm:text-lg mb-1 sm:mb-2">Pelanggan Beli</h3>
              <p className="text-xs sm:text-sm font-body text-gray-600">Kasir input nomor HP</p>
            </div>
            <div className="text-center">
              <div className="w-14 h-14 sm:w-20 sm:h-20 bg-expressive-green text-white rounded-full flex items-center justify-center text-xl sm:text-3xl font-body font-bold mx-auto mb-3 sm:mb-4">
                2
              </div>
              <h3 className="font-heading font-bold text-sm sm:text-lg mb-1 sm:mb-2">Poin Otomatis</h3>
              <p className="text-xs sm:text-sm font-body text-gray-600">WhatsApp notifikasi</p>
            </div>
            <div className="text-center">
              <div className="w-14 h-14 sm:w-20 sm:h-20 bg-expressive-yellow text-gray-900 rounded-full flex items-center justify-center text-xl sm:text-3xl font-body font-bold mx-auto mb-3 sm:mb-4">
                3
              </div>
              <h3 className="font-heading font-bold text-sm sm:text-lg mb-1 sm:mb-2">Tukar Reward</h3>
              <p className="text-xs sm:text-sm font-body text-gray-600">Poin ditukar hadiah</p>
            </div>
            <div className="text-center">
              <div className="w-14 h-14 sm:w-20 sm:h-20 bg-accent-mint text-gray-900 rounded-full flex items-center justify-center text-xl sm:text-3xl font-body font-bold mx-auto mb-3 sm:mb-4">
                4
              </div>
              <h3 className="font-heading font-bold text-sm sm:text-lg mb-1 sm:mb-2">Repeat Order!</h3>
              <p className="text-xs sm:text-sm font-body text-gray-600">Pelanggan kembali</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            <div className="bg-giftu-purple/10 p-4 sm:p-6 rounded-xl text-center">
              <div className="text-xl sm:text-3xl font-body font-bold text-giftu-purple mb-1 sm:mb-2">1 Hari</div>
              <p className="text-xs sm:text-sm font-body text-gray-600">Setup cepat</p>
            </div>
            <div className="bg-expressive-green/10 p-4 sm:p-6 rounded-xl text-center">
              <div className="text-xl sm:text-3xl font-body font-bold text-expressive-green mb-1 sm:mb-2">0 App</div>
              <p className="text-xs sm:text-sm font-body text-gray-600">Tanpa download</p>
            </div>
            <div className="bg-expressive-blue/10 p-4 sm:p-6 rounded-xl text-center">
              <div className="text-xl sm:text-3xl font-body font-bold text-expressive-blue mb-1 sm:mb-2">100%</div>
              <p className="text-xs sm:text-sm font-body text-gray-600">Data milik Anda</p>
            </div>
            <div className="bg-accent-mint/20 p-4 sm:p-6 rounded-xl text-center">
              <div className="text-xl sm:text-3xl font-body font-bold text-teal-600 mb-1 sm:mb-2">24/7</div>
              <p className="text-xs sm:text-sm font-body text-gray-600">Support</p>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 bg-gradient-to-br from-giftu-purple via-accent-mint to-expressive-blue text-gray-900">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-bold mb-4 sm:mb-6 leading-tight">
            Tingkatkan Retensi Bisnis Anda Tanpa Risiko.
          </h2>
          <p className="text-base sm:text-lg md:text-xl font-body mb-6 sm:mb-8 px-2">
            Bayar hanya 2% saat ada hasil. Tidak ada biaya bulanan tetap. Data pelanggan 100% milik Anda.
          </p>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 md:gap-6 mb-8 sm:mb-12">
            <div className="bg-white bg-opacity-70 backdrop-blur-sm p-4 sm:p-6 rounded-xl shadow-lg">
              <div className="text-2xl sm:text-3xl md:text-4xl font-body font-bold mb-1 sm:mb-2 text-giftu-purple">98%</div>
              <p className="text-xs sm:text-sm font-body text-gray-700">Open Rate</p>
            </div>
            <div className="bg-white bg-opacity-70 backdrop-blur-sm p-4 sm:p-6 rounded-xl shadow-lg">
              <div className="text-2xl sm:text-3xl md:text-4xl font-body font-bold mb-1 sm:mb-2 text-expressive-green">68%</div>
              <p className="text-xs sm:text-sm font-body text-gray-700">Repeat Rate</p>
            </div>
            <div className="bg-white bg-opacity-70 backdrop-blur-sm p-4 sm:p-6 rounded-xl shadow-lg">
              <div className="text-2xl sm:text-3xl md:text-4xl font-body font-bold mb-1 sm:mb-2 text-expressive-blue">4.8x</div>
              <p className="text-xs sm:text-sm font-body text-gray-700">Avg. ROI</p>
            </div>
            <div className="bg-white bg-opacity-70 backdrop-blur-sm p-4 sm:p-6 rounded-xl shadow-lg">
              <div className="text-2xl sm:text-3xl md:text-4xl font-body font-bold mb-1 sm:mb-2 text-expressive-coral">2%</div>
              <p className="text-xs sm:text-sm font-body text-gray-700">Biaya Fair</p>
            </div>
          </div>

          <button
            onClick={() => navigate('/get-started')}
            className="w-full sm:w-auto bg-gray-900 hover:bg-gray-800 text-white font-semibold py-4 px-12 rounded-full text-lg transition-all transform hover:scale-105 shadow-xl active:scale-95"
          >
            Jadwalkan Demo Gratis
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8 px-4">
        <div className="max-w-6xl mx-auto text-center">
          <p className="text-lg font-heading font-bold mb-2">GiftuPoint</p>
          <p className="text-sm text-gray-400 mb-4">Program Loyalitas Berbasis WhatsApp</p>
          <div className="border-t border-gray-800 pt-4">
            <p className="text-xs text-gray-500">
              © 2025 PT. NEXAOPS SOLUSI LOYALITAS DIGITAL. All rights reserved.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
