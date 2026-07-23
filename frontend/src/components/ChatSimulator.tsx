import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  MessageSquare,
  MoreVertical,
  Phone,
  Video,
  CheckCheck,
  Send,
  Smile,
  Paperclip,
  Wifi,
  Battery,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Zap,
  ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface CarouselCard {
  id: number;
  title: string;
  description: string;
  image: string;
}

const CAROUSEL_CARDS: CarouselCard[] = [
  {
    id: 1,
    title: "Coffee & Bakery Shops",
    description: "Nikmati kopi hangat dan pastry favorit sambil menukarkan poin untuk diskon atau hidangan spesial!",
    image: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: 2,
    title: "General Retail",
    description: "Belanja lebih hemat! Gunakan poin untuk potongan harga eksklusif di toko fashion, elektronik, dan lainnya.",
    image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: 3,
    title: "Salon & Barbershop",
    description: "Manfaatkan poin Anda untuk diskon potong rambut, perawatan wajah, atau layanan salon lainnya!",
    image: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: 4,
    title: "Laundry & Garment Care",
    description: "Tukarkan poin Anda untuk layanan laundry kiloan, cuci sepatu, atau perawatan pakaian premium!",
    image: "https://images.unsplash.com/photo-1545173168-9f1947eebd01?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: 5,
    title: "Book Store",
    description: "Dapatkan akses ke koleksi buku terbaru dengan menukarkan poin loyalitas Anda!",
    image: "https://images.unsplash.com/photo-1521587760476-6c12a4b040da?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: 6,
    title: "Beauty & Personal Care",
    description: "Manjakan diri Anda dengan perawatan kecantikan, skincare, atau terapi kesehatan pilihan kami!",
    image: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: 7,
    title: "Meat & Grocery Shops",
    description: "Belanja kebutuhan harian lebih hemat dengan menukarkan poin Anda di sini!",
    image: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=400"
  },
  {
    id: 8,
    title: "Restaurant",
    description: "Nikmati hidangan lezat dan kumpulkan poin untuk makan gratis berikutnya!",
    image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=400"
  }
];

const MERCHANT_LISTS: { [key: string]: string[] } = {
  "Coffee Shops": [
    "Wakijan Coffee (Pusat Kota) - Cashback Poin 10%",
    "D'Langgu Coffee (Selatan) - Diskon Member Gold",
    "SETTE Coffeeshop (Utara) - Free Pastry Promo"
  ],
  "General Retail": [
    "Toko Busana Mulia - Potongan Langsung Rp15.000",
    "Sentra Elektronik - Poin Ganda Akhir Pekan",
    "Retail Mart - Bonus Poin Pendaftaran"
  ],
  "Salon & Barbershop": [
    "Barbershop Gentlemans - Free Hair Tonic Treatment",
    "Salon Cantika - Diskon Creambath 15%",
    "Barbershop Modern - Ekstra Poin Jam Sibuk"
  ],
  "Laundry & Garment Care": [
    "Premium Laundry & Dry Clean - Cuci 5 Kg Gratis 1 Kg",
    "Cuci Sepatu Bersih - Diskon Cuci Sneaker 10%",
    "Garment Care Express - Layanan Express Kilat"
  ],
  "Book Store": [
    "Toko Buku Aksara - Potongan Rp10.000 Novel Best Seller",
    "Graha Pustaka - Poin 2x untuk Buku Anak",
    "Pustaka Rakyat - Diskon Alat Tulis 5%"
  ],
  "Beauty & Personal Care": [
    "Skincare Glow - Bonus Serum Alami (Min 100 Poin)",
    "Terapi Sehat Sentosa - Voucher Refleksi 20%",
    "Klinik Kecantikan Ayu - Konsultasi Dokter Gratis"
  ],
  "Meat & Grocery Shops": [
    "Toko Daging Segar - Ekstra 20 Poin Belanja Sayur",
    "Warung Sembako Kita - Hemat Sembako Mingguan",
    "Supermarket Utama - Tebus Murah Minyak Goreng"
  ],
  "Restaurant": [
    "Rumah Makan Nusantara - Free Es Teh Manis Jumbo",
    "Gembul Grande Eatery - Diskon Paket Keluarga 15%",
    "Sate Khas Senayan - Poin Ganda Menu Spesial"
  ]
};

