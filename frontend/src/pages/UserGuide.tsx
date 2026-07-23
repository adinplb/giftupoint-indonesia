import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen } from 'lucide-react';
import Navbar from '../components/Navbar';

export default function UserGuide() {
  const navigate = useNavigate();
  const onBackToHome = () => { navigate('/'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const onOpenCheckout = () => navigate('/?openRegistration=1');

  return (
    <div className="min-h-screen bg-brand-bg text-slate-900 font-sans antialiased">
      <Navbar />
      <div className="pt-28 pb-20 bg-brand-bg min-h-screen text-slate-900">
        <div className="mx-auto max-w-[1440px] px-[clamp(16px,5vw,96px)]">

          <button
            onClick={onBackToHome}
            className="inline-flex items-center space-x-2 text-sm font-bold text-slate-500 hover:text-brand-primary mb-8 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Beranda</span>
          </button>

          <div className="max-w-4xl text-left space-y-4 mb-16">
            <span className="inline-flex items-center space-x-1.5 rounded-full bg-teal-500/10 px-3.5 py-1 text-xs font-bold text-teal-600">
              <BookOpen className="h-3.5 w-3.5 text-teal-500" />
              <span>Panduan Langkah demi Langkah</span>
            </span>
            <h1 className="font-poppins text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-tight">
              Panduan Pengguna Giftupoint
            </h1>
            <p className="text-base md:text-lg text-slate-600 max-w-[80ch] leading-relaxed">
              Ikuti panduan mudah di bawah ini untuk mengonfigurasi dan mengoperasikan program loyalitas berbasis WhatsApp Anda dalam hitungan menit saja.
            </p>
          </div>

          {/* Step List Card */}
          <div className="max-w-3xl mx-auto space-y-8 text-left mb-16">

            <div className="bg-white border border-slate-200/50 rounded-3xl p-6 sm:p-8 shadow-sm flex items-start space-x-5 relative overflow-hidden">
              <div className="h-12 w-12 rounded-full bg-brand-primary text-white font-poppins font-black flex items-center justify-center text-lg shrink-0">
                01
              </div>
              <div>
                <h3 className="font-poppins font-bold text-slate-900 text-lg">Daftar & Pilih Paket Token</h3>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                  Pertama-tama, daftarkan data bisnis dan nomor WhatsApp resmi outlet Anda melalui form pendaftaran. Pilih paket kuota token (misal paket Pemikat, Penglaris, atau Primadona) sesuai kapasitas transaksi harian toko Anda.
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/50 rounded-3xl p-6 sm:p-8 shadow-sm flex items-start space-x-5 relative overflow-hidden">
              <div className="h-12 w-12 rounded-full bg-brand-primary text-white font-poppins font-black flex items-center justify-center text-lg shrink-0">
                02
              </div>
              <div>
                <h3 className="font-poppins font-bold text-slate-900 text-lg">Konfigurasi Aturan Poin & Katalog Hadiah</h3>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                  Buka panel dashboard merchant Anda untuk mengatur besaran poin belanja (misal: belanja kelipatan Rp 10.000 berhak mendapatkan 1 poin). Masukkan foto hadiah menarik, bonus sambutan member baru, dan jumlah poin yang diperlukan untuk penukaran hadiah.
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/50 rounded-3xl p-6 sm:p-8 shadow-sm flex items-start space-x-5 relative overflow-hidden">
              <div className="h-12 w-12 rounded-full bg-brand-primary text-white font-poppins font-black flex items-center justify-center text-lg shrink-0">
                03
              </div>
              <div>
                <h3 className="font-poppins font-bold text-slate-900 text-lg">Gunakan UI Kasir di Meja Transaksi</h3>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                  Ajarkan staf kasir Anda untuk membuka link web app kasir virtual di handphone atau komputer kasir. Setiap kali transaksi terjadi, kasir cukup memasukkan nomor WhatsApp pelanggan dan nominal belanja dalam waktu 2 detik saja.
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/50 rounded-3xl p-6 sm:p-8 shadow-sm flex items-start space-x-5 relative overflow-hidden">
              <div className="h-12 w-12 rounded-full bg-brand-primary text-white font-poppins font-black flex items-center justify-center text-lg shrink-0">
                04
              </div>
              <div>
                <h3 className="font-poppins font-bold text-slate-900 text-lg">Pantau Interaksi & Laporan Analitik</h3>
                <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                  Pelanggan akan seketika menerima pesan WhatsApp interaktif berupa info poin terkini dan tautan katalog hadiah. Anda dapat terus memantau tren repeat order, mengumpulkan database nomor, dan melihat proyeksi ROI Anda melesat tajam dari dashboard utama.
                </p>
              </div>
            </div>

          </div>

          {/* CTA */}
          <div className="bg-teal-950 rounded-[2.5rem] p-8 md:p-12 text-white relative overflow-hidden text-center max-w-4xl mx-auto">
            <div className="absolute inset-0 bg-teal-500/10 blur-[100px] pointer-events-none" />
            <h2 className="font-poppins text-2xl md:text-3xl font-black mb-4">Butuh Bimbingan Setup?</h2>
            <p className="text-sm md:text-base text-teal-100 mb-8 max-w-2xl mx-auto leading-relaxed">
              Tim Customer Success kami siap melakukan onboarding gratis via video call Zoom / Google Meet untuk memandu Anda menyusun sistem loyalitas terbaik.
            </p>
            <button
              onClick={onOpenCheckout}
              className="px-8 py-4 bg-teal-500 text-slate-950 font-bold rounded-2xl hover:bg-teal-400 transition-all cursor-pointer"
            >
              Hubungi Customer Success
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}
