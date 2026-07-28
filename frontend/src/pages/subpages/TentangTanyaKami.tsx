import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, HelpCircle, MessageSquare, Mail, Phone, MapPin, ChevronDown, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import SubpageLayout from './SubpageLayout';

// Declare Calendly on window
declare global {
  interface Window {
    Calendly?: {
      initPopupWidget: (options: { url: string }) => void;
    };
  }
}

const FAQS = [
  {
    q: "Bagaimana cara bot mengirimkan poin ke WhatsApp pelanggan?",
    a: "Toko Anda cukup mencatat transaksi melalui halaman web kasir virtual kami. Sistem kami secara otomatis mengirimkan notifikasi rincian poin dan link katalog rewards langsung ke WhatsApp pelanggan dalam 2 detik."
  },
  {
    q: "Apakah pelanggan harus mendownload aplikasi lagi?",
    a: "Sama sekali tidak! Pelanggan Anda tidak perlu mendownload aplikasi tambahan apa pun. Cukup gunakan aplikasi WhatsApp yang sudah pasti terpasang di telepon genggam mereka untuk mengecek poin, melihat katalog carousel, dan melakukan penukaran rewards secara mandiri."
  },
  {
    q: "Apakah data kontak pelanggan saya aman dan rahasia?",
    a: "100% aman dan terlindungi. Kami menghormati data privasi bisnis Anda sepenuhnya. Database kontak WhatsApp pelanggan Anda sepenuhnya milik Anda, terenkripsi, dan tidak akan pernah dibagikan kepada pihak ketiga manapun."
  },
  {
    q: "Apakah token saya bisa kedaluwarsa?",
    a: "Sisa token Anda tidak akan hangus selama masa aktif paket Anda masih berjalan. Anda juga dapat memilih paket dengan masa aktif fleksibel mulai dari 28 hari hingga 180 hari sesuai siklus perputaran stok bisnis Anda."
  },
  {
    q: "Bagaimana jika kuota token saya habis di tengah bulan?",
    a: "Anda dapat melakukan top-up token instan kapan saja dari dashboard merchant Anda untuk mengembalikan fungsi notifikasi otomatis berjalan lancar tanpa kehilangan data loyalitas pelanggan."
  }
];

