import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Gift, Rocket, TrendingUp, Flag, CheckCircle2,
  Send, ChevronDown, Twitter, Instagram, Linkedin, Youtube, Menu, X
} from 'lucide-react';
import {PARTNERS, REVIEWS} from '../components/Partnership';
import ROICalculator from '../components/ROICalculator';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // ROI Calculations
  const formatDots = (num: number) => new Intl.NumberFormat('id-ID').format(num);
  const formatIDR = (val: number, compact = false) => {
    if (compact) {
      if (val >= 1000000) return `Rp ${(val / 1000000).toFixed(1)}jt`;
      if (val >= 1000) return `Rp ${(val / 1000).toFixed(0)}rb`;
    }
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(val).replace('Rp', 'Rp ').trim();
  };

  // Scroll to top when page loads
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  React.useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleLinkClick = (e: React.MouseEvent, anchor: string) => {
    e.preventDefault();
    const element = document.querySelector(anchor);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="bg-white min-h-screen font-sans text-slate-800">
      {/* Navbar */}
      <div className={`fixed top-2 sm:top-6 left-0 w-full z-50 px-2 sm:px-4 flex justify-center transition-all duration-300 ${scrolled ? 'top-1 sm:top-4' : 'top-2 sm:top-8'}`}>
        <nav className={`max-w-5xl w-full bg-white/90 backdrop-blur-md border border-slate-100 rounded-full px-4 sm:px-8 h-14 sm:h-16 flex justify-between items-center transition-all duration-300 ${scrolled ? 'shadow-xl scale-[0.98] sm:scale-95' : 'shadow-lg'}`}>
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => { window.location.href = '/'; }}>
            <img 
              src="/img/logo-full-light.png" 
              alt="GiftuPoint" 
              className="h-9 sm:h-12 w-auto object-contain"
            />
          </div>
          
          <div className="hidden md:flex items-center space-x-8">
            <a href="#features" onClick={(e) => handleLinkClick(e, '#features')} className="text-[11px] font-bold tracking-widest text-slate-400 hover:text-brand-purple transition-colors uppercase">Features</a>
            <a href="#pricing" onClick={(e) => handleLinkClick(e, '#pricing')} className="text-[11px] font-bold tracking-widest text-slate-400 hover:text-brand-purple transition-colors uppercase">Pricing</a>
            <a href="#roi-calculator" onClick={(e) => handleLinkClick(e, '#roi-calculator')} className="text-[11px] font-bold tracking-widest text-slate-400 hover:text-brand-purple transition-colors uppercase">ROI Calculator</a>
            
            {/* About Dropdown */}
            <div className="relative group">
              <button 
                className="flex items-center gap-1 text-[11px] font-bold tracking-widest text-slate-400 hover:text-brand-purple transition-colors uppercase"
              >
                About <ChevronDown className="w-3 h-3 transition-transform duration-200 group-hover:rotate-180" />
              </button>
              
              <div className="absolute top-full left-1/2 -translate-x-1/2 pt-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 pointer-events-none group-hover:pointer-events-auto">
                <div className="w-56 bg-white border border-slate-100 rounded-2xl shadow-2xl py-2 overflow-hidden">
                  <button 
                    onClick={() => navigate('/about?tab=about')}
                    className="w-full text-left px-6 py-3 text-[11px] font-bold tracking-widest text-slate-500 hover:bg-slate-50 hover:text-brand-purple transition-colors uppercase"
                  >
                    About Us
                  </button>
                  <button 
                    onClick={() => navigate('/panduan')}
                    className="w-full text-left px-6 py-3 text-[11px] font-bold tracking-widest text-slate-500 hover:bg-slate-50 hover:text-brand-purple transition-colors uppercase"
                  >
                    User Guide
                  </button>
                  <button 
                    onClick={() => navigate('/about?tab=terms')}
                    className="w-full text-left px-6 py-3 text-[11px] font-bold tracking-widest text-slate-500 hover:bg-slate-50 hover:text-brand-purple transition-colors uppercase"
                  >
                    Terms & Conditions
                  </button>
                  <button 
                    onClick={() => navigate('/about?tab=support')}
                    className="w-full text-left px-6 py-3 text-[11px] font-bold tracking-widest text-slate-500 hover:bg-slate-50 hover:text-brand-purple transition-colors uppercase"
                  >
                    Support & Contact
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <button onClick={() => navigate('/login')} className="hidden sm:block text-[11px] font-bold tracking-widest text-slate-900 hover:text-brand-purple transition-colors uppercase">Login</button>
            <button onClick={() => navigate('/get-started')} className="hidden sm:block bg-slate-900 text-white px-4 sm:px-6 py-2 sm:py-2.5 rounded-full text-[10px] sm:text-[11px] font-bold tracking-widest hover:bg-brand-purple transition-all shadow-md active:scale-95 uppercase">
              Get Started
            </button>
            {/* Mobile Menu Button */}
            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)} 
              className="md:hidden p-2 text-slate-700 hover:text-brand-purple transition-colors"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </nav>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="absolute top-20 left-2 right-2 bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 animate-fade-in">
            <div className="space-y-4">
              <a 
                href="#features" 
                onClick={(e) => { handleLinkClick(e, '#features'); setMobileMenuOpen(false); }} 
                className="block py-3 text-sm font-bold text-slate-700 hover:text-brand-purple transition-colors border-b border-slate-100"
              >
                Features
              </a>
              <a 
                href="#pricing" 
                onClick={(e) => { handleLinkClick(e, '#pricing'); setMobileMenuOpen(false); }} 
                className="block py-3 text-sm font-bold text-slate-700 hover:text-brand-purple transition-colors border-b border-slate-100"
              >
                Pricing
              </a>
              <a 
                href="#roi-calculator" 
                onClick={(e) => { handleLinkClick(e, '#roi-calculator'); setMobileMenuOpen(false); }} 
                className="block py-3 text-sm font-bold text-slate-700 hover:text-brand-purple transition-colors border-b border-slate-100"
              >
                ROI Calculator
              </a>
              <button 
                onClick={() => { navigate('/about?tab=about'); setMobileMenuOpen(false); }} 
                className="block w-full text-left py-3 text-sm font-bold text-slate-700 hover:text-brand-purple transition-colors border-b border-slate-100"
              >
                About Us
              </button>
              <button 
                onClick={() => { navigate('/panduan'); setMobileMenuOpen(false); }} 
                className="block w-full text-left py-3 text-sm font-bold text-slate-700 hover:text-brand-purple transition-colors border-b border-slate-100"
              >
                User Guide
              </button>
              <button 
                onClick={() => { navigate('/about?tab=terms'); setMobileMenuOpen(false); }} 
                className="block w-full text-left py-3 text-sm font-bold text-slate-700 hover:text-brand-purple transition-colors border-b border-slate-100"
              >
                Terms & Conditions
              </button>
              <button 
                onClick={() => { navigate('/about?tab=support'); setMobileMenuOpen(false); }} 
                className="block w-full text-left py-3 text-sm font-bold text-slate-700 hover:text-brand-purple transition-colors border-b border-slate-100"
              >
                Support & Contact
              </button>
              <div className="pt-4 space-y-3">
                <button 
                  onClick={() => { navigate('/login'); setMobileMenuOpen(false); }} 
                  className="w-full py-3 text-sm font-bold text-slate-900 border-2 border-slate-900 rounded-full hover:bg-slate-50 transition-colors"
                >
                  Login
                </button>
                <button 
                  onClick={() => { navigate('/get-started'); setMobileMenuOpen(false); }} 
                  className="w-full py-3 text-sm font-bold text-white bg-brand-purple rounded-full hover:bg-brand-purple/90 transition-colors"
                >
                  Get Started
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="pt-32 sm:pt-56 pb-16 sm:pb-32 px-4 sm:px-6 text-center relative overflow-hidden">
        <div className="max-w-5xl mx-auto relative z-10">
          
          {/* Badge / Sticker */}
          <div className="inline-flex items-center gap-2 sm:gap-3 px-4 sm:px-6 py-2 sm:py-2.5 bg-white border border-slate-100 rounded-full shadow-md mb-8 sm:mb-14 animate-sticker">
            <span className="text-[9px] sm:text-[11px] font-black tracking-widest text-slate-400 uppercase">
              🙂 ZERO APP REQUIRED ✌️
            </span>
          </div>

          {/* Main Headline */}
          <h1 className="text-5xl sm:text-7xl md:text-[10rem] font-serif-elegant font-bold text-slate-900 leading-[0.85] sm:leading-[0.8] mb-6 sm:mb-12 tracking-tighter">
            GiftuPoint
          </h1>

          {/* Sub Headline */}
          <div className="relative inline-block mb-6 sm:mb-10">
            <h2 className="text-xl sm:text-3xl md:text-6xl font-black italic text-brand-purple tracking-tight">
              WhatsApp-Based Loyalty Program
            </h2>
          </div>

          {/* Description / Tagline */}
          <div className="max-w-4xl mx-auto space-y-4 sm:space-y-8 mb-10 sm:mb-16">
            <p className="text-xl sm:text-3xl md:text-5xl font-black text-slate-900 uppercase tracking-tight leading-tight">
              Elevate Your Customer Experience With Seamless WhatsApp Rewards.
            </p>
            <p className="text-base sm:text-xl font-bold text-slate-400">
              Tanpa Download Aplikasi. Tanpa Login Ribet. Notifikasi Real-time.
            </p>
          </div>

          {/* Call to Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
            <button 
              onClick={() => navigate("/get-started")} 
              className="w-full sm:w-auto px-8 sm:px-12 py-4 sm:py-6 bg-brand-purple text-white font-black rounded-2xl shadow-xl hover:translate-y-[-2px] transition-all flex items-center justify-center gap-3 uppercase text-[10px] sm:text-xs tracking-widest"
            >
              Start Free Now <Rocket className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
            
            <button 
              onClick={() => {
                const el = document.getElementById("roi-calculator");
                if (el) el.scrollIntoView({ behavior: "smooth" });
              }} 
              className="w-full sm:w-auto px-8 sm:px-12 py-4 sm:py-6 bg-white text-slate-900 border-2 border-slate-900 font-black rounded-2xl hover:bg-slate-50 transition-all uppercase text-[10px] sm:text-xs tracking-widest flex items-center justify-center gap-3"
            >
              Calculate ROI <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section id="problem" className="py-24 bg-[#0F172A] text-center px-6">
        <div className="max-w-6xl mx-auto">
          
          {/* Heading */}
          <h2 className="text-2xl sm:text-4xl md:text-6xl font-black text-white mb-4 sm:mb-6 tracking-tighter uppercase">
            THE PROBLEM: <span className="text-brand-purple">APP FATIGUE</span>
          </h2>
          <p className="text-slate-400 italic mb-8 sm:mb-16 text-base sm:text-lg">
            "Pelanggan Anda tidak butuh satu lagi ikon aplikasi di layar mereka."
          </p>

          {/* Cards Grid */}
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { 
                title: 'DOWNLOAD ANOTHER APP?', 
                stat: '62%', 
                desc: 'Konsumen menolak mengunduh aplikasi baru hanya untuk sekadar menyelesaikan satu transaksi.' 
              },
              { 
                title: 'FORGOTTEN POINTS', 
                stat: '25%', 
                desc: 'Rata-rata aplikasi loyalitas hanya digunakan satu kali. Retention rate sangat rendah.' 
              },
              { 
                title: 'IGNORED NOTIFICATIONS', 
                stat: '~20%', 
                desc: 'Push notification sering dimatikan. WhatsApp memiliki open rate hingga 98%.' 
              }
            ].map((card, index) => (
              <div 
                key={index} 
                className="bg-[#1E293B] p-6 sm:p-10 rounded-3xl text-center border border-slate-700/50 hover:border-brand-purple transition-colors duration-300"
              >
                <h3 className="text-brand-purple text-sm font-black uppercase tracking-widest mb-4 sm:mb-6">
                  {card.title}
                </h3>
                <p className="text-4xl sm:text-6xl font-black text-brand-purple mb-4 sm:mb-6">
                  {card.stat}
                </p>
                <p className="text-slate-300 text-sm leading-relaxed">
                  {card.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Solution Section */}
      <section id="features" className="py-16 sm:py-32 px-4 sm:px-6 bg-white text-center scroll-mt-20">
        <div className="max-w-6xl mx-auto">
          
          <div className="mb-12 lg:mb-24">
            <h2 className="text-2xl sm:text-4xl md:text-6xl font-black text-slate-900 mb-4 tracking-tighter uppercase">
              THE SOLUTION: <span className="text-brand-purple">GIFTUPOINT</span>
            </h2>
            <p className="text-slate-500 mb-16 text-lg">
              Program loyalitas berbasis WhatsApp dengan model pay-per-success.
            </p>
          </div>

          {/* Ubah gap dari sm:gap-12 menjadi lg:gap-12 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-12">
            
            {/* Card 1: For Customers */}
            <div className="bg-white p-6 lg:p-12 rounded-2xl lg:rounded-[3.5rem] text-left border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] lg:shadow-[12px_12px_0_#1e1e1e] hover:shadow-[12px_12px_0_#8B5CF6] lg:hover:shadow-[16px_16px_0_#8B5CF6] transition-all overflow-hidden">
              <h3 className="text-xl lg:text-2xl font-black text-slate-900 uppercase tracking-widest mb-4 lg:mb-8 break-words">
                FOR CUSTOMERS
              </h3>
              <ul className="space-y-4 lg:space-y-6">
                <li className="flex gap-3">
                  <CheckCircle2 className="w-6 h-6 text-brand-purple shrink-0" />{" "}
                  <span className="text-sm text-slate-700">
                    <strong className="text-slate-900">No Download:</strong>{" "}
                    Gunakan WhatsApp.
                  </span>
                </li>
                <li className="flex gap-3">
                  <CheckCircle2 className="w-6 h-6 text-brand-purple shrink-0" />{" "}
                  <span className="text-sm text-slate-700">
                    <strong className="text-slate-900">Instant Rewards:</strong>{" "}
                    Notifikasi poin real-time.
                  </span>
                </li>
                <li className="flex gap-3">
                  <CheckCircle2 className="w-6 h-6 text-brand-purple shrink-0" />{" "}
                  <span className="text-sm text-slate-700">
                    <strong className="text-slate-900">Quick Access:</strong>{" "}
                    Cek sisa poin dalam satu klik.
                  </span>
                </li>
              </ul>
            </div>

            {/* Card 2: For Business */}
            <div className="bg-white p-6 lg:p-12 rounded-2xl lg:rounded-[3.5rem] text-left border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] lg:shadow-[12px_12px_0_#1e1e1e] hover:shadow-[12px_12px_0_#8B5CF6] lg:hover:shadow-[16px_16px_0_#8B5CF6] transition-all overflow-hidden">
              <h3 className="text-xl lg:text-2xl font-black text-slate-900 uppercase tracking-widest mb-4 lg:mb-8 break-words">
                FOR BUSINESS
              </h3>
              <ul className="space-y-4 lg:space-y-6">
                <li className="flex gap-3">
                  <CheckCircle2 className="w-6 h-6 text-brand-purple shrink-0" />{" "}
                  <span className="text-sm text-slate-700">
                    <strong className="text-slate-900">Your Data:</strong>{" "}
                    Database pelanggan milik owner.
                  </span>
                </li>
                <li className="flex gap-3">
                  <CheckCircle2 className="w-6 h-6 text-brand-purple shrink-0" />{" "}
                  <span className="text-sm text-slate-700">
                    <strong className="text-slate-900">Fair Pricing:</strong>{" "}
                    Hanya bayar 5% dari transaksi sukses.
                  </span>
                </li>
                <li className="flex gap-3">
                  <CheckCircle2 className="w-6 h-6 text-brand-purple shrink-0" />{" "}
                  <span className="text-sm text-slate-700">
                    <strong className="text-slate-900">Auto Retention:</strong>{" "}
                    AI mengajak pelanggan kembali.
                  </span>
                </li>
              </ul>
            </div>

            {/* Card 3: Seamless Integration */}
            <div className="bg-white p-6 lg:p-12 rounded-2xl lg:rounded-[3.5rem] text-left border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] lg:shadow-[12px_12px_0_#1e1e1e] hover:shadow-[12px_12px_0_#8B5CF6] lg:hover:shadow-[16px_16px_0_#8B5CF6] transition-all overflow-hidden">
              <h3 className="text-xl lg:text-2xl font-black text-slate-900 uppercase tracking-widest mb-4 lg:mb-8 break-words">
                SEAMLESS INTEGRATION
              </h3>
              <ul className="space-y-4 lg:space-y-6">
                <li className="flex gap-3">
                  <CheckCircle2 className="w-6 h-6 text-brand-purple shrink-0" />{" "}
                  <span className="text-sm text-slate-700">
                    <strong className="text-slate-900">WA Business API:</strong>{" "}
                    Terpercaya.
                  </span>
                </li>
                <li className="flex gap-3">
                  <CheckCircle2 className="w-6 h-6 text-brand-purple shrink-0" />{" "}
                  <span className="text-sm text-slate-700">
                    <strong className="text-slate-900">
                      Smart Notifications:
                    </strong>{" "}
                    Update saldo & promo relevan.
                  </span>
                </li>
                <li className="flex gap-3">
                  <CheckCircle2 className="w-6 h-6 text-brand-purple shrink-0" />{" "}
                  <span className="text-sm text-slate-700">
                    <strong className="text-slate-900">Quick CTA:</strong> Klaim
                    hadiah instan.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-16 sm:py-32 px-4 sm:px-6 bg-white text-center scroll-mt-20">
        <div className="max-w-4xl mx-auto">
          
          <h2 className="text-2xl sm:text-4xl md:text-6xl font-black text-slate-900 mb-4 sm:mb-8 tracking-tighter uppercase">
            FAIR PRICING:{" "}
            <span className="text-brand-purple">5% PER SUCCESS</span>
          </h2>
          
          <p className="text-base sm:text-lg text-slate-500 mb-10 sm:mb-20 max-w-3xl mx-auto">
            Hanya bayar saat sistem memberikan hasil nyata bagi bisnis Anda.
          </p>

          <div className="bg-white p-8 sm:p-16 md:p-20 rounded-2xl sm:rounded-[3rem] border-4 border-brand-purple shadow-[8px_8px_0px_0px_rgba(139,92,246,0.2)] sm:shadow-[12px_12px_0px_0px_rgba(139,92,246,0.2)] inline-block w-full max-w-2xl">
            
            <p className="text-[10px] sm:text-xs font-black uppercase tracking-widest text-slate-400 mb-3 sm:mb-6">
              MULAI BISNIS ANDA DENGAN
            </p>
            
            <p className="text-5xl sm:text-7xl md:text-9xl font-black text-slate-900 mb-4 sm:mb-6 tracking-tighter">
              Rp 0,-
            </p>
            
            <p className="text-sm sm:text-lg md:text-xl font-black uppercase tracking-widest text-brand-purple">
              TANPA RISIKO. TANPA BIAYA ADMIN TERSEMBUNYI.
            </p>
            
          </div>
        </div>
      </section>

      {/* ROI Calculator Section */}
      <ROICalculator />
      
      {/* Trusted Partners */}
      <section className="py-24 bg-white text-center px-6">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-black text-slate-900 mb-4 tracking-tighter uppercase">
            TRUSTED PARTNERS
          </h2>
          <p className="text-slate-500 mb-16 text-lg">
            Bergabung bersama merchant yang sudah merasakan manfaat program
            loyalitas berbasis WhatsApp.
          </p>

          <div className="flex flex-wrap justify-center items-center gap-8 sm:gap-12">
            {PARTNERS.map((partner) => (
              <div 
                key={partner.id} 
                className="group flex flex-col items-center gap-2 opacity-60 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-300 cursor-pointer"
              >
                <div className="w-12 h-12 bg-slate-200 rounded-full flex items-center justify-center overflow-hidden">
                  <img 
                    src={partner.logo} 
                    alt={`${partner.name} logo`} 
                    loading="lazy" 
                    className="w-full h-full object-contain p-1.5" 
                  />
                </div>
                
                <span className="font-bold text-sm text-slate-700 group-hover:text-slate-900 transition-colors">
                  {partner.name}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials / Reviews Section */}
      <section className="py-24 bg-slate-50 text-center px-6">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-4xl font-black text-slate-900 mb-4 tracking-tighter uppercase">
            WHAT OWNERS SAY
          </h2>
          <p className="text-slate-500 mb-16 text-lg">
            Cerita nyata dari merchant yang sudah merasakan dampak positif GiftuPoint.
          </p>

          {/* Wrapper untuk me-render multiple cards jika data di REVIEWS lebih dari satu */}
          <div className="flex flex-col gap-12">
            {REVIEWS.map((review) => (
              <div
                key={review.id}
                className="bg-white p-10 md:p-14 rounded-3xl border-2 border-brand-purple shadow-xl text-left relative"
              >
                <div className="absolute -top-6 left-10 bg-brand-purple text-white w-12 h-12 rounded-full flex items-center justify-center text-2xl font-serif-elegant">
                  "
                </div>
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-16 h-16 bg-slate-200 rounded-full overflow-hidden flex items-center justify-center text-3xl shrink-0">
                    {/* Logika Avatar: render <img> jika data berupa URL, render teks/emoji jika bukan */}
                    {review.avatar.startsWith("http") || review.avatar.startsWith("/") ? (
                      <img
                        src={review.avatar}
                        alt={review.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      review.avatar
                    )}
                  </div>
                  <div>
                    <h4 className="font-black text-slate-900 text-lg">
                      {review.name}
                    </h4>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      {review.role}
                    </p>
                  </div>
                </div>
                <p className="text-slate-600 leading-relaxed italic mb-8 text-sm md:text-base">
                  "{review.content}"
                </p>
                <div className="flex gap-1 text-yellow-400">
                  {/* Render 5 bintang secara otomatis */}
                  {[...Array(5)].map((_, i) => (
                    <svg
                      key={i}
                      className="w-5 h-5 fill-current"
                      viewBox="0 0 24 24"
                    >
                      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                    </svg>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 sm:py-32 px-4 sm:px-6 bg-brand-purple text-center relative overflow-hidden">
        <div className="max-w-4xl mx-auto relative z-10">
          <h2 className="text-3xl sm:text-4xl md:text-6xl font-black text-white mb-4 sm:mb-6 tracking-tighter uppercase leading-tight">
            READY TO BOOST RETENTION?
          </h2>
          <p className="text-base sm:text-lg md:text-xl text-purple-100 mb-8 sm:mb-12 max-w-2xl mx-auto">
            Mulai program loyalitas WhatsApp Anda dengan{" "}
            <strong className="text-white underline decoration-2 underline-offset-4">
              14 hari Free Trial
            </strong>
            . Lanjutkan partnership resmi (MoU) dengan fee 5% hanya setelah Anda
            membuktikan hasilnya.
          </p>

          <button 
            onClick={() => navigate('/get-started')} 
            className="w-full sm:w-auto px-8 sm:px-10 py-4 sm:py-5 bg-white text-brand-purple font-black rounded-2xl shadow-2xl hover:scale-105 active:scale-95 transition-all uppercase tracking-widest text-sm"
          >
            Start 14-Day Free Trial
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer id="footer" className="bg-[#0F172A] pt-16 sm:pt-32 pb-10 sm:pb-16 px-4 sm:px-6 text-white border-t border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 sm:gap-12 md:gap-20 mb-12 sm:mb-24">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-3 mb-6 sm:mb-8">
                <img 
                  src="/img/logo-full-dark.png" 
                  alt="GiftuPoint" 
                  className="h-8 sm:h-10 w-auto"
                />
              </div>
              <p className="text-slate-500 font-bold leading-relaxed text-xs sm:text-sm">Program loyalitas berbasis WhatsApp untuk bisnis F&B dan retail di Indonesia.</p>
            </div>
            <div>
              <h4 className="text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-slate-600 mb-4 sm:mb-8">Quick Links</h4>
              <ul className="space-y-2 sm:space-y-4 text-slate-400 font-bold text-xs sm:text-sm">
                <li><button onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})} className="hover:text-brand-teal transition-colors">Home</button></li>
                <li><button onClick={() => navigate('/about?tab=about')} className="hover:text-brand-teal transition-colors">About Us</button></li>
                <li><button onClick={() => navigate('/panduan')} className="hover:text-brand-teal transition-colors">User Guide</button></li>
                <li><a href="#pricing" onClick={(e) => handleLinkClick(e, '#pricing')} className="hover:text-brand-teal transition-colors">Pricing</a></li>
                <li><button onClick={() => navigate('/about?tab=support')} className="hover:text-brand-teal transition-colors">Contact</button></li>
              </ul>
            </div>
            <div>
              <h4 className="text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-slate-600 mb-4 sm:mb-8">Legal</h4>
              <ul className="space-y-2 sm:space-y-4 text-slate-400 font-bold text-xs sm:text-sm">
                <li><button onClick={() => navigate('/about?tab=terms')} className="hover:text-brand-teal transition-colors">Terms & Conditions</button></li>
                <li><button onClick={() => navigate('/about?tab=terms')} className="hover:text-brand-teal transition-colors">Privacy Policy</button></li>
                <li><button onClick={() => navigate('/about?tab=terms')} className="hover:text-brand-teal transition-colors">Cookie Policy</button></li>
              </ul>
            </div>
            <div className="col-span-2 md:col-span-1">
              <h4 className="text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] sm:tracking-[0.3em] text-slate-600 mb-4 sm:mb-8">Newsletter</h4>
              <p className="text-slate-500 font-bold text-[10px] sm:text-xs mb-4 sm:mb-6">Dapatkan tips loyalitas dan update produk terbaru.</p>
              <div className="flex gap-2 p-1.5 sm:p-2 bg-slate-800 rounded-xl sm:rounded-2xl border border-slate-700">
                <input type="email" placeholder="Email" className="bg-transparent border-none outline-none px-3 sm:px-4 flex-grow text-xs sm:text-sm font-bold placeholder:text-slate-600 text-white min-w-0" />
                <button className="p-2.5 sm:p-3 bg-brand-teal text-slate-900 rounded-lg sm:rounded-xl hover:opacity-90 transition-colors flex-shrink-0"><Send className="w-3.5 h-3.5 sm:w-4 sm:h-4" /></button>
              </div>
            </div>
          </div>
          <div className="pt-8 sm:pt-16 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6 sm:gap-8">
            <p className="text-slate-600 text-[8px] sm:text-[10px] font-black uppercase tracking-[0.15em] sm:tracking-[0.3em] text-center md:text-left">© 2026 GiftuPoint by PT. Nexaops Solusi Digital. All rights reserved.</p>
            <div className="flex gap-4 sm:gap-6">
              <a href="https://instagram.com/giftupoint" target="_blank" rel="noopener noreferrer" className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-pink-400 hover:bg-slate-700 transition-all"><Instagram className="w-4 h-4 sm:w-5 sm:h-5" /></a>
              <a href="https://linkedin.com/company/giftupoint" target="_blank" rel="noopener noreferrer" className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-blue-400 hover:bg-slate-700 transition-all"><Linkedin className="w-4 h-4 sm:w-5 sm:h-5" /></a>
              <a href="https://twitter.com/giftupoint" target="_blank" rel="noopener noreferrer" className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-sky-400 hover:bg-slate-700 transition-all"><Twitter className="w-4 h-4 sm:w-5 sm:h-5" /></a>
              <a href="https://youtube.com/@giftupoint" target="_blank" rel="noopener noreferrer" className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-slate-700 transition-all"><Youtube className="w-4 h-4 sm:w-5 sm:h-5" /></a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
