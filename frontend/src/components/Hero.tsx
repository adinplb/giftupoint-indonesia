import { ArrowRight, CheckCircle2 } from 'lucide-react';
import ChatSimulator from './ChatSimulator';

interface HeroProps {
  onDaftarSekarang: () => void;
}

export default function Hero({ onDaftarSekarang }: HeroProps) {
  const onScrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="relative pt-32 pb-20 md:pt-40 md:pb-28 overflow-hidden bg-brand-bg" id="hero">
      {/* Visual background ambient shapes */}
      <div className="absolute top-0 left-1/4 h-[500px] w-[500px] rounded-full bg-brand-primary/5 blur-[120px] pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 h-[600px] w-[600px] rounded-full bg-brand-primary/5 blur-[140px] pointer-events-none" />

      <div className="mx-auto max-w-[1440px] px-[clamp(16px,5vw,96px)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">

          {/* Left Text Column */}
          <div className="lg:col-span-7 space-y-6 text-left">
            {/* Giant Display Headline */}
            <h1 className="font-poppins text-4xl sm:text-5xl md:text-5xl lg:text-5xl xl:text-6xl font-black tracking-tight text-slate-900 leading-[1.15] md:leading-[1.15]">
              Gabung Ecosystem
              <br />
              Loyalty, <span className="text-[#925ED1]">Tanpa Perlu</span>
              <br />
              <span className="text-[#925ED1] relative inline-block">
                Bikin Aplikasi
                <span className="absolute left-0 bottom-1 w-full h-2.5 bg-[#925ED1]/10 -z-10 rounded-full" />
              </span>
            </h1>

            {/* Explanatory Sub-copy */}
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-[65ch]">
              Berikan reward dan pesan personal ke pelanggan langsung di WhatsApp mereka. Pelanggan cukup geser carousel card untuk lihat poin dan reward dari bisnis Anda, memberikan pengalaman yang lebih personal dibanding SMS atau app terpisah.
            </p>

            {/* Bullet Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 pt-2 text-sm font-semibold text-slate-600">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="h-5 w-5 text-brand-primary shrink-0" />
                <span>Bagian dari WhatsApp Ecosystem Loyalty, Pengalaman Pelanggan Terbaik</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="h-5 w-5 text-brand-primary shrink-0" />
                <span>Adopsi Cepat, Cukup Berjalan di WhatsApp</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="h-5 w-5 text-brand-primary shrink-0" />
                <span>Dynamic Transaction Insights (Personal)</span>
              </div>
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="h-5 w-5 text-brand-primary shrink-0" />
                <span>Fleksibel Sesuai Masa Aktif: Pilih durasi dari 28 s/d 180 hari sesuai siklus bisnis Anda</span>
              </div>
              <div className="flex items-center space-x-2 sm:col-span-2">
                <CheckCircle2 className="h-5 w-5 text-brand-primary shrink-0" />
                <span>Mudah Terhubung dengan API POS Anda</span>
              </div>
            </div>

            {/* Call To Actions */}
            <div className="flex flex-col sm:flex-row gap-4 pt-4">
              <button
                onClick={onDaftarSekarang}
                className="flex items-center justify-center rounded-2xl bg-brand-primary px-8 py-4 text-base font-bold text-white shadow-xl shadow-brand-primary/25 hover:bg-brand-primary-hover transition-all transform hover:-translate-y-0.5 cursor-pointer"
                id="hero-cta-trial"
              >
                Daftar Sekarang
                <ArrowRight className="ml-2 h-5 w-5" />
              </button>
              <button
                onClick={() => onScrollTo('harga')}
                className="flex items-center justify-center rounded-2xl border-2 border-slate-200 hover:border-brand-primary px-8 py-4 text-base font-bold text-slate-700 hover:bg-slate-50 transition-all transform hover:-translate-y-0.5 cursor-pointer"
                id="hero-cta-pricing"
              >
                Lihat Paket Harga
              </button>
            </div>
          </div>

          {/* Right Visual Column (Interactive Widget Showcase) */}
          <div className="lg:col-span-5 relative flex justify-center">
            {/* Main Phone Mockup Widget wrapper */}
            <div className="relative w-full max-w-[340px]">
              {/* Outer Glow Ring */}
              <div className="absolute inset-0 bg-brand-primary/10 rounded-[3rem] blur-2xl animate-pulse -z-10" />

              {/* High-fidelity Isometric Mockup Box */}
              <div className="rounded-[2.8rem] bg-slate-900 p-3 shadow-2xl border-4 border-slate-800">
                <div className="w-full aspect-[9/18.5] bg-[#efeae2] rounded-[2.3rem] overflow-hidden flex flex-col relative">
                  <ChatSimulator compact={true} />
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