export default function TentangTanyaKami() {
  const navigate = useNavigate();
  const onBackToHome = () => { navigate('/'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const toggleFaq = (index: number) => setActiveFaq(activeFaq === index ? null : index);

  const openCalendly = () => {
    if (window.Calendly) {
      window.Calendly.initPopupWidget({ url: 'https://calendly.com/nexaops-app/giftupoint' });
    }
  };

  // Load Calendly widget script/CSS
  useEffect(() => {
    const link = document.createElement('link');
    link.href = 'https://assets.calendly.com/assets/external/widget.css';
    link.rel = 'stylesheet';
    document.head.appendChild(link);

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
            <span className="inline-flex items-center space-x-1.5 rounded-full bg-pink-500/10 px-3.5 py-1 text-xs font-bold text-pink-600">
              <HelpCircle className="h-3.5 w-3.5 text-pink-500" />
              <span>Pusat Informasi & Dukungan Teknis</span>
            </span>
            <h1 className="font-poppins text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-tight">
              Tanya Kami
            </h1>
            <p className="text-base md:text-lg text-slate-600 max-w-[80ch] leading-relaxed">
              Dapatkan bantuan operasional terpadu, saluran komunikasi tim support, serta jawaban atas pertanyaan umum seputar program loyalitas Giftupoint.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-20 items-stretch">

            <div className="lg:col-span-5 space-y-6 flex flex-col justify-between">

              <div className="bg-white border border-slate-200/50 rounded-3xl p-6 sm:p-8 shadow-sm text-left flex-1">
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-black text-emerald-600 uppercase mb-4">
                  Dukungan 24/7
                </span>
                <h3 className="font-poppins font-bold text-lg text-slate-900 mb-2">Live WhatsApp Support</h3>
                <p className="text-xs text-slate-500 leading-relaxed mb-5">
                  Staf support kami selalu siap sedia membantu setup, menjawab pertanyaan teknis, atau menangani kendala pengiriman poin kapan saja.
                </p>
                <a
                  href="https://wa.me/6281255411444"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center space-x-2 text-xs font-bold bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-3 rounded-xl transition-all cursor-pointer shadow-md shadow-emerald-500/10"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Hubungi CS via WhatsApp (+62)</span>
                </a>
              </div>

              <div className="bg-white border border-slate-200/50 rounded-3xl p-6 sm:p-8 shadow-sm text-left flex-1">
                <span className="inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-black text-indigo-600 uppercase mb-4">
                  Kemitraan
                </span>
                <h3 className="font-poppins font-bold text-lg text-slate-900 mb-2">Kontak Bisnis</h3>
                <p className="text-xs text-slate-500 leading-relaxed mb-4">
                  Punya rencana integrasi khusus untuk franchise berskala besar atau ingin berdiskusi perihal kemitraan B2B? Hubungi kami lewat saluran berikut:
                </p>
                <div className="space-y-3.5 text-xs text-slate-600 pt-1">
                  <div className="flex items-center space-x-2.5">
                    <Mail className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>support@giftupoint.com</span>
                  </div>
                  <div className="flex items-center space-x-2.5">
                    <Phone className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>+62 21 5092 8839 (Kantor)</span>
                  </div>
                  <div className="flex items-center space-x-2.5">
                    <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>Kuningan Space Lantai 12, Jakarta Selatan</span>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200/50 rounded-3xl p-6 sm:p-8 shadow-sm text-left flex-1">
                <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-black text-blue-600 uppercase mb-4">
                  Demo Produk
                </span>
                <h3 className="font-poppins font-bold text-lg text-slate-900 mb-2">Jadwalkan Demo</h3>
                <p className="text-xs text-slate-500 leading-relaxed mb-5">
                  Ingin melihat langsung cara kerja Giftupoint? Jadwalkan sesi demo atau konsultasi gratis dengan tim kami di waktu yang sesuai untuk Anda.
                </p>
                <button
                  onClick={openCalendly}
                  className="inline-flex items-center space-x-2 text-xs font-bold bg-blue-500 hover:bg-blue-600 text-white px-4 py-3 rounded-xl transition-all cursor-pointer shadow-md shadow-blue-500/10"
                >
                  <Calendar className="h-4 w-4" />
                  <span>Book Jadwal Demo</span>
                </button>
              </div>

            </div>

            <div className="lg:col-span-7 bg-white border border-slate-200/50 rounded-3xl p-6 sm:p-8 shadow-sm text-left">
              <h3 className="font-poppins font-bold text-xl text-slate-900 mb-6 flex items-center space-x-2">
                <HelpCircle className="h-5 w-5 text-pink-500" />
                <span>Tanya Jawab (FAQ)</span>
              </h3>

              <div className="space-y-4">
                {FAQS.map((faq, idx) => {
                  const isOpen = activeFaq === idx;
                  return (
                    <div
                      key={idx}
                      className="border-b border-slate-100 pb-4 last:border-0 last:pb-0"
                    >
                      <button
                        onClick={() => toggleFaq(idx)}
                        className="w-full flex justify-between items-start text-left font-bold text-slate-800 hover:text-brand-primary py-2 text-sm transition-colors cursor-pointer"
                      >
                        <span className="pr-4">{faq.q}</span>
                        <ChevronDown className={`h-4 w-4 mt-1 transition-transform duration-200 shrink-0 ${isOpen ? 'rotate-180 text-brand-primary' : 'text-slate-400'}`} />
                      </button>

                      <AnimatePresence>
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <p className="text-xs text-slate-500 leading-relaxed pt-2">
                              {faq.a}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

        </div>
      </div>
    </SubpageLayout>
  );
}