interface ChatSimulatorProps {
  compact?: boolean;
}

export default function ChatSimulator({ compact = false }: ChatSimulatorProps) {
  const [selectedMerchant, setSelectedMerchant] = useState('wakijan');
  const [adinText, setAdinText] = useState('');
  const [customMessages, setCustomMessages] = useState<Array<{ sender: 'bot' | 'user'; text: string; time: string }>>([]);
  const [currentTime, setCurrentTime] = useState('11:42');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const hrs = String(now.getHours()).padStart(2, '0');
      const mins = String(now.getMinutes()).padStart(2, '0');
      setCurrentTime(`${hrs}:${mins}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleSendCustomMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!adinText.trim()) return;

    const newMessage = {
      sender: 'user' as const,
      text: adinText,
      time: currentTime
    };
    setCustomMessages(prev => [...prev, newMessage]);
    const originalText = adinText;
    setAdinText('');

    setTimeout(() => {
      let botResponse = "Adin! Halo Silakan geser katalog di atas dan klik tombol Lihat Merchant untuk melihat daftar outlet yang berpartisipasi di dekat Anda.";
      const lower = originalText.toLowerCase();

      if (lower.includes('coffee') || lower.includes('kopi')) {
        botResponse = "Daftar merchant Coffee Shops dalam ekosistem:\n1. Wakijan Coffee (Pusat Kota)\n2. D'Langgu Coffee (Selatan)\n3. SETTE Coffeeshop (Utara)\n\nSemua outlet ini terhubung ke ekosistem poin terpadu kami!";
      } else if (lower.includes('poin') || lower.includes('point')) {
        botResponse = "Poin Anda tercatat terpisah untuk masing-masing merchant. Poin di Wakijan Coffee adalah +7 Poin.";
      }

      setCustomMessages(prev => [...prev, {
        sender: 'bot',
        text: botResponse,
        time: currentTime
      }]);
    }, 1200);
  };

  const handleLihatMerchant = (category: string) => {
    const userMsg = {
      sender: 'user' as const,
      text: `Lihat merchant untuk kategori: ${category}`,
      time: currentTime
    };

    setCustomMessages(prev => [...prev, userMsg]);
    setActiveCategory(category);

    setTimeout(() => {
      const merchants = MERCHANT_LISTS[category] || [];
      const listText = merchants.map((m, idx) => `${idx + 1}. ${m}`).join('\n');

      const botMsg = {
        sender: 'bot' as const,
        text: `Berikut adalah daftar merchant aktif untuk kategori ${category} di dalam ekosistem kami:\n\n${listText}\n\nKunjungi salah satu merchant di atas untuk mulai mengumpulkan poin dan mengklaim reward menarik langsung via WhatsApp Anda!`,
        time: currentTime
      };
      setCustomMessages(prev => [...prev, botMsg]);
    }, 1000);
  };

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const { scrollLeft, clientWidth } = carouselRef.current;
      const scrollTo = direction === 'left' ? scrollLeft - 220 : scrollLeft + 220;
      carouselRef.current.scrollTo({ left: scrollTo, behavior: 'smooth' });
    }
  };

  if (compact) {
    return (
      <div className="absolute inset-0 w-full h-full flex flex-col bg-[#EAE6DF]">
        <div className="relative w-full h-full flex flex-col overflow-hidden">
          <div className="flex-1 flex flex-col bg-[#E5DDD5] relative h-full">

            <div className="bg-[#1e2a30] text-slate-300 text-[10px] px-3.5 py-1.5 flex items-center justify-between font-mono shrink-0 select-none">
              <div className="flex items-center space-x-1.5">
                <Wifi className="h-3 w-3" />
                <span className="font-semibold tracking-tight text-[9px]">UMKM Ecosystem Loyalty</span>
              </div>
              <div className="flex items-center space-x-2">
                <span className="text-[9px]">{currentTime}</span>
                <Battery className="h-3.5 w-3.5" />
              </div>
            </div>

            <div className="bg-[#f0f2f5] p-2.5 flex items-center justify-between border-b border-slate-200/80 shadow-sm shrink-0">
              <div className="flex items-center space-x-2 min-w-0">
                <div className="h-8 w-8 rounded-full bg-brand-primary text-white font-extrabold flex items-center justify-center text-[10px] shadow">
                  W
                </div>
                <div className="min-w-0 text-left">
                  <div className="flex items-center space-x-1">
                    <h4 className="font-bold text-[11px] text-slate-800 truncate">Giftupoint</h4>
                  </div>
                  <p className="text-[9px] text-slate-500 font-medium">online</p>
                </div>
              </div>
              <div className="flex items-center space-x-2 text-slate-600">
                <Phone className="h-3 w-3 cursor-pointer hover:text-slate-800 transition-colors" />
                <Video className="h-3.5 w-3.5 cursor-pointer hover:text-slate-800 transition-colors" />
                <span className="text-xs">⋮</span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-4 text-left" style={{ backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")', backgroundBlendMode: 'overlay' }}>

              <div className="flex justify-center">
                <span className="bg-white/80 text-slate-500 text-[8px] font-bold px-2 py-0.5 rounded shadow-sm font-mono uppercase tracking-wider">
                  Hari Ini
                </span>
              </div>

              <div className="flex justify-start w-full">
                <div className="max-w-[90%] bg-white rounded-2xl rounded-tl-none p-3 shadow-sm border border-slate-200/50 relative text-left">
                  <p className="text-[10px] text-slate-800 leading-relaxed font-sans">
                    <span className="font-bold text-[#925ED1] block mb-1">Giftupoint Loyalty</span>
                    Halo, Adin!
                    <br /><br />
                    Terima Kasih telah bergabung dengan program loyalitas di Giftu Coffee. Berikut detail transaksi Anda:
                    <br /><br />
                    Jumlah Transaksi: Rp70.000
                    <br />
                    Poin diperoleh: +7
                    <br />
                    Total Poin Sekarang: +7
                    <br /><br />
                    Yuk kumpulkan terus pointmu!
                  </p>
                  <span className="absolute bottom-1 right-2 text-[8px] text-slate-400 font-mono">11:39</span>
                </div>
              </div>

              <div className="flex flex-col justify-start w-full relative">
                <div
                  ref={carouselRef}
                  className="flex space-x-2 overflow-x-auto pb-2 pt-1 max-w-full no-scrollbar"
                  style={{ scrollSnapType: 'x mandatory' }}
                >
                  {CAROUSEL_CARDS.map((card) => (
                    <div
                      key={card.id}
                      className="bg-white rounded-2xl shadow-sm border border-slate-100 shrink-0 w-48 overflow-hidden flex flex-col justify-between"
                      style={{ scrollSnapAlign: 'start' }}
                    >
                      <div className="relative h-16 w-full bg-slate-100">
                        <img
                          src={card.image}
                          alt={card.title}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute top-1 left-1 bg-[#5c2d91] text-white text-[8px] font-bold px-1.5 py-0.5 rounded-full shadow" />
                      </div>
                      <div className="p-2.5 flex-1 flex flex-col justify-between text-left">
                        <div>
                          <h4 className="font-bold text-[10px] text-slate-800 line-clamp-1">{card.title}</h4>
                          <p className="text-[8.5px] text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">{card.description}</p>
                        </div>
                        <div className="mt-2.5">
                          <button
                            type="button"
                            onClick={() => handleLihatMerchant(card.title)}
                            className="w-full text-center text-[8.5px] font-bold py-1.5 rounded-lg transition-all cursor-pointer bg-[#5c2d91] text-white hover:bg-[#492275] shadow-sm flex items-center justify-center space-x-0.5"
                          >
                            <span>Lihat Merchant</span>
                            <ChevronRight className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <AnimatePresence>
                {customMessages.map((msg, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} max-w-[90%] ${msg.sender === 'user' ? 'ml-auto' : ''}`}
                  >
                    <div className={`rounded-2xl p-2.5 shadow-sm relative text-left ${msg.sender === 'user' ? 'bg-[#d9fdd3] rounded-tr-none' : 'bg-white rounded-tl-none border border-slate-200/50'}`}>
                      <p className="text-[10px] text-slate-800 leading-relaxed whitespace-pre-line font-sans">
                        {msg.text}
                      </p>
                      <div className="flex items-center justify-end space-x-1 mt-1 text-slate-400">
                        <span className="text-[8px] font-mono">{msg.time}</span>
                        {msg.sender === 'user' && <CheckCheck className="h-3 w-3 text-blue-500" />}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

            </div>

            <form onSubmit={handleSendCustomMessage} className="bg-[#f0f2f5] p-2 flex items-center space-x-2 border-t border-slate-200/60 shrink-0">
              <input
                type="text"
                value={adinText}
                onChange={(e) => setAdinText(e.target.value)}
                placeholder="Tulis balasan Adin..."
                className="flex-1 bg-white border border-slate-200 rounded-full px-3 py-1.5 text-[9px] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-primary"
              />
              <button
                type="submit"
                className="h-7 w-7 rounded-full bg-[#5c2d91] text-white flex items-center justify-center shadow hover:bg-[#492275] active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Send className="h-3 w-3" />
              </button>
            </form>

          </div>
        </div>
      </div>
    );
  }

  return (
    <section className="py-20 bg-brand-bg relative border-t border-slate-100 overflow-hidden" id="customer-simulator">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

        <div className="relative mx-auto max-w-5xl bg-[#EAE6DF] rounded-3xl overflow-hidden shadow-2xl border border-slate-200/80 grid grid-cols-1 lg:grid-cols-12 min-h-[680px]">

          <div className="hidden lg:flex lg:col-span-4 bg-white border-r border-slate-200 flex-col">

            <div className="bg-[#f0f2f5] p-4 flex items-center justify-between border-b border-slate-200">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 rounded-full bg-[#5c2d91] text-white font-extrabold flex items-center justify-center shadow">
                  A
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-800 leading-tight">Adin (Pelanggan)</h4>
                  <p className="text-[10px] text-emerald-600 font-semibold">Aktif - Gold Member</p>
                </div>
              </div>
              <div className="flex items-center space-x-3 text-slate-500">
                <MessageSquare className="h-5 w-5 cursor-pointer hover:text-slate-800 transition-colors" />
                <MoreVertical className="h-5 w-5 cursor-pointer hover:text-slate-800 transition-colors" />
              </div>
            </div>

            <div className="p-2.5 bg-white border-b border-slate-100 flex items-center">
              <div className="relative w-full flex items-center bg-[#f0f2f5] rounded-xl px-3 py-1.5">
                <Search className="h-4 w-4 text-slate-400 mr-2 shrink-0" />
                <input
                  type="text"
                  placeholder="Cari merchant atau kategori..."
                  className="bg-transparent border-none text-xs text-slate-700 placeholder-slate-400 focus:outline-none w-full"
                  disabled
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">

              <div
                onClick={() => setSelectedMerchant('wakijan')}
                className={`p-4 flex items-start space-x-3 cursor-pointer transition-colors ${selectedMerchant === 'wakijan' ? 'bg-[#f0f2f5]' : 'hover:bg-slate-50'}`}
              >
                <img
                  src="https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&q=80&w=150"
                  alt="Wakijan Coffee"
                  className="h-11 w-11 rounded-full object-cover shrink-0 border border-slate-100"
                  referrerPolicy="no-referrer"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h5 className="font-bold text-xs text-slate-800 truncate">Wakijan Coffee</h5>
                    <span className="text-[10px] text-emerald-600 font-bold">{currentTime}</span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5 font-medium">Poin diperoleh: +7</p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="inline-flex items-center rounded-full bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-800">
                      WhatsApp Bot
                    </span>
                    <span className="h-4.5 w-4.5 rounded-full bg-brand-primary text-[9px] font-black text-white flex items-center justify-center shadow-sm">
                      1
                    </span>
                  </div>
                </div>
              </div>

              <div className="p-4 flex items-start space-x-3 opacity-60">
                <div className="h-11 w-11 rounded-full bg-slate-300 flex items-center justify-center font-bold text-slate-600">
                  GR
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h5 className="font-bold text-xs text-slate-700 truncate">General Retail Outlet</h5>
                    <span className="text-[10px] text-slate-400">Kemarin</span>
                  </div>
                  <p className="text-xs text-slate-400 truncate mt-0.5">Toko Pakaian Terdekat Anda</p>
                </div>
              </div>

            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 text-center">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block mb-1">Aset Digital Bisnis Anda</span>
              <p className="text-xs text-slate-600 leading-tight">Database ekosistem terpusat dengan kepemilikan mutlak.</p>
            </div>
          </div>

          <div className="lg:col-span-8 flex flex-col bg-[#E5DDD5] relative min-h-[600px]">

            <div className="bg-[#1e2a30] text-slate-300 text-[11px] px-4 py-1.5 flex items-center justify-between font-mono shrink-0 select-none">
              <div className="flex items-center space-x-1.5">
                <Wifi className="h-3 w-3" />
                <span className="font-semibold tracking-tight">Ecosystem 4G</span>
              </div>
              <div className="flex items-center space-x-2">
                <span>{currentTime}</span>
                <Battery className="h-3.5 w-3.5" />
              </div>
            </div>

            <div className="bg-[#f0f2f5] p-3.5 flex items-center justify-between border-b border-slate-200/80 shadow-sm shrink-0">
              <div className="flex items-center space-x-3 min-w-0">
                <img
                  src="https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&q=80&w=150"
                  alt="Wakijan Coffee"
                  className="h-10 w-10 rounded-full object-cover shrink-0 border border-slate-200"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0">
                  <div className="flex items-center space-x-1.5">
                    <h4 className="font-bold text-sm text-slate-800 truncate">Giftupoint</h4>
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium">Online - Bot Resmi Wakijan Coffee</p>
                </div>
              </div>
              <div className="flex items-center space-x-4 text-slate-600">
                <Video className="h-5 w-5 cursor-pointer hover:text-slate-800 transition-colors hidden sm:block" />
                <Phone className="h-4 w-4 cursor-pointer hover:text-slate-800 transition-colors hidden sm:block" />
                <MoreVertical className="h-5 w-5 cursor-pointer hover:text-slate-800 transition-colors" />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6" style={{ backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")', backgroundBlendMode: 'overlay' }}>

              <div className="flex justify-center">
                <span className="bg-white/90 text-slate-600 text-[11px] font-bold px-3 py-1 rounded-lg shadow-sm font-mono uppercase tracking-wider">
                  Hari Ini
                </span>
              </div>

              <div className="flex justify-start max-w-lg">
                <div className="bg-white rounded-2xl rounded-tl-none p-4 shadow-md border border-slate-200/50 relative w-full text-left">
                  <p className="text-xs text-slate-800 leading-relaxed font-sans">
                    Halo, Adin!
                    <br /><br />
                    Terima Kasih telah bergabung dengan program loyalitas di Wakijan Coffee. Berikut detail transaksi Anda:
                    <br /><br />
                    Jumlah Transaksi: Rp70.000
                    <br />
                    Poin diperoleh: +7
                    <br />
                    Total Poin Sekarang: +7
                    <br /><br />
                    Yuk kumpulkan terus pointmu!
                  </p>
                  <span className="absolute bottom-1 right-2 text-[9px] text-slate-400 font-mono">11:39 AM</span>
                </div>
              </div>

              <div className="flex flex-col justify-start w-full relative">

                <div className="flex items-center justify-between mb-2 max-w-xs bg-white/70 backdrop-blur px-2.5 py-1 rounded-full text-[10px] text-slate-600 shadow-sm border border-slate-200/50">
                  <span className="font-semibold">Geser Kategori Ekosistem</span>
                  <div className="flex space-x-1">
                    <button onClick={() => scrollCarousel('left')} className="p-0.5 hover:bg-slate-200 rounded transition-colors">
                      <ChevronLeft className="h-3.5 w-3.5 text-slate-700" />
                    </button>
                    <button onClick={() => scrollCarousel('right')} className="p-0.5 hover:bg-slate-200 rounded transition-colors">
                      <ChevronRight className="h-3.5 w-3.5 text-slate-700" />
                    </button>
                  </div>
                </div>

                <div
                  ref={carouselRef}
                  className="flex space-x-3.5 overflow-x-auto pb-4 pt-1 max-w-full no-scrollbar"
                  style={{ scrollSnapType: 'x mandatory' }}
                >
                  {CAROUSEL_CARDS.map((card) => (
                    <div
                      key={card.id}
                      className="bg-white rounded-2xl shadow-md border border-slate-100 shrink-0 w-60 overflow-hidden flex flex-col justify-between"
                      style={{ scrollSnapAlign: 'start' }}
                    >
                      <div className="relative h-24 w-full bg-slate-100">
                        <img
                          src={card.image}
                          alt={card.title}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute top-2 left-2 bg-[#5c2d91] text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow" />
                      </div>
                      <div className="p-3.5 flex-1 flex flex-col justify-between text-left">
                        <div>
                          <h4 className="font-bold text-xs text-slate-800 line-clamp-1">{card.title}</h4>
                          <p className="text-[10px] text-slate-500 mt-1 line-clamp-3 leading-relaxed">{card.description}</p>
                        </div>
                        <div className="mt-3.5">
                          <button
                            onClick={() => handleLihatMerchant(card.title)}
                            className="w-full text-center text-[10px] font-bold py-2 rounded-xl transition-all cursor-pointer bg-[#5c2d91] text-white hover:bg-[#492275] shadow-sm flex items-center justify-center space-x-1"
                          >
                            <span>Lihat Merchant</span>
                            <ChevronRight className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <AnimatePresence>
                {customMessages.map((msg, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} max-w-lg ${msg.sender === 'user' ? 'ml-auto' : ''}`}
                  >
                    <div className={`rounded-2xl p-3 shadow-md relative text-left ${msg.sender === 'user' ? 'bg-[#d9fdd3] rounded-tr-none' : 'bg-white rounded-tl-none border border-slate-200/50'}`}>
                      <p className="text-xs text-slate-800 leading-relaxed whitespace-pre-line">
                        {msg.text}
                      </p>
                      <div className="flex items-center justify-end space-x-1 mt-1 text-slate-400">
                        <span className="text-[9px] font-mono">{msg.time}</span>
                        {msg.sender === 'user' && <CheckCheck className="h-3.5 w-3.5 text-blue-500" />}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>

            </div>

            <form onSubmit={handleSendCustomMessage} className="bg-[#f0f2f5] p-3.5 flex items-center space-x-3 border-t border-slate-200/60 shrink-0">
              <button type="button" className="text-slate-500 hover:text-slate-700 cursor-pointer">
                <Smile className="h-6 w-6" />
              </button>
              <button type="button" className="text-slate-500 hover:text-slate-700 cursor-pointer">
                <Paperclip className="h-5 w-5" />
              </button>
              <input
                type="text"
                value={adinText}
                onChange={(e) => setAdinText(e.target.value)}
                placeholder="Tulis balasan Adin ke chatbot..."
                className="flex-1 bg-white border border-slate-200 rounded-2xl px-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-primary"
              />
              <button
                type="submit"
                className="h-9 w-9 rounded-full bg-[#5c2d91] text-white flex items-center justify-center shadow-md hover:bg-[#492275] active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>

          </div>

        </div>

        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 text-center max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
            <h5 className="font-poppins font-semibold text-slate-800 text-sm">Frictionless Experience</h5>
            <p className="text-xs text-slate-500 mt-1">Pelanggan Anda tidak perlu download aplikasi baru atau mendaftar berbelit-belit. Cukup ketik nomor WA saat checkout.</p>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
            <h5 className="font-poppins font-semibold text-slate-800 text-sm">Organik Database Booster</h5>
            <p className="text-xs text-slate-500 mt-1">Setiap interaksi obrolan adalah aset digital bisnis Anda. Miliki kontak telepon aktif dari setiap pembeli sah toko Anda.</p>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
            <h5 className="font-poppins font-semibold text-slate-800 text-sm">Higher Retention & Profit</h5>
            <p className="text-xs text-slate-500 mt-1">Memicu rasa loyalitas melalui ekosistem kategori terpadu dan menjaga repeat order melalui katalog diskon otomatis.</p>
          </div>
        </div>

      </div>
    </section>
  );
}
