import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Gift, Rocket, TrendingUp, Flag, 
  Send, ChevronDown, Twitter, Instagram, Linkedin, Youtube
} from 'lucide-react';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [monthlyOmzet, setMonthlyOmzet] = useState(105000000);
  const [scrolled, setScrolled] = useState(false);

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

  const retainedOmzetTanpa = monthlyOmzet * 0.20;
  const retainedOmzetDengan = monthlyOmzet * 0.45;
  const tambahanOmzet = retainedOmzetDengan - retainedOmzetTanpa;
  const annualNetProfitIncrease = tambahanOmzet * 12;
  const biayaInvestasiTahunan = retainedOmzetDengan * 0.05 * 12;
  const roiScore = (annualNetProfitIncrease / (biayaInvestasiTahunan || 1)).toFixed(1);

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
      <div className={`fixed top-6 left-0 w-full z-50 px-4 flex justify-center transition-all duration-300 ${scrolled ? 'top-4' : 'top-8'}`}>
        <nav className={`max-w-5xl w-full bg-white/90 backdrop-blur-md border border-slate-100 rounded-full px-8 h-16 flex justify-between items-center transition-all duration-300 ${scrolled ? 'shadow-xl scale-95' : 'shadow-lg'}`}>
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => { window.location.href = '/'; }}>
            <img 
              src="/img/logo-full-light.png" 
              alt="GiftuPoint" 
              className="h-9 w-auto"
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

          <div className="flex items-center gap-4">
            <button onClick={() => navigate('/login')} className="hidden sm:block text-[11px] font-bold tracking-widest text-slate-900 hover:text-brand-purple transition-colors uppercase">Login</button>
            <button onClick={() => navigate('/get-started')} className="bg-slate-900 text-white px-6 py-2.5 rounded-full text-[11px] font-bold tracking-widest hover:bg-brand-purple transition-all shadow-md active:scale-95 uppercase">
              Get Started
            </button>
          </div>
        </nav>
      </div>

      {/* Hero Section */}
      <section className="pt-56 pb-32 px-6 text-center">
        <div className="max-w-5xl mx-auto">
          <div className="inline-flex items-center gap-3 px-6 py-2.5 bg-white border border-slate-100 rounded-full shadow-md mb-14 animate-sticker">
            <span className="text-[11px] font-black tracking-widest text-slate-400 uppercase">🙂 ZERO APP REQUIRED ✌️</span>
          </div>
          <h1 className="text-7xl md:text-[10rem] font-serif-elegant font-bold text-slate-900 leading-[0.8] mb-12 tracking-tighter">GiftuPoint</h1>
          <div className="relative inline-block mb-10">
            <h2 className="text-3xl md:text-6xl font-black italic text-brand-purple tracking-tight mint-underline">WhatsApp-Based Loyalty Program</h2>
          </div>
          <div className="max-w-4xl mx-auto space-y-8 mb-16">
            <h3 className="text-3xl md:text-5xl font-black text-slate-900 uppercase tracking-tight leading-tight">Elevate Your Customer Experience With Seamless WhatsApp Rewards.</h3>
            <p className="text-xl font-bold text-slate-400">Tanpa Download Aplikasi. Tanpa Login Ribet. Notifikasi Real-time.</p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <button onClick={() => navigate('/get-started')} className="w-full sm:w-auto px-12 py-6 bg-brand-purple text-white font-black rounded-2xl shadow-xl hover:translate-y-[-2px] transition-all flex items-center justify-center gap-3 uppercase text-xs tracking-widest">
              Start Free Now <Rocket className="w-5 h-5" />
            </button>
            <a href="#roi-calculator" onClick={(e) => handleLinkClick(e, '#roi-calculator')} className="w-full sm:w-auto px-12 py-6 bg-white text-slate-900 border-2 border-slate-900 font-black rounded-2xl hover:bg-slate-50 transition-all uppercase text-xs tracking-widest flex items-center justify-center gap-3">
              Calculate ROI <TrendingUp className="w-5 h-5" />
            </a>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section id="problem" className="bg-[#0F172A] py-32 px-6 relative overflow-hidden">
        <div className="max-w-7xl mx-auto flex flex-col items-center">
          <div className="flex flex-col md:flex-row items-center gap-6 mb-16 text-center md:text-left">
            <h2 className="text-4xl md:text-7xl font-black text-white uppercase tracking-tighter leading-none">THE PROBLEM: <span className="italic text-brand-purple">APP FATIGUE</span></h2>
            <Flag className="w-12 h-12 text-red-500 fill-current flex-shrink-0" />
          </div>
          <p className="text-slate-400 font-bold text-xl md:text-2xl italic mb-20 text-center max-w-3xl">"Pelanggan Anda tidak butuh satu lagi ikon aplikasi di layar mereka."</p>
          <div className="grid md:grid-cols-3 gap-10 w-full">
            {[
              { title: 'Download Another App?', stat: '62%', desc: 'Konsumen menolak mengunduh aplikasi baru hanya untuk sekadar menyelesaikan satu transaksi.' },
              { title: 'Forgotten Points', stat: '25%', desc: 'Rata-rata aplikasi loyalitas hanya digunakan satu kali. Retention rate sangat rendah.' },
              { title: 'Ignored Notifications', stat: '~20%', desc: 'Push notification sering dimatikan. WhatsApp memiliki open rate hingga 98%.' }
            ].map((card, i) => (
              <div key={i} className="bg-slate-800/50 border border-slate-700 p-10 rounded-[2.5rem] flex flex-col items-center text-center group hover:border-brand-purple transition-all">
                <h4 className="text-sm font-black text-slate-500 uppercase tracking-widest mb-6">{card.title}</h4>
                <p className="text-6xl font-black text-brand-purple mb-6">{card.stat}</p>
                <p className="text-slate-400 font-bold leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features/Solution Section */}
      <section id="features" className="py-32 px-6 bg-white scroll-mt-20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-24">
            <h2 className="text-4xl md:text-7xl font-black text-slate-900 uppercase tracking-tighter mb-4">THE SOLUTION: <span className="text-brand-purple">GIFTUPOINT</span></h2>
            <p className="text-xl font-bold text-slate-500">Program loyalitas berbasis WhatsApp dengan model pay-per-success.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-12">
            {[
              { title: 'For Customers', items: [
                { highlight: 'No Download', text: 'Gunakan WhatsApp.' },
                { highlight: 'Instant Rewards', text: 'Notifikasi poin real-time.' },
                { highlight: 'Quick Access', text: 'Cek sisa poin dalam satu klik.' }
              ]},
              { title: 'For Business', items: [
                { highlight: 'Your Data', text: 'Database pelanggan milik owner.' },
                { highlight: 'Fair Pricing', text: 'Hanya bayar 5% dari transaksi sukses.' },
                { highlight: 'Auto Retention', text: 'AI mengajak pelanggan kembali.' }
              ]},
              { title: 'Seamless Integration', items: [
                { highlight: 'WA Business API', text: 'Terpercaya.' },
                { highlight: 'Smart Notifications', text: 'Update saldo & promo relevan.' },
                { highlight: 'Quick CTA', text: 'Klaim hadiah instan.' }
              ]}
            ].map((card, i) => (
              <div key={i} className="p-12 rounded-[3.5rem] border-4 border-slate-900 shadow-[12px_12px_0_#1e1e1e] flex flex-col hover:shadow-[16px_16px_0_#8B5CF6] transition-all">
                <h4 className="text-2xl font-black text-slate-900 uppercase mb-8 border-b-2 border-slate-100 pb-4">{card.title}</h4>
                <ul className="space-y-6">
                  {card.items.map((item, j) => (
                    <li key={j} className="text-slate-600 font-bold leading-relaxed text-sm">
                      <span className="text-brand-purple">✓ {item.highlight}:</span> {item.text}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-32 px-6 bg-[#F8FAFC] scroll-mt-20">
        <div className="max-w-5xl mx-auto text-center">
          <h2 className="text-4xl md:text-7xl font-black text-slate-900 uppercase tracking-tighter mb-8 whitespace-nowrap"><span className="block sm:inline">Fair Pricing:</span> <span className="text-brand-purple">5% Per Success</span></h2>
          <p className="text-xl font-bold text-slate-500 mb-20 max-w-3xl mx-auto">Hanya bayar saat sistem memberikan hasil nyata bagi bisnis Anda.</p>
          <div className="bg-white p-16 md:p-20 rounded-[4rem] border-4 border-slate-900 shadow-[20px_20px_0_#8B5CF6] inline-block w-full max-w-2xl">
            <p className="text-xs font-black text-slate-400 uppercase tracking-[0.4em] mb-4">Mulai Bisnis Anda Dengan</p>
            <h3 className="text-7xl md:text-9xl font-black text-slate-900 mb-6">Rp 0,-</h3>
            <p className="text-lg md:text-xl font-black text-brand-purple uppercase tracking-widest">Tanpa risiko. Tanpa biaya admin tersembunyi.</p>
          </div>
        </div>
      </section>

      {/* ROI Calculator Section */}
      <section id="roi-calculator" className="py-32 px-6 bg-[#F8FAFC] scroll-mt-20">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-serif-elegant font-bold text-slate-900 tracking-tight">Business Growth Simulator</h2>
            <p className="mt-4 text-lg text-slate-600 max-w-3xl mx-auto">Hitung potensi peningkatan profitabilitas bisnis Anda dengan beralih ke program loyalitas berbasis WhatsApp.</p>
          </div>
          
          <div className="grid lg:grid-cols-[350px_1fr] gap-8 items-start">
            {/* Left Panel - Input */}
            <div className="bg-slate-100 p-8 rounded-2xl space-y-6 lg:sticky lg:top-32">
              <label className="font-bold text-sm text-slate-800 uppercase tracking-wider block">Target Omzet Bulanan</label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">Rp</span>
                <input 
                  type="text" 
                  value={formatDots(monthlyOmzet)} 
                  onChange={(e) => setMonthlyOmzet(Number(e.target.value.replace(/\D/g, '')))} 
                  className="w-full bg-white border-2 border-slate-200 rounded-lg py-3 pl-10 pr-4 font-bold text-lg text-slate-900 outline-none focus:border-brand-purple transition-all" 
                />
              </div>
              <input 
                type="range" 
                min="10000000" 
                max="500000000" 
                step="5000000" 
                value={monthlyOmzet} 
                onChange={(e) => setMonthlyOmzet(Number(e.target.value))} 
                className="w-full" 
              />
              <p className="text-xs text-slate-500 leading-relaxed">Geser slider untuk menyesuaikan estimasi omzet bulanan Anda dan lihat dampaknya secara real-time.</p>
            </div>

            {/* Right Panel - Results */}
            <div className="bg-white p-8 rounded-2xl border border-slate-200">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 mb-6">Comparative Retention Impact</h3>
              <div className="grid md:grid-cols-2 gap-6 mb-8">
                {/* Tanpa GiftuPoint */}
                <div className="border border-slate-200 rounded-xl p-6">
                  <h4 className="font-bold text-slate-800 mb-2">Tanpa GiftuPoint</h4>
                  <p className="text-sm text-slate-500 mb-4">Retensi alami (tanpa program loyalitas) sebesar 20%. Bisnis kehilangan 80% potensi pendapatan berulang.</p>
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
                    <p className="text-lg font-bold text-red-800">{formatIDR(retainedOmzetTanpa)}</p>
                  </div>
                </div>
                {/* Dengan GiftuPoint */}
                <div className="border border-slate-200 rounded-xl p-6">
                  <h4 className="font-bold text-slate-800 mb-2">Dengan GiftuPoint</h4>
                  <p className="text-sm text-slate-500 mb-4">Retensi naik hingga 45% dengan sistem point & reward. Pelanggan punya alasan untuk kembali.</p>
                  <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 space-y-2 text-sm">
                    <div className="flex justify-between items-center text-slate-600">
                      <span>Repeat Rate (~45%)</span>
                      <span className="font-bold text-slate-800">{formatIDR(retainedOmzetDengan)}</span>
                    </div>
                    <div className="flex justify-between items-center text-brand-purple">
                      <span className="font-bold">TAMBAHAN OMZET</span>
                      <span className="font-black">+ {formatIDR(tambahanOmzet)}</span>
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Annual Net Profit Increase</p>
                  <p className="text-3xl md:text-4xl font-black text-slate-900 mt-1">{formatIDR(annualNetProfitIncrease)}</p>
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">ROI Score</p>
                  <p className="text-3xl md:text-4xl font-black text-brand-purple mt-1">{roiScore}X</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 px-6 bg-brand-purple relative overflow-hidden">
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <h2 className="text-4xl md:text-7xl font-black text-white uppercase tracking-tighter mb-8 leading-none">Ready to Boost Retention?</h2>
          <p className="text-xl font-bold text-purple-100 mb-16">Mulai program loyalitas digital berbasis WhatsApp pertama Anda hari ini.</p>
          <button onClick={() => navigate('/get-started')} className="px-16 py-8 bg-white text-slate-900 font-black rounded-3xl text-xl uppercase tracking-[0.2em] shadow-2xl hover:scale-105 transition-all">Get Started Free</button>
        </div>
      </section>

      {/* Footer */}
      <footer id="footer" className="bg-[#0F172A] pt-32 pb-16 px-6 text-white border-t border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-4 gap-12 md:gap-20 mb-24">
            <div className="col-span-1">
              <div className="flex items-center gap-3 mb-8">
                <img 
                  src="/img/logo-full-dark.png" 
                  alt="GiftuPoint" 
                  className="h-10 w-auto"
                />
              </div>
              <p className="text-slate-500 font-bold leading-relaxed text-sm">Program loyalitas berbasis WhatsApp untuk bisnis F&B dan retail di Indonesia.</p>
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-[0.3em] text-slate-600 mb-8">Quick Links</h4>
              <ul className="space-y-4 text-slate-400 font-bold text-sm">
                <li><button onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})} className="hover:text-brand-teal transition-colors">Home</button></li>
                <li><button onClick={() => navigate('/about?tab=about')} className="hover:text-brand-teal transition-colors">About Us</button></li>
                <li><button onClick={() => navigate('/panduan')} className="hover:text-brand-teal transition-colors">User Guide</button></li>
                <li><a href="#pricing" onClick={(e) => handleLinkClick(e, '#pricing')} className="hover:text-brand-teal transition-colors">Pricing</a></li>
                <li><button onClick={() => navigate('/about?tab=support')} className="hover:text-brand-teal transition-colors">Contact</button></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-[0.3em] text-slate-600 mb-8">Legal</h4>
              <ul className="space-y-4 text-slate-400 font-bold text-sm">
                <li><button onClick={() => navigate('/about?tab=terms')} className="hover:text-brand-teal transition-colors">Terms & Conditions</button></li>
                <li><button onClick={() => navigate('/about?tab=terms')} className="hover:text-brand-teal transition-colors">Privacy Policy</button></li>
                <li><button onClick={() => navigate('/about?tab=terms')} className="hover:text-brand-teal transition-colors">Cookie Policy</button></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-[0.3em] text-slate-600 mb-8">Newsletter</h4>
              <p className="text-slate-500 font-bold text-xs mb-6">Dapatkan tips loyalitas dan update produk terbaru.</p>
              <div className="flex gap-2 p-2 bg-slate-800 rounded-2xl border border-slate-700">
                <input type="email" placeholder="Email" className="bg-transparent border-none outline-none px-4 flex-grow text-sm font-bold placeholder:text-slate-600 text-white" />
                <button className="p-3 bg-brand-teal text-slate-900 rounded-xl hover:opacity-90 transition-colors"><Send className="w-4 h-4" /></button>
              </div>
            </div>
          </div>
          <div className="pt-16 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-8">
            <p className="text-slate-600 text-[10px] font-black uppercase tracking-[0.3em]">© 2026 GiftuPoint by PT. Nexaops Solusi Digital. All rights reserved.</p>
            <div className="flex gap-6">
              <a href="https://instagram.com/giftupoint" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-pink-400 hover:bg-slate-700 transition-all"><Instagram className="w-5 h-5" /></a>
              <a href="https://linkedin.com/company/giftupoint" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-blue-400 hover:bg-slate-700 transition-all"><Linkedin className="w-5 h-5" /></a>
              <a href="https://twitter.com/giftupoint" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-sky-400 hover:bg-slate-700 transition-all"><Twitter className="w-5 h-5" /></a>
              <a href="https://youtube.com/@giftupoint" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-slate-700 transition-all"><Youtube className="w-5 h-5" /></a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
