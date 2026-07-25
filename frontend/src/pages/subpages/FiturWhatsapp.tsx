import { useNavigate } from 'react-router-dom';
import { ArrowLeft, MessageSquare, MessageCircle, Cpu, Smartphone, Send, Trophy } from 'lucide-react';
import SubpageLayout from './SubpageLayout';

export default function FiturWhatsapp() {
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
            <span className="inline-flex items-center space-x-1.5 rounded-full bg-emerald-500/10 px-3.5 py-1 text-xs font-bold text-emerald-600">
              <MessageSquare className="h-3.5 w-3.5 text-emerald-500" />
              <span>Zero Friction Customer Experience</span>
            </span>
            <h1 className="font-poppins text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-tight">
              Integrasi WhatsApp Penuh
            </h1>
            <p className="text-base md:text-lg text-slate-600 max-w-[80ch] leading-relaxed">
              Pangkas pengeluaran aplikasi kustom dan manfaatkan media chat favorit masyarakat. Jangan biarkan pelanggan datang dan pergi tanpa jejak.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="h-12 w-12 rounded-2xl bg-emerald-50 flex items-center justify-center mb-6">
                <MessageCircle className="h-6 w-6 text-emerald-600" />
              </div>
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-3">Dynamic Transaction Insights</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Ubah struk biasa jadi senjata pemasaran digital. Sisipkan rekomendasi belanja silang (cross-selling), kandungan gizi produk, atau Eco-Points secara otomatis.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="h-12 w-12 rounded-2xl bg-blue-50 flex items-center justify-center mb-6">
                <Cpu className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-3">Bot Customer Relationship</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Biarkan bot cerdas kami merawat relasi dengan ribuan pelanggan secara otomatis. Menjawab cek poin, memberi tahu rewards yang siap ditukar, sementara Anda fokus melayani pelanggan.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="h-12 w-12 rounded-2xl bg-purple-50 flex items-center justify-center mb-6">
                <Smartphone className="h-6 w-6 text-purple-600" />
              </div>
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-3">Cek Poin & Tier Mandiri</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Berikan kemudahan ekstra bagi para member untuk melihat sisa poin, tingkat loyalitas, dan daftar reward aktif mereka secara instan 24/7 cukup via chat WhatsApp.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="h-12 w-12 rounded-2xl bg-amber-50 flex items-center justify-center mb-6">
                <Send className="h-6 w-6 text-amber-600" />
              </div>
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-3">Notifikasi Real-time</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Pesan bukti pencatatan poin masuk langsung ke nomor WhatsApp pelanggan sesaat setelah transaksi tuntas di kasir, memberikan ketenangan dan transparansi penuh.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="h-12 w-12 rounded-2xl bg-pink-50 flex items-center justify-center mb-6">
                <Trophy className="h-6 w-6 text-pink-600" />
              </div>
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-3">Katalog Carousel Interaktif</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Sajikan katalog penukaran hadiah Anda dengan visual berkelas menggunakan fitur Carousel Card dari WhatsApp, membuat proses penukaran hadiah terasa sangat premium.
              </p>
            </div>

          </div>

          <div className="bg-emerald-950 rounded-[2.5rem] p-8 md:p-12 text-white relative overflow-hidden text-center max-w-4xl mx-auto">
            <div className="absolute inset-0 bg-emerald-500/10 blur-[100px] pointer-events-none" />
            <h2 className="font-poppins text-2xl md:text-3xl font-black mb-4">Gunakan WhatsApp Favorit Pelanggan Anda</h2>
            <p className="text-sm md:text-base text-emerald-100 mb-8 max-w-2xl mx-auto leading-relaxed">
              Tidak perlu mendikte pelanggan untuk mengunduh aplikasi tambahan berukuran besar. Cukup manfaatkan nomor WhatsApp yang sudah pasti mereka buka setiap hari.
            </p>
            <button
              onClick={onOpenCheckout}
              className="px-8 py-4 bg-emerald-500 text-white font-bold rounded-2xl hover:bg-emerald-600 shadow-xl shadow-emerald-500/25 transition-all cursor-pointer"
            >
              Aktifkan WhatsApp Loyalty Sekarang
            </button>
          </div>

        </div>
      </div>
    </SubpageLayout>
  );
}
