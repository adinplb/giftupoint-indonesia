import { Quote, Coffee, Check, MessageSquareCode, Smartphone, Receipt } from 'lucide-react';

export default function Testimonials() {
  return (
    <section className="py-20 bg-brand-bg border-y border-slate-100" id="kata-mitra">
      <div className="mx-auto max-w-[1440px] px-[clamp(16px,5vw,96px)]">
        
        {/* Section Header */}
        <div className="text-center max-w-4xl mx-auto mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-primary bg-brand-primary/10 px-3 py-1 rounded-full">
            Kata Mitra UMKM
          </span>
          <h2 className="font-poppins mt-4 text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-tight">
            Kisah Sukses Bersama GiftuPoint
          </h2>
          <p className="mt-4 text-base text-slate-500 max-w-[70ch] mx-auto leading-relaxed">
            Dengarkan langsung pengalaman nyata para pemilik dan pengelola bisnis kuliner yang telah mengotomatiskan loyalitas pelanggan mereka.
          </p>
        </div>

        {/* Testimonials Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          
          {/* Testimonial 1 - Eka Adi Hendrantya (Wakijan Coffee) */}
          <div className="bg-white border border-slate-200/60 rounded-3xl p-6 md:p-8 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between text-left relative overflow-hidden">
            <div className="absolute right-4 top-4 text-brand-primary/10 pointer-events-none">
              <Quote className="h-24 w-24 transform rotate-180" />
            </div>
            
            <div className="space-y-4 relative z-10">
              <div className="flex items-center space-x-3">
                <div className="h-12 w-12 rounded-2xl bg-purple-50 text-brand-primary flex items-center justify-center shrink-0 border border-purple-100">
                  <Coffee className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="font-poppins font-black text-slate-900 text-base">Eka Adi Hendrantya</h4>
                  <p className="text-xs font-semibold text-slate-500">Finance Manager, Wakijan Coffee</p>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <p className="text-sm md:text-base text-slate-600 leading-relaxed font-medium italic">
                  "Sejak adanya giftupoint di Wakijan, saya sendiri tertarik untuk menggunakannya. Banyak benefit yang ditawarkan, sistem redeem poinnya juga jelas dan gampang dimengerti. Akses ke kasir sangat mudah karena menggunakan token random yang bisa disalin. Yang paling membantu adalah kemampuan untuk membuka dashboard kasir dan owner secara bersamaan, ini sangat mempermudah pekerjaan kami."
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center space-x-2 text-[11px] font-bold text-brand-primary bg-brand-primary/5 px-3 py-2 rounded-xl self-start">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-primary animate-pulse" />
              <span>Sistem Kasir & Owner Terkoneksi Real-time</span>
            </div>
          </div>

          {/* Testimonial 2 - Adam (Clony Coffee) */}
          <div className="bg-white border border-slate-200/60 rounded-3xl p-6 md:p-8 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between text-left relative overflow-hidden">
            <div className="absolute right-4 top-4 text-brand-primary/10 pointer-events-none">
              <Quote className="h-24 w-24 transform rotate-180" />
            </div>

            <div className="space-y-4 relative z-10">
              <div className="flex items-center space-x-3">
                <div className="h-12 w-12 rounded-2xl bg-purple-50 text-brand-primary flex items-center justify-center shrink-0 border border-purple-100">
                  <Coffee className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="font-poppins font-black text-slate-900 text-base">Adam</h4>
                  <p className="text-xs font-semibold text-slate-500">Owner, Clony Coffee</p>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-4">
                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Keunggulan Utama Menurut Adam:</p>
                
                {/* Point 1 */}
                <div className="flex items-start space-x-3">
                  <div className="h-6 w-6 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 mt-0.5 border border-emerald-100">
                    <Smartphone className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <h5 className="text-xs md:text-sm font-extrabold text-slate-800">UI/UX yang User-Friendly</h5>
                    <p className="text-xs text-slate-600 leading-relaxed mt-0.5">
                      Platform sangat mudah digunakan dan dimengerti (journey-nya dinilai sangat baik). Nilai plus karena bisa dioperasikan dengan lancar hanya melalui smartphone.
                    </p>
                  </div>
                </div>

                {/* Point 2 */}
                <div className="flex items-start space-x-3">
                  <div className="h-6 w-6 rounded-lg bg-purple-50 text-brand-primary flex items-center justify-center shrink-0 mt-0.5 border border-purple-100">
                    <MessageSquareCode className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <h5 className="text-xs md:text-sm font-extrabold text-slate-800">Solusi Pengganti POS</h5>
                    <p className="text-xs text-slate-600 leading-relaxed mt-0.5">
                      Sangat cocok dan fungsional bagi bisnis (coffee shop atau merchant lain) yang belum memiliki tablet atau sistem POS khusus. Platform ini bisa bertindak sebagai POS mandiri.
                    </p>
                  </div>
                </div>

                {/* Point 3 */}
                <div className="flex items-start space-x-3">
                  <div className="h-6 w-6 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 mt-0.5 border border-amber-100">
                    <Receipt className="h-3.5 w-3.5" />
                  </div>
                  <div>
                    <h5 className="text-xs md:text-sm font-extrabold text-slate-800">Efisiensi Cetak Resi (Paperless)</h5>
                    <p className="text-xs text-slate-600 leading-relaxed mt-0.5">
                      Memberikan kemudahan bagi merchant karena resi/struk fisik tidak lagi diwajibkan; fungsinya sudah berhasil digantikan oleh notifikasi WhatsApp otomatis dari sistem ke pelanggan.
                    </p>
                  </div>
                </div>

              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center space-x-2 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-3 py-2 rounded-xl self-start">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
              <span>100% Paperless & Smartphone-Ready</span>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
