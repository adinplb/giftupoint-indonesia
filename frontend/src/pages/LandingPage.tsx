import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight, Sparkles, TrendingUp, Users, MessageSquareCode, ShieldCheck, HeartHandshake,
  Send, Instagram, Linkedin, Youtube, Mail, Phone, MapPin
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Hero from '../components/Hero';
import InteractiveDemo from '../components/InteractiveDemo';
import Pricing from '../components/Pricing';
import Testimonials from '../components/Testimonials';
import FAQAccordion from '../components/FAQAccordion';
import RegistrationModal from '../components/RegistrationModal';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isRegistrationOpen, setIsRegistrationOpen] = useState(false);
  const [registrationPlanId, setRegistrationPlanId] = useState<string | undefined>(undefined);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // CTAs outside the landing page (Navbar, subpages, About/UserGuide) can't render this
  // modal directly, so they navigate here with ?openRegistration=1 to trigger it instead.
  useEffect(() => {
    if (searchParams.get('openRegistration') === '1') {
      setIsRegistrationOpen(true);
      navigate('/', { replace: true });
    }
  }, [searchParams, navigate]);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) element.scrollIntoView({ behavior: 'smooth' });
  };

  const openRegistration = (planId?: string) => {
    setRegistrationPlanId(planId);
    setIsRegistrationOpen(true);
  };
  const handleCobaGratis = () => openRegistration();

  return (
    <div className="min-h-screen bg-brand-bg text-slate-900 font-sans selection:bg-emerald-500 selection:text-white antialiased">
      {/* Navbar */}
      <Navbar />

      {/* Hero Section */}
      <Hero onDaftarSekarang={() => openRegistration()} />

      {/* Metrics / Key Stats Banner */}
      <section className="bg-white border-y border-slate-100 py-12 md:py-16" id="metrics-banner">
        <div className="mx-auto max-w-[1440px] px-[clamp(16px,5vw,96px)]">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12 sm:gap-x-12 md:gap-x-16 lg:gap-x-20 text-center items-stretch">
            <div className="flex flex-col justify-between space-y-2 p-4 rounded-2xl hover:bg-slate-50/50 transition-colors duration-200">
              <div className="flex justify-center items-center text-emerald-600 font-black text-3xl sm:text-4xl lg:text-5xl tracking-tight">
                <TrendingUp className="h-6 w-6 sm:h-8 sm:w-8 mr-2 shrink-0 text-emerald-500" />
                <span>+35%</span>
              </div>
              <div className="space-y-1">
                <p className="text-xs sm:text-sm font-black text-slate-700 uppercase tracking-wider">Kenaikan Repeat Order</p>
                <p className="text-[10px] sm:text-xs text-slate-400">Rata-rata kenaikan omset UMKM</p>
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-2 p-4 rounded-2xl hover:bg-slate-50/50 transition-colors duration-200">
              <div className="flex justify-center items-center text-emerald-600 font-black text-3xl sm:text-4xl lg:text-5xl tracking-tight">
                <Users className="h-6 w-6 sm:h-8 sm:w-8 mr-2 shrink-0 text-emerald-500" />
                <span>12.500+</span>
              </div>
              <div className="space-y-1">
                <p className="text-xs sm:text-sm font-black text-slate-700 uppercase tracking-wider">Pelanggan Aktif</p>
                <p className="text-[10px] sm:text-xs text-slate-400">Tergabung sebagai member digital</p>
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-2 p-4 rounded-2xl hover:bg-slate-50/50 transition-colors duration-200">
              <div className="flex justify-center items-center text-emerald-600 font-black text-3xl sm:text-4xl lg:text-5xl tracking-tight">
                <MessageSquareCode className="h-6 w-6 sm:h-8 sm:w-8 mr-2 shrink-0 text-emerald-500" />
                <span>99%</span>
              </div>
              <div className="space-y-1">
                <p className="text-xs sm:text-sm font-black text-slate-700 uppercase tracking-wider">WhatsApp Open Rate</p>
                <p className="text-[10px] sm:text-xs text-slate-400">Pesan dibaca dibanding SMS/Email</p>
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-2 p-4 rounded-2xl hover:bg-slate-50/50 transition-colors duration-200">
              <div className="flex justify-center items-center text-emerald-600 font-black text-3xl sm:text-4xl lg:text-5xl tracking-tight">
                <ShieldCheck className="h-6 w-6 sm:h-8 sm:w-8 mr-2 shrink-0 text-emerald-500" />
                <span>Rp 0</span>
              </div>
              <div className="space-y-1">
                <p className="text-xs sm:text-sm font-black text-slate-700 uppercase tracking-wider">Biaya Kartu Fisik</p>
                <p className="text-[10px] sm:text-xs text-slate-400">Tanpa cetak kartu atau buat app</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Demonstration & How It Works Section (includes ROI Calculator) */}
      <InteractiveDemo />

      {/* Paket Harga (Pricing, token/kuota) */}
      <Pricing onSelectPlan={(planId) => {
        if (planId === 'enterprise') {
          const message = 'Halo Tim Eksekutif GiftuPoint, saya tertarik dengan solusi loyalty untuk skala Enterprise/Corporate. Kami [nama perusahaan] bergerak di bidang [industri], dengan [jumlah cabang/outlet] cabang. Kami ingin mendiskusikan kebutuhan integrasi sistem loyalty yang sesuai dengan kebutuhan bisnis kami, termasuk kemungkinan integrasi dengan sistem POS yang sudah kami gunakan. Mohon informasi lebih lanjut mengenai penawaran khusus untuk Enterprise.';
          window.open(`https://wa.me/6282363341964?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
          return;
        }
        openRegistration(planId);
      }} />

      {/* Kata Mitra UMKM (Testimonials) */}
      <Testimonials />

      {/* F.A.Q Section */}
      <FAQAccordion />

      {/* Final Bottom CTA banner */}
      <section className="py-20 bg-purple-950 text-white relative overflow-hidden" id="final-cta">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] rounded-full bg-brand-primary/10 blur-[120px] pointer-events-none" />

        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8 space-y-6">
          <div className="inline-flex items-center space-x-1.5 rounded-full bg-purple-900/60 border border-purple-800 px-4 py-1.5 text-xs font-bold text-purple-300">
            <HeartHandshake className="h-4 w-4" />
            <span>Kemitraan UMKM Masa Depan</span>
          </div>

          <h2 className="font-poppins text-3xl font-black tracking-tight sm:text-4xl">
            Siap Melejitkan Omset Toko Anda Bulan Ini?
          </h2>
          <p className="mx-auto max-w-2xl text-sm md:text-base text-purple-100 leading-relaxed">
            Mulailah menggunakan GiftuPoint hari ini secara gratis. Nikmati platform Loyalty-as-a-Service berbasis WhatsApp Bot paling modern, tepercaya, dan ramah kantong di Indonesia.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
            <button
              onClick={handleCobaGratis}
              className="flex items-center justify-center rounded-2xl bg-brand-primary px-8 py-4 text-sm font-bold text-white shadow-xl shadow-brand-primary/30 hover:bg-brand-primary-hover transition-all cursor-pointer"
            >
              Beli Paket Sekarang
              <ArrowRight className="ml-2 h-4 w-4" />
            </button>
            <button
              onClick={() => scrollToSection('cara-kerja')}
              className="flex items-center justify-center rounded-2xl bg-purple-900/60 border border-purple-800 px-8 py-4 text-sm font-bold text-purple-200 hover:bg-purple-900/90 transition-all cursor-pointer"
            >
              Simulator Bisnis
            </button>
          </div>

          <p className="text-xs text-purple-400">
            Tanpa langganan bulanan • Bayar sesuai kebutuhan • Kuota fleksibel sesuai masa aktif
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white text-slate-600 py-16 border-t border-slate-100" id="footer">
        <div className="mx-auto max-w-[1440px] px-[clamp(16px,5vw,96px)]">

          {/* Top Segment */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-12 border-b border-slate-100">

            {/* Brand Column */}
            <div className="md:col-span-5 space-y-4 text-left">
              <div className="flex items-center">
                <span className="font-poppins text-2xl font-extrabold tracking-tight">
                  <span className="text-[#70D6C8]">giftu</span>
                  <span className="text-slate-400 ml-1">point</span>
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed max-w-sm">
                GiftuPoint adalah pelopor platform B2B Loyalty-as-a-Service (LaaS) berbasis WhatsApp Bot di Indonesia. Membantu UMKM dari berbagai sektor meningkatkan repeat order & loyalitas pelanggan secara otomatis.
              </p>
              <div className="flex items-center space-x-1.5 text-xs text-brand-primary font-bold">
                <ShieldCheck className="h-4 w-4" />
                <span>Terintegrasi WhatsApp Business API</span>
              </div>
            </div>

            {/* Quick Links Column */}
            <div className="md:col-span-3 text-left space-y-3">
              <h4 className="font-poppins text-sm font-bold text-slate-800 uppercase tracking-wider">Navigasi</h4>
              <ul className="space-y-2 text-xs">
                <li>
                  <button onClick={() => scrollToSection('fitur-utama')} className="hover:text-brand-primary transition-colors cursor-pointer">
                    Fitur Utama
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('cara-kerja')} className="hover:text-brand-primary transition-colors cursor-pointer">
                    Cara Kerja
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('harga')} className="hover:text-brand-primary transition-colors cursor-pointer">
                    Daftar Paket Harga
                  </button>
                </li>
                <li>
                  <button onClick={() => scrollToSection('faq')} className="hover:text-brand-primary transition-colors cursor-pointer">
                    Tanya Jawab (FAQ)
                  </button>
                </li>
              </ul>
            </div>

            {/* Contact / Office Column */}
            <div className="md:col-span-4 text-left space-y-3">
              <h4 className="font-poppins text-sm font-bold text-slate-800 uppercase tracking-wider">Kontak & Kantor</h4>
              <ul className="space-y-2 text-xs text-slate-500">
                <li className="flex items-start space-x-2">
                  <MapPin className="h-4 w-4 text-brand-primary shrink-0 mt-0.5" />
                  <span>Sendangadi, Kec. Mlati, Kabupaten Sleman, Daerah Istimewa Yogyakarta, Indonesia</span>
                </li>
                <li className="flex items-center space-x-2">
                  <Mail className="h-4 w-4 text-brand-primary shrink-0" />
                  <span>giftupoint@gmail.com</span>
                </li>
                <li className="flex items-center space-x-2">
                  <Phone className="h-4 w-4 text-brand-primary shrink-0" />
                  <span>+62 21 1255411444</span>
                </li>
              </ul>
            </div>

          </div>

          {/* Bottom Segment */}
          <div className="flex flex-col sm:flex-row justify-between items-center pt-8 text-xs text-slate-400 gap-4 text-left w-full">
            <div>
              © {new Date().getFullYear()} <strong>Giftupoint Indonesia</strong>. Terpilih Top 480 Inovasi Terbaik dari Program Bank Indonesia Hub (PIDI Digdaya x Hackaton) 2026.
            </div>
            <div className="flex space-x-4">
              <a href="https://instagram.com/giftupoint" target="_blank" rel="noopener noreferrer" className="hover:text-slate-800 transition-colors"><Instagram className="w-4 h-4" /></a>
              <a href="https://linkedin.com/company/giftupoint" target="_blank" rel="noopener noreferrer" className="hover:text-slate-800 transition-colors"><Linkedin className="w-4 h-4" /></a>
              <a href="https://www.youtube.com/watch?v=yTMuSJhr3Bg" target="_blank" rel="noopener noreferrer" className="hover:text-slate-800 transition-colors"><Youtube className="w-4 h-4" /></a>
            </div>
          </div>
        </div>
      </footer>

      {/* Registration Modal */}
      <RegistrationModal
        isOpen={isRegistrationOpen}
        onClose={() => setIsRegistrationOpen(false)}
        initialPlanId={registrationPlanId}
      />
    </div>
  );
};

export default LandingPage;
