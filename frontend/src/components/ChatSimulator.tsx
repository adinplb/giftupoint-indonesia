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
  ArrowRight,
  X,
  List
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
    image: "https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/coffee-shop.png?ref_type=heads"
  },
  {
    id: 2,
    title: "General Retail",
    description: "Belanja lebih hemat! Gunakan poin untuk potongan harga eksklusif di toko fashion, elektronik, dan lainnya.",
    image: "https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/general-retail.png?ref_type=heads"
  },
  {
    id: 3,
    title: "Salon & Barbershop",
    description: "Manfaatkan poin Anda untuk diskon potong rambut, perawatan wajah, atau layanan salon lainnya!",
    image: "https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/barbershop.png?ref_type=heads"
  },
  {
    id: 4,
    title: "Laundry & Garment Care",
    description: "Tukarkan poin Anda untuk layanan laundry kiloan, cuci sepatu, atau perawatan pakaian premium!",
    image: "https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/laundrycare.png?ref_type=heads"
  },
  {
    id: 5,
    title: "Book Store",
    description: "Dapatkan akses ke koleksi buku terbaru dengan menukarkan poin loyalitas Anda!",
    image: "https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/bookstore.png?ref_type=heads"
  },
  {
    id: 6,
    title: "Beauty & Personal Care",
    description: "Manjakan diri Anda dengan perawatan kecantikan, skincare, atau terapi kesehatan pilihan kami!",
    image: "https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/beautycare.png?ref_type=heads"
  },
  {
    id: 7,
    title: "Meat & Grocery Shops",
    description: "Belanja kebutuhan harian lebih hemat dengan menukarkan poin Anda di sini!",
    image: "https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/groceries.png?ref_type=heads"
  },
  {
    id: 8,
    title: "Restaurant",
    description: "Nikmati hidangan lezat dan kumpulkan poin untuk makan gratis berikutnya!",
    image: "https://gitlab.com/giftu/artwork/-/raw/main/twilio/v2/restaurant.png?ref_type=heads"
  }
];

interface MerchantEntry {
  name: string;
  points: number;
}

const MERCHANT_LISTS: { [key: string]: MerchantEntry[] } = {
  "Coffee & Bakery Shops": [
    { name: "Wakijan Coffee", points: 275 },
    { name: "D'Langgu Coffee", points: 375 },
    { name: "SETTE Coffeeshop", points: 500 }
  ],
  "General Retail": [
    { name: "Toko Busana Mulia", points: 210 },
    { name: "Sentra Elektronik", points: 640 },
    { name: "Retail Mart", points: 155 }
  ],
  "Salon & Barbershop": [
    { name: "Barbershop Gentlemans", points: 320 },
    { name: "Salon Cantika", points: 450 },
    { name: "Barbershop Modern", points: 180 }
  ],
  "Laundry & Garment Care": [
    { name: "Premium Laundry & Dry Clean", points: 260 },
    { name: "Cuci Sepatu Bersih", points: 140 },
    { name: "Garment Care Express", points: 390 }
  ],
  "Book Store": [
    { name: "Toko Buku Aksara", points: 300 },
    { name: "Graha Pustaka", points: 175 },
    { name: "Pustaka Rakyat", points: 225 }
  ],
  "Beauty & Personal Care": [
    { name: "Skincare Glow", points: 410 },
    { name: "Terapi Sehat Sentosa", points: 290 },
    { name: "Klinik Kecantikan Ayu", points: 560 }
  ],
  "Meat & Grocery Shops": [
    { name: "Toko Daging Segar", points: 195 },
    { name: "Warung Sembako Kita", points: 340 },
    { name: "Supermarket Utama", points: 720 }
  ],
  "Restaurant": [
    { name: "Rumah Makan Nusantara", points: 245 },
    { name: "Gembul Grande Eatery", points: 505 },
    { name: "Sate Khas Senayan", points: 330 }
  ]
};

