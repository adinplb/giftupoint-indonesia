import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MessageCircle, Mail, Phone, MapPin, Calendar, Send, Instagram, Linkedin, Youtube, Twitter, CheckCircle, Gift, ChevronDown, Menu, X } from 'lucide-react';

// Declare Calendly on window
declare global {
  interface Window {
    Calendly?: {
      initPopupWidget: (options: { url: string }) => void;
    };
  }
}

const AboutPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<'about' | 'terms' | 'support'>('about');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });
  const [newsletter, setNewsletter] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [newsletterSuccess, setNewsletterSuccess] = useState(false);

  // Sync activeTab with URL parameter
  useEffect(() => {
    const tabParam = searchParams.get('tab') as 'about' | 'terms' | 'support';
    if (tabParam && ['about', 'terms', 'support'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate form submission
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setSubmitSuccess(true);
    setContactForm({ name: '', email: '', phone: '', subject: '', message: '' });
    setIsSubmitting(false);
    
    setTimeout(() => setSubmitSuccess(false), 5000);
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletter) return;
    
    // Simulate newsletter subscription
    await new Promise(resolve => setTimeout(resolve, 500));
    setNewsletterSuccess(true);
    setNewsletter('');
    
    setTimeout(() => setNewsletterSuccess(false), 3000);
  };

  const openWhatsApp = () => {
    const phone = '6281255411444';
    const message = encodeURIComponent('Halo GiftuPoint! Saya ingin bertanya tentang...');
    window.open(`https://wa.me/${phone}?text=${message}`, '_blank');
  };

  const openCalendly = () => {
    if (window.Calendly) {
      window.Calendly.initPopupWidget({ url: 'https://calendly.com/nexaops-app/giftupoint' });
    }
  };

  // Scroll to top when page loads
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Load Calendly widget script
  useEffect(() => {
    // Add Calendly CSS
    const link = document.createElement('link');
    link.href = 'https://assets.calendly.com/assets/external/widget.css';
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    // Add Calendly JS
    const script = document.createElement('script');
    script.src = 'https://assets.calendly.com/assets/external/widget.js';
    script.async = true;
    document.body.appendChild(script);

    return () => {
      document.head.removeChild(link);
      document.body.removeChild(script);
    };
  }, []);

  return (
    <div className="min-h-screen font-sans text-slate-800 bg-[#F8FAFC]">
      {/* Header - Floating Pill Navbar matching LandingPage */}
      <div className="fixed top-2 sm:top-6 left-0 w-full z-50 px-2 sm:px-4 flex justify-center">
        <nav className="max-w-5xl w-full bg-white/90 backdrop-blur-md border border-slate-100 rounded-full px-4 sm:px-8 h-14 sm:h-16 flex justify-between items-center shadow-lg">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => { window.location.href = '/'; }}>
            <img src="/img/logo-full-light.png" alt="GiftuPoint" className="h-7 sm:h-9 w-auto" />
          </div>
          <div className="hidden md:flex items-center space-x-8">
            <a href="/#features" className="text-[11px] font-bold tracking-widest text-slate-400 hover:text-brand-purple transition-colors uppercase">
              Features
            </a>
            <a href="/#pricing" className="text-[11px] font-bold tracking-widest text-slate-400 hover:text-brand-purple transition-colors uppercase">
              Pricing
            </a>
            <a href="/#roi-calculator" className="text-[11px] font-bold tracking-widest text-slate-400 hover:text-brand-purple transition-colors uppercase">
              ROI Calculator
            </a>
            
            {/* About Dropdown */}
            <div className="relative group">
              <button 
                className="flex items-center gap-1 text-[11px] font-bold tracking-widest text-brand-purple uppercase"
              >
                About <ChevronDown className="w-3 h-3 transition-transform duration-200 group-hover:rotate-180" />
              </button>
              
              <div className="absolute top-full left-1/2 -translate-x-1/2 pt-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 pointer-events-none group-hover:pointer-events-auto">
                <div className="w-56 bg-white border border-slate-100 rounded-2xl shadow-2xl py-2 overflow-hidden">
                  <button 
                    onClick={() => { setActiveTab('about'); window.scrollTo(0, 0); }}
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
                    onClick={() => { setActiveTab('terms'); window.scrollTo(0, 0); }}
                    className="w-full text-left px-6 py-3 text-[11px] font-bold tracking-widest text-slate-500 hover:bg-slate-50 hover:text-brand-purple transition-colors uppercase"
                  >
                    Terms & Conditions
                  </button>
                  <button 
                    onClick={() => { setActiveTab('support'); window.scrollTo(0, 0); }}
                    className="w-full text-left px-6 py-3 text-[11px] font-bold tracking-widest text-slate-500 hover:bg-slate-50 hover:text-brand-purple transition-colors uppercase"
                  >
                    Support & Contact
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-4">
            <button onClick={() => navigate('/login')} className="hidden sm:block text-[11px] font-bold tracking-widest text-slate-900 hover:text-brand-purple transition-colors uppercase">
              Login
            </button>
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
                href="/#features" 
                onClick={() => setMobileMenuOpen(false)}
                className="block py-3 text-sm font-bold text-slate-700 hover:text-brand-purple transition-colors border-b border-slate-100"
              >
                Features
              </a>
              <a 
                href="/#pricing" 
                onClick={() => setMobileMenuOpen(false)}
                className="block py-3 text-sm font-bold text-slate-700 hover:text-brand-purple transition-colors border-b border-slate-100"
              >
                Pricing
              </a>
              <a 
                href="/#roi-calculator" 
                onClick={() => setMobileMenuOpen(false)}
                className="block py-3 text-sm font-bold text-slate-700 hover:text-brand-purple transition-colors border-b border-slate-100"
              >
                ROI Calculator
              </a>
              <button 
                onClick={() => { setActiveTab('about'); setMobileMenuOpen(false); window.scrollTo(0, 0); }} 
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
                onClick={() => { setActiveTab('terms'); setMobileMenuOpen(false); window.scrollTo(0, 0); }} 
                className="block w-full text-left py-3 text-sm font-bold text-slate-700 hover:text-brand-purple transition-colors border-b border-slate-100"
              >
                Terms & Conditions
              </button>
              <button 
                onClick={() => { setActiveTab('support'); setMobileMenuOpen(false); window.scrollTo(0, 0); }} 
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

      {/* Spacer for fixed navbar */}
      <div className="h-20 sm:h-28"></div>

      {/* Mobile Tab Navigation */}
      <div className="md:hidden bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="flex">
          <button 
            onClick={() => setActiveTab('about')} 
            className={`flex-1 py-3 text-sm font-bold transition-colors ${activeTab === 'about' ? 'text-brand-purple border-b-2 border-brand-purple bg-white' : 'text-slate-500'}`}
          >
            About
          </button>
          <button 
            onClick={() => setActiveTab('terms')} 
            className={`flex-1 py-3 text-sm font-bold transition-colors ${activeTab === 'terms' ? 'text-brand-purple border-b-2 border-brand-purple bg-white' : 'text-slate-500'}`}
          >
            Terms
          </button>
          <button 
            onClick={() => setActiveTab('support')} 
            className={`flex-1 py-3 text-sm font-bold transition-colors ${activeTab === 'support' ? 'text-brand-purple border-b-2 border-brand-purple bg-white' : 'text-slate-500'}`}
          >
            Support
          </button>
        </div>
      </div>

      {/* Desktop Tab Navigation */}
      <div className="hidden md:block bg-white border-b border-slate-200">
        <div className="container mx-auto px-6">
          <div className="flex gap-8">
            <button 
              onClick={() => setActiveTab('about')} 
              className={`py-4 text-sm font-bold transition-colors border-b-2 ${activeTab === 'about' ? 'text-brand-purple border-brand-purple' : 'text-slate-500 border-transparent hover:text-brand-purple'}`}
            >
              About Us
            </button>
            <button 
              onClick={() => setActiveTab('terms')} 
              className={`py-4 text-sm font-bold transition-colors border-b-2 ${activeTab === 'terms' ? 'text-brand-purple border-brand-purple' : 'text-slate-500 border-transparent hover:text-brand-purple'}`}
            >
              Terms & Conditions
            </button>
            <button 
              onClick={() => setActiveTab('support')} 
              className={`py-4 text-sm font-bold transition-colors border-b-2 ${activeTab === 'support' ? 'text-brand-purple border-brand-purple' : 'text-slate-500 border-transparent hover:text-brand-purple'}`}
            >
              Support & Contact
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <main className="container mx-auto px-6 py-12">
        {/* About Us Tab */}
        {activeTab === 'about' && (
          <div className="max-w-5xl mx-auto">
            <h2 className="text-4xl md:text-6xl font-black text-slate-900 uppercase tracking-tighter mb-8">About Us</h2>
            
            {/* Mission */}
            <div className="p-5 sm:p-8 md:p-12 mb-8 rounded-2xl sm:rounded-[2.5rem] border-4 border-slate-900 shadow-[6px_6px_0_#1e1e1e] sm:shadow-[12px_12px_0_#1e1e1e] bg-gradient-to-br from-brand-purple/10 to-brand-teal/10 hover:shadow-[16px_16px_0_#8B5CF6] transition-all">
              <h3 className="text-2xl font-black text-slate-900 uppercase mb-4">Mission</h3>
              <p className="text-lg text-slate-700 leading-relaxed">
                GiftuPoint hadir untuk membantu bisnis F&B dan retail di Indonesia membangun hubungan 
                yang lebih kuat dengan pelanggan melalui program loyalitas yang sederhana, efektif, 
                dan berbasis WhatsApp — tanpa memaksa pelanggan mengunduh aplikasi tambahan.
              </p>
            </div>

            {/* Story */}
            <div className="mb-12">
              <h3 className="text-2xl font-black text-slate-900 uppercase mb-6">The Story</h3>
              <div className="space-y-4">
                <p className="text-slate-600 leading-relaxed font-medium">
                  Bermula dari banyaknya pemilik usaha kecil dan menengah di Indonesia yang kesulitan 
                  mempertahankan pelanggan setia. Mereka mencoba berbagai aplikasi loyalitas, namun pelanggan 
                  enggan mengunduh aplikasi baru. Dari situlah ide GiftuPoint lahir.
                </p>
                <p className="text-slate-600 leading-relaxed font-medium">
                  Dengan memanfaatkan WhatsApp yang sudah ada di ponsel hampir setiap orang Indonesia, 
                  kami menciptakan solusi loyalitas yang frictionless — pelanggan cukup scan QR code, 
                  dan langsung mendapat notifikasi poin via WhatsApp.
                </p>
                <p className="text-slate-600 leading-relaxed font-medium">
                  Kini GiftuPoint siap membantu bisnis Anda meningkatkan repeat customer rate 
                  dan membangun database pelanggan yang berharga.
                </p>
              </div>
            </div>

            {/* Team */}
            <div className="mb-12">
              <h3 className="text-2xl font-black text-slate-900 uppercase mb-8">The Team</h3>
              <div className="grid md:grid-cols-3 gap-6">
                <div className="p-6 rounded-[2rem] border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] bg-white text-center hover:shadow-[12px_12px_0_#8B5CF6] hover:translate-x-[-4px] hover:translate-y-[-4px] transition-all">
                  <div className="w-20 h-20 bg-brand-purple rounded-full mx-auto mb-4 flex items-center justify-center">
                    <span className="text-2xl font-black text-white">MA</span>
                  </div>
                  <h4 className="font-black text-slate-800 uppercase">Muhammad Adin Palimbani</h4>
                  <p className="text-sm text-slate-500 font-bold">Founder & CEO</p>
                </div>
                <div className="p-6 rounded-[2rem] border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] bg-white text-center hover:shadow-[12px_12px_0_#8B5CF6] hover:translate-x-[-4px] hover:translate-y-[-4px] transition-all">
                  <div className="w-20 h-20 bg-rose-500 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <span className="text-2xl font-black text-white">NE</span>
                  </div>
                  <h4 className="font-black text-slate-800 uppercase">Ninin Ernawati</h4>
                  <p className="text-sm text-slate-500 font-bold">Co-Founder & COO</p>
                </div>
                <div className="p-6 rounded-[2rem] border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] bg-white text-center hover:shadow-[12px_12px_0_#8B5CF6] hover:translate-x-[-4px] hover:translate-y-[-4px] transition-all">
                  <div className="w-20 h-20 bg-pink-500 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <span className="text-2xl font-black text-white">AD</span>
                  </div>
                  <h4 className="font-black text-slate-800 uppercase">Amelia Dinda Savitri</h4>
                  <p className="text-sm text-slate-500 font-bold">Co-Founder & CMO</p>
                </div>
                <div className="p-6 rounded-[2rem] border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] bg-white text-center hover:shadow-[12px_12px_0_#8B5CF6] hover:translate-x-[-4px] hover:translate-y-[-4px] transition-all">
                  <div className="w-20 h-20 bg-amber-500 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <span className="text-2xl font-black text-white">MZ</span>
                  </div>
                  <h4 className="font-black text-slate-800 uppercase">Muhammad Zanuwar Sesariyanto</h4>
                  <p className="text-sm text-slate-500 font-bold">CFO</p>
                </div>
                <div className="p-6 rounded-[2rem] border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] bg-white text-center hover:shadow-[12px_12px_0_#8B5CF6] hover:translate-x-[-4px] hover:translate-y-[-4px] transition-all">
                  <div className="w-20 h-20 bg-blue-500 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <span className="text-2xl font-black text-white">AR</span>
                  </div>
                  <h4 className="font-black text-slate-800 uppercase">Ananda Dwi Rahmawati</h4>
                  <p className="text-sm text-slate-500 font-bold">CTO</p>
                </div>
                <div className="p-6 rounded-[2rem] border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] bg-white text-center hover:shadow-[12px_12px_0_#8B5CF6] hover:translate-x-[-4px] hover:translate-y-[-4px] transition-all">
                  <div className="w-20 h-20 bg-violet-500 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <span className="text-2xl font-black text-white">NA</span>
                  </div>
                  <h4 className="font-black text-slate-800 uppercase">Naufal Akbar Alamsjah</h4>
                  <p className="text-sm text-slate-500 font-bold">CPO</p>
                </div>
              </div>
            </div>

            {/* Values */}
            <div>
              <h3 className="text-2xl font-black text-slate-900 uppercase mb-8">Core Values</h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div className="flex items-start gap-4 p-6 rounded-2xl border-4 border-slate-200 bg-white hover:border-slate-900 hover:shadow-[8px_8px_0_#1e1e1e] transition-all">
                  <div className="w-12 h-12 bg-brand-purple rounded-xl flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-800 uppercase">Simplicity First</h4>
                    <p className="text-sm text-slate-600 font-medium">Solusi yang mudah digunakan oleh siapa saja</p>
                  </div>
                </div>
                <div className="flex items-start gap-4 p-6 rounded-2xl border-4 border-slate-200 bg-white hover:border-slate-900 hover:shadow-[8px_8px_0_#1e1e1e] transition-all">
                  <div className="w-12 h-12 bg-brand-teal rounded-xl flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-6 h-6 text-slate-900" />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-800 uppercase">Customer Obsessed</h4>
                    <p className="text-sm text-slate-600 font-medium">Sukses pelanggan adalah sukses kami</p>
                  </div>
                </div>
                <div className="flex items-start gap-4 p-6 rounded-2xl border-4 border-slate-200 bg-white hover:border-slate-900 hover:shadow-[8px_8px_0_#1e1e1e] transition-all">
                  <div className="w-12 h-12 bg-violet-500 rounded-xl flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-800 uppercase">Data Privacy</h4>
                    <p className="text-sm text-slate-600 font-medium">Melindungi data pelanggan adalah prioritas</p>
                  </div>
                </div>
                <div className="flex items-start gap-4 p-6 rounded-2xl border-4 border-slate-200 bg-white hover:border-slate-900 hover:shadow-[8px_8px_0_#1e1e1e] transition-all">
                  <div className="w-12 h-12 bg-amber-500 rounded-xl flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h4 className="font-black text-slate-800 uppercase">Continuous Innovation</h4>
                    <p className="text-sm text-slate-600 font-medium">Selalu berkembang dan berinovasi</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Terms & Conditions Tab */}
        {activeTab === 'terms' && (
          <div className="max-w-5xl mx-auto">
            <h2 className="text-4xl md:text-6xl font-black text-slate-900 uppercase tracking-tighter mb-8">Terms & Conditions</h2>
            
            <div className="p-5 sm:p-8 md:p-12 rounded-2xl sm:rounded-[2.5rem] border-4 border-slate-900 shadow-[6px_6px_0_#1e1e1e] sm:shadow-[12px_12px_0_#1e1e1e] bg-white space-y-8">
              <div>
                <p className="text-sm text-slate-400 font-bold">Terakhir diperbarui: 10 Januari 2026</p>
              </div>

              <section>
                <h3 className="text-xl font-black text-slate-900 uppercase mb-3">1. Ketentuan Umum</h3>
                <p className="text-slate-600 leading-relaxed font-medium">
                  Dengan menggunakan layanan GiftuPoint, Anda menyetujui untuk terikat oleh syarat dan 
                  ketentuan ini. GiftuPoint adalah platform program loyalitas berbasis WhatsApp yang 
                  disediakan oleh PT. Nexaops Solusi Digital.
                </p>
              </section>

              <section>
                <h3 className="text-xl font-black text-slate-900 uppercase mb-3">2. Layanan</h3>
                <ul className="list-disc list-inside text-slate-600 space-y-2 font-medium">
                  <li>GiftuPoint menyediakan sistem manajemen poin loyalitas</li>
                  <li>Notifikasi otomatis via WhatsApp kepada pelanggan</li>
                  <li>Dashboard analitik untuk pemilik bisnis</li>
                  <li>Manajemen reward dan promo</li>
                </ul>
              </section>

              <section>
                <h3 className="text-xl font-black text-slate-900 uppercase mb-3">3. Akun Pengguna</h3>
                <p className="text-slate-600 leading-relaxed mb-3 font-medium">
                  Anda bertanggung jawab untuk menjaga kerahasiaan kredensial akun Anda. Setiap aktivitas 
                  yang terjadi melalui akun Anda adalah tanggung jawab Anda.
                </p>
                <ul className="list-disc list-inside text-slate-600 space-y-2 font-medium">
                  <li>Gunakan password yang kuat dan unik</li>
                  <li>Jangan bagikan access code kasir kepada pihak tidak berwenang</li>
                  <li>Segera laporkan jika ada akses tidak sah</li>
                </ul>
              </section>

              <section>
                <h3 className="text-xl font-black text-slate-900 uppercase mb-3">4. Biaya Layanan</h3>
                <p className="text-slate-600 leading-relaxed font-medium">
                  GiftuPoint mengenakan biaya berdasarkan persentase dari transaksi yang tercatat 
                  melalui sistem. Detail biaya dapat dilihat pada halaman Pricing. Biaya dapat 
                  berubah dengan pemberitahuan 30 hari sebelumnya.
                </p>
              </section>

              <section>
                <h3 className="text-xl font-black text-slate-900 uppercase mb-3">5. Privasi Data</h3>
                <p className="text-slate-600 leading-relaxed font-medium">
                  Kami menghormati privasi data pelanggan Anda. Data yang dikumpulkan hanya digunakan 
                  untuk keperluan program loyalitas dan tidak akan dijual kepada pihak ketiga. 
                  Lihat Kebijakan Privasi kami untuk detail lebih lanjut.
                </p>
              </section>

              <section>
                <h3 className="text-xl font-black text-slate-900 uppercase mb-3">6. Penggunaan yang Dilarang</h3>
                <ul className="list-disc list-inside text-slate-600 space-y-2 font-medium">
                  <li>Menggunakan layanan untuk aktivitas ilegal</li>
                  <li>Mengirim spam atau konten yang tidak pantas via WhatsApp</li>
                  <li>Mencoba mengakses sistem secara tidak sah</li>
                  <li>Memanipulasi data transaksi atau poin</li>
                </ul>
              </section>

              <section>
                <h3 className="text-xl font-black text-slate-900 uppercase mb-3">7. Pembatasan Tanggung Jawab</h3>
                <p className="text-slate-600 leading-relaxed font-medium">
                  GiftuPoint tidak bertanggung jawab atas kerugian tidak langsung, insidental, atau 
                  konsekuensial yang timbul dari penggunaan layanan. Layanan disediakan "sebagaimana adanya" 
                  tanpa jaminan apapun.
                </p>
              </section>

              <section>
                <h3 className="text-xl font-black text-slate-900 uppercase mb-3">8. Perubahan Ketentuan</h3>
                <p className="text-slate-600 leading-relaxed font-medium">
                  GiftuPoint berhak mengubah syarat dan ketentuan ini kapan saja. Perubahan akan 
                  diumumkan melalui email dan/atau notifikasi di dashboard. Penggunaan layanan 
                  setelah perubahan berarti Anda menyetujui ketentuan baru.
                </p>
              </section>

              <section>
                <h3 className="text-xl font-black text-slate-900 uppercase mb-3">9. Kontak</h3>
                <p className="text-slate-600 leading-relaxed font-medium">
                  Untuk pertanyaan terkait syarat dan ketentuan ini, hubungi kami di:
                </p>
                <p className="text-slate-700 mt-2 font-bold">
                  <span className="text-brand-purple">Email:</span> support@giftupoint.com<br />
                  <span className="text-brand-purple">WhatsApp:</span> +6281255411444
                </p>
              </section>
            </div>
          </div>
        )}

        {/* Support Tab */}
        {activeTab === 'support' && (
          <div className="max-w-5xl mx-auto">
            <h2 className="text-4xl md:text-6xl font-black text-slate-900 uppercase tracking-tighter mb-8">Support & Contact</h2>
            
            <div className="grid md:grid-cols-2 gap-8 mb-12">
              {/* Quick Contact Cards */}
              <button
                onClick={openWhatsApp}
                className="p-5 sm:p-8 rounded-2xl sm:rounded-[2rem] border-4 border-slate-900 shadow-[4px_4px_0_#22c55e] sm:shadow-[8px_8px_0_#22c55e] bg-gradient-to-br from-green-500 to-green-600 text-white hover:shadow-[12px_12px_0_#22c55e] hover:translate-x-[-4px] hover:translate-y-[-4px] transition-all text-left group"
              >
                <MessageCircle className="w-12 h-12 mb-4 group-hover:scale-110 transition-transform" />
                <h3 className="text-2xl font-black uppercase mb-2">WhatsApp Support</h3>
                <p className="text-green-100 font-medium">Hubungi kami langsung via WhatsApp untuk respon cepat</p>
                <p className="text-sm mt-4 text-green-200 font-bold">+6281255411444</p>
              </button>

              <button
                onClick={openCalendly}
                className="p-5 sm:p-8 rounded-2xl sm:rounded-[2rem] border-4 border-slate-900 shadow-[4px_4px_0_#3b82f6] sm:shadow-[8px_8px_0_#3b82f6] bg-gradient-to-br from-blue-500 to-blue-600 text-white hover:shadow-[12px_12px_0_#3b82f6] hover:translate-x-[-4px] hover:translate-y-[-4px] transition-all text-left group"
              >
                <Calendar className="w-12 h-12 mb-4 group-hover:scale-110 transition-transform" />
                <h3 className="text-2xl font-black uppercase mb-2">Schedule a Demo</h3>
                <p className="text-blue-100 font-medium">Jadwalkan meeting untuk demo produk atau konsultasi</p>
                <p className="text-sm mt-4 text-blue-200 font-bold">Pilih waktu yang sesuai</p>
              </button>
            </div>

            {/* Contact Form */}
            <div className="p-8 md:p-12 rounded-[2.5rem] border-4 border-slate-900 shadow-[12px_12px_0_#1e1e1e] bg-white">
              <h3 className="text-2xl font-black text-slate-900 uppercase mb-8">Send Us a Message</h3>
              
              {submitSuccess && (
                <div className="bg-brand-purple/10 border-4 border-brand-purple text-brand-purple px-6 py-4 rounded-2xl mb-6 flex items-center gap-3 font-bold">
                  <CheckCircle className="w-5 h-5" />
                  <span>Pesan berhasil dikirim! Tim kami akan segera menghubungi Anda.</span>
                </div>
              )}

              <form onSubmit={handleContactSubmit} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-black text-slate-400 uppercase tracking-wider mb-2">
                      Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      placeholder="Nama lengkap Anda"
                      className="w-full px-4 py-3 border-4 border-slate-200 rounded-2xl focus:border-slate-900 outline-none transition-all font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-slate-400 uppercase tracking-wider mb-2">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      placeholder="email@example.com"
                      className="w-full px-4 py-3 border-4 border-slate-200 rounded-2xl focus:border-slate-900 outline-none transition-all font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-wider mb-2">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                    placeholder="08xx-xxxx-xxxx"
                    className="w-full px-4 py-3 border-4 border-slate-200 rounded-2xl focus:border-slate-900 outline-none transition-all font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-wider mb-2">
                    Subject <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={contactForm.subject}
                    onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                    className="w-full px-4 py-3 border-4 border-slate-200 rounded-2xl focus:border-slate-900 outline-none transition-all bg-white font-medium"
                  >
                    <option value="">Pilih topik...</option>
                    <option value="general">General Inquiry</option>
                    <option value="demo">Request Demo</option>
                    <option value="pricing">Pricing Question</option>
                    <option value="technical">Technical Support</option>
                    <option value="partnership">Partnership Opportunity</option>
                    <option value="feedback">Feedback & Suggestion</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-wider mb-2">
                    Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    placeholder="Tuliskan pesan Anda di sini..."
                    className="w-full px-4 py-3 border-4 border-slate-200 rounded-2xl focus:border-slate-900 outline-none transition-all resize-none font-medium"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full md:w-auto px-10 py-4 bg-slate-900 text-white font-black uppercase tracking-wider rounded-2xl border-4 border-slate-900 hover:bg-brand-purple hover:border-brand-purple transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-[4px_4px_0_#8B5CF6] hover:shadow-[6px_6px_0_#8B5CF6]"
                >
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      Send Message
                    </>
                  )}
                </button>
              </form>
            </div>

            {/* Contact Info */}
            <div className="mt-12 grid md:grid-cols-3 gap-6">
              <div className="p-6 rounded-[1.5rem] border-4 border-slate-200 bg-white text-center hover:border-slate-900 hover:shadow-[8px_8px_0_#1e1e1e] transition-all">
                <div className="w-14 h-14 bg-brand-purple rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Mail className="w-7 h-7 text-white" />
                </div>
                <h4 className="font-black text-slate-800 uppercase mb-1">Email</h4>
                <p className="text-slate-600 text-sm font-bold">support@giftupoint.com </p>
              </div>
              <div className="p-6 rounded-[1.5rem] border-4 border-slate-200 bg-white text-center hover:border-slate-900 hover:shadow-[8px_8px_0_#1e1e1e] transition-all">
                <div className="w-14 h-14 bg-brand-purple rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Phone className="w-7 h-7 text-white" />
                </div>
                <h4 className="font-black text-slate-800 uppercase mb-1">Phone</h4>
                <p className="text-slate-600 text-sm font-bold">+6281255411444</p>
                <p className="text-slate-500 text-xs font-medium">Mon-Fri, 9am-6pm WIB</p>
              </div>
              <div className="p-6 rounded-[1.5rem] border-4 border-slate-200 bg-white text-center hover:border-slate-900 hover:shadow-[8px_8px_0_#1e1e1e] transition-all">
                <div className="w-14 h-14 bg-brand-purple rounded-xl flex items-center justify-center mx-auto mb-3">
                  <MapPin className="w-7 h-7 text-white" />
                </div>
                <h4 className="font-black text-slate-800 uppercase mb-1">Office</h4>
                <p className="text-slate-600 text-sm font-bold">Yogyakarta, Indonesia</p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-dark-navy text-white pt-16 pb-8">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            {/* Brand */}
            <div className="md:col-span-1">
              <div className="flex items-center mb-4 cursor-pointer" onClick={() => navigate('/')}>
                <img src="/img/logo-full-dark.png" alt="GiftuPoint" className="h-9 w-auto" />
              </div>
              <p className="text-slate-500 font-bold leading-relaxed text-sm">
                Program loyalitas berbasis WhatsApp untuk bisnis F&B dan retail di Indonesia.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="text-xs font-black uppercase tracking-[0.3em] text-slate-600 mb-6">Quick Links</h4>
              <ul className="space-y-3 text-slate-400 font-bold text-sm">
                <li><a href="/" className="hover:text-brand-teal transition-colors">Home</a></li>
                <li><button onClick={() => { setActiveTab('about'); window.scrollTo(0, 0); }} className="hover:text-brand-teal transition-colors">About Us</button></li>
                <li><button onClick={() => navigate('/panduan')} className="hover:text-brand-teal transition-colors">User Guide</button></li>
                <li><a href="/#pricing" className="hover:text-brand-teal transition-colors">Pricing</a></li>
                <li><button onClick={() => { setActiveTab('support'); window.scrollTo(0, 0); }} className="hover:text-brand-teal transition-colors">Contact</button></li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h4 className="text-xs font-black uppercase tracking-[0.3em] text-slate-600 mb-6">Legal</h4>
              <ul className="space-y-3 text-slate-400 font-bold text-sm">
                <li><button onClick={() => { setActiveTab('terms'); window.scrollTo(0, 0); }} className="hover:text-brand-teal transition-colors">Terms & Conditions</button></li>
                <li><button onClick={() => { setActiveTab('terms'); window.scrollTo(0, 0); }} className="hover:text-brand-teal transition-colors">Privacy Policy</button></li>
                <li><button onClick={() => { setActiveTab('terms'); window.scrollTo(0, 0); }} className="hover:text-brand-teal transition-colors">Cookie Policy</button></li>
              </ul>
            </div>

            {/* Newsletter */}
            <div>
              <h4 className="text-xs font-black uppercase tracking-[0.3em] text-slate-600 mb-6">Newsletter</h4>
              <p className="text-slate-500 font-bold text-xs mb-4">Dapatkan tips loyalitas dan update produk terbaru.</p>
              <form onSubmit={handleNewsletterSubmit} className="flex gap-2 p-2 bg-slate-800 rounded-2xl border border-slate-700">
                <input
                  type="email"
                  value={newsletter}
                  onChange={(e) => setNewsletter(e.target.value)}
                  placeholder="Email"
                  required
                  className="bg-transparent border-none outline-none px-4 flex-grow text-sm font-bold placeholder:text-slate-600 text-white"
                />
                <button
                  type="submit"
                  className="p-3 bg-brand-teal text-slate-900 rounded-xl hover:opacity-90 transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
              {newsletterSuccess && (
                <p className="text-brand-teal text-xs font-bold mt-2">✓ Subscribed!</p>
              )}
            </div>
          </div>

          {/* Social Media */}
          <div className="border-t border-white/5 pt-8 flex flex-col md:flex-row justify-between items-center gap-6">
            <p className="text-slate-600 text-[10px] font-black uppercase tracking-[0.3em]">
              © 2026 GiftuPoint by PT. Nexaops Solusi Digital. All rights reserved.
            </p>
            <div className="flex gap-4">
              <a href="https://instagram.com/giftupoint" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-pink-400 hover:bg-slate-700 transition-all">
                <Instagram className="w-5 h-5" />
              </a>
              <a href="https://linkedin.com/company/giftupoint" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-blue-400 hover:bg-slate-700 transition-all">
                <Linkedin className="w-5 h-5" />
              </a>
              <a href="https://twitter.com/giftupoint" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-sky-400 hover:bg-slate-700 transition-all">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="https://youtube.com/@giftupoint" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-slate-700 transition-all">
                <Youtube className="w-5 h-5" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default AboutPage;
