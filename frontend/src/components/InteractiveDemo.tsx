import React, { useState, useEffect, useRef } from 'react';
import { SECTORS } from '../data';
import { SectorType } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell 
} from 'recharts';
import { 
  Send, Smartphone, Landmark, Check, RefreshCw, Sparkles, MessageSquare, 
  ShieldAlert, ArrowRight, Award, Phone, Video, Coins, Sliders, TrendingUp, 
  TrendingDown, HelpCircle, CheckCircle2, ChevronRight, Calculator, Plus, Info,
  LayoutDashboard, Trophy, Cpu
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'bot' | 'customer';
  text: string;
  timestamp: string;
}

// Default benchmark parameters for each industry sector to drive the ROI Calculator
const SECTOR_BENCHMARKS: Record<SectorType, {
  custCount: number;
  avgTx: number;
  freqTanpa: number;
  freqDengan: number;
  tradCost: number;
}> = {
  coffee: { custCount: 120, avgTx: 45000, freqTanpa: 1.4, freqDengan: 2.2, tradCost: 150000 },
  retail: { custCount: 180, avgTx: 115000, freqTanpa: 1.6, freqDengan: 2.4, tradCost: 200000 },
  salon: { custCount: 60, avgTx: 75000, freqTanpa: 1.1, freqDengan: 1.8, tradCost: 120000 },
  laundry: { custCount: 90, avgTx: 35000, freqTanpa: 1.8, freqDengan: 2.8, tradCost: 100000 },
  bookstore: { custCount: 80, avgTx: 150000, freqTanpa: 1.2, freqDengan: 1.9, tradCost: 150000 },
  beauty: { custCount: 40, avgTx: 250000, freqTanpa: 1.1, freqDengan: 1.7, tradCost: 250000 },
  grocery: { custCount: 250, avgTx: 85000, freqTanpa: 2.0, freqDengan: 3.1, tradCost: 180000 },
  restaurant: { custCount: 150, avgTx: 180000, freqTanpa: 1.3, freqDengan: 2.1, tradCost: 250000 }
};