interface RewardEntry {
  name: string;
  pointsRequired: number;
}

const REWARD_LISTS: { [key: string]: RewardEntry[] } = {
  "Coffee & Bakery Shops": [
    { name: "Kopi Susu Gratis", pointsRequired: 500 },
    { name: "Diskon 20% Semua Menu", pointsRequired: 750 },
    { name: "Paket Kopi & Pastry", pointsRequired: 1000 }
  ],
  "General Retail": [
    { name: "Voucher Belanja Rp25.000", pointsRequired: 600 },
    { name: "Diskon 15% Produk Pilihan", pointsRequired: 800 },
    { name: "Voucher Belanja Rp50.000", pointsRequired: 1200 }
  ],
  "Salon & Barbershop": [
    { name: "Potong Rambut Gratis", pointsRequired: 700 },
    { name: "Diskon 25% Creambath", pointsRequired: 900 },
    { name: "Paket Perawatan Lengkap", pointsRequired: 1500 }
  ],
  "Laundry & Garment Care": [
    { name: "Cuci 3 Kg Gratis", pointsRequired: 550 },
    { name: "Diskon 20% Dry Clean", pointsRequired: 850 },
    { name: "Cuci Sepatu Gratis 2x", pointsRequired: 950 }
  ],
  "Book Store": [
    { name: "Voucher Buku Rp20.000", pointsRequired: 500 },
    { name: "Diskon 15% Novel Terbaru", pointsRequired: 700 },
    { name: "Alat Tulis Gratis", pointsRequired: 900 }
  ],
  "Beauty & Personal Care": [
    { name: "Serum Wajah Gratis", pointsRequired: 800 },
    { name: "Diskon 20% Treatment", pointsRequired: 1000 },
    { name: "Konsultasi + Facial Gratis", pointsRequired: 1400 }
  ],
  "Meat & Grocery Shops": [
    { name: "Voucher Belanja Rp30.000", pointsRequired: 600 },
    { name: "Diskon 10% Belanja Bulanan", pointsRequired: 850 },
    { name: "Paket Sembako Gratis", pointsRequired: 1300 }
  ],
  "Restaurant": [
    { name: "Es Teh Manis Gratis", pointsRequired: 400 },
    { name: "Diskon 20% Paket Keluarga", pointsRequired: 900 },
    { name: "Menu Spesial Gratis", pointsRequired: 1200 }
  ]
};

type BottomSheetMode = 'store' | 'reward';

interface BottomSheetProps {
  open: boolean;
  mode: BottomSheetMode;
  category: CarouselCard | null;
  compact?: boolean;
  onClose: () => void;
  onSelectMerchant: (merchant: MerchantEntry) => void;
  onSelectReward: (reward: RewardEntry) => void;
  onKategoriLainnya: () => void;
}

