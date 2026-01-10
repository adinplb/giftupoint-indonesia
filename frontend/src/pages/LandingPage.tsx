import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [revenue, setRevenue] = useState(50000000);

  const repeatRevenueWithout = revenue * 0.20;
  const repeatRevenueWith = revenue * 0.45;
  const monthlyAdditionalRevenue = repeatRevenueWith - repeatRevenueWithout;
  const annualAdditionalRevenue = monthlyAdditionalRevenue * 12;

  const totalNewMonthlyRevenue = revenue + monthlyAdditionalRevenue;
  const monthlyCost = totalNewMonthlyRevenue * 0.05; // 5% Pricing
  const annualCost = monthlyCost * 12;
  const netProfitAdditional = annualAdditionalRevenue - annualCost;

  return (
    <div className="min-h-screen font-sans text-slate-800 bg-white scroll-smooth">
      {/* Header */}
      <header className="bg-white/95 backdrop-blur-md shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 md:px-6 py-3 md:py-4 flex justify-between items-center">
            <div className="flex items-center cursor-pointer" onClick={() => { window.scrollTo({top: 0, behavior: 'smooth'}); history.replaceState(null, '', window.location.pathname); }}>
                 <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 md:h-8 md:w-8 text-emerald-600 mr-1.5 md:mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                </svg>
                <h1 className="text-lg md:text-2xl font-bold text-slate-800 tracking-tight">GiftuPoint</h1>
            </div>
             <nav className="hidden md:flex items-center space-x-8">
               <a href="#features" className="font-semibold text-slate-600 hover:text-emerald-600 transition-colors">Features</a>
               <a href="#pricing" className="font-semibold text-slate-600 hover:text-emerald-600 transition-colors">Pricing</a>
               <a href="#roi" className="font-semibold text-slate-600 hover:text-emerald-600 transition-colors">ROI Calculator</a>
               <button onClick={() => navigate('/about')} className="font-semibold text-slate-600 hover:text-emerald-600 transition-colors">About</button>
             </nav>
            <div className="flex items-center space-x-1.5 sm:space-x-3">
              <button
                onClick={() => navigate('/login')}
                className="text-emerald-600 font-bold py-1.5 sm:py-2 px-2 sm:px-4 hover:text-emerald-700 transition-colors text-sm sm:text-base"
              >
                Login
              </button>
              <button
                onClick={() => navigate('/get-started')}
                className="bg-emerald-600 text-white font-bold py-1.5 sm:py-2 px-3 sm:px-6 rounded-full hover:bg-emerald-700 transition-colors shadow-md text-sm sm:text-base"
              >
                <span className="hidden sm:inline">Get Started</span>
                <span className="sm:hidden">Start</span>
              </button>
            </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-emerald-700 text-white pt-20 pb-24 md:pt-32 md:pb-32 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 opacity-10">
            <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-white blur-3xl"></div>
            <div className="absolute top-1/2 right-0 w-80 h-80 rounded-full bg-teal-400 blur-3xl"></div>
        </div>
        <div className="container mx-auto px-6 relative z-10 text-center">
            <h1 className="text-5xl md:text-7xl font-bold mb-6 tracking-tight">GiftuPoint</h1>
            <p className="text-2xl md:text-3xl font-light mb-4">WhatsApp-Based Loyalty Program</p>
            <p className="text-lg md:text-xl text-emerald-100 max-w-2xl mx-auto mb-10">
                Elevate Your Customer Experience With Seamless WhatsApp Rewards.
                <br className="hidden md:block" />
                Tanpa Download Aplikasi. Tanpa Login Ribet. Notifikasi Real-time.
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
                <button onClick={() => navigate('/get-started')} className="bg-white text-emerald-800 font-bold py-4 px-8 rounded-full text-lg hover:bg-emerald-50 transition-transform transform hover:scale-105 shadow-xl">
                    Start Free Now
                </button>
                <a href="#roi" className="bg-emerald-800 border border-emerald-500 text-white font-semibold py-4 px-8 rounded-full text-lg hover:bg-emerald-900 transition-colors">
                    Calculate Your ROI
                </a>
            </div>
        </div>
      </section>

      {/* Section Features - The Problem */}
      <section id="features" className="py-24 bg-slate-50 scroll-mt-20">
          <div className="container mx-auto px-6">
              <div className="text-center mb-16">
                  <h2 className="text-3xl md:text-4xl font-bold text-slate-800">The Problem: <span className="text-red-500">App Fatigue</span></h2>
                  <p className="mt-4 text-slate-600 max-w-2xl mx-auto italic text-lg">"Pelanggan Anda tidak butuh satu lagi ikon aplikasi di layar mereka."</p>
              </div>
              <div className="grid md:grid-cols-3 gap-8">
                  <div className="bg-white p-8 rounded-2xl shadow-lg border-l-4 border-red-500 hover:shadow-xl transition-shadow">
                      <h3 className="text-xl font-bold text-slate-800 mb-3 text-red-600">"Download Another App?"</h3>
                      <p className="text-5xl font-black text-slate-900 mb-2">62%</p>
                      <p className="text-slate-600 leading-relaxed">Konsumen menolak mengunduh aplikasi baru hanya untuk sekadar menyelesaikan satu transaksi pembayaran atau poin.</p>
                  </div>
                  <div className="bg-white p-8 rounded-2xl shadow-lg border-l-4 border-red-500 hover:shadow-xl transition-shadow">
                      <h3 className="text-xl font-bold text-slate-800 mb-3 text-red-600">"Forgotten Points"</h3>
                      <p className="text-5xl font-black text-slate-900 mb-2">25%</p>
                      <p className="text-slate-600 leading-relaxed">Rata-rata aplikasi loyalitas hanya digunakan satu kali. Retention rate aplikasi FNB tradisional sangat rendah dan berisiko.</p>
                  </div>
                  <div className="bg-white p-8 rounded-2xl shadow-lg border-l-4 border-red-500 hover:shadow-xl transition-shadow">
                      <h3 className="text-xl font-bold text-slate-800 mb-3 text-red-600">"Ignored Notifications"</h3>
                      <p className="text-5xl font-black text-slate-900 mb-2">~20%</p>
                      <p className="text-slate-600 leading-relaxed">Push notification sering dimatikan pengguna. WhatsApp memiliki open rate hingga 98%, menjamin promo Anda dibaca.</p>
                  </div>
              </div>
          </div>
      </section>

      {/* Section Features - The Solution */}
      <section className="py-24 bg-white scroll-mt-20">
          <div className="container mx-auto px-6">
              <div className="text-center mb-16">
                  <h2 className="text-4xl font-black text-slate-800 mb-4">The Solution: GiftuPoint</h2>
                  <p className="text-xl text-slate-600">Program loyalitas berbasis WhatsApp dengan model <span className="font-bold text-emerald-600">pay-per-success</span>.</p>
              </div>
              <div className="grid md:grid-cols-3 gap-8">
                  <div className="bg-white p-8 rounded-2xl border-t-8 border-emerald-500 shadow-lg hover:shadow-xl transition-all">
                      <h3 className="font-bold text-2xl text-slate-800 mb-6 flex items-center">
                        <svg className="w-6 h-6 mr-2 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                        For Customers
                      </h3>
                      <ul className="space-y-4 text-slate-600">
                          <li className="flex items-start">
                              <span className="text-emerald-500 mr-2">✓</span>
                              <span><strong>No Download:</strong> Gunakan WhatsApp yang sudah ada di HP pelanggan.</span>
                          </li>
                          <li className="flex items-start">
                              <span className="text-emerald-500 mr-2">✓</span>
                              <span><strong>Instant Rewards:</strong> Notifikasi poin real-time via WhatsApp chat.</span>
                          </li>
                          <li className="flex items-start">
                              <span className="text-emerald-500 mr-2">✓</span>
                              <span><strong>Quick Access:</strong> Cek sisa poin & katalog reward dalam satu klik link.</span>
                          </li>
                      </ul>
                  </div>
                  <div className="bg-white p-8 rounded-2xl border-t-8 border-slate-700 shadow-lg hover:shadow-xl transition-all">
                      <h3 className="font-bold text-2xl text-slate-800 mb-6 flex items-center">
                         <svg className="w-6 h-6 mr-2 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                        For Business
                      </h3>
                      <ul className="space-y-4 text-slate-600">
                          <li className="flex items-start">
                              <span className="text-slate-700 mr-2">✓</span>
                              <span><strong>Your Data:</strong> 100% database pelanggan (Nama & WA) milik owner.</span>
                          </li>
                          <li className="flex items-start">
                              <span className="text-slate-700 mr-2">✓</span>
                              <span><strong>Fair Pricing:</strong> Hanya bayar 5% dari setiap transaksi yang berhasil.</span>
                          </li>
                          <li className="flex items-start">
                              <span className="text-slate-700 mr-2">✓</span>
                              <span><strong>Auto Retention:</strong> AI personal marketing yang mengajak pelanggan kembali.</span>
                          </li>
                      </ul>
                  </div>
                  <div className="bg-white p-8 rounded-2xl border-t-8 border-amber-400 shadow-lg hover:shadow-xl transition-all">
                      <h3 className="font-bold text-2xl text-slate-800 mb-6 flex items-center">
                        <svg className="w-6 h-6 mr-2 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a2 2 0 01-2-2V7a2 2 0 012-2h6l2-2h4l-2 2z" /></svg>
                        Seamless Integration
                      </h3>
                      <ul className="space-y-4 text-slate-600">
                          <li className="flex items-start">
                              <span className="text-amber-500 mr-2">✓</span>
                              <span><strong>WhatsApp Business API:</strong> Tingkat kepercayaan & keterbacaan tinggi.</span>
                          </li>
                          <li className="flex items-start">
                              <span className="text-amber-500 mr-2">✓</span>
                              <span><strong>Smart Notifications:</strong> Hanya kirim update saldo poin dan promo relevan.</span>
                          </li>
                          <li className="flex items-start">
                              <span className="text-amber-500 mr-2">✓</span>
                              <span><strong>Quick CTA:</strong> Memudahkan pelanggan melakukan klaim hadiah instan.</span>
                          </li>
                      </ul>
                  </div>
              </div>
          </div>
      </section>

      {/* Section Pricing */}
      <section id="pricing" className="py-16 md:py-24 bg-slate-900 text-white scroll-mt-20">
          <div className="container mx-auto px-4 md:px-6 text-center">
              <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black mb-6 md:mb-8 italic">Fair Pricing: <span className="text-emerald-400">5% Per Success</span></h2>
              <p className="text-base md:text-xl text-slate-400 max-w-3xl mx-auto mb-10 md:mb-16 leading-relaxed px-2">
                Kami tidak membebankan biaya langganan bulanan tetap. Kami hanya mendapat keuntungan saat program loyalitas ini memberikan hasil nyata bagi bisnis Anda. Bayar hanya ketika pelanggan kembali bertransaksi.
              </p>
              <div className="inline-flex flex-col items-center bg-emerald-600 px-6 sm:px-10 md:px-12 py-6 md:py-8 rounded-2xl md:rounded-3xl shadow-2xl shadow-emerald-900/50 transform hover:scale-105 transition-transform">
                  <p className="text-xs sm:text-sm font-bold uppercase tracking-widest opacity-90 mb-2">Mulai Bisnis Anda Dengan</p>
                  <p className="text-4xl sm:text-5xl md:text-7xl font-black">Rp 0,-</p>
                  <p className="text-xs sm:text-sm mt-3 md:mt-4 italic opacity-80">* Tanpa risiko. Tanpa biaya admin tersembunyi.</p>
              </div>
          </div>
      </section>

      {/* Section ROI */}
      <section id="roi" className="py-12 sm:py-16 md:py-24 bg-slate-50 scroll-mt-20">
           <div className="container mx-auto px-3 sm:px-4 md:px-6">
               <div className="text-center mb-8 sm:mb-10 md:mb-16">
                  <h2 className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-black text-slate-800 mb-2 sm:mb-3 md:mb-4">ROI Calculator</h2>
                  <p className="text-xs sm:text-sm md:text-base text-slate-500 px-2 max-w-md mx-auto">Estimasi dampak finansial penggunaan GiftuPoint pada bisnis F&B Anda.</p>
               </div>
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 md:gap-12 items-stretch max-w-6xl mx-auto">
                   {/* Input Card */}
                   <div className="bg-white p-4 sm:p-6 md:p-8 lg:p-10 rounded-xl sm:rounded-2xl md:rounded-3xl shadow-xl flex flex-col border border-slate-100">
                       <div className="mb-4 sm:mb-6 md:mb-10">
                          <label className="block text-[10px] sm:text-xs md:text-sm font-black text-slate-700 mb-2 sm:mb-3 md:mb-4 uppercase tracking-wider sm:tracking-widest">Omzet Saat Ini (Bulan)</label>
                          <div className="flex items-center gap-2 mb-3 sm:mb-4">
                            <span className="text-xs sm:text-sm md:text-lg font-bold text-slate-500">Rp</span>
                            <input
                              type="text"
                              value={revenue.toLocaleString('id-ID')}
                              onChange={(e) => {
                                const value = e.target.value.replace(/\D/g, '');
                                const numValue = Number(value);
                                if (numValue >= 0 && numValue <= 1000000000) {
                                  setRevenue(numValue);
                                }
                              }}
                              className="flex-1 min-w-0 text-base sm:text-xl md:text-2xl lg:text-3xl font-black text-emerald-700 bg-emerald-50 border-2 border-emerald-200 rounded-lg sm:rounded-xl px-2 sm:px-3 md:px-4 py-2 sm:py-3 focus:border-emerald-500 focus:outline-none"
                            />
                          </div>
                          <input
                            type="range"
                            min="10000000"
                            max="500000000"
                            step="5000000"
                            value={revenue}
                            onChange={(e) => setRevenue(Number(e.target.value))}
                            className="w-full h-2 sm:h-3 bg-emerald-100 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                          />
                          <div className="flex justify-between text-[10px] sm:text-xs text-slate-400 mt-1.5 sm:mt-2">
                            <span>Rp 10 Jt</span>
                            <span>Rp 500 Jt</span>
                          </div>
                       </div>
                       <div className="space-y-2 sm:space-y-3 md:space-y-4 mt-auto">
                           <div className="p-2.5 sm:p-3 md:p-4 lg:p-5 bg-red-50 rounded-lg sm:rounded-xl md:rounded-2xl border border-red-100">
                               <div className="flex justify-between items-center gap-2">
                                 <span className="text-[10px] sm:text-xs md:text-sm font-bold text-red-800">Repeat Rate Organik: ~20%</span>
                                 <span className="text-[10px] sm:text-xs md:text-sm font-mono font-bold text-red-900 whitespace-nowrap">Rp {(revenue * 0.2).toLocaleString('id-ID')}</span>
                               </div>
                           </div>
                            <div className="p-2.5 sm:p-3 md:p-4 lg:p-5 bg-emerald-50 rounded-lg sm:rounded-xl md:rounded-2xl border border-emerald-100">
                               <div className="flex justify-between items-center gap-2 mb-2">
                                  <span className="text-[10px] sm:text-xs md:text-sm font-bold text-emerald-800">Repeat Rate GiftuPoint: ~45%</span>
                                  <span className="text-[10px] sm:text-xs md:text-sm font-mono font-bold text-emerald-900 whitespace-nowrap">Rp {(revenue * 0.45).toLocaleString('id-ID')}</span>
                               </div>
                               <div className="pt-2 border-t border-emerald-200 flex justify-between items-center gap-2">
                                  <span className="text-[9px] sm:text-[10px] md:text-xs uppercase font-black text-emerald-600">Tambahan Omzet</span>
                                  <span className="text-sm sm:text-base md:text-lg lg:text-xl font-black text-emerald-700 whitespace-nowrap">+ Rp {monthlyAdditionalRevenue.toLocaleString('id-ID')}</span>
                               </div>
                           </div>
                       </div>
                   </div>
                   {/* Result Card */}
                   <div className="bg-emerald-800 text-white p-4 sm:p-6 md:p-8 lg:p-10 rounded-xl sm:rounded-2xl md:rounded-3xl shadow-2xl relative overflow-hidden flex flex-col justify-between min-h-[280px] sm:min-h-[320px]">
                        <div className="relative z-10">
                          <h3 className="text-[9px] sm:text-[10px] md:text-xs uppercase tracking-[0.1em] sm:tracking-[0.15em] md:tracking-[0.2em] font-black opacity-80 mb-1 sm:mb-2">Estimasi Keuntungan Bersih Tambahan / Tahun</h3>
                          <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl xl:text-5xl font-black mb-4 sm:mb-6 md:mb-10 tracking-tight leading-none">Rp {netProfitAdditional.toLocaleString('id-ID')}</p>

                          <div className="bg-white/10 p-3 sm:p-4 md:p-6 lg:p-8 rounded-lg sm:rounded-xl md:rounded-2xl backdrop-blur-md border border-white/20">
                              <p className="text-emerald-200 text-[9px] sm:text-[10px] md:text-xs mb-1 uppercase font-black tracking-wider sm:tracking-widest">Biaya Investasi (5%)</p>
                              <p className="text-lg sm:text-xl md:text-2xl lg:text-3xl xl:text-4xl font-black">Rp {annualCost.toLocaleString('id-ID')}</p>
                              <div className="mt-3 sm:mt-4 md:mt-6 pt-3 sm:pt-4 md:pt-6 border-t border-white/10 flex justify-between items-end gap-2">
                                  <div>
                                    <span className="block text-[8px] sm:text-[9px] md:text-[10px] font-black opacity-60 uppercase tracking-wider sm:tracking-widest mb-0.5 sm:mb-1">ROI Score</span>
                                    <span className="text-xl sm:text-2xl md:text-3xl lg:text-4xl font-black text-amber-400">4.2x</span>
                                  </div>
                                  <div className="text-right">
                                     <p className="text-[8px] sm:text-[9px] md:text-[10px] leading-tight opacity-70">Setiap Rp 1 biaya yang dikeluarkan<br/>menghasilkan Rp 4.2 pendapatan baru.</p>
                                  </div>
                              </div>
                          </div>
                        </div>
                        <div className="absolute -bottom-16 -right-16 sm:-bottom-20 sm:-right-20 w-32 sm:w-48 md:w-64 h-32 sm:h-48 md:h-64 bg-white/5 rounded-full"></div>
                   </div>
               </div>
           </div>
      </section>

      {/* Footer CTA */}
      <section className="bg-emerald-900 text-center py-16 md:py-24 px-4 md:px-6 relative overflow-hidden">
          <div className="max-w-4xl mx-auto relative z-10">
              <h2 className="text-2xl sm:text-3xl md:text-5xl lg:text-6xl font-black text-white mb-2 tracking-tighter">Ready to Boost Retention?</h2>
              <p className="text-xl sm:text-2xl md:text-4xl lg:text-5xl font-black text-amber-400 mb-6 md:mb-8">Zero Risk!</p>
              <p className="text-emerald-100 text-base md:text-xl mb-8 md:mb-12 opacity-90 max-w-2xl mx-auto leading-relaxed">
                Hanya butuh 5 menit untuk mendaftar. Mulai program loyalitas digital berbasis WhatsApp pertama Anda hari ini.
              </p>
              <button
                onClick={() => navigate('/get-started')}
                className="bg-amber-400 text-emerald-900 font-black py-3 sm:py-4 md:py-5 px-8 sm:px-10 md:px-12 rounded-xl md:rounded-2xl text-lg sm:text-xl md:text-2xl hover:bg-amber-300 transition-all shadow-2xl hover:-translate-y-2 active:scale-95"
              >
                  Get Started Free
              </button>
          </div>
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-emerald-800/20 via-transparent to-transparent"></div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-white py-10 md:py-16 px-4 md:px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12 mb-8 md:mb-12">
            {/* Brand */}
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-3 md:mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 md:h-7 md:w-7 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                </svg>
                <span className="text-lg md:text-xl font-bold">GiftuPoint</span>
              </div>
              <p className="text-slate-400 text-xs md:text-sm leading-relaxed">
                Program loyalitas berbasis WhatsApp untuk bisnis F&B dan retail di Indonesia.
              </p>
            </div>

            {/* Quick Links */}
            <div>
              <h4 className="font-bold text-white mb-3 md:mb-4 text-sm md:text-base">Quick Links</h4>
              <ul className="space-y-1.5 md:space-y-2 text-slate-400 text-xs md:text-sm">
                <li><a href="#" onClick={(e) => { e.preventDefault(); window.scrollTo({top: 0, behavior: 'smooth'}); }} className="hover:text-emerald-400 transition-colors">Home</a></li>
                <li><button onClick={() => navigate('/about?tab=about')} className="hover:text-emerald-400 transition-colors">About Us</button></li>
                <li><a href="#pricing" onClick={(e) => { e.preventDefault(); document.getElementById('pricing')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} className="hover:text-emerald-400 transition-colors">Pricing</a></li>
                <li><button onClick={() => navigate('/about?tab=support')} className="hover:text-emerald-400 transition-colors">Contact</button></li>
              </ul>
            </div>

            {/* Legal */}
            <div>
              <h4 className="font-bold text-white mb-3 md:mb-4 text-sm md:text-base">Legal</h4>
              <ul className="space-y-1.5 md:space-y-2 text-slate-400 text-xs md:text-sm">
                <li><button onClick={() => navigate('/about?tab=terms')} className="hover:text-emerald-400 transition-colors">Terms & Conditions</button></li>
                <li><button onClick={() => navigate('/about?tab=terms')} className="hover:text-emerald-400 transition-colors">Privacy Policy</button></li>
                <li><button onClick={() => navigate('/about?tab=terms')} className="hover:text-emerald-400 transition-colors">Cookie Policy</button></li>
              </ul>
            </div>

            {/* Newsletter */}
            <div className="col-span-2 md:col-span-1">
              <h4 className="font-bold text-white mb-3 md:mb-4 text-sm md:text-base">Newsletter</h4>
              <p className="text-slate-400 text-xs md:text-sm mb-3 md:mb-4">Dapatkan tips loyalitas dan update produk terbaru.</p>
              <form onSubmit={(e) => { e.preventDefault(); alert('Subscribed!'); }} className="flex gap-2">
                <input
                  type="email"
                  placeholder="Email Anda"
                  required
                  className="flex-1 px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder:text-slate-500 focus:border-emerald-500 outline-none text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="22" y1="2" x2="11" y2="13"></line>
                    <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                  </svg>
                </button>
              </form>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-slate-800 pt-6 md:pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-slate-500 text-xs md:text-sm text-center md:text-left">
              &copy; 2026 GiftuPoint by PT. Nexaops Solusi Digital. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              <a href="https://instagram.com/giftupoint" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-pink-400 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                </svg>
              </a>
              <a href="https://linkedin.com/company/giftupoint" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-blue-400 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path>
                  <rect x="2" y="9" width="4" height="12"></rect>
                  <circle cx="4" cy="4" r="2"></circle>
                </svg>
              </a>
              <a href="https://twitter.com/giftupoint" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-sky-400 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M23 3a10.9 10.9 0 0 1-3.14 1.53 4.48 4.48 0 0 0-7.86 3v1A10.66 10.66 0 0 1 3 4s-4 9 5 13a11.64 11.64 0 0 1-7 2c9 5 20 0 20-11.5a4.5 4.5 0 0 0-.08-.83A7.72 7.72 0 0 0 23 3z"></path>
                </svg>
              </a>
              <a href="https://youtube.com/@giftupoint" target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-red-400 transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"></path>
                  <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"></polygon>
                </svg>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
