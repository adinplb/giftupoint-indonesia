import { useEffect, useState } from 'react';
import { Calculator, Sparkles, TrendingUp, Loader2 } from 'lucide-react';
import api from '../services/api';

interface PricingPlanFeature {
  text: string;
  included: boolean;
}

interface PricingPlan {
  id: string;
  name: string;
  quota: number;
  price: number;
  description?: string;
  features: PricingPlanFeature[];
  isPopular?: boolean;
  badge?: string;
  promo?: string;
  ctaText?: string;
  originalPrice?: number;
  activeDays?: number;
}

/** Maps the backend's QuotaPlan shape (snake_case, feature strings) to the reference's PricingPlan shape. */
function mapApiPlan(p: any): PricingPlan {
  return {
    id: p.id,
    name: p.name,
    quota: p.quota,
    price: p.price,
    description: p.description,
    features: (p.features || []).map((text: string) => ({ text, included: true })),
    isPopular: p.is_popular,
    badge: p.badge,
    originalPrice: p.original_price,
    activeDays: p.active_days,
    ctaText: p.id === 'enterprise' ? 'Hubungi Tim Eksekutif' : `Pilih Paket ${p.name}`,
  };
}

interface PricingProps {
  onSelectPlan: (planId: string) => void;
}

export default function Pricing({ onSelectPlan }: PricingProps) {
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [dailyTx, setDailyTx] = useState<number>(15);

  useEffect(() => {
    api.get('/quota/plans')
      .then((res) => setPlans((res.data || []).map(mapApiPlan)))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  const mainPlans = plans.filter((plan) => plan.id !== 'enterprise');
  const enterprisePlan = plans.find((plan) => plan.id === 'enterprise');

  // Calculator Logic
  const monthlyTx = dailyTx * 30;

  let recommendedPlan: PricingPlan | null = mainPlans[1] || mainPlans[0] || null;
  if (mainPlans.length > 0) {
    const pemikat = mainPlans.find((p) => p.id === 'pemikat') || mainPlans[0];
    const penglaris = mainPlans.find((p) => p.id === 'penglaris') || mainPlans[0];
    const primadona = mainPlans.find((p) => p.id === 'primadona') || mainPlans[mainPlans.length - 1];
    if (dailyTx * 28 <= 25) {
      recommendedPlan = pemikat;
    } else if (dailyTx * 30 <= 50) {
      recommendedPlan = penglaris;
    } else {
      recommendedPlan = primadona;
    }
  }

  const activeDays = recommendedPlan?.activeDays || 30;
  const quota = recommendedPlan?.quota || 1;
  const daysBeforeExhaustionVal = Math.round(quota / dailyTx);
  const willExhaustEarly = (dailyTx * activeDays) > quota;

  const daysBeforeExhaustion = willExhaustEarly
    ? `⚠️ Habis dalam ${daysBeforeExhaustionVal} Hari (Sebelum masa aktif ${activeDays} hari selesai)`
    : `${activeDays} Hari (Kuota aman sepanjang masa aktif)`;

  const costPerTxText = recommendedPlan ? `Rp ${Math.round(recommendedPlan.price / recommendedPlan.quota)} / transaksi` : '-';
  const initialInvestText = recommendedPlan ? `Rp ${new Intl.NumberFormat('id-ID').format(recommendedPlan.price)}` : '-';

  if (loading) {
    return (
      <section className="py-20 bg-white border-t border-slate-100" id="harga">
        <div className="flex justify-center py-24">
          <Loader2 className="w-8 h-8 text-brand-primary animate-spin" />
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-20 bg-white border-t border-slate-100" id="harga">
        <p className="text-center text-slate-500 py-24">
          Gagal memuat paket kuota. Silakan muat ulang halaman atau coba lagi nanti.
        </p>
      </section>
    );
  }

  return (
    <section className="py-20 bg-white border-t border-slate-100" id="harga">
      <div className="mx-auto max-w-[1440px] px-[clamp(16px,5vw,96px)]">

        {/* Section Header */}
        <div className="text-center max-w-4xl mx-auto mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-primary bg-brand-primary/10 px-3 py-1 rounded-full">
            Prabayar Sesuai Pemakaian
          </span>
          <h2 className="font-poppins mt-4 text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-tight">
            Pilihan Paket Kuota Tanpa Biaya Bulanan
          </h2>
          <p className="mt-4 text-base text-slate-500 max-w-[70ch] mx-auto leading-relaxed">
            Pilih kuota dan durasi masa aktif yang paling fleksibel sesuai siklus bisnis Anda.
            <strong className="text-slate-800 font-semibold"> 1 Kuota Transaksi = 1 Transaksi Sukses</strong> (termasuk kirim notifikasi masuk & klaim reward via WhatsApp).
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch mb-16 w-full max-w-[1440px] mx-auto">
          {mainPlans.map((plan) => {
            const isPopular = plan.isPopular;

            const formattedPrice = new Intl.NumberFormat('id-ID', {
              style: 'currency',
              currency: 'IDR',
              maximumFractionDigits: 0
            }).format(plan.price);

            const txCostText = `Hanya Rp${Math.round(plan.price / plan.quota)} per transaksi sukses`;

            const savingsPercent = plan.originalPrice
              ? Math.round(((plan.originalPrice - plan.price) / plan.originalPrice) * 100)
              : 0;

            return (
              <div
                key={plan.id}
                className={`relative flex flex-col justify-between rounded-3xl p-8 transition-all duration-300 ${
                  isPopular
                    ? 'bg-white border-2 border-[#7C3AED] shadow-xl md:-translate-y-2'
                    : 'bg-white border border-slate-200 hover:border-slate-300 shadow-sm'
                }`}
                id={`price-card-${plan.id}`}
              >
                {plan.badge && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 inline-flex items-center space-x-1 rounded-full bg-[#7C3AED] px-4 py-1 text-xs font-bold text-white uppercase tracking-wider shadow-sm">
                    <Sparkles className="h-3 w-3 mr-1 shrink-0" />
                    <span>{plan.badge}</span>
                  </span>
                )}

                <div>
                  <h3 className="font-poppins text-xs font-bold uppercase tracking-wider text-slate-400">
                    Paket {plan.name}
                  </h3>

                  <div className="mt-4 flex items-baseline">
                    <span className="text-4xl font-extrabold tracking-tight text-slate-900">
                      {plan.quota}
                    </span>
                    <span className="ml-1 text-sm font-semibold text-slate-500">
                      Token Kuota
                    </span>
                  </div>

                  <div className="mt-2 space-y-1">
                    {plan.originalPrice && (
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400 line-through">
                          {new Intl.NumberFormat('id-ID', {
                            style: 'currency',
                            currency: 'IDR',
                            maximumFractionDigits: 0
                          }).format(plan.originalPrice)}
                        </span>
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100">
                          Hemat {savingsPercent}%
                        </span>
                      </div>
                    )}
                    <div className="flex items-baseline gap-1">
                      <span className={`text-2xl font-black ${isPopular ? 'text-[#7C3AED]' : 'text-slate-800'}`}>
                        {formattedPrice}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400">
                        / {plan.activeDays} Hari
                      </span>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-400 mt-1 leading-normal">
                    {txCostText}
                  </p>

                  {plan.description && (
                    <p className="text-xs text-slate-500 mt-3 leading-relaxed">
                      {plan.description}
                    </p>
                  )}

                  {plan.id === 'primadona' && (
                    <div className="mt-3 p-2 bg-purple-50 rounded-xl border border-purple-100 text-[10px] text-purple-700 leading-normal font-semibold">
                      💡 <strong>Hemat Rp146.000!</strong> Hanya senilai Rp30.667/bulan dibandingkan Anda membeli 6x Paket Penglaris secara berkala.
                    </div>
                  )}

                  {plan.promo && (
                    <div className="mt-4 p-2.5 bg-purple-50 rounded-xl border border-purple-100 text-[10.5px] text-purple-700 leading-relaxed font-bold">
                      {plan.promo}
                    </div>
                  )}

                  <div className="my-6 h-[1px] bg-slate-100" />

                  <ul className="space-y-3.5 text-xs text-left">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-start">
                        {feature.included ? (
                          <span className="text-emerald-600 font-bold mr-2.5 text-sm shrink-0 leading-none">✔</span>
                        ) : (
                          <span className="text-slate-300 font-bold mr-2.5 text-sm shrink-0 leading-none">☓</span>
                        )}
                        <span className={feature.included ? 'text-slate-700 font-medium' : 'text-slate-400 line-through'}>
                          {feature.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-2">
                  <button
                    onClick={() => onSelectPlan(plan.id)}
                    className={`w-full rounded-2xl py-3.5 text-center text-xs font-black tracking-wide transition-all duration-200 cursor-pointer ${
                      isPopular
                        ? 'bg-[#7C3AED] hover:bg-[#6D28D9] text-white shadow-lg shadow-[#7C3AED]/20 active:scale-[0.98]'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-800 active:scale-[0.98]'
                    }`}
                    id={`btn-purchase-${plan.id}`}
                  >
                    {plan.ctaText || 'Mulai Sekarang'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Enterprise/Corporate Option */}
        {enterprisePlan && (
          <div className="mb-16 w-full max-w-[1440px] mx-auto rounded-3xl border border-indigo-100 bg-gradient-to-r from-slate-50 to-indigo-50/30 p-6 md:p-8 shadow-sm text-left flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="space-y-2">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-100 uppercase tracking-wider">
                Opsi Korporat & POS Integration
              </span>
              <h3 className="font-poppins font-black text-2xl text-slate-900">
                Paket {enterprisePlan.name}
              </h3>
              <p className="text-xs md:text-sm text-slate-500 max-w-2xl leading-relaxed">
                {enterprisePlan.description} Dirancang khusus untuk jaringan franchise besar, sistem multi-cabang, atau integrasi kustom POS.
              </p>
              <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2">
                {enterprisePlan.features.map((feat, idx) => (
                  <span key={idx} className="flex items-center text-xs text-slate-600 font-medium">
                    <span className="text-emerald-600 font-bold mr-1.5 text-sm leading-none">✔</span>
                    {feat.text}
                  </span>
                ))}
              </div>
            </div>
            <div className="shrink-0 w-full md:w-auto">
              <button
                onClick={() => onSelectPlan(enterprisePlan.id)}
                className="w-full md:w-auto rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs tracking-wide py-4 px-8 shadow-lg shadow-indigo-600/15 transition-all cursor-pointer text-center whitespace-nowrap"
                id="btn-enterprise-pricing"
              >
                {enterprisePlan.ctaText || 'Hubungi Kami'}
              </button>
            </div>
          </div>
        )}

        {/* Interactive Token Calculator Section */}
        {recommendedPlan && (
          <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-md w-full max-w-[1440px] mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">

              {/* Calculator Left Column */}
              <div className="lg:col-span-7 space-y-6 text-left">
                <div className="flex items-center space-x-2 text-[#7C3AED]">
                  <Calculator className="h-5 w-5" />
                  <h3 className="font-poppins font-semibold text-2xl tracking-normal text-slate-900">Kalkulator Kebutuhan Token UMKM</h3>
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Geser slider di bawah ini sesuai estimasi transaksi harian toko Anda. Kami akan merekomendasikan paket paling hemat dan memprediksi seberapa lama kuota Anda akan bertahan.
                </p>

                <div className="space-y-3 bg-slate-50 p-5 rounded-2xl border border-slate-100">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-700">Transaksi Harian Toko:</span>
                    <span className="text-base font-black text-[#7C3AED]">{dailyTx} Transaksi / Hari</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={dailyTx}
                    onChange={(e) => setDailyTx(parseInt(e.target.value))}
                    className="w-full accent-[#7C3AED] h-2 bg-slate-200 rounded-lg cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                    <span>1 TX / hari</span>
                    <span>50 TX / hari</span>
                    <span>100 TX / hari</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400">Estimasi Transaksi Mingguan:</span>
                    <p className="text-sm font-bold text-slate-800">{dailyTx * 7} Transaksi</p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <span className="text-slate-400">Estimasi Transaksi Bulanan:</span>
                    <p className="text-sm font-bold text-slate-800">{monthlyTx} Transaksi</p>
                  </div>
                </div>
              </div>

              {/* Calculator Right Column (Recommendation Card) */}
              <div className="lg:col-span-5 bg-gradient-to-br from-purple-50 to-indigo-50/50 p-6 rounded-2xl border border-purple-100 text-left space-y-4">
                <div className="flex items-center space-x-1.5 text-xs text-[#7C3AED] font-bold">
                  <TrendingUp className="h-4 w-4" />
                  <span>Rekomendasi Paket Khusus Anda:</span>
                </div>

                <div className="space-y-1">
                  <h4 className="text-xl font-black text-slate-800">Paket {recommendedPlan.name}</h4>
                  <p className="text-xs text-slate-500">
                    Kuota: {recommendedPlan.quota} Token Transaksi
                  </p>
                </div>

                <div className="h-[1px] bg-purple-200/50" />

                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Masa Kuota Habis:</span>
                    <span className="font-bold text-slate-800">{daysBeforeExhaustion}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Biaya per Transaksi:</span>
                    <span className="font-extrabold text-[#7C3AED]">{costPerTxText}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total Investasi Awal:</span>
                    <span className="font-bold text-slate-800">{initialInvestText}</span>
                  </div>
                </div>

                <button
                  onClick={() => onSelectPlan(recommendedPlan!.id)}
                  className="w-full rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] py-3 text-center text-xs font-extrabold text-white shadow-md shadow-[#7C3AED]/15 transition-all cursor-pointer"
                  id="btn-calculator-select"
                >
                  Pilih {recommendedPlan.name} Sekarang
                </button>
              </div>

            </div>
          </div>
        )}

      </div>
    </section>
  );
}