function BottomSheet({ open, mode, category, compact = false, onClose, onSelectMerchant, onSelectReward, onKategoriLainnya }: BottomSheetProps) {
  const merchants = category ? MERCHANT_LISTS[category.title] || [] : [];
  const rewards = category ? REWARD_LISTS[category.title] || [] : [];
  const isStoreMode = mode === 'store';

  return (
    <AnimatePresence>
      {open && category && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/40 z-30"
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320 }}
            className="absolute bottom-0 left-0 right-0 z-40 bg-white rounded-t-2xl shadow-2xl max-h-[80%] flex flex-col"
          >
            <div className={`flex items-center justify-between border-b border-slate-100 shrink-0 ${compact ? 'px-3 py-2.5' : 'px-5 py-4'}`}>
              <div className={compact ? 'w-6' : 'w-8'} />
              <h3 className={`font-bold text-slate-900 text-center ${compact ? 'text-[12px]' : 'text-sm'}`}>
                {isStoreMode ? 'Pilih Toko' : 'Pilih Reward'}
              </h3>
              <button
                type="button"
                onClick={onClose}
                className={`rounded-full hover:bg-slate-100 transition-colors flex items-center justify-center text-slate-500 shrink-0 ${compact ? 'h-6 w-6' : 'h-8 w-8'}`}
                aria-label="Tutup"
              >
                <X className={compact ? 'h-3.5 w-3.5' : 'h-4.5 w-4.5'} />
              </button>
            </div>

            <div className={`bg-slate-50 text-slate-500 font-bold uppercase tracking-wide shrink-0 ${compact ? 'px-3 py-1.5 text-[8px]' : 'px-5 py-2 text-[10px]'}`}>
              {category.title}
            </div>

            <div className="overflow-y-auto flex-1 divide-y divide-slate-100">
              {isStoreMode ? (
                <>
                  {merchants.map((merchant) => (
                    <button
                      key={merchant.name}
                      type="button"
                      onClick={() => onSelectMerchant(merchant)}
                      className={`w-full text-left flex items-center justify-between hover:bg-slate-50 transition-colors ${compact ? 'px-3 py-2.5' : 'px-5 py-3.5'}`}
                    >
                      <span className={`font-bold text-slate-900 ${compact ? 'text-[11px]' : 'text-sm'}`}>{merchant.name}</span>
                      <span className={`font-semibold text-brand-primary ${compact ? 'text-[10px]' : 'text-xs'}`}>{merchant.points} Poin</span>
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={onKategoriLainnya}
                    className={`w-full text-left flex flex-col hover:bg-slate-50 transition-colors ${compact ? 'px-3 py-2.5' : 'px-5 py-3.5'}`}
                  >
                    <span className={`font-bold text-slate-900 ${compact ? 'text-[11px]' : 'text-sm'}`}>Kategori Lainnya</span>
                    <span className={`text-slate-400 mt-0.5 ${compact ? 'text-[9px]' : 'text-[11px]'}`}>Kembali pilih kategori merchant</span>
                  </button>
                </>
              ) : (
                <>
                  {rewards.map((reward) => (
                    <button
                      key={reward.name}
                      type="button"
                      onClick={() => onSelectReward(reward)}
                      className={`w-full text-left flex items-center justify-between hover:bg-slate-50 transition-colors ${compact ? 'px-3 py-2.5' : 'px-5 py-3.5'}`}
                    >
                      <span className={`font-bold text-slate-900 ${compact ? 'text-[11px]' : 'text-sm'}`}>{reward.name}</span>
                      <span className={`font-semibold text-brand-primary ${compact ? 'text-[10px]' : 'text-xs'}`}>{reward.pointsRequired} Poin</span>
                    </button>
                  ))}
                </>
              )}
            </div>

            <div className={`border-t border-slate-100 shrink-0 flex flex-col items-center ${compact ? 'py-2' : 'py-3'}`}>
              <p className={`text-slate-400 ${compact ? 'text-[8px] mb-1.5' : 'text-[10px] mb-2'}`}>
                {isStoreMode ? 'Tap merchant untuk melihat rincian' : 'Tap reward untuk menukarkan poin'}
              </p>
              <div className={`bg-slate-300 rounded-full ${compact ? 'h-0.5 w-9' : 'h-1 w-12'}`} />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

type MessageCta =
  | { type: 'pilih-toko'; category: CarouselCard }
  | { type: 'reward-atau-kategori'; category: CarouselCard }
  | { type: 'kategori-lainnya' };

interface ChatMessage {
  sender: 'bot' | 'user';
  text: string;
  time: string;
  category?: CarouselCard;
  cta?: MessageCta;
  titleLine?: string;
}

interface ChatBubbleProps {
  msg: ChatMessage;
  compact?: boolean;
  onPilihToko: (category: CarouselCard) => void;
  onLihatReward: (category: CarouselCard) => void;
  onKategoriLainnya: () => void;
  showContinueHint?: boolean;
}

function ChatBubble({ msg, compact = false, onPilihToko, onLihatReward, onKategoriLainnya, showContinueHint = false }: ChatBubbleProps) {
  const isUser = msg.sender === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} ${compact ? 'max-w-[90%]' : 'max-w-lg'} ${isUser ? 'ml-auto' : ''}`}
    >
      <div className={`rounded-2xl shadow-sm relative text-left overflow-hidden ${compact ? 'p-0' : 'p-0'} ${isUser ? 'bg-[#d9fdd3] rounded-tr-none' : 'bg-white rounded-tl-none border border-slate-200/50'}`}>
        {msg.category && (
          <div className={`w-full bg-slate-100 ${compact ? 'h-24' : 'h-36'}`}>
            <img
              src={msg.category.image}
              alt={msg.category.title}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
        )}
        <div className={compact ? 'p-2.5' : 'p-3.5'}>
          {msg.titleLine && (
            <p className={`font-bold text-slate-900 font-sans mb-1.5 ${compact ? 'text-[10px]' : 'text-xs'}`}>
              {msg.titleLine}
            </p>
          )}
          <p className={`text-slate-800 leading-relaxed whitespace-pre-line font-sans ${compact ? 'text-[10px]' : 'text-xs'}`}>
            {msg.text}
          </p>

          {msg.cta?.type === 'pilih-toko' && (
            <div className={showContinueHint ? 'relative pt-6' : 'relative'}>
              {showContinueHint && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center animate-bounce pointer-events-none">
                  <span className="whitespace-nowrap bg-amber-400 text-slate-900 text-[8px] font-bold px-2 py-1 rounded-full shadow-md">
                    Klik Untuk Melanjutkan
                  </span>
                  <span className="w-0 h-0 border-x-4 border-x-transparent border-t-4 border-t-amber-400 -mt-px" />
                </div>
              )}
              <button
                type="button"
                onClick={() => onPilihToko(msg.cta!.type === 'pilih-toko' ? msg.cta.category : msg.category!)}
                className={`w-full text-center font-bold transition-colors cursor-pointer text-[#5c2d91] hover:text-[#492275] flex items-center justify-center gap-1.5 border-t border-slate-100 ${compact ? 'text-[10px] py-2 mt-2.5' : 'text-[12px] py-2.5 mt-3.5'} ${showContinueHint ? 'ring-2 ring-amber-400 rounded-lg' : ''}`}
              >
                <List className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} />
                <span>Pilih Toko</span>
              </button>
            </div>
          )}

          {msg.cta?.type === 'reward-atau-kategori' && (
            <div className={`flex gap-1.5 ${compact ? 'mt-2' : 'mt-3'}`}>
              <button
                type="button"
                onClick={() => onLihatReward(msg.cta!.type === 'reward-atau-kategori' ? msg.cta.category : msg.category!)}
                className={`flex-1 text-center font-bold rounded-xl transition-all cursor-pointer bg-[#5c2d91] text-white hover:bg-[#492275] shadow-sm ${compact ? 'text-[9px] py-1.5' : 'text-[11px] py-2'}`}
              >
                Lihat Reward
              </button>
              <button
                type="button"
                onClick={onKategoriLainnya}
                className={`flex-1 text-center font-bold rounded-xl transition-all cursor-pointer bg-white text-[#5c2d91] border border-[#5c2d91]/30 hover:bg-[#5c2d91]/5 ${compact ? 'text-[9px] py-1.5' : 'text-[11px] py-2'}`}
              >
                Kategori Lainnya
              </button>
            </div>
          )}

          {msg.cta?.type === 'kategori-lainnya' && (
            <button
              type="button"
              onClick={onKategoriLainnya}
              className={`w-full text-center font-bold rounded-xl transition-all cursor-pointer bg-white text-[#5c2d91] border border-[#5c2d91]/30 hover:bg-[#5c2d91]/5 ${compact ? 'text-[9px] py-1.5 mt-2' : 'text-[11px] py-2 mt-3'}`}
            >
              Kategori Lainnya
            </button>
          )}

          <div className="flex items-center justify-end space-x-1 mt-1 text-slate-400">
            <span className={compact ? 'text-[8px] font-mono' : 'text-[9px] font-mono'}>{msg.time}</span>
            {isUser && <CheckCheck className={compact ? 'h-3 w-3 text-blue-500' : 'h-3.5 w-3.5 text-blue-500'} />}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

interface ChatSimulatorProps {
  compact?: boolean;
}

export default function ChatSimulator({ compact = false }: ChatSimulatorProps) {
  const [selectedMerchant, setSelectedMerchant] = useState('wakijan');
  const [adinText, setAdinText] = useState('');
  const [customMessages, setCustomMessages] = useState<ChatMessage[]>([]);
  const [currentTime, setCurrentTime] = useState('11:42');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetMode, setSheetMode] = useState<BottomSheetMode>('store');
  const [sheetCategory, setSheetCategory] = useState<CarouselCard | null>(null);
  const carouselRef = useRef<HTMLDivElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const prevMessageCountRef = useRef(0);
  const hasAutoPlayedRef = useRef(false);
  const autoPlayTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const [showContinueHint, setShowContinueHint] = useState(false);
  const [autoPlayedMessageIndex, setAutoPlayedMessageIndex] = useState<number | null>(null);
  const [autoClickCardId, setAutoClickCardId] = useState<number | null>(null);
  const [isBotTyping, setIsBotTyping] = useState(false);

  useEffect(() => {
    if (customMessages.length > prevMessageCountRef.current) {
      chatScrollRef.current?.scrollTo({ top: chatScrollRef.current.scrollHeight, behavior: 'smooth' });
    }
    prevMessageCountRef.current = customMessages.length;
  }, [customMessages]);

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

  // Auto-play a short demo once on mount, so first-time visitors notice the hero chat
  // widget is interactive instead of seeing a static mockup with no obvious cue to click:
  // swipe the carousel card-by-card (1 -> 2 -> 3 -> Laundry) so the motion reads as a real
  // swipe rather than an instant jump, "click" Lihat Merchant on the Laundry card (with a
  // brief press-flash so the click itself is visible), then hint at the resulting
  // "Pilih Toko" button so the visitor takes over from there themselves.
  const awaitingHintRef = useRef(false);
  useEffect(() => {
    if (hasAutoPlayedRef.current) return;
    hasAutoPlayedRef.current = true;

    const timers = autoPlayTimersRef.current;
    const scrollToCard = (cardId: number) => {
      const card = carouselRef.current?.querySelector<HTMLElement>(`[data-card-id="${cardId}"]`);
      if (card && carouselRef.current) {
        carouselRef.current.scrollTo({ left: card.offsetLeft - 12, behavior: 'smooth' });
      }
    };

    timers.push(setTimeout(() => {
      scrollToCard(1);
      timers.push(setTimeout(() => {
        scrollToCard(2);
        timers.push(setTimeout(() => {
          scrollToCard(3);
          timers.push(setTimeout(() => {
            scrollToCard(4); // Laundry & Garment Care
            timers.push(setTimeout(() => {
              setAutoClickCardId(4);
              timers.push(setTimeout(() => {
                setAutoClickCardId(null);
                awaitingHintRef.current = true;
                handleLihatMerchant(CAROUSEL_CARDS[3]); // Laundry & Garment Care
              }, 250));
            }, 900));
          }, 900));
        }, 900));
      }, 900));
    }, 1500));

    return () => {
      timers.forEach(clearTimeout);
      timers.length = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Once the auto-played bot message (with its "Pilih Toko" CTA) actually lands in
  // customMessages, resolve its index and show the "Klik Untuk Melanjutkan" hint next to it.
  useEffect(() => {
    if (!awaitingHintRef.current) return;
    const lastIndex = customMessages.length - 1;
    const lastMsg = customMessages[lastIndex];
    if (lastMsg?.cta?.type === 'pilih-toko') {
      awaitingHintRef.current = false;
      setAutoPlayedMessageIndex(lastIndex);
      setShowContinueHint(true);
    }
  }, [customMessages]);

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

    setIsBotTyping(true);
    setTimeout(() => {
      let botResponse = "Adin! Halo Silakan geser katalog di atas dan klik tombol Lihat Merchant untuk melihat daftar outlet yang berpartisipasi di dekat Anda.";
      const lower = originalText.toLowerCase();

      if (lower.includes('coffee') || lower.includes('kopi')) {
        botResponse = "Daftar merchant Coffee Shops dalam ekosistem:\n1. Wakijan Coffee (Pusat Kota)\n2. D'Langgu Coffee (Selatan)\n3. SETTE Coffeeshop (Utara)\n\nSemua outlet ini terhubung ke ekosistem poin terpadu kami!";
      } else if (lower.includes('poin') || lower.includes('point')) {
        botResponse = "Poin Anda tercatat terpisah untuk masing-masing merchant. Poin di Wakijan Coffee adalah +7 Poin.";
      }

      setIsBotTyping(false);
      setCustomMessages(prev => [...prev, {
        sender: 'bot',
        text: botResponse,
        time: currentTime
      }]);
    }, 1200);
  };

  const handleLihatMerchant = (card: CarouselCard) => {
    const userMsg: ChatMessage = {
      sender: 'user',
      text: 'Lihat Merchant',
      time: currentTime
    };

    setCustomMessages(prev => [...prev, userMsg]);
    setActiveCategory(card.title);

    setTimeout(() => {
      const botMsg: ChatMessage = {
        sender: 'bot',
        titleLine: `${card.title.toUpperCase()} CATEGORY:`,
        text: `Halo, Adin!\nAnda bisa melihat berbagai ${card.title} yang telah menggunakan platform GiftuPoint dan Anda bagian di dalamnya!\n\n✅ Pantau point di semua Merchant\n✅ Cek Tier Level Anda\n✅ Tukar poin dengan reward menarik\n✅ Redeem tiap poin sesuai Merchant dituju`,
        time: currentTime,
        category: card,
        cta: { type: 'pilih-toko', category: card }
      };
      setCustomMessages(prev => [...prev, botMsg]);
    }, 800);
  };

  const handleOpenStoreSheet = (category: CarouselCard) => {
    setShowContinueHint(false);
    setSheetMode('store');
    setSheetCategory(category);
    setSheetOpen(true);
  };

  const handleSelectMerchant = (merchant: MerchantEntry) => {
    const category = sheetCategory;
    setSheetOpen(false);

    setTimeout(() => {
      const botMsg: ChatMessage = {
        sender: 'bot',
        text: `Anda memilih ${merchant.name}.\n\nPoin Anda saat ini di merchant ini: ${merchant.points} Poin.\n\nTunjukkan nomor WhatsApp Anda ke kasir setiap transaksi untuk terus mengumpulkan poin dan menukarkan reward menarik!`,
        time: currentTime,
        cta: category ? { type: 'reward-atau-kategori', category } : undefined
      };
      setCustomMessages(prev => [...prev, botMsg]);
    }, 400);
  };

  const handleOpenRewardSheet = (category: CarouselCard) => {
    setSheetMode('reward');
    setSheetCategory(category);
    setSheetOpen(true);
  };

  const handleSelectReward = (reward: RewardEntry) => {
    setSheetOpen(false);

    setTimeout(() => {
      const botMsg: ChatMessage = {
        sender: 'bot',
        text: `Mohon maaf, poin Anda belum mencukupi untuk menukar "${reward.name}" (dibutuhkan ${reward.pointsRequired} Poin).\n\nTerus kumpulkan poin dengan bertransaksi di merchant favorit Anda, atau jelajahi kategori lain untuk melihat reward menarik lainnya!`,
        time: currentTime,
        cta: { type: 'kategori-lainnya' }
      };
      setCustomMessages(prev => [...prev, botMsg]);
    }, 400);
  };

  const handleKategoriLainnya = () => {
    setSheetOpen(false);
    setActiveCategory(null);

    setTimeout(() => {
      chatScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }, 250);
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

            <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-3 space-y-4 text-left" style={{ backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")', backgroundBlendMode: 'overlay' }}>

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
                      data-card-id={card.id}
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
                            onClick={() => handleLihatMerchant(card)}
                            className={`w-full text-center text-[8.5px] font-bold py-1.5 rounded-lg transition-all cursor-pointer bg-[#5c2d91] text-white hover:bg-[#492275] shadow-sm flex items-center justify-center space-x-0.5 ${autoClickCardId === card.id ? 'scale-90 ring-2 ring-amber-300' : 'scale-100'}`}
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
                  <ChatBubble
                    key={index}
                    msg={msg}
                    compact
                    onPilihToko={handleOpenStoreSheet}
                    onLihatReward={handleOpenRewardSheet}
                    onKategoriLainnya={handleKategoriLainnya}
                    showContinueHint={showContinueHint && index === autoPlayedMessageIndex}
                  />
                ))}
                {isBotTyping && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="flex justify-start"
                  >
                    <div className="bg-white rounded-2xl rounded-tl-none border border-slate-200/50 shadow-sm px-3 py-2.5 flex items-center space-x-1">
                      <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <span className="h-1.5 w-1.5 bg-slate-400 rounded-full animate-bounce" />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

            </div>

            <form onSubmit={handleSendCustomMessage} className="bg-[#f0f2f5] p-2 flex items-center space-x-2 border-t border-slate-200/60 shrink-0">
              <input
                type="text"
                value={adinText}
                onChange={(e) => setAdinText(e.target.value)}
                placeholder="Tulis balasan..."
                className="flex-1 bg-white border border-slate-200 rounded-full px-3 py-1.5 text-[9px] text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-primary"
              />
              <button
                type="submit"
                className="h-7 w-7 rounded-full bg-[#5c2d91] text-white flex items-center justify-center shadow hover:bg-[#492275] active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Send className="h-3 w-3" />
              </button>
            </form>

            <BottomSheet
              open={sheetOpen}
              mode={sheetMode}
              category={sheetCategory}
              compact
              onClose={() => setSheetOpen(false)}
              onSelectMerchant={handleSelectMerchant}
              onSelectReward={handleSelectReward}
              onKategoriLainnya={handleKategoriLainnya}
            />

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

            <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6" style={{ backgroundImage: 'url("https://user-images.githubusercontent.com/15075759/28719144-86dc0f70-73b1-11e7-911d-60d70fcded21.png")', backgroundBlendMode: 'overlay' }}>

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
                            onClick={() => handleLihatMerchant(card)}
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
                  <ChatBubble
                    key={index}
                    msg={msg}
                    onPilihToko={handleOpenStoreSheet}
                    onLihatReward={handleOpenRewardSheet}
                    onKategoriLainnya={handleKategoriLainnya}
                  />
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
                placeholder="Tulis balasan ke chatbot..."
                className="flex-1 bg-white border border-slate-200 rounded-2xl px-4 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-brand-primary"
              />
              <button
                type="submit"
                className="h-9 w-9 rounded-full bg-[#5c2d91] text-white flex items-center justify-center shadow-md hover:bg-[#492275] active:scale-95 transition-all cursor-pointer shrink-0"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>

            <BottomSheet
              open={sheetOpen}
              mode={sheetMode}
              category={sheetCategory}
              onClose={() => setSheetOpen(false)}
              onSelectMerchant={handleSelectMerchant}
              onSelectReward={handleSelectReward}
              onKategoriLainnya={handleKategoriLainnya}
            />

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