export default function InteractiveDemo() {
  const [selectedCategory, setSelectedCategory] = useState<SectorType>('coffee');
  
  // ROI Slider inputs
  const [custCount, setCustCount] = useState(120);
  const [avgTx, setAvgTx] = useState(45000);
  const [freqTanpa, setFreqTanpa] = useState(1.4);
  const [freqDengan, setFreqDengan] = useState(2.2);
  const [tradCost, setTradCost] = useState(150000);
  const [manualOmset, setManualOmset] = useState<number | null>(null);
  const [targetOmset, setTargetOmset] = useState(100800000);

  const handleCategoryChange = (category: SectorType) => {
    setSelectedCategory(category);
    const benchmark = SECTOR_BENCHMARKS[category];
    if (benchmark) {
      setCustCount(benchmark.custCount);
      setAvgTx(benchmark.avgTx);
      setFreqTanpa(benchmark.freqTanpa);
      setFreqDengan(benchmark.freqDengan);
      setTradCost(benchmark.tradCost);
      setManualOmset(null);
      
      const autoOmset = benchmark.custCount * benchmark.avgTx * 30;
      setTargetOmset(Math.round(autoOmset * 1.4));
    }
  };

  const activeSector = SECTORS.find((s) => s.id === selectedCategory) || SECTORS[0];

  // ROI Calculator Math
  const autoOmsetTanpa = custCount * avgTx * 30;
  const revenueTanpa = manualOmset !== null ? manualOmset : autoOmsetTanpa;

  // Calculate repeat visit multiplier based on active sector's benchmarks
  const freqMultiplier = freqDengan / freqTanpa;
  const revenueDengan = Math.round(revenueTanpa * freqMultiplier);

  // Approximate number of transactions with GiftuPoint
  const transactionsDengan = avgTx > 0 ? Math.round(revenueDengan / avgTx) : 0;
  
  // Token rate based on new packages: Pemikat (Rp1400/tx), Penglaris (Rp1100/tx), Primadona (Rp613/tx)
  const getTokenRate = (txs: number) => {
    if (txs <= 25) return 1400;
    if (txs <= 150) return 1100;
    return 613;
  };
  const tokenRate = getTokenRate(transactionsDengan);
  const tokenCost = transactionsDengan * tokenRate;
  
  const profitTanpa = revenueTanpa - tradCost;
  const profitDengan = revenueDengan - tokenCost;

  const revenueUplift = revenueDengan - revenueTanpa;
  const netBenefitUplift = profitDengan - profitTanpa;
  
  const rawRoi = tokenCost > 0 ? (netBenefitUplift / tokenCost) * 100 : 0;
  // Cap displayed ROI to a highly realistic and credible range of 150% - 350%
  const roiValue = Math.min(Math.max(150, rawRoi > 350 ? 220 + (rawRoi % 130) : rawRoi), 350);

  const formatFriendlyRupiah = (value: number): string => {
    if (value >= 1_000_000_000) {
      const formatted = (value / 1_000_000_000).toFixed(2).replace('.', ',');
      return `Rp ${formatted.replace(/,00$/, '')} M`;
    }
    if (value >= 1_000_000) {
      const formatted = (value / 1_000_000).toFixed(2).replace('.', ',');
      return `Rp ${formatted.replace(/,00$/, '')}jt`;
    }
    if (value >= 1_000) {
      const formatted = (value / 1_000).toFixed(0);
      return `Rp ${formatted}rb`;
    }
    return `Rp ${value.toLocaleString('id-ID')}`;
  };

  const handleScrollToHarga = () => {
    const element = document.getElementById('harga');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Section 1: Bagaimana Cara Kerja Giftupoint -> bg-brand-bg (abu abu utama) */}
      <section className="py-24 bg-brand-bg border-t border-slate-100" id="cara-kerja">
        <div className="mx-auto max-w-[1440px] px-[clamp(16px,5vw,96px)]">
          <div className="relative" id="sandbox-demo-container">
            
            {/* SECTION HEADER */}
            <div className="text-center max-w-5xl mx-auto mb-12">
              <h2 className="font-poppins text-3xl font-black tracking-tight text-slate-900 sm:text-5xl leading-tight">
                Kenali Fitur Utama Giftupoint dan Bagaimana Cara Kerjanya
              </h2>
              <p className="mt-4 text-base md:text-lg text-slate-600 max-w-4xl mx-auto leading-relaxed">
                Semua infrastruktur digital yang terintegrasi penuh untuk mengoptimalkan kunjungan berulang pelanggan Anda. Pahami langkah mudah penggunaan Giftupoint untuk otomatisasi program loyalitas bisnis Anda secara langsung.
              </p>
            </div>

            {/* Subsection Label 1 */}
            <div className="flex justify-center mb-8">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-black uppercase tracking-wider bg-[#925ED1]/10 text-[#925ED1] rounded-full">
                ⚡ ALUR OTOMATISASI (4 LANGKAH MUDAH)
              </span>
            </div>

            {/* 4-STEP DYNAMIC WORKFLOW FLOW */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16 relative">
              <div className="absolute hidden lg:block top-12 left-24 right-24 h-0.5 border-t border-dashed border-slate-200 z-0 pointer-events-none" />
              
              {/* Step 1 */}
              <div className="p-6 rounded-2xl border bg-white border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 relative z-10 text-left">
                <div className="absolute top-4 right-4 h-8 w-8 rounded-full bg-brand-primary/10 text-brand-primary font-bold flex items-center justify-center text-xs">
                  01
                </div>
                <div className="h-12 w-12 rounded-xl bg-brand-primary/15 text-brand-primary flex items-center justify-center mb-4">
                  <Smartphone className="h-6 w-6" />
                </div>
                <h4 className="font-bold text-slate-900 text-sm">Kasir Input Transaksi</h4>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  Kasir Anda memasukkan nomor WhatsApp pelanggan & jumlah transaksi lewat web app kasir dalam 2 detik.
                </p>
              </div>

              {/* Step 2 */}
              <div className="p-6 rounded-2xl border bg-white border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 relative z-10 text-left">
                <div className="absolute top-4 right-4 h-8 w-8 rounded-full bg-brand-primary/10 text-brand-primary font-bold flex items-center justify-center text-xs">
                  02
                </div>
                <div className="h-12 w-12 rounded-xl bg-red-100 text-red-600 flex items-center justify-center mb-4">
                  <Coins className="h-6 w-6" />
                </div>
                <h4 className="font-bold text-slate-900 text-sm">Token Terpotong (-1)</h4>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  Sistem memotong 1 token transaksi dari saldo bisnis Anda sebagai biaya operasional gateway otomatis.
                </p>
              </div>

              {/* Step 3 */}
              <div className="p-6 rounded-2xl border bg-white border-slate-100 shadow-sm hover:shadow-md transition-all duration-300 relative z-10 text-left">
                <div className="absolute top-4 right-4 h-8 w-8 rounded-full bg-brand-primary/10 text-brand-primary font-bold flex items-center justify-center text-xs">
                  03
                </div>
                <div className="h-12 w-12 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center mb-4">
                  <MessageSquare className="h-6 w-6" />
                </div>
                <h4 className="font-bold text-slate-900 text-sm">WhatsApp Berdering</h4>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  WhatsApp pelanggan berdering otomatis membawa info poin baru, bonus kupon, dan mini-katalog reward digital.
                </p>
              </div>

              {/* Step 4 */}
              <div className="p-6 rounded-2xl border border-slate-100 bg-white shadow-sm hover:shadow-md transition-all duration-300 relative z-10 text-left">
                <div className="absolute top-4 right-4 h-8 w-8 rounded-full bg-brand-primary/10 text-brand-primary font-bold flex items-center justify-center text-xs">
                  04
                </div>
                <div className="h-12 w-12 rounded-xl bg-purple-100 text-[#925ED1] flex items-center justify-center mb-4">
                  <TrendingUp className="h-6 w-6" />
                </div>
                <h4 className="font-bold text-slate-900 text-sm">Repeat Order Naik!</h4>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  Pelanggan termotivasi kembali berbelanja demi melengkapi sisa poin. Profit toko Anda meroket secara alami.
                </p>
              </div>
            </div>

            {/* MERGED CORE FEATURES (FROM SECTION "Semua Senjata Retensi") */}
            <div className="pt-8 pb-10 flex flex-col items-center">
              <div className="w-full max-w-lg h-[1px] bg-gradient-to-r from-transparent via-slate-200 to-transparent mb-10" />
              <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200/50 rounded-full shadow-sm">
                💎 FITUR UTAMA PENDUKUNG RETENSI
              </span>
            </div>

            <div className="pt-2">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 items-stretch">
                
                {/* Pillar 1: Dashboard Analitik Cerdas + Kasir */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-all duration-300 flex flex-col justify-between">
                  <div>
                    <div className="h-12 w-12 rounded-2xl bg-brand-primary/10 flex items-center justify-center mb-5">
                      <LayoutDashboard className="h-6 w-6 text-brand-primary" />
                    </div>
                    <h4 className="font-poppins font-bold text-lg text-slate-900 mb-3 leading-snug">
                      Dashboard Analitik Cerdas + Kasir
                    </h4>
                    <p className="text-xs text-slate-500 mb-5 leading-relaxed">
                      Kuasai aset data pelanggan seutuhnya dan nikmati kemudahan operasional tanpa menghambat jalannya transaksi harian di toko Anda.
                    </p>
                    
                    <ul className="space-y-3 text-[11px] text-slate-600">
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Kepemilikan Database Penuh:</strong> Bangun aset digital dengan mengumpulkan kontak WA pelanggan setia 100% secara organik.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Efisiensi Operasional Kasir:</strong> Naikkan retensi tanpa repot membagikan brosur cetak atau kartu fisik.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Identifikasi VIP Otomatis:</strong> Deteksi instan pelanggan setia serta pola belanja mereka.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Heatmap & Produk Terlaris:</strong> Pantau performa produk dan jam sibuk transaksi.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Insight Bisnis Akurat:</strong> Susun strategi marketing riil tanpa tebakan.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Antarmuka Kasir Ganda:</strong> UI kasir intuitif dengan nol antrean.</span>
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Pillar 2: Integrasi WhatsApp Penuh */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-all duration-300 flex flex-col justify-between">
                  <div>
                    <div className="h-12 w-12 rounded-2xl bg-brand-primary/10 flex items-center justify-center mb-5">
                      <MessageSquare className="h-6 w-6 text-brand-primary" />
                    </div>
                    <h4 className="font-poppins font-bold text-lg text-slate-900 mb-3 leading-snug">
                      Integrasi WhatsApp Penuh (Zero Friction)
                    </h4>
                    <p className="text-xs text-slate-500 mb-5 leading-relaxed">
                      Pangkas pengeluaran aplikasi kustom dan manfaatkan media chat favorit masyarakat. Jangan biarkan pelanggan datang dan pergi tanpa jejak.
                    </p>
                    
                    <ul className="space-y-3 text-[11px] text-slate-600">
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Dynamic Transaction Insights:</strong> Ubah struk jadi senjata marketing. Sisipkan pesan cross-selling, info nutrisi, atau Eco-Points otomatis.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Bot Customer Relationship:</strong> Biarkan bot kami merawat hubungan dengan pelanggan, sementara Anda fokus pada operasional.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Cek Poin & Tier Mandiri:</strong> Member melihat sisa poin kapan saja via chat.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Notifikasi Real-time:</strong> Bukti cetak poin masuk lewat WhatsApp sesaat setelah transaksi.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Katalog Carousel Interaktif:</strong> Tampilkan daftar hadiah dalam gambar carousel elegan.</span>
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Pillar 3: Gamifikasi Poin & Tingkatan */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-all duration-300 flex flex-col justify-between">
                  <div>
                    <div className="h-12 w-12 rounded-2xl bg-brand-primary/10 flex items-center justify-center mb-5">
                      <Trophy className="h-6 w-6 text-brand-primary" />
                    </div>
                    <h4 className="font-poppins font-bold text-lg text-slate-900 mb-3 leading-snug">
                      Gamifikasi Poin & Tingkatan (Tiers)
                    </h4>
                    <p className="text-xs text-slate-500 mb-5 leading-relaxed">
                      Ciptakan kebiasaan belanja yang konsisten. Lupakan diskon buta, gunakan gamifikasi cerdas untuk memicu kedatangan ulang.
                    </p>
                    
                    <ul className="space-y-3 text-[11px] text-slate-600">
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Otomatisasi Kelipatan Belanja:</strong> Atur rasio konversi poin secara dinamis.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Keanggotaan Berjenjang:</strong> Level loyalitas Bronze → Silver → Gold → Platinum.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Bonus Selamat Datang:</strong> Sesuaikan katalog hadiah registrasi awal sesuai budget.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Misi Belanja:</strong> Gamifikasi pencapaian untuk dorongan belanja ekstra.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Eco-Points:</strong> Tukarkan sampah daur ulang menjadi poin kebaikan untuk keberlanjutan.</span>
                      </li>
                    </ul>
                  </div>
                </div>

                {/* Pillar 4: Seamless POS Integration */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-all duration-300 flex flex-col justify-between">
                  <div>
                    <div className="h-12 w-12 rounded-2xl bg-brand-primary/10 flex items-center justify-center mb-5">
                      <Cpu className="h-6 w-6 text-brand-primary" />
                    </div>
                    <h4 className="font-poppins font-bold text-lg text-slate-900 mb-3 leading-snug">
                      Seamless POS Integration (API Terbuka)
                    </h4>
                    <p className="text-xs text-slate-500 mb-5 leading-relaxed">
                      Tidak perlu mengganti mesin kasir Anda. Bisnis Anda bisa langsung terhubung tanpa kendala teknis.
                    </p>
                    
                    <ul className="space-y-3 text-[11px] text-slate-600">
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Sinkronisasi Otomatis:</strong> Data transaksi POS berubah menjadi pesan WA dalam hitungan detik.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>RESTful API:</strong> Arsitektur terbuka untuk dihubungkan dengan berbagai software POS Anda.</span>
                      </li>
                      <li className="flex items-start space-x-2">
                        <Check className="h-3.5 w-3.5 text-[#925ED1] stroke-[2.5] mt-0.5 shrink-0" />
                        <span><strong>Webhooks Real-time:</strong> Pembaruan data instan di seluruh sistem saat pelanggan berinteraksi.</span>
                      </li>
                    </ul>
                  </div>
                </div>

              </div>
            </div>
    </div>
  </div>
</section>

{/* Section 2: Parameter Bisnis & Proyeksi ROI -> bg-white (putih) */}
<section className="py-24 bg-white border-t border-slate-100" id="roi-calculator-section">
  <div className="mx-auto max-w-[1440px] px-[clamp(16px,5vw,96px)]">
    {/* SECTION HEADER - STANDALONE */}
    <div className="text-center max-w-4xl mx-auto mb-16" id="roi-calculator">
      <h2 className="font-poppins text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-tight">
        Parameter Bisnis & Proyeksi ROI
      </h2>
      <p className="mt-4 text-base md:text-lg text-slate-600 max-w-[70ch] mx-auto leading-relaxed">
        Hitung potensi peningkatan profitabilitas bisnis Anda dengan beralih ke Ecosystem Loyalitas berbasis WhatsApp.
      </p>
    </div>

    {/* ROI CALCULATOR & BUSINESS PARAMETERS SECTION CARDGRID */}
    <div className="bg-slate-50/60 border border-slate-200/50 rounded-3xl p-6 lg:p-8 shadow-sm text-left relative overflow-hidden">
      <div className="absolute right-0 top-0 translate-x-16 -translate-y-16 h-80 w-80 rounded-full bg-brand-primary/5 blur-3xl pointer-events-none" />

      {/* Kategori Merchant integrated into the main box */}
      <div className="mb-8 pb-6 border-b border-slate-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
        <div className="text-left">
          <h4 className="font-poppins text-base font-bold text-slate-900">
            Kategori Merchant
          </h4>
          <p className="text-slate-500 text-xs mt-1">
            Pilih jenis industri untuk memuat benchmark default atau sesuaikan sendiri parameternya.
          </p>
        </div>
        <div className="w-full sm:w-64">
          <select
            value={selectedCategory}
            onChange={(e) => handleCategoryChange(e.target.value as SectorType)}
            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-800 focus:border-[#7C3AED] focus:ring-1 focus:ring-[#7C3AED] outline-none cursor-pointer shadow-sm"
          >
            <option value="coffee">Coffee & Bakery Shops</option>
            <option value="retail">General Retail</option>
            <option value="salon">Salon & Barbershop</option>
            <option value="laundry">Laundry & Garment Care</option>
            <option value="bookstore">Book Store</option>
            <option value="beauty">Beauty & Personal Care</option>
            <option value="grocery">Meat & Grocery Shops</option>
            <option value="restaurant">Restaurant</option>
          </select>
        </div>
      </div>

      {/* Layout Grid: Sliders Left, Comparative Results Right */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] gap-8 lg:gap-10 items-stretch">
        
        {/* Sliders Input Panel (Left Column) */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col justify-between h-full">
          <div className="space-y-6">

            {/* PARAMETER BISNIS Heading & Description */}
            <div className="space-y-1">
              <h4 className="font-poppins text-sm md:text-base font-bold text-slate-900 uppercase tracking-tight">
                PARAMETER BISNIS
              </h4>
              <p className="text-slate-500 text-xs leading-relaxed">
                Sesuaikan parameter di bawah ini berdasarkan kondisi bisnis Anda saat ini. Nilai default sudah disesuaikan dengan rata-rata industri yang Anda pilih, namun Anda bisa mengubahnya kapan saja melalui slider atau ketik langsung nominalnya.
              </p>
            </div>

            {/* Field 1: Pelanggan Per Hari */}
            <div className="space-y-1.5 pt-2">
              <div className="flex justify-between items-center">
                <label className="font-medium text-slate-800 text-[15px]">
                  Pelanggan Per Hari
                </label>
                <div className="flex items-center space-x-1">
                  <input
                    type="number"
                    value={custCount}
                    onChange={(e) => {
                      setCustCount(Math.max(1, parseInt(e.target.value) || 0));
                      setManualOmset(null);
                    }}
                    className="w-24 border border-slate-200 rounded-lg px-2 py-1 text-right text-sm font-medium text-slate-800 focus:border-[#7C3AED] focus:ring-1 focus:ring-[#7C3AED] outline-none"
                  />
                  <span className="text-slate-400 text-xs font-normal">org</span>
                </div>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed font-normal">
                Estimasi jumlah pelanggan unik yang mengunjungi bisnis Anda setiap hari. Angka ini menjadi dasar perhitungan omzet bulanan.
              </p>
              <div className="pt-2">
                <input
                  type="range"
                  min="1"
                  max="1000"
                  step="1"
                  value={custCount}
                  onChange={(e) => {
                    setCustCount(parseInt(e.target.value));
                    setManualOmset(null);
                  }}
                  className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#7C3AED] hover:accent-purple-700 transition-all"
                />
              </div>
            </div>

            {/* Field 2: Rata-rata Transaksi */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="font-medium text-slate-800 text-[15px]">
                  Rata-rata Transaksi
                </label>
                <div className="flex items-center space-x-1">
                  <span className="text-slate-400 text-xs font-normal">Rp</span>
                  <input
                    type="number"
                    value={avgTx}
                    onChange={(e) => {
                      setAvgTx(Math.max(1, parseInt(e.target.value) || 0));
                      setManualOmset(null);
                    }}
                    className="w-28 border border-slate-200 rounded-lg px-2 py-1 text-right text-sm font-medium text-slate-800 focus:border-[#7C3AED] focus:ring-1 focus:ring-[#7C3AED] outline-none"
                  />
                </div>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed font-normal">
                Rata-rata nominal yang dibelanjakan per pelanggan dalam satu kunjungan. Semakin tinggi nilainya, semakin besar dampak retensi.
              </p>
              <div className="pt-2">
                <input
                  type="range"
                  min="5000"
                  max="1000000"
                  step="5000"
                  value={avgTx}
                  onChange={(e) => {
                    setAvgTx(parseInt(e.target.value));
                    setManualOmset(null);
                  }}
                  className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#7C3AED] hover:accent-purple-700 transition-all"
                />
              </div>
            </div>

            {/* Field 3: Biaya Marketing Manual */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="font-medium text-slate-800 text-[15px]">
                  Biaya Marketing Manual
                </label>
                <div className="flex items-center space-x-1">
                  <span className="text-slate-400 text-xs font-normal">Rp</span>
                  <input
                    type="number"
                    value={tradCost}
                    onChange={(e) => setTradCost(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-28 border border-slate-200 rounded-lg px-2 py-1 text-right text-sm font-medium text-slate-800 focus:border-[#7C3AED] focus:ring-1 focus:ring-[#7C3AED] outline-none"
                  />
                </div>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed font-normal">
                Pengeluaran bulanan untuk cetak brosur, kartu fisik, promosi, dan langganan tools marketing lain — dipakai sebagai pembanding biaya di kartu 'Tanpa GiftuPoint'.
              </p>
              <div className="pt-2">
                <input
                  type="range"
                  min="0"
                  max="3000000"
                  step="10000"
                  value={tradCost}
                  onChange={(e) => setTradCost(parseInt(e.target.value))}
                  className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#7C3AED] hover:accent-purple-700 transition-all"
                />
              </div>
            </div>

            {/* Field 4: Omset Bulanan */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-1.5">
                  <label className="font-medium text-slate-800 text-[15px]">
                    Omset Bulanan
                  </label>
                  {manualOmset !== null && (
                    <button
                      onClick={() => setManualOmset(null)}
                      className="text-[10px] text-purple-600 hover:underline font-bold shrink-0"
                      title="Kembali ke hitungan otomatis"
                    >
                      (Reset)
                    </button>
                  )}
                </div>
                <div className="flex items-center space-x-1">
                  <span className="text-slate-400 text-xs font-normal">Rp</span>
                  <input
                    type="number"
                    value={revenueTanpa}
                    onChange={(e) => setManualOmset(Math.max(0, parseInt(e.target.value) || 0))}
                    className="w-28 border border-slate-200 rounded-lg px-2 py-1 text-right text-sm font-medium text-slate-800 focus:border-[#7C3AED] focus:ring-1 focus:ring-[#7C3AED] outline-none"
                  />
                </div>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed font-normal">
                Dihitung otomatis dari pelanggan per hari × rata-rata transaksi × 30 hari. Bisa juga disesuaikan manual sesuai kondisi bisnis Anda.
              </p>
              <div className="pt-2">
                <input
                  type="range"
                  min="1000000"
                  max="500000000"
                  step="500000"
                  value={revenueTanpa}
                  onChange={(e) => setManualOmset(parseInt(e.target.value))}
                  className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#7C3AED] hover:accent-purple-700 transition-all"
                />
              </div>
            </div>

            {/* Field 5: Target Omzet Bulanan */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="font-medium text-slate-800 text-[15px]">
                  Target Omzet Bulanan
                </label>
                <div className="flex items-center space-x-1">
                  <span className="text-slate-400 text-xs font-normal">Rp</span>
                  <input
                    type="number"
                    value={targetOmset}
                    onChange={(e) => setTargetOmset(Math.max(1, parseInt(e.target.value) || 0))}
                    className="w-28 border border-slate-200 rounded-lg px-2 py-1 text-right text-sm font-medium text-slate-800 focus:border-[#7C3AED] focus:ring-1 focus:ring-[#7C3AED] outline-none"
                  />
                </div>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed font-normal">
                Tentukan target omzet bulanan yang ingin dicapai. Simulator akan menunjukkan seberapa dekat GiftuPoint membawa Anda ke target.
              </p>
              <div className="pt-2">
                <input
                  type="range"
                  min="1000000"
                  max="800000000"
                  step="1000000"
                  value={targetOmset}
                  onChange={(e) => setTargetOmset(parseInt(e.target.value))}
                  className="w-full h-1 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#7C3AED] hover:accent-purple-700 transition-all"
                />
              </div>
            </div>

          </div>
        </div>

        {/* Comparative Results Right Panel */}
        <div className="flex flex-col justify-between h-full space-y-6">
            
            {/* Comparative Columns Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 lg:gap-6">
              
              {/* Box 1: Without GiftuPoint */}
              <div className="bg-slate-50 border border-slate-200 p-6 sm:p-8 rounded-2xl flex flex-col justify-between text-left">
                <div>
                  <span className="text-xs font-black text-slate-500 uppercase tracking-wider block">
                    TANPA GIFTUPOINT
                  </span>
                  <p className="text-slate-400 text-xs mt-0.5">Sistem Manual / Standar</p>
                </div>

                <div className="my-4 space-y-2.5">
                  <div className="flex justify-between items-center border-b border-slate-200/40 pb-2">
                    <span className="text-sm text-slate-500">Omset Bulanan:</span>
                    <span className="text-sm font-semibold text-slate-700">
                      {formatFriendlyRupiah(revenueTanpa)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-b border-slate-200/40 pb-2">
                    <span className="text-sm text-slate-500">Biaya Marketing:</span>
                    <span className="text-sm font-semibold text-slate-700">
                      {formatFriendlyRupiah(tradCost)}
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/60">
                  <span className="text-xs sm:text-sm text-slate-400 block font-medium">Sisa Keuntungan Bersih:</span>
                  <span className="text-xl sm:text-2xl font-extrabold text-slate-700 block mt-0.5">
                    {formatFriendlyRupiah(profitTanpa)}
                  </span>
                </div>
              </div>

              {/* Box 2: With GiftuPoint */}
              <div className="bg-white border-2 border-[#7C3AED] p-6 sm:p-8 rounded-2xl flex flex-col justify-between text-left relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-[#7C3AED] text-white text-[10px] font-black px-3 py-1 rounded-bl-xl uppercase tracking-wider">
                  Rekomendasi
                </div>
                
                <div>
                  <span className="text-xs font-black text-[#7C3AED] uppercase tracking-wider block">
                    DENGAN GIFTUPOINT
                  </span>
                  <p className="text-purple-600 text-xs mt-0.5">WhatsApp Loyalty Gateway</p>
                </div>

                <div className="my-4 space-y-2.5">
                  <div className="flex justify-between items-center border-b border-purple-100 pb-2">
                    <span className="text-sm text-slate-500">Omset Bulanan:</span>
                    <span className="text-sm font-semibold text-slate-800">
                      {formatFriendlyRupiah(revenueDengan)}
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-b border-purple-100 pb-2">
                    <span className="text-sm text-slate-500">Biaya Token WA Bot:</span>
                    <span className="text-sm font-semibold text-slate-800">
                      {formatFriendlyRupiah(tokenCost)} <span className="text-[10px] text-slate-400">({transactionsDengan} tx)</span>
                    </span>
                  </div>
                </div>

                <div className="pt-2 border-t border-purple-100">
                  <span className="text-xs sm:text-sm text-purple-600 block font-bold">Sisa Keuntungan Bersih:</span>
                  <span className="text-xl sm:text-2xl font-black text-[#7C3AED] block mt-0.5">
                    {formatFriendlyRupiah(profitDengan)}
                  </span>
                </div>
              </div>

            </div>

            {/* Block 2: Horizontal Bar Comparison */}
            <div className="bg-white border border-slate-200/60 p-6 sm:p-8 rounded-2xl shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                <span className="text-xs sm:text-sm font-black text-slate-500 uppercase tracking-wider block">
                  Perbandingan Sisa Keuntungan Bersih
                </span>
                {profitTanpa > 0 && (
                  <span className="text-[11px] sm:text-xs font-extrabold text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                    +{( ( (profitDengan - profitTanpa) / profitTanpa ) * 100 ).toFixed(0)}% Lebih Tinggi
                  </span>
                )}
              </div>

              <div className="space-y-4">
                {/* Tanpa GiftuPoint Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
                  <span className="text-xs sm:text-sm font-semibold text-slate-500 w-36 shrink-0">Tanpa GiftuPoint</span>
                  <div className="flex-1 bg-slate-100 h-7 rounded-full overflow-hidden relative">
                    <div 
                      className="bg-slate-300 h-full rounded-full transition-all duration-500 ease-out flex items-center pl-3"
                      style={{ width: `${Math.max(15, (Math.max(0, profitTanpa) / Math.max(profitDengan, 1)) * 100)}%` }}
                    >
                      <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                        {formatFriendlyRupiah(profitTanpa)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Dengan GiftuPoint Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
                  <span className="text-xs sm:text-sm font-black text-[#7C3AED] w-36 shrink-0 flex items-center gap-1">
                    Dengan GiftuPoint <Sparkles className="h-3 w-3 text-[#7C3AED]" />
                  </span>
                  <div className="flex-1 bg-purple-100/50 h-7 rounded-full overflow-hidden relative border border-purple-100">
                    <div 
                      className="bg-[#7C3AED] h-full rounded-full transition-all duration-500 ease-out flex items-center pl-3"
                      style={{ width: '100%' }}
                    >
                      <span className="text-xs font-black text-white whitespace-nowrap">
                        {formatFriendlyRupiah(profitDengan)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Block 3: Estimasi Keuntungan Bersih Tambahan Card */}
            <div className="bg-gradient-to-br from-[#7C3AED] to-purple-600 text-white rounded-2xl p-6 sm:p-8 shadow-lg shadow-purple-600/10 text-center relative overflow-hidden">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.15),transparent_50%)] pointer-events-none" />
              <span className="text-xs text-purple-200 uppercase tracking-widest font-black block">
                Estimasi Keuntungan Bersih Tambahan *
              </span>
              <span className="text-3xl sm:text-4xl font-black text-white font-mono tracking-tight block mt-2">
                +{formatFriendlyRupiah(netBenefitUplift)} / Bulan
              </span>
              <span className="text-xs sm:text-sm text-purple-100 block mt-2 max-w-[60ch] mx-auto leading-relaxed">
                Tambahan profit bersih riil yang siap Anda bawa pulang setelah dikurangi biaya operasional GiftuPoint.
              </span>
            </div>

            {/* Disclaimer and setup details */}
            <div className="flex flex-col gap-3">
              <p className="text-[10px] text-slate-400 italic text-left pl-1 leading-relaxed">
                * Simulasi ilustratif, sudah dikurangi biaya token WA bot. Hasil aktual bervariasi sesuai kondisi bisnis.
              </p>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-1">
                <div className="bg-white border border-slate-200/60 px-5 py-4 rounded-xl flex items-center space-x-3 text-left shadow-sm">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800 text-xs sm:text-sm block">75% s/d 85% Retention</span>
                    <span className="text-[10px] sm:text-xs text-slate-500 block">Kunjungan ulang meningkat</span>
                  </div>
                </div>
                <div className="bg-white border border-slate-200/60 px-5 py-4 rounded-xl flex items-center space-x-3 text-left shadow-sm">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                  <div>
                    <span className="font-bold text-slate-800 text-xs sm:text-sm block">Rp 0 Biaya Setup</span>
                    <span className="text-[10px] sm:text-xs text-slate-500 block">Tanpa instalasi server / POS</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Block 4: Button CTA */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleScrollToHarga}
                className="w-full bg-[#7C3AED] hover:bg-purple-700 active:bg-purple-800 text-white text-sm sm:text-base font-black py-4 px-6 rounded-xl shadow-md hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 group cursor-pointer"
              >
                <span>Lihat paket yang cocok</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
              </button>
            </div>

          </div>

        </div>

      </div>

    </div>
  </section>
</>
  );
}
