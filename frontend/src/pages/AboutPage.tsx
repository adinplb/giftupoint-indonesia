import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { MessageCircle, Mail, Phone, MapPin, Calendar, Send, Instagram, Linkedin, Youtube, Twitter, CheckCircle } from 'lucide-react';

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
  const initialTab = (searchParams.get('tab') as 'about' | 'terms' | 'support') || 'about';
  const [activeTab, setActiveTab] = useState<'about' | 'terms' | 'support'>(initialTab);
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
    const phone = '6281234567890'; // Replace with your actual WhatsApp number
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
    <div className="min-h-screen font-sans text-slate-800 bg-white">
      {/* Header */}
      <header className="bg-white/95 backdrop-blur-md shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center cursor-pointer" onClick={() => navigate('/')}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-emerald-600 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
            </svg>
            <h1 className="text-2xl font-bold text-slate-800 tracking-tight">GiftuPoint</h1>
          </div>
          <nav className="hidden md:flex items-center space-x-8">
            <a href="/#features" className="font-semibold text-slate-600 hover:text-emerald-600 transition-colors">
              Features
            </a>
            <a href="/#pricing" className="font-semibold text-slate-600 hover:text-emerald-600 transition-colors">
              Pricing
            </a>
            <a href="/#roi" className="font-semibold text-slate-600 hover:text-emerald-600 transition-colors">
              ROI Calculator
            </a>
            <span className="font-semibold text-emerald-600">
              About
            </span>
          </nav>
          <div className="flex items-center space-x-3">
            <button onClick={() => navigate('/login')} className="text-emerald-600 font-bold py-2 px-4 hover:text-emerald-700 transition-colors">
              Login
            </button>
            <button onClick={() => navigate('/get-started')} className="bg-emerald-600 text-white font-bold py-2 px-6 rounded-full hover:bg-emerald-700 transition-colors shadow-md">
              Get Started
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Tab Navigation */}
      <div className="md:hidden bg-slate-50 border-b border-slate-200 sticky top-[72px] z-40">
        <div className="flex">
          <button 
            onClick={() => setActiveTab('about')} 
            className={`flex-1 py-3 text-sm font-bold transition-colors ${activeTab === 'about' ? 'text-emerald-600 border-b-2 border-emerald-600 bg-white' : 'text-slate-500'}`}
          >
            About
          </button>
          <button 
            onClick={() => setActiveTab('terms')} 
            className={`flex-1 py-3 text-sm font-bold transition-colors ${activeTab === 'terms' ? 'text-emerald-600 border-b-2 border-emerald-600 bg-white' : 'text-slate-500'}`}
          >
            Terms
          </button>
          <button 
            onClick={() => setActiveTab('support')} 
            className={`flex-1 py-3 text-sm font-bold transition-colors ${activeTab === 'support' ? 'text-emerald-600 border-b-2 border-emerald-600 bg-white' : 'text-slate-500'}`}
          >
            Support
          </button>
        </div>
      </div>

      {/* Desktop Tab Navigation */}
      <div className="hidden md:block bg-slate-50 border-b border-slate-200">
        <div className="container mx-auto px-6">
          <div className="flex gap-8">
            <button 
              onClick={() => setActiveTab('about')} 
              className={`py-4 text-sm font-bold transition-colors border-b-2 ${activeTab === 'about' ? 'text-emerald-600 border-emerald-600' : 'text-slate-500 border-transparent hover:text-emerald-600'}`}
            >
              About Us
            </button>
            <button 
              onClick={() => setActiveTab('terms')} 
              className={`py-4 text-sm font-bold transition-colors border-b-2 ${activeTab === 'terms' ? 'text-emerald-600 border-emerald-600' : 'text-slate-500 border-transparent hover:text-emerald-600'}`}
            >
              Terms & Conditions
            </button>
            <button 
              onClick={() => setActiveTab('support')} 
              className={`py-4 text-sm font-bold transition-colors border-b-2 ${activeTab === 'support' ? 'text-emerald-600 border-emerald-600' : 'text-slate-500 border-transparent hover:text-emerald-600'}`}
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
          <div className="max-w-4xl mx-auto">
            <h2 className="text-4xl md:text-5xl font-black text-slate-800 mb-8">About Us</h2>
            
            {/* Mission */}
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-3xl p-8 md:p-12 mb-8">
              <h3 className="text-2xl font-bold text-emerald-800 mb-4">Mission</h3>
              <p className="text-lg text-slate-700 leading-relaxed">
                GiftuPoint hadir untuk membantu bisnis F&B dan retail di Indonesia membangun hubungan 
                yang lebih kuat dengan pelanggan melalui program loyalitas yang sederhana, efektif, 
                dan berbasis WhatsApp — tanpa memaksa pelanggan mengunduh aplikasi tambahan.
              </p>
            </div>

            {/* Story */}
            <div className="mb-12">
              <h3 className="text-2xl font-bold text-slate-800 mb-4">The Story</h3>
              <p className="text-slate-600 leading-relaxed mb-4">
                Bermula dari banyaknya pemilik usaha kecil dan menengah di Indonesia yang kesulitan 
                mempertahankan pelanggan setia. Mereka mencoba berbagai aplikasi loyalitas, namun pelanggan 
                enggan mengunduh aplikasi baru. Dari situlah ide GiftuPoint lahir.
              </p>
              <p className="text-slate-600 leading-relaxed mb-4">
                Dengan memanfaatkan WhatsApp yang sudah ada di ponsel hampir setiap orang Indonesia, 
                kami menciptakan solusi loyalitas yang frictionless — pelanggan cukup scan QR code, 
                dan langsung mendapat notifikasi poin via WhatsApp.
              </p>
              <p className="text-slate-600 leading-relaxed">
                Kini GiftuPoint siap membantu bisnis Anda meningkatkan repeat customer rate 
                dan membangun database pelanggan yang berharga.
              </p>
            </div>

            {/* Team */}
            <div className="mb-12">
              <h3 className="text-2xl font-bold text-slate-800 mb-6">The Team</h3>
              <div className="grid md:grid-cols-3 gap-6">
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center hover:shadow-lg transition-shadow">
                  <div className="w-24 h-24 bg-emerald-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <span className="text-3xl font-black text-emerald-600">MA</span>
                  </div>
                  <h4 className="font-bold text-slate-800">Muhammad Adin Palimbani</h4>
                  <p className="text-sm text-slate-500">Founder & Chief Executive Officer</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center hover:shadow-lg transition-shadow">
                  <div className="w-24 h-24 bg-rose-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <span className="text-3xl font-black text-rose-600">NE</span>
                  </div>
                  <h4 className="font-bold text-slate-800">Ninin Ernawati</h4>
                  <p className="text-sm text-slate-500">Co-Founder & Chief Operating Officer</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center hover:shadow-lg transition-shadow">
                  <div className="w-24 h-24 bg-pink-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <span className="text-3xl font-black text-pink-600">AD</span>
                  </div>
                  <h4 className="font-bold text-slate-800">Amelia Dinda Savitri</h4>
                  <p className="text-sm text-slate-500">Co-Founder & Chief Marketing Officer</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center hover:shadow-lg transition-shadow">
                  <div className="w-24 h-24 bg-amber-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <span className="text-3xl font-black text-amber-600">MZ</span>
                  </div>
                  <h4 className="font-bold text-slate-800">Muhammad Zanuwar Sesariyanto</h4>
                  <p className="text-sm text-slate-500">Chief Financial Officer</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center hover:shadow-lg transition-shadow">
                  <div className="w-24 h-24 bg-blue-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <span className="text-3xl font-black text-blue-600">AR</span>
                  </div>
                  <h4 className="font-bold text-slate-800">Ananda Dwi Rahmawati</h4>
                  <p className="text-sm text-slate-500">Chief Technology Officer</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center hover:shadow-lg transition-shadow">
                  <div className="w-24 h-24 bg-purple-100 rounded-full mx-auto mb-4 flex items-center justify-center">
                    <span className="text-3xl font-black text-purple-600">NA</span>
                  </div>
                  <h4 className="font-bold text-slate-800">Naufal Akbar Alamsjah</h4>
                  <p className="text-sm text-slate-500">Chief Partnership Officer</p>
                </div>
              </div>
            </div>

            {/* Values */}
            <div>
              <h3 className="text-2xl font-bold text-slate-800 mb-6">Core Values</h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="flex items-start gap-4 p-4 bg-slate-50 rounded-xl">
                  <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800">Simplicity First</h4>
                    <p className="text-sm text-slate-600">Solusi yang mudah digunakan oleh siapa saja</p>
                  </div>
                </div>
                <div className="flex items-start gap-4 p-4 bg-slate-50 rounded-xl">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800">Customer Obsessed</h4>
                    <p className="text-sm text-slate-600">Sukses pelanggan adalah sukses kami</p>
                  </div>
                </div>
                <div className="flex items-start gap-4 p-4 bg-slate-50 rounded-xl">
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800">Data Privacy</h4>
                    <p className="text-sm text-slate-600">Melindungi data pelanggan adalah prioritas</p>
                  </div>
                </div>
                <div className="flex items-start gap-4 p-4 bg-slate-50 rounded-xl">
                  <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <CheckCircle className="w-5 h-5 text-amber-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-800">Continuous Innovation</h4>
                    <p className="text-sm text-slate-600">Selalu berkembang dan berinovasi</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Terms & Conditions Tab */}
        {activeTab === 'terms' && (
          <div className="max-w-4xl mx-auto">
            <h2 className="text-4xl md:text-5xl font-black text-slate-800 mb-8">Terms & Conditions</h2>
            
            <div className="bg-slate-50 rounded-3xl p-8 md:p-12 space-y-8">
              <div>
                <p className="text-sm text-slate-500 mb-4">Terakhir diperbarui: 10 Januari 2026</p>
              </div>

              <section>
                <h3 className="text-xl font-bold text-slate-800 mb-3">1. Ketentuan Umum</h3>
                <p className="text-slate-600 leading-relaxed">
                  Dengan menggunakan layanan GiftuPoint, Anda menyetujui untuk terikat oleh syarat dan 
                  ketentuan ini. GiftuPoint adalah platform program loyalitas berbasis WhatsApp yang 
                  disediakan oleh PT. Nexaops Solusi Digital.
                </p>
              </section>

              <section>
                <h3 className="text-xl font-bold text-slate-800 mb-3">2. Layanan</h3>
                <ul className="list-disc list-inside text-slate-600 space-y-2">
                  <li>GiftuPoint menyediakan sistem manajemen poin loyalitas</li>
                  <li>Notifikasi otomatis via WhatsApp kepada pelanggan</li>
                  <li>Dashboard analitik untuk pemilik bisnis</li>
                  <li>Manajemen reward dan promo</li>
                </ul>
              </section>

              <section>
                <h3 className="text-xl font-bold text-slate-800 mb-3">3. Akun Pengguna</h3>
                <p className="text-slate-600 leading-relaxed mb-3">
                  Anda bertanggung jawab untuk menjaga kerahasiaan kredensial akun Anda. Setiap aktivitas 
                  yang terjadi melalui akun Anda adalah tanggung jawab Anda.
                </p>
                <ul className="list-disc list-inside text-slate-600 space-y-2">
                  <li>Gunakan password yang kuat dan unik</li>
                  <li>Jangan bagikan access code kasir kepada pihak tidak berwenang</li>
                  <li>Segera laporkan jika ada akses tidak sah</li>
                </ul>
              </section>

              <section>
                <h3 className="text-xl font-bold text-slate-800 mb-3">4. Biaya Layanan</h3>
                <p className="text-slate-600 leading-relaxed">
                  GiftuPoint mengenakan biaya berdasarkan persentase dari transaksi yang tercatat 
                  melalui sistem. Detail biaya dapat dilihat pada halaman Pricing. Biaya dapat 
                  berubah dengan pemberitahuan 30 hari sebelumnya.
                </p>
              </section>

              <section>
                <h3 className="text-xl font-bold text-slate-800 mb-3">5. Privasi Data</h3>
                <p className="text-slate-600 leading-relaxed">
                  Kami menghormati privasi data pelanggan Anda. Data yang dikumpulkan hanya digunakan 
                  untuk keperluan program loyalitas dan tidak akan dijual kepada pihak ketiga. 
                  Lihat Kebijakan Privasi kami untuk detail lebih lanjut.
                </p>
              </section>

              <section>
                <h3 className="text-xl font-bold text-slate-800 mb-3">6. Penggunaan yang Dilarang</h3>
                <ul className="list-disc list-inside text-slate-600 space-y-2">
                  <li>Menggunakan layanan untuk aktivitas ilegal</li>
                  <li>Mengirim spam atau konten yang tidak pantas via WhatsApp</li>
                  <li>Mencoba mengakses sistem secara tidak sah</li>
                  <li>Memanipulasi data transaksi atau poin</li>
                </ul>
              </section>

              <section>
                <h3 className="text-xl font-bold text-slate-800 mb-3">7. Pembatasan Tanggung Jawab</h3>
                <p className="text-slate-600 leading-relaxed">
                  GiftuPoint tidak bertanggung jawab atas kerugian tidak langsung, insidental, atau 
                  konsekuensial yang timbul dari penggunaan layanan. Layanan disediakan "sebagaimana adanya" 
                  tanpa jaminan apapun.
                </p>
              </section>

              <section>
                <h3 className="text-xl font-bold text-slate-800 mb-3">8. Perubahan Ketentuan</h3>
                <p className="text-slate-600 leading-relaxed">
                  GiftuPoint berhak mengubah syarat dan ketentuan ini kapan saja. Perubahan akan 
                  diumumkan melalui email dan/atau notifikasi di dashboard. Penggunaan layanan 
                  setelah perubahan berarti Anda menyetujui ketentuan baru.
                </p>
              </section>

              <section>
                <h3 className="text-xl font-bold text-slate-800 mb-3">9. Kontak</h3>
                <p className="text-slate-600 leading-relaxed">
                  Untuk pertanyaan terkait syarat dan ketentuan ini, hubungi kami di:
                </p>
                <p className="text-slate-600 mt-2">
                  <strong>Email:</strong> legal@giftupoint.com<br />
                  <strong>WhatsApp:</strong> +62 812-3456-7890
                </p>
              </section>
            </div>
          </div>
        )}

        {/* Support Tab */}
        {activeTab === 'support' && (
          <div className="max-w-4xl mx-auto">
            <h2 className="text-4xl md:text-5xl font-black text-slate-800 mb-8">Support & Contact</h2>
            
            <div className="grid md:grid-cols-2 gap-8 mb-12">
              {/* Quick Contact Cards */}
              <button
                onClick={openWhatsApp}
                className="bg-gradient-to-br from-green-500 to-green-600 text-white p-8 rounded-3xl hover:from-green-600 hover:to-green-700 transition-all hover:scale-[1.02] text-left group"
              >
                <MessageCircle className="w-12 h-12 mb-4 group-hover:scale-110 transition-transform" />
                <h3 className="text-2xl font-bold mb-2">WhatsApp Support</h3>
                <p className="text-green-100">Hubungi kami langsung via WhatsApp untuk respon cepat</p>
                <p className="text-sm mt-4 text-green-200">+62 812-3456-7890</p>
              </button>

              <button
                onClick={openCalendly}
                className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-8 rounded-3xl hover:from-blue-600 hover:to-blue-700 transition-all hover:scale-[1.02] text-left group"
              >
                <Calendar className="w-12 h-12 mb-4 group-hover:scale-110 transition-transform" />
                <h3 className="text-2xl font-bold mb-2">Schedule a Demo</h3>
                <p className="text-blue-100">Jadwalkan meeting untuk demo produk atau konsultasi</p>
                <p className="text-sm mt-4 text-blue-200">Pilih waktu yang sesuai</p>
              </button>
            </div>

            {/* Contact Form */}
            <div className="bg-slate-50 rounded-3xl p-8 md:p-12">
              <h3 className="text-2xl font-bold text-slate-800 mb-6">Send Us a Message</h3>
              
              {submitSuccess && (
                <div className="bg-emerald-100 border border-emerald-200 text-emerald-800 px-6 py-4 rounded-xl mb-6 flex items-center gap-3">
                  <CheckCircle className="w-5 h-5" />
                  <span className="font-medium">Pesan berhasil dikirim! Tim kami akan segera menghubungi Anda.</span>
                </div>
              )}

              <form onSubmit={handleContactSubmit} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={contactForm.name}
                      onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                      placeholder="Nama lengkap Anda"
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-slate-700 mb-2">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      required
                      value={contactForm.email}
                      onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                      placeholder="email@example.com"
                      className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    Phone / WhatsApp
                  </label>
                  <input
                    type="tel"
                    value={contactForm.phone}
                    onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                    placeholder="08xx-xxxx-xxxx"
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all"
                  />
                </div>

                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    Subject <span className="text-red-500">*</span>
                  </label>
                  <select
                    required
                    value={contactForm.subject}
                    onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all bg-white"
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
                  <label className="block text-sm font-bold text-slate-700 mb-2">
                    Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    placeholder="Tuliskan pesan Anda di sini..."
                    className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all resize-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full md:w-auto px-8 py-4 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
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
              <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center hover:shadow-lg transition-shadow">
                <Mail className="w-8 h-8 text-emerald-600 mx-auto mb-3" />
                <h4 className="font-bold text-slate-800 mb-1">Email</h4>
                <p className="text-slate-600 text-sm">hello@giftupoint.com</p>
                <p className="text-slate-600 text-sm">support@giftupoint.com</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center hover:shadow-lg transition-shadow">
                <Phone className="w-8 h-8 text-emerald-600 mx-auto mb-3" />
                <h4 className="font-bold text-slate-800 mb-1">Phone</h4>
                <p className="text-slate-600 text-sm">+62 812-3456-7890</p>
                <p className="text-slate-600 text-sm">Mon-Fri, 9am-6pm WIB</p>
              </div>
              <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center hover:shadow-lg transition-shadow">
                <MapPin className="w-8 h-8 text-emerald-600 mx-auto mb-3" />
                <h4 className="font-bold text-slate-800 mb-1">Office</h4>
                <p className="text-slate-600 text-sm">Yogyakarta, Indonesia</p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-slate-900 text-white pt-16 pb-8">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            {/* Brand */}
            <div className="md:col-span-1">
              <div className="flex items-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-emerald-400 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                </svg>
                <span className="text-xl font-bold">GiftuPoint</span>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed">
                Program loyalitas berbasis WhatsApp untuk bisnis F&B dan retail di Indonesia.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-bold text-white mb-4">Quick Links</h4>
              <ul className="space-y-2 text-slate-400 text-sm">
                <li><a href="/" className="hover:text-emerald-400 transition-colors">Home</a></li>
                <li><button onClick={() => { setActiveTab('about'); window.scrollTo(0, 0); }} className="hover:text-emerald-400 transition-colors">About Us</button></li>
                <li><a href="/#pricing" className="hover:text-emerald-400 transition-colors">Pricing</a></li>
                <li><button onClick={() => { setActiveTab('support'); window.scrollTo(0, 0); }} className="hover:text-emerald-400 transition-colors">Contact</button></li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h4 className="font-bold text-white mb-4">Legal</h4>
              <ul className="space-y-2 text-slate-400 text-sm">
                <li><button onClick={() => { setActiveTab('terms'); window.scrollTo(0, 0); }} className="hover:text-emerald-400 transition-colors">Terms & Conditions</button></li>
                <li><button onClick={() => { setActiveTab('terms'); window.scrollTo(0, 0); }} className="hover:text-emerald-400 transition-colors">Privacy Policy</button></li>
                <li><button onClick={() => { setActiveTab('terms'); window.scrollTo(0, 0); }} className="hover:text-emerald-400 transition-colors">Cookie Policy</button></li>
              </ul>
            </div>

            {/* Newsletter */}
            <div>
              <h4 className="font-bold text-white mb-4">Newsletter</h4>
              <p className="text-slate-400 text-sm mb-4">Dapatkan tips loyalitas dan update produk terbaru.</p>
              <form onSubmit={handleNewsletterSubmit} className="flex gap-2">
                <input
                  type="email"
                  value={newsletter}
                  onChange={(e) => setNewsletter(e.target.value)}
                  placeholder="Email Anda"
                  required
                  className="flex-1 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:border-emerald-500 outline-none text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
              {newsletterSuccess && (
                <p className="text-emerald-400 text-xs mt-2">✓ Subscribed!</p>
              )}
            </div>
          </div>

          {/* Social Media */}
          <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-slate-500 text-sm">
              &copy; 2026 GiftuPoint by PT. Nexaops Solusi Digital. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              <a href="https://instagram.com/giftupoint" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-pink-400 transition-colors">
                <Instagram className="w-5 h-5" />
              </a>
              <a href="https://linkedin.com/company/giftupoint" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-blue-400 transition-colors">
                <Linkedin className="w-5 h-5" />
              </a>
              <a href="https://twitter.com/giftupoint" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-sky-400 transition-colors">
                <Twitter className="w-5 h-5" />
              </a>
              <a href="https://youtube.com/@giftupoint" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-red-400 transition-colors">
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
