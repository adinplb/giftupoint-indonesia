import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Gift, CheckCircle } from 'lucide-react';
import SubpageLayout from './subpages/SubpageLayout';

const AboutPage: React.FC = () => {
  const navigate = useNavigate();
  const onBackToHome = () => { navigate('/'); window.scrollTo({ top: 0, behavior: 'smooth' }); };

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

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

          <div className="max-w-5xl text-left">
            <span className="inline-flex items-center space-x-1.5 rounded-full bg-[#70D6C8]/15 px-3.5 py-1 text-xs font-bold text-[#70D6C8] mb-4">
              <Gift className="h-3.5 w-3.5 text-[#70D6C8]" />
              <span>Misi & Kisah Di Balik Giftupoint</span>
            </span>
            <h1 className="font-poppins text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-tight mb-4">
              Mengenal Siapa Kami
            </h1>
            <p className="text-base md:text-lg text-slate-600 max-w-[80ch] leading-relaxed mb-16">
              Kami lahir dari kepedulian mendalam terhadap pertumbuhan ekosistem UMKM dan bisnis retail di Indonesia. Di tengah gempuran persaingan, kami percaya retensi pelanggan adalah kunci keberlanjutan.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-stretch">

              <div className="space-y-6 flex flex-col justify-center">
                <h3 className="font-poppins font-black text-2xl text-slate-900 leading-tight">Misi Sederhana Kami</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Selama bertahun-tahun, program loyalitas pelanggan (loyalty program) yang canggih hanya dinikmati oleh korporasi besar bermodal puluhan miliar rupiah yang sanggup membuat aplikasi mobile kustom mereka sendiri.
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Misi utama Giftupoint adalah mendemokratisasi akses tersebut. Kami merancang solusi Loyalty-as-a-Service premium yang sangat terjangkau, tanpa biaya investasi awal yang berat, dan 100% berjalan di atas platform media chat terpopuler di Indonesia: WhatsApp.
                </p>
              </div>

              <div className="bg-white border border-slate-200/60 rounded-3xl p-8 shadow-sm flex flex-col justify-between">
                <h4 className="font-poppins font-bold text-slate-900 text-lg uppercase tracking-tight mb-6">Nilai Fundamental Kami</h4>
                <div className="space-y-4">
                  <div className="flex items-start space-x-3">
                    <div className="h-6 w-6 rounded-full bg-brand-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle className="h-3.5 w-3.5 text-brand-primary" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-950 text-xs">Empati UMKM</p>
                      <p className="text-[11px] text-slate-500 mt-1">Kami mendengarkan keluhan operasional dan merancang produk agar sangat mudah dipahami kasir dalam hitungan menit.</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <div className="h-6 w-6 rounded-full bg-brand-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle className="h-3.5 w-3.5 text-brand-primary" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-950 text-xs">Akurasi & Integritas Data</p>
                      <p className="text-[11px] text-slate-500 mt-1">Kami berkomitmen penuh mengamankan database kontak WhatsApp pelanggan Anda agar tidak pernah disalahgunakan oleh pihak mana pun.</p>
                    </div>
                  </div>

                  <div className="flex items-start space-x-3">
                    <div className="h-6 w-6 rounded-full bg-brand-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle className="h-3.5 w-3.5 text-brand-primary" />
                    </div>
                    <div>
                      <p className="font-bold text-slate-950 text-xs">Inovasi Berkelanjutan</p>
                      <p className="text-[11px] text-slate-500 mt-1">Kami terus memperbarui interaksi bot, kupon diskon, misi belanja, dan fitur Eco-Points agar selalu relevan dengan tren masa depan.</p>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </SubpageLayout>
  );
};

export default AboutPage;
