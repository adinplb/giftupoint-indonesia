import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Trophy, Users, Sparkles, Smartphone, ShieldCheck } from 'lucide-react';
import SubpageLayout from './SubpageLayout';

export default function FiturGamifikasi() {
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
            <span className="inline-flex items-center space-x-1.5 rounded-full bg-amber-500/10 px-3.5 py-1 text-xs font-bold text-amber-600">
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              <span>Interactive Loyalty Playbook</span>
            </span>
            <h1 className="font-poppins text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-tight">
              Gamifikasi Poin & Tingkatan (Tiers)
            </h1>
            <p className="text-base md:text-lg text-slate-600 max-w-[80ch] leading-relaxed">
              Ciptakan kebiasaan belanja yang konsisten. Lupakan diskon buta, gunakan gamifikasi cerdas untuk memicu kedatangan ulang.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="h-12 w-12 rounded-2xl bg-amber-50 flex items-center justify-center mb-6">
                <Trophy className="h-6 w-6 text-amber-600" />
              </div>
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-3">Otomatisasi Kelipatan Belanja</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Atur rasio konversi nominal belanja menjadi poin secara dinamis. Anda bebas menyesuaikan nilai konversi yang aman bagi margin profit usaha.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="h-12 w-12 rounded-2xl bg-indigo-50 flex items-center justify-center mb-6">
                <Users className="h-6 w-6 text-indigo-600" />
              </div>
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-3">Keanggotaan Berjenjang</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Manjakan loyalitas pelanggan dengan sistem tiering level bertingkat: Bronze → Silver → Gold → Platinum. Semakin tinggi tingkatannya, semakin spesial penawaran hadiahnya.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="h-12 w-12 rounded-2xl bg-rose-50 flex items-center justify-center mb-6">
                <Sparkles className="h-6 w-6 text-rose-600" />
              </div>
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-3">Bonus Selamat Datang</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Sambut pendaftaran awal member baru dengan bonus poin instan atau kupon pancingan pertama untuk memicu transaksi pertama mereka sesegera mungkin.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
              <div className="h-12 w-12 rounded-2xl bg-purple-50 flex items-center justify-center mb-6">
                <Smartphone className="h-6 w-6 text-purple-600" />
              </div>
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-3">Misi Belanja</h3>
              <p className="text-sm text-slate-500 leading-relaxed">
                Ciptakan tantangan belanja seru (misal: "Beli 5 kopi minggu ini") untuk meraih poin berlipat ganda, merangsang hasrat bermain sambil berbelanja secara konsisten.
              </p>
            </div>

            <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm opacity-60">
              <div className="h-12 w-12 rounded-2xl bg-emerald-50 flex items-center justify-center mb-6">
                <ShieldCheck className="h-6 w-6 text-emerald-600" />
              </div>
              <div className="flex items-center gap-2 mb-3">
                <h3 className="font-poppins font-bold text-xl text-slate-900">Eco-Points</h3>
                <span className="bg-amber-50 text-amber-700 border border-amber-200 rounded-full text-[10px] font-bold px-2 py-0.5">
                  Segera Hadir
                </span>
              </div>
              <p className="text-sm text-slate-500 leading-relaxed">
                Tukarkan sampah kemasan daur ulang toko Anda menjadi poin kebaikan sosial untuk program keberlanjutan lingkungan, membangun ikatan emosional mendalam.
              </p>
            </div>

          </div>

          <div className="bg-amber-950 rounded-[2.5rem] p-8 md:p-12 text-white relative overflow-hidden text-center max-w-4xl mx-auto">
            <div className="absolute inset-0 bg-amber-500/10 blur-[100px] pointer-events-none" />
            <h2 className="font-poppins text-2xl md:text-3xl font-black mb-4">Ubah Transaksi Menjadi Kompetisi Seru</h2>
            <p className="text-sm md:text-base text-amber-100 mb-8 max-w-2xl mx-auto leading-relaxed">
              Berikan sensasi seru mengumpulkan keping poin dan naik level tingkatan keanggotaan agar pelanggan selalu rindu untuk bertransaksi kembali di toko Anda.
            </p>
            <button
              onClick={onOpenCheckout}
              className="px-8 py-4 bg-amber-500 text-slate-950 font-bold rounded-2xl hover:bg-amber-400 transition-all cursor-pointer"
            >
              Mulai Setup Program Gamifikasi
            </button>
          </div>

        </div>
      </div>
    </SubpageLayout>
  );
}
