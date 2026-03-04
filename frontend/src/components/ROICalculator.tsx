import React, { useState } from 'react';
import { ChevronDown, Users } from 'lucide-react';

// --- 1. Constants & Data ---
const MERCHANTS = {
  coffee: { name: "Coffee & Bakery", baseRet: 18, retOpt: 45, avgTx: 35000, avgCust: 60 },
  retail: { name: "General Retail", baseRet: 12, retOpt: 35, avgTx: 75000, avgCust: 40 },
  salon: { name: "Salon & Barbershop", baseRet: 25, retOpt: 55, avgTx: 60000, avgCust: 20 },
  laundry: { name: "Laundry & Garment Care", baseRet: 22, retOpt: 50, avgTx: 45000, avgCust: 30 },
  book: { name: "Book Store", baseRet: 10, retOpt: 30, avgTx: 85000, avgCust: 15 },
  beauty: { name: "Beauty & Personal Care", baseRet: 15, retOpt: 40, avgTx: 120000, avgCust: 15 },
  meat: { name: "Meat & Grocery", baseRet: 28, retOpt: 60, avgTx: 150000, avgCust: 50 },
  restaurant: { name: "Restaurant", baseRet: 15, retOpt: 42, avgTx: 50000, avgCust: 70 },
};

// --- 2. Helper Functions ---
const formatIDR = (value: number) => {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

const formatShortCurrency = (value: number) => {
  if (value >= 1000000000) return `Rp ${(value / 1000000000).toFixed(1)}M`;
  if (value >= 1000000) return `Rp ${(value / 1000000).toFixed(1)}Jt`;
  return formatIDR(value);
};

const formatNumberInput = (val: number) => {
  return val.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
};

const parseNumberInput = (val: string) => {
  const clean = val.replace(/\./g, "");
  return clean === "" ? 0 : Number(clean);
};

// --- 3. Main Component ---
const ROICalculator = () => {
  // --- States ---
  const [merchantKey, setMerchantKey] = useState<keyof typeof MERCHANTS>("coffee");
  const [customers, setCustomers] = useState(MERCHANTS.coffee.avgCust);
  const [avgTx, setAvgTx] = useState(MERCHANTS.coffee.avgTx);
  const [targetOmzet, setTargetOmzet] = useState(MERCHANTS.coffee.avgTx * MERCHANTS.coffee.avgCust * 30 * 1.6);

  // --- Handlers ---
  const handleMerchantChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const key = e.target.value as keyof typeof MERCHANTS;
    setMerchantKey(key);
    
    // Auto-update slider values based on industry benchmark
    const newMerchant = MERCHANTS[key];
    setCustomers(newMerchant.avgCust);
    setAvgTx(newMerchant.avgTx);
    setTargetOmzet(newMerchant.avgTx * newMerchant.avgCust * 30 * 1.6);
  };

  // --- Dynamic Calculations ---
  const currentMerchant = MERCHANTS[merchantKey];
  const omzetBulanan = customers * avgTx * 30;
  const baseRetRev = omzetBulanan * (currentMerchant.baseRet / 100);
  const optRetRev = omzetBulanan * (currentMerchant.retOpt / 100);
  const tambahanOmzet = optRetRev - baseRetRev;
  
  // Asumsi biaya langganan GiftuPoint adalah Rp 350.000/bulan untuk menghitung ROI
  const roiScore = tambahanOmzet > 0 ? (tambahanOmzet / 350000).toFixed(1) : "0.0"; 
  const progress = Math.min(100, ((omzetBulanan + tambahanOmzet) / targetOmzet) * 100);

  // --- Render ---
  return (
    <section id="roi-calculator" className="py-24 bg-slate-50 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-black text-slate-900 mb-4 tracking-tighter uppercase">
              BUSINESS GROWTH SIMULATOR
            </h2>
            <p className="text-slate-500 text-lg">
              Hitung potensi peningkatan profitabilitas bisnis Anda dengan
              beralih ke program loyalitas berbasis WhatsApp.
            </p>
          </div>

          <div className="grid lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-4 flex flex-col space-y-6">
              {/* Jenis Merchant */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">
                  JENIS MERCHANT
                </h3>
                <div className="relative">
                  <select 
                    value={merchantKey}
                    onChange={handleMerchantChange}
                    className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-sm outline-none appearance-none cursor-pointer"
                  >
                    {Object.entries(MERCHANTS).map(([key, m]) => (
                      <option key={key} value={key}>{m.name}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              {/* Parameter Bisnis */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex-1 flex flex-col">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-4">
                  PARAMETER BISNIS
                </h3>
                
                <p style={{ fontSize: '12.5px', color: '#8E8EA9', lineHeight: 1.55, marginBottom: '20px' }}>
                  Sesuaikan parameter di bawah ini berdasarkan kondisi bisnis Anda saat ini. Nilai default sudah disesuaikan dengan rata-rata industri yang Anda pilih, namun Anda bisa mengubahnya kapan saja melalui slider atau ketik langsung nominalnya.
                </p>

                <div className="space-y-6 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-bold text-slate-700">Pelanggan Per Hari</label>
                      <div className="flex items-center gap-2">
                        <input 
                          type="text" 
                          value={formatNumberInput(customers)}
                          onChange={(e) => setCustomers(parseNumberInput(e.target.value))}
                          className="w-16 p-1 text-right border border-slate-200 rounded text-sm font-bold"
                        />
                        <Users className="w-4 h-4 text-slate-400" />
                      </div>
                    </div>
                    <p style={{ fontSize: '11.5px', color: '#8E8EA9', lineHeight: 1.45, marginBottom: '8px' }}>
                      Estimasi jumlah pelanggan unik yang mengunjungi bisnis Anda setiap hari. Angka ini menjadi dasar perhitungan omzet bulanan.
                    </p>
                    <input
                      type="range"
                      min="10"
                      max="500"
                      value={customers}
                      onChange={(e) => setCustomers(Number(e.target.value))}
                      className="w-full accent-brand-purple"
                    />
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-bold text-slate-700">Rata-rata Transaksi</label>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-500">Rp</span>
                        <input 
                          type="text" 
                          value={formatNumberInput(avgTx)}
                          onChange={(e) => setAvgTx(parseNumberInput(e.target.value))}
                          className="w-24 p-1 text-right border border-slate-200 rounded text-sm font-bold"
                        />
                      </div>
                    </div>
                    <p style={{ fontSize: '11.5px', color: '#8E8EA9', lineHeight: 1.45, marginBottom: '8px' }}>
                      Rata-rata nominal yang dibelanjakan per pelanggan dalam satu kunjungan. Semakin tinggi nilainya, semakin besar dampak retensi.
                    </p>
                    <input
                      type="range"
                      min="10000"
                      max="500000"
                      step="5000"
                      value={avgTx}
                      onChange={(e) => setAvgTx(Number(e.target.value))}
                      className="w-full accent-brand-purple"
                    />
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-bold text-slate-700">Omset Bulanan</label>
                      <span className="text-sm font-black text-slate-900">{formatIDR(omzetBulanan)}</span>
                    </div>
                    <p style={{ fontSize: '11.5px', color: '#8E8EA9', lineHeight: 1.45, marginBottom: '8px' }}>
                      Dihitung otomatis dari pelanggan per hari × rata-rata transaksi × 30 hari. Bisa juga disesuaikan manual sesuai kondisi bisnis Anda.
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-bold text-slate-700">Target Omzet Bulanan</label>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-500">Rp</span>
                        <input 
                          type="text" 
                          value={formatNumberInput(targetOmzet)}
                          onChange={(e) => setTargetOmzet(parseNumberInput(e.target.value))}
                          className="w-28 p-1 text-right border border-slate-200 rounded text-sm font-bold"
                        />
                      </div>
                    </div>
                    <p style={{ fontSize: '11.5px', color: '#8E8EA9', lineHeight: 1.45, marginBottom: '8px' }}>
                      Tentukan target omzet bulanan yang ingin dicapai. Simulator akan menunjukkan seberapa dekat GiftuPoint membawa Anda ke target.
                    </p>
                    <input
                      type="range"
                      min="10000000"
                      max="1000000000"
                      step="5000000"
                      value={targetOmzet}
                      onChange={(e) => setTargetOmzet(Number(e.target.value))}
                      className="w-full accent-brand-purple"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 flex flex-col space-y-6">
              {/* Top Cards */}
              <div className="grid md:grid-cols-2 gap-6">
                {/* Tanpa GiftuPoint */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1 bg-slate-200"></div>
                  <div className="inline-block px-3 py-1 bg-slate-100 text-slate-500 text-[10px] font-black uppercase tracking-widest rounded-full mb-4">
                    TANPA GIFTUPOINT
                  </div>
                  <h4 className="text-lg font-black text-slate-900 mb-2">Tanpa Program Loyalitas</h4>
                  <p className="text-xs text-slate-500 mb-6 h-12">
                    Retensi alami (tanpa program loyalitas) sebesar {currentMerchant.baseRet}%. Bisnis kehilangan {100 - currentMerchant.baseRet}% potensi pendapatan berulang.
                  </p>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-500">Retention Rate</span>
                      <span className="font-black text-slate-900">{currentMerchant.baseRet}%</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-500">Repeat Revenue / bln</span>
                      <span className="font-black text-slate-900">{formatIDR(baseRetRev)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-500">Pelanggan Repeat / hari</span>
                      <span className="font-black text-slate-900">{Math.round(customers * (currentMerchant.baseRet / 100))}</span>
                    </div>
                  </div>
                </div>

                {/* Dengan GiftuPoint */}
                <div className="bg-white p-6 rounded-2xl border border-brand-purple shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-full h-1 bg-brand-purple"></div>
                  <div className="inline-block px-3 py-1 bg-purple-50 text-brand-purple text-[10px] font-black uppercase tracking-widest rounded-full mb-4">
                    DENGAN GIFTUPOINT
                  </div>
                  <h4 className="text-lg font-black text-slate-900 mb-2">Program Loyalitas WhatsApp</h4>
                  <p className="text-xs text-slate-500 mb-6 h-12">
                    Retensi naik hingga +{currentMerchant.retOpt}% dengan sistem point & reward. Pelanggan punya alasan untuk kembali.
                  </p>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-500">Retention Rate</span>
                      <span className="font-black text-brand-purple">+{currentMerchant.retOpt}%</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-500">Repeat Revenue / bln</span>
                      <span className="font-black text-slate-900">{formatIDR(optRetRev)}</span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-slate-500">Pelanggan Repeat / hari</span>
                      <span className="font-black text-slate-900">{Math.round(customers * (currentMerchant.retOpt / 100))}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Comparative Retention Impact */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    COMPARATIVE RETENTION IMPACT
                  </h3>
                  <span className="text-sm font-black text-green-500">+{Math.round(((optRetRev - baseRetRev) / baseRetRev) * 100)}%</span>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-slate-700">Tanpa GiftuPoint</span>
                      <span className="text-slate-900">{formatShortCurrency(baseRetRev)}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-6 relative overflow-hidden">
                      <div 
                        className="bg-orange-400 h-full rounded-full flex items-center px-3"
                        style={{ width: `${(baseRetRev / optRetRev) * 100}%` }}
                      >
                        <span className="text-[10px] font-black text-white">-{100 - currentMerchant.baseRet}%</span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-bold mb-1">
                      <span className="text-slate-700">Dengan GiftuPoint</span>
                      <span className="text-slate-900">{formatShortCurrency(optRetRev)}</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-6 relative overflow-hidden">
                      <div 
                        className="bg-brand-purple h-full rounded-full flex items-center px-3"
                        style={{ width: `100%` }}
                      >
                        <span className="text-[10px] font-black text-white">+{currentMerchant.retOpt}%</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center gap-4 mt-6 pt-4 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-orange-400"></div>
                    <span className="text-[10px] font-bold text-slate-500">Tanpa GiftuPoint</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-brand-purple"></div>
                    <span className="text-[10px] font-bold text-slate-500">Dengan GiftuPoint</span>
                  </div>
                </div>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">OMZET BULANAN</p>
                  <p className="text-2xl font-black text-emerald-600 mb-1">{formatShortCurrency(omzetBulanan)}</p>
                  <p className="text-[10px] font-bold text-slate-500">saat ini</p>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">TAMBAHAN OMZET</p>
                  <p className="text-2xl font-black text-brand-purple mb-1">+{formatShortCurrency(tambahanOmzet)}</p>
                  <p className="text-[10px] font-bold text-slate-500">per bulan</p>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm text-center">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">ROI SCORE</p>
                  <p className="text-2xl font-black text-orange-500 mb-1">{roiScore}X</p>
                  <p className="text-[10px] font-bold text-slate-500">return on investment</p>
                </div>
              </div>

              {/* Progress Menuju Target */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    PROGRESS MENUJU TARGET
                  </h3>
                  <span className="text-xl font-black text-slate-900">{Math.round(progress)}%</span>
                </div>
                
                <div className="w-full bg-slate-100 rounded-full h-8 relative overflow-hidden mb-2">
                  <div 
                    className="bg-emerald-600 h-full rounded-l-full absolute left-0 top-0 flex items-center justify-center"
                    style={{ width: `${(omzetBulanan / targetOmzet) * 100}%` }}
                  >
                    <span className="text-[10px] font-black text-white px-2 truncate">{formatShortCurrency(omzetBulanan)}</span>
                  </div>
                  <div 
                    className="bg-brand-purple h-full rounded-r-full absolute top-0 flex items-center justify-center border-l-2 border-white"
                    style={{ 
                      left: `${(omzetBulanan / targetOmzet) * 100}%`,
                      width: `${(tambahanOmzet / targetOmzet) * 100}%` 
                    }}
                  >
                    <span className="text-[10px] font-black text-white px-2 truncate">+{formatShortCurrency(tambahanOmzet)}</span>
                  </div>
                </div>
                
                <div className="flex justify-between text-[10px] font-bold text-slate-500">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1">
                      <div className="w-2 h-2 rounded-full bg-emerald-600"></div>
                      <span>Omzet + Repeat Revenue</span>
                    </div>
                  </div>
                  <span>Target: {formatShortCurrency(targetOmzet)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
    </section>
  );
};

export default ROICalculator;