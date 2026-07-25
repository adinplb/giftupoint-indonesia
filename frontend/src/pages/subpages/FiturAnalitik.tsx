import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Users, Smartphone, Sparkles, Landmark, Cpu, LayoutDashboard } from 'lucide-react';
import SubpageLayout from './SubpageLayout';

export default function FiturAnalitik() {
  const navigate = useNavigate();
  const onBackToHome = () => { navigate('/'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const onOpenCheckout = () => navigate('/?openRegistration=1');

  return (
    <SubpageLayout>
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
            <span className="inline-flex items-center space-x-1.5 rounded-full bg-brand-primary/10 px-3.5 py-1 text-xs font-bold text-brand-primary">
              <LayoutDashboard className="h-3.5 w-3.5 text-brand-primary" />
              <span>Dashboard & Point of Sale (POS)</span>
            </span>
            <h1 className="font-poppins text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-tight">
              Dashboard Analitik Cerdas + Kasir
            </h1>
            <p className="text-base md:text-lg text-slate-600 max-w-[80ch] leading-relaxed">
              Kuasai aset data pelanggan seutuhnya dan nikmati kemudahan operasional tanpa menghambat jalannya transaksi harian di toko Anda.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="h-12 w-12 rounded-2xl bg-brand-primary/10 flex items-center justify-center mb-6">
                <Users className="h-6 w-6 text-brand-primary" />
              </div>
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-3">Kepemilikan Database Penuh</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Bangun aset digital berkelanjutan secara mandiri dengan mengumpulkan database kontak WhatsApp pelanggan setia Anda 100% secara organik dan legal dari meja kasir.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="h-12 w-12 rounded-2xl bg-[#925ED1]/10 flex items-center justify-center mb-6">
                <Smartphone className="h-6 w-6 text-[#925ED1]" />
              </div>
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-3">Efisiensi Operasional Kasir</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Pangkas waktu antrean dan tingkatkan retensi tanpa kerepotan membagikan brosur cetak atau kartu fisik yang mudah hilang dan mahal biaya produksinya.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="h-12 w-12 rounded-2xl bg-emerald-100 flex items-center justify-center mb-6">
                <Sparkles className="h-6 w-6 text-emerald-600" />
              </div>
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-3">Identifikasi VIP Otomatis</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Dapatkan deteksi instan mengenai siapa saja pelanggan setia Anda serta ketahui frekuensi belanja, tier keanggotaan, dan pola belanja mereka secara real-time.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="h-12 w-12 rounded-2xl bg-amber-100 flex items-center justify-center mb-6">
                <Landmark className="h-6 w-6 text-amber-600" />
              </div>
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-3">Heatmap & Produk Terlaris</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Pantau produk mana saja yang paling cepat habis dan tentukan jam sibuk transaksi toko Anda secara akurat untuk mengatur jadwal kerja staf kasir secara efisien.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="h-12 w-12 rounded-2xl bg-purple-100 flex items-center justify-center mb-6">
                <Cpu className="h-6 w-6 text-purple-600" />
              </div>
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-3">Insight Bisnis Akurat</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Susun rencana promosi, diskon, dan strategi marketing berdasarkan data belanja rill pelanggan Anda, hilangkan proses coba-coba yang membuang budget iklan.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="h-12 w-12 rounded-2xl bg-teal-100 flex items-center justify-center mb-6">
                <LayoutDashboard className="h-6 w-6 text-teal-600" />
              </div>
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-3">Antarmuka Kasir Ganda</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Nikmati UI kasir berbasis web yang sangat responsif dan intuitif, dirancang agar kasir dapat mencatat transaksi pelanggan dalam 2 detik tanpa membuat antrean memanjang.
              </p>
            </div>

          </div>

          <div className="bg-slate-900 rounded-[2.5rem] p-8 md:p-12 text-white relative overflow-hidden text-center max-w-4xl mx-auto">
            <div className="absolute inset-0 bg-brand-primary/10 blur-[100px] pointer-events-none" />
            <h2 className="font-poppins text-2xl md:text-3xl font-black mb-4">Siap Mencoba Dashboard Kasir Kami?</h2>
            <p className="text-sm md:text-base text-slate-300 mb-8 max-w-2xl mx-auto leading-relaxed">
              Dapatkan akses penuh ke simulasi program loyalitas, kasir virtual, dan pantau perkembangan profit bisnis Anda sekarang juga.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <button
                onClick={onOpenCheckout}
                className="px-8 py-4 bg-brand-primary text-white font-bold rounded-2xl hover:bg-brand-primary-hover shadow-lg shadow-brand-primary/20 transition-all cursor-pointer"
              >
                Coba Gratis Sekarang
              </button>
              <button
                onClick={onBackToHome}
                className="px-8 py-4 bg-slate-800 text-slate-200 font-bold rounded-2xl hover:bg-slate-700 transition-all cursor-pointer"
              >
                Pelajari Alur Kerja
              </button>
            </div>
          </div>

        </div>
      </div>
    </SubpageLayout>
  );
}
