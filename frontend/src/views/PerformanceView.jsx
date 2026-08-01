import { useMemo, useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, ChevronLeft, ChevronRight, Landmark, Users, Wallet, Gift, Clock, CheckCircle, XCircle, AlertCircle, History, BarChart3, Banknote, ShieldCheck, Download, Loader2 } from 'lucide-react';
import { redemptionsAPI, analyticsAPI } from '../services/api';
import MetricTooltip from '../components/MetricTooltip';

// Period options
const PERIOD_OPTIONS = [
  { value: 7, label: '7 Hari' },
  { value: 14, label: '14 Hari' },
  { value: 30, label: '30 Hari' },
];

const ITEMS_PER_PAGE = 5;
const REDEMPTION_ITEMS_PER_PAGE = 5;

export default function PerformanceView({ stats, transactions = [], stores = [], quotaBalance }) {
  const [period, setPeriod] = useState(7);
  const [currentPage, setCurrentPage] = useState(1);
  const [chartType, setChartType] = useState('transactions'); // 'transactions' or 'revenue'

  // Quota status helpers (aman / kritis — see QuotaBalanceResponse). "kritis" fires when
  // EITHER the token balance OR the days-remaining leg is low; status_reason says which,
  // so the banner below can show the matching message instead of one generic text.
  const quotaExhausted = (quotaBalance?.quota_balance ?? 0) <= 0;
  const quotaLow = !quotaExhausted && quotaBalance?.status === 'kritis';
  const quotaStatusReason = quotaBalance?.status_reason;
  const quotaExpiresLabel = quotaBalance?.quota_expires_at
    ? new Date(quotaBalance.quota_expires_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
    : null;
  const quotaLowBannerCopy = {
    expiry_soon: {
      title: 'Perpanjang Masa Aktif Dengan Top Up Kuota',
      body: 'Masa aktif paket Anda akan segera berakhir, segera top up agar notifikasi WhatsApp tetap terkirim.',
    },
    token_low: {
      title: 'Perpanjang Penggunaan Giftupoint Dengan Top Up Kuota',
      body: 'Sisa token Anda mulai menipis, segera top up agar notifikasi WhatsApp tetap terkirim.',
    },
    both: {
      title: 'Kuota & Masa Aktif Menipis, Segera Top Up',
      body: 'Sisa token dan masa aktif paket Anda sama-sama mulai menipis, segera top up agar notifikasi WhatsApp tetap terkirim.',
    },
  }[quotaStatusReason] || {
    title: 'Perpanjang Penggunaan Giftupoint Dengan Top Up Kuota',
    body: 'Sisa kuota Anda mulai menipis, segera top up agar notifikasi WhatsApp tetap terkirim.',
  };

  // "Customer Loyalty Insights & Analytics" (trend chart) is a Penglaris-and-up feature —
  // only unlocked once the owner has purchased at least Penglaris and still has quota left
  // (an expired/depleted plan doesn't keep it unlocked, same rule as backend tiering gate).
  const analyticsUnlocked = (quotaBalance?.quota_balance ?? 0) > 0 && quotaBalance?.quota_plan && quotaBalance.quota_plan !== 'pemikat';

  // Business Health Score — Primadona/Enterprise only. Fetched only when the plan qualifies,
  // since the backend 403s otherwise (require_plan_tier("primadona")).
  const healthScoreUnlocked = (quotaBalance?.quota_balance ?? 0) > 0 && (quotaBalance?.quota_plan === 'primadona' || quotaBalance?.quota_plan === 'enterprise');
  const [healthScore, setHealthScore] = useState(null);
  const [loadingHealthScore, setLoadingHealthScore] = useState(false);

  useEffect(() => {
    if (!healthScoreUnlocked) {
      setHealthScore(null);
      return;
    }
    let cancelled = false;
    setLoadingHealthScore(true);
    analyticsAPI.getHealthScore()
      .then((res) => { if (!cancelled) setHealthScore(res.data); })
      .catch(() => { if (!cancelled) setHealthScore(null); })
      .finally(() => { if (!cancelled) setLoadingHealthScore(false); });
    return () => { cancelled = true; };
  }, [healthScoreUnlocked]);

  const healthBandMeta = {
    sehat: { label: 'Sehat', color: 'text-green-600', bg: 'bg-green-500', track: 'bg-green-100' },
    berkembang: { label: 'Berkembang', color: 'text-amber-600', bg: 'bg-amber-500', track: 'bg-amber-100' },
    perlu_perhatian: { label: 'Perlu Perhatian', color: 'text-red-600', bg: 'bg-red-500', track: 'bg-red-100' },
  };

  const [exportingPdf, setExportingPdf] = useState(false);
  const handleExportSummary = async () => {
    setExportingPdf(true);
    try {
      // Backend renders a printable HTML document (no server-side PDF dependency) — open it
      // in a new tab so the merchant can use the browser's own "Print / Save as PDF".
      const res = await analyticsAPI.exportBusinessSummary();
      const blob = new Blob([res.data], { type: 'text/html' });
      const url = window.URL.createObjectURL(blob);
      window.open(url, '_blank');
    } catch (err) {
      alert('Gagal membuat dokumen ringkasan bisnis. Coba lagi.');
    } finally {
      setExportingPdf(false);
    }
  };

  // Redemption history state
  const [redemptions, setRedemptions] = useState([]);
  const [loadingRedemptions, setLoadingRedemptions] = useState(true);
  const [redemptionPage, setRedemptionPage] = useState(1);
  
  // Fetch redemption history
  useEffect(() => {
    const fetchRedemptions = async () => {
      try {
        setLoadingRedemptions(true);
        // Don't pass store_id - let backend filter by owner's stores automatically
        const response = await redemptionsAPI.getAll({ limit: 100 });
        setRedemptions(response.data || []);
      } catch (error) {
        setRedemptions([]);
      } finally {
        setLoadingRedemptions(false);
      }
    };
    fetchRedemptions();
  }, []);
  
  // Redemption pagination
  const redemptionTotalPages = Math.ceil(redemptions.length / REDEMPTION_ITEMS_PER_PAGE);
  const paginatedRedemptions = useMemo(() => {
    const startIndex = (redemptionPage - 1) * REDEMPTION_ITEMS_PER_PAGE;
    return redemptions.slice(startIndex, startIndex + REDEMPTION_ITEMS_PER_PAGE);
  }, [redemptions, redemptionPage]);
  
  // Helper for status badge
  const getStatusBadge = (status) => {
    switch (status?.toUpperCase()) {
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
            <CheckCircle className="w-3 h-3" />
            Selesai
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">
            <Clock className="w-3 h-3" />
            Menunggu
          </span>
        );
      case 'EXPIRED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
            <AlertCircle className="w-3 h-3" />
            Kadaluarsa
          </span>
        );
      case 'REJECTED':
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
            <XCircle className="w-3 h-3" />
            Ditolak
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
            {status || 'Unknown'}
          </span>
        );
    }
  };

  // Pagination calculations
  const totalPages = Math.ceil(transactions.length / ITEMS_PER_PAGE);
  const paginatedTransactions = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return transactions.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [transactions, currentPage]);

  // Calculate transaction trend based on selected period
  const chartData = useMemo(() => {
    const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    
    // Get today and create array for selected period
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Create array of days for the period
    const periodDays = [];
    for (let i = period - 1; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      
      // Format label based on period length
      let label;
      if (period <= 7) {
        label = days[date.getDay()];
      } else if (period <= 14) {
        label = `${date.getDate()}/${date.getMonth() + 1}`;
      } else {
        label = `${date.getDate()}`;
      }
      
      periodDays.push({
        date: date,
        label: label,
        count: 0,
        amount: 0
      });
    }

    // Count transactions for each day in period
    transactions?.forEach(tx => {
      try {
        const txDate = new Date(tx.created_at || tx.date);
        txDate.setHours(0, 0, 0, 0);
        
        // Find matching day in our period array
        const matchingDay = periodDays.find(d => 
          d.date.getTime() === txDate.getTime()
        );
        
        if (matchingDay) {
          matchingDay.count += 1;
          matchingDay.amount += tx.transaction_amount || 0;
        }
      } catch (e) {
        // Skip invalid dates
      }
    });

    return periodDays.map(d => ({ day: d.label, count: d.count, amount: d.amount }));
  }, [transactions, period]);

  const maxCount = Math.max(...chartData.map(d => d.count), 1);
  const maxAmount = Math.max(...chartData.map(d => d.amount), 1);

  // Calculate summary metrics
  const summaryMetrics = useMemo(() => {
    const totalVolume = chartData.reduce((a, b) => a + b.count, 0);
    const avgPerDay = (totalVolume / period).toFixed(1);
    
    const totalRevenue = chartData.reduce((a, b) => a + b.amount, 0);
    const avgRevenuePerDay = totalRevenue / period;

    // Calculate trend (comparing first half vs second half)
    const midPoint = Math.floor(period / 2);
    const firstHalf = chartData.slice(0, midPoint).reduce((a, b) => a + b.count, 0);
    const secondHalf = chartData.slice(midPoint).reduce((a, b) => a + b.count, 0);
    const trend = secondHalf >= firstHalf ? 'up' : 'down';
    const trendPercent = firstHalf > 0 ? (((secondHalf - firstHalf) / firstHalf) * 100).toFixed(1) : (secondHalf > 0 ? 100 : 0);
    
    // Revenue trend
    const firstHalfRevenue = chartData.slice(0, midPoint).reduce((a, b) => a + b.amount, 0);
    const secondHalfRevenue = chartData.slice(midPoint).reduce((a, b) => a + b.amount, 0);
    const revenueTrend = secondHalfRevenue >= firstHalfRevenue ? 'up' : 'down';
    const revenueTrendPercent = firstHalfRevenue > 0 ? (((secondHalfRevenue - firstHalfRevenue) / firstHalfRevenue) * 100).toFixed(1) : (secondHalfRevenue > 0 ? 100 : 0);

    return { totalVolume, avgPerDay, trend, trendPercent, totalRevenue, avgRevenuePerDay, revenueTrend, revenueTrendPercent };
  }, [chartData, period]);

  return (
    <div className="space-y-8">
      {/* Quota Status Banner */}
      {quotaLow && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-500 to-cyan-500 p-4 text-white shadow-lg">
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10 blur-xl"></div>
          <div className="relative flex items-center gap-4">
            <div className="flex-shrink-0 bg-white/20 rounded-xl p-3">
              <Gift className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg">{quotaLowBannerCopy.title}</h3>
              <p className="text-blue-100 text-sm">
                {quotaLowBannerCopy.body}
                {quotaExpiresLabel && (
                  <span className="font-bold ml-1">Aktif hingga {quotaExpiresLabel}</span>
                )}
              </p>
            </div>
            <div className="text-right hidden sm:block">
              <p className="text-3xl font-black">{quotaBalance?.quota_balance ?? 0}</p>
              <p className="text-xs text-blue-100">Token Tersisa</p>
            </div>
          </div>
        </div>
      )}

      {quotaExhausted && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-orange-500 to-red-500 p-4 text-white shadow-lg">
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10 blur-xl"></div>
          <div className="relative flex items-center gap-4">
            <div className="flex-shrink-0 bg-white/20 rounded-xl p-3">
              <Clock className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg">Kuota Habis</h3>
              <p className="text-orange-100 text-sm">
                Kuota token Anda telah habis. Top up kuota di tab Billing agar notifikasi WhatsApp tetap terkirim.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-purple via-violet-600 to-purple-700 p-4 sm:p-6 text-white shadow-xl">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-purple-400/20 blur-2xl"></div>
        <div className="relative">
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">Performance Dashboard</h1>
          <p className="mt-1 text-sm sm:text-base text-purple-100">Monitor your business metrics in real-time</p>
        </div>
      </div>

      {/* Business Health Score — Primadona/Enterprise only; Pemikat/Penglaris see an upsell card instead */}
      {!healthScoreUnlocked && (quotaBalance?.quota_plan === 'pemikat' || quotaBalance?.quota_plan === 'penglaris') && (
        <div className="bg-gradient-to-br from-brand-purple/5 to-violet-50 p-4 sm:p-6 rounded-2xl border-2 border-dashed border-brand-purple/20 flex items-center gap-4">
          <div className="flex-shrink-0 bg-brand-purple/10 rounded-xl p-3">
            <ShieldCheck className="w-6 h-6 text-brand-purple" />
          </div>
          <div>
            <h3 className="font-bold text-slate-800">Upgrade Ke Paket Primadona Untuk Melihat Skor Kesehatan Bisnis Anda</h3>
            <p className="text-sm text-slate-500 mt-0.5">Pantau kesehatan bisnis Anda lewat 4 indikator kunci — konsistensi omset, repeat-order, retensi pelanggan, dan rekam jejak.</p>
          </div>
        </div>
      )}

      {healthScoreUnlocked && (
        <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <ShieldCheck className="w-5 h-5 text-brand-purple" />
            <h3 className="font-bold text-slate-800">Business Health Score</h3>
            <span className="ml-auto text-[10px] font-bold text-violet-700 bg-violet-100 px-2 py-1 rounded-full uppercase tracking-wide">Primadona</span>
          </div>

          {loadingHealthScore ? (
            <div className="h-16 flex items-center justify-center text-sm text-slate-400">Menghitung skor&hellip;</div>
          ) : !healthScore || !healthScore.data_sufficient ? (
            <div className="flex items-center gap-3 bg-slate-50 border border-slate-100 rounded-xl p-4">
              <Clock className="w-5 h-5 text-slate-400 shrink-0" />
              <p className="text-sm text-slate-500">
                Belum cukup data untuk menghitung skor. Skor akan muncul setelah toko Anda memiliki riwayat transaksi minimal 60 hari.
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-4 sm:gap-6">
                <div className={`font-mono text-3xl sm:text-4xl font-black tabular-nums ${healthBandMeta[healthScore.band]?.color || 'text-slate-800'}`}>
                  {healthScore.score}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                      Skor Kesehatan Bisnis
                      <MetricTooltip text="Skor 0-100 yang merangkum kesehatan bisnis Anda dari 4 komponen di bawah. Band 'Sehat' (≥75), 'Berkembang' (50-74), atau 'Perlu Perhatian' (<50). Ini adalah indikator internal GiftuPoint, bukan penilaian kredit resmi dari OJK/SLIK atau lembaga keuangan manapun." />
                    </span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded ${healthBandMeta[healthScore.band]?.track || 'bg-slate-100'} ${healthBandMeta[healthScore.band]?.color || 'text-slate-600'}`}>
                      {healthBandMeta[healthScore.band]?.label || healthScore.band}
                    </span>
                  </div>
                  <div className={`h-1.5 rounded-full overflow-hidden ${healthBandMeta[healthScore.band]?.track || 'bg-slate-100'}`}>
                    <div
                      className={`h-full rounded-full ${healthBandMeta[healthScore.band]?.bg || 'bg-slate-400'}`}
                      style={{ width: `${healthScore.score}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="text-[9px] font-bold uppercase text-slate-400 tracking-wide inline-flex items-center gap-1">
                    Konsistensi Omset
                    <MetricTooltip text="Mengukur seberapa stabil omzet bulanan toko Anda dalam 6 bulan terakhir. Jika omzet Anda naik-turun drastis dari bulan ke bulan, skor ini akan rendah; jika omzetnya cenderung rata setiap bulan, skor ini tinggi. Skor 100 berarti omzet sangat stabil, skor mendekati 0 berarti sangat fluktuatif. (Bobot 30% dari skor total)" />
                  </div>
                  <p className="text-sm font-black text-slate-800 mt-1">{healthScore.components?.consistency_score ?? '-'}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="text-[9px] font-bold uppercase text-slate-400 tracking-wide inline-flex items-center gap-1">
                    Repeat-Order
                    <MetricTooltip text="Persentase transaksi dalam 6 bulan terakhir yang berasal dari pelanggan yang SUDAH PERNAH bertransaksi sebelumnya (bukan pelanggan baru). Semakin banyak pelanggan yang balik lagi berbelanja, semakin tinggi skor ini — indikator kuat bahwa program loyalitas Anda berhasil membuat pelanggan setia. (Bobot 30% dari skor total)" />
                  </div>
                  <p className="text-sm font-black text-slate-800 mt-1">{healthScore.components?.repeat_order_score ?? '-'}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="text-[9px] font-bold uppercase text-slate-400 tracking-wide inline-flex items-center gap-1">
                    Retensi Pelanggan
                    <MetricTooltip text="Dari semua pelanggan yang aktif berbelanja dalam 90 hari terakhir, berapa persen di antaranya masih aktif juga dalam 30 hari terakhir. Skor tinggi berarti pelanggan Anda tidak 'menghilang' setelah beberapa kali transaksi, mereka tetap kembali secara rutin. (Bobot 25% dari skor total)" />
                  </div>
                  <p className="text-sm font-black text-slate-800 mt-1">{healthScore.components?.retention_score ?? '-'}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                  <div className="text-[9px] font-bold uppercase text-slate-400 tracking-wide inline-flex items-center gap-1">
                    Rekam Jejak
                    <MetricTooltip text="Gabungan dari dua hal: usia akun GiftuPoint Anda (semakin lama berjalan, semakin tinggi, maksimal di 1 tahun) dan kelengkapan data profil toko seperti kategori usaha dan alamat. Melengkapi profil toko Anda bisa langsung menaikkan skor ini. (Bobot 15% dari skor total)" />
                  </div>
                  <p className="text-sm font-black text-slate-800 mt-1">{healthScore.components?.data_quality_score ?? '-'}</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-5 pt-4 border-t border-slate-100">
                <p className="text-[11px] text-slate-400 leading-relaxed max-w-md">
                  Skor ini adalah indikator internal GiftuPoint berdasarkan data transaksi Anda, bukan penilaian kredit resmi dari OJK/SLIK.
                </p>
                <button
                  onClick={handleExportSummary}
                  disabled={exportingPdf}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-purple text-white text-xs font-bold rounded-xl hover:bg-brand-purple/90 transition-all disabled:opacity-60 disabled:cursor-not-allowed shrink-0"
                >
                  {exportingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  Buat Ringkasan Bisnis (PDF)
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          // Map colors for v2.0 design
          const colorMap = {
            'bg-blue-500': { bg: 'bg-blue-50', icon: 'text-blue-500' },
            'bg-green-500': { bg: 'bg-green-50', icon: 'text-green-500' },
            'bg-purple-500': { bg: 'bg-orange-50', icon: 'text-orange-500' },
            'bg-pink-500': { bg: 'bg-purple-50', icon: 'text-brand-purple' },
          };
          const colors = colorMap[stat.color] || { bg: 'bg-slate-50', icon: 'text-slate-500' };
          
          return (
            <div
              key={index}
              className="stat-card group"
              style={{'--stat-color': stat.color.replace('bg-', '').includes('blue') ? '#3B82F6' : stat.color.includes('green') ? '#22C55E' : stat.color.includes('purple') ? '#8B5CF6' : stat.color.includes('pink') ? '#EC4899' : '#6366F1'}}
            >
              <div className={`w-10 h-10 sm:w-12 sm:h-12 ${colors.bg} rounded-xl flex items-center justify-center mb-3 sm:mb-4 shadow-sm transition-transform group-hover:scale-110`}>
                <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${colors.icon}`} />
              </div>
              <p className="text-[9px] sm:text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                {stat.name}
              </p>
              <p className="text-xl sm:text-3xl font-black text-slate-800 mt-1">
                {stat.value.toLocaleString('id-ID')}
              </p>
            </div>
          );
        })}
      </div>

      {/* Transaction Trend Chart — Penglaris and up */}
      {!analyticsUnlocked ? (
        <div className="relative overflow-hidden bg-white p-6 sm:p-10 rounded-2xl border border-slate-200/80 shadow-sm text-center">
          <div className="w-12 h-12 mx-auto mb-3 bg-violet-100 rounded-xl flex items-center justify-center">
            <BarChart3 className="w-6 h-6 text-brand-purple" />
          </div>
          <p className="font-bold text-slate-800 mb-1">Customer Loyalty Insights &amp; Analytics</p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Grafik tren transaksi &amp; omzet, perbandingan periode, dan insight lainnya tersedia mulai paket Penglaris.
          </p>
        </div>
      ) : (
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className="flex items-center gap-1 p-1.5 bg-slate-100 rounded-xl">
            <button 
              onClick={() => setChartType('transactions')}
              className={`px-4 py-2 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all duration-200 ${chartType === 'transactions' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <BarChart3 className="w-4 h-4" /> Transaksi
            </button>
            <button 
              onClick={() => setChartType('revenue')}
              className={`px-4 py-2 text-xs font-bold rounded-lg flex items-center gap-1.5 transition-all duration-200 ${chartType === 'revenue' ? 'bg-white shadow-sm text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}
            >
              <Banknote className="w-4 h-4" /> Omzet
            </button>
          </div>
          <div className="flex items-center gap-1 p-1.5 border-2 border-slate-200 rounded-xl bg-white">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setPeriod(opt.value)}
                className={`px-4 py-2 text-xs font-bold rounded-lg transition-all duration-200 ${
                  period === opt.value
                    ? 'bg-gradient-to-r from-brand-purple to-violet-600 text-white shadow-md shadow-purple-500/20'
                    : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bar Chart */}
        <div className="flex items-end justify-between gap-1 pt-4 overflow-x-auto" style={{ height: '200px' }}>
          {chartData.map((data, i) => {
            const value = chartType === 'transactions' ? data.count : data.amount;
            const maxValue = chartType === 'transactions' ? maxCount : maxAmount;
            const heightPx = maxValue > 0 ? (value / maxValue) * 160 : 0;
            const labelInterval = period <= 7 ? 1 : period <= 14 ? 2 : 5;
            const showLabel = i % labelInterval === 0 || i === chartData.length - 1;
            
            return (
              <div
                key={i}
                className="flex-1 flex flex-col items-center gap-2 justify-end"
                style={{ height: '100%', minWidth: period > 14 ? '12px' : '20px' }}
              >
                <div className="relative group w-full flex justify-center items-end" style={{ height: '160px' }}>
                  <div
                    className={`w-full ${period > 14 ? 'max-w-[16px]' : 'max-w-[40px]'} ${chartType === 'transactions' ? 'bg-gradient-to-t from-teal-500 to-brand-teal hover:from-teal-400 hover:to-teal-300' : 'bg-gradient-to-t from-emerald-500 to-green-400 hover:from-emerald-400 hover:to-green-300'} rounded-t-xl transition-all duration-500 cursor-pointer shadow-sm`}
                    style={{ height: `${Math.max(heightPx, 4)}px` }}
                  >
                    {/* Tooltip */}
                    <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[11px] py-2 px-4 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 shadow-xl font-bold">
                      {chartType === 'transactions' 
                        ? `${data.day}: ${data.count} Transaksi`
                        : `${data.day}: Rp ${data.amount.toLocaleString('id-ID')}`
                      }
                    </div>
                  </div>
                </div>
                <span className={`text-[10px] font-bold text-slate-400 ${showLabel ? '' : 'invisible'}`}>
                  {data.day}
                </span>
              </div>
            );
          })}
        </div>

        {/* Summary Metrics */}
        <div className="mt-6 sm:mt-8 grid grid-cols-2 gap-3 sm:gap-4">
          {chartType === 'transactions' ? (
            <>
              <div className="p-3 sm:p-4 bg-gradient-to-br from-slate-50 to-white border border-slate-100 rounded-xl">
                <div className="text-[9px] sm:text-[10px] font-bold uppercase text-slate-400 inline-flex items-center gap-1">
                  TOTAL TRANSAKSI
                  <MetricTooltip text={`Jumlah total transaksi dalam ${period} hari terakhir, dihitung langsung dari data transaksi toko Anda — bukan dari server, jadi selalu real-time sesuai apa yang tampil di grafik.`} />
                </div>
                <p className="text-xl sm:text-2xl font-black text-slate-800">{summaryMetrics.totalVolume}</p>
                <p className="text-[10px] sm:text-xs text-slate-400 font-semibold">{period} hari terakhir</p>
              </div>
              <div className="p-3 sm:p-4 border border-slate-100 rounded-xl">
                <div className="text-[9px] sm:text-[10px] font-bold uppercase text-slate-400 inline-flex items-center gap-1">
                  RATA-RATA / HARI
                  <MetricTooltip text={`Rata-rata jumlah transaksi per hari dalam ${period} hari terakhir. Angka persentase di bawah membandingkan paruh KEDUA periode dengan paruh PERTAMA periode yang sama (bukan dibandingkan minggu lalu) — jadi angka seperti -100% berarti tidak ada transaksi sama sekali di paruh kedua periode ini, bukan berarti bisnis Anda turun drastis dibanding sebelumnya.`} />
                </div>
                <p className="text-xl sm:text-2xl font-black text-slate-800">{summaryMetrics.avgPerDay}</p>
                <p className={`text-[10px] sm:text-xs font-bold ${summaryMetrics.trend === 'up' ? 'text-green-500' : 'text-red-500'}`}>
                  {summaryMetrics.trend === 'up' ? '+' : ''}{summaryMetrics.trendPercent}%
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="p-3 sm:p-4 bg-gradient-to-br from-emerald-50 to-white border border-emerald-100 rounded-xl">
                <p className="text-[9px] sm:text-[10px] font-bold uppercase text-slate-400">TOTAL OMZET</p>
                <p className="text-lg sm:text-xl font-black text-slate-800">Rp {summaryMetrics.totalRevenue.toLocaleString('id-ID')}</p>
                <p className="text-[10px] sm:text-xs text-slate-400 font-semibold">{period} hari terakhir</p>
              </div>
              <div className="p-3 sm:p-4 border border-emerald-100 rounded-xl">
                <p className="text-[9px] sm:text-[10px] font-bold uppercase text-slate-400">RATA-RATA / HARI</p>
                <p className="text-lg sm:text-xl font-black text-slate-800">Rp {Math.round(summaryMetrics.avgRevenuePerDay).toLocaleString('id-ID')}</p>
                <p className={`text-[10px] sm:text-xs font-bold ${summaryMetrics.revenueTrend === 'up' ? 'text-green-500' : 'text-red-500'}`}>
                  {summaryMetrics.revenueTrend === 'up' ? '+' : ''}{summaryMetrics.revenueTrendPercent}%
                </p>
              </div>
            </>
          )}
        </div>
      </div>
      )}

      {/* Recent Transactions */}
      <div className="table-brutalist-wrapper">
        <div className="section-brutalist-header">
          <h3 className="text-lg font-black">Recent Transactions</h3>
          <p className="text-xs font-semibold text-brand-teal mt-0.5">Aktivitas pelanggan terkini</p>
        </div>

        <div className="overflow-x-auto">
          {transactions && transactions.length > 0 ? (
            <>
              {/* Mobile Card View */}
              <div className="md:hidden divide-y divide-slate-100">
                {paginatedTransactions.map((tx, index) => (
                  <div key={tx.id || index} className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        {tx.customer_name ? (
                          <p className="font-bold text-slate-800">{tx.customer_name}</p>
                        ) : (
                          <p className="font-medium text-slate-400 italic">Deleted Customer</p>
                        )}
                        <p className="text-xs text-slate-400">
                          {new Date(tx.created_at || tx.date).toLocaleDateString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </div>
                      <span className="badge-modern badge-purple text-xs">
                        +{tx.points_earned || 0} pts
                      </span>
                    </div>
                    <p className="font-bold text-slate-800 text-sm">
                      Rp {(tx.transaction_amount || 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <table className="w-full table-brutalist hidden md:table">
                <thead>
                  <tr>
                    <th className="text-left">Date</th>
                    <th className="text-left">Customer</th>
                    <th className="text-left">Amount</th>
                    <th className="text-left">Points</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedTransactions.map((tx, index) => (
                    <tr key={tx.id || index}>
                      <td className="text-slate-500 font-semibold text-sm">
                        {new Date(tx.created_at || tx.date).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td>
                        {tx.customer_name ? (
                          <p className="font-bold text-slate-800 text-sm">{tx.customer_name}</p>
                        ) : (
                          <p className="font-medium text-slate-400 italic text-sm">Deleted Customer</p>
                        )}
                      </td>
                      <td className="font-bold text-slate-800 text-sm">
                        Rp {(tx.transaction_amount || 0).toLocaleString('id-ID')}
                      </td>
                      <td>
                        <span className="badge-modern badge-purple">
                          +{tx.points_earned || 0} pts
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="p-4 border-t border-slate-100 flex justify-between items-center bg-slate-50/50">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-2.5 rounded-xl hover:bg-white hover:shadow-sm disabled:opacity-50 transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-bold text-slate-500">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2.5 rounded-xl hover:bg-white hover:shadow-sm disabled:opacity-50 transition-all"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="p-12 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-slate-100 to-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner">
                <TrendingUp className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-slate-600 font-bold">Belum ada transaksi</p>
              <p className="text-sm text-slate-400 mt-2">
                Transaksi akan muncul di sini setelah pelanggan melakukan pembelian
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Redemption History */}
      <div className="table-brutalist-wrapper">
        <div className="section-brutalist-header">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-brand-purple" />
            <h3 className="text-lg font-black">Redemption History</h3>
          </div>
          <p className="text-xs font-semibold text-brand-teal mt-0.5">All reward redemptions by customers</p>
        </div>

        <div className="overflow-x-auto">
          {loadingRedemptions ? (
            <div className="p-12 text-center">
              <div className="inline-block w-8 h-8 border-2 border-purple-200 border-t-purple-600 rounded-full animate-spin"></div>
              <p className="text-slate-500 text-sm mt-3">Loading redemption history...</p>
            </div>
          ) : redemptions.length > 0 ? (
            <>
              {/* Mobile View */}
              <div className="md:hidden divide-y divide-slate-100">
                {paginatedRedemptions.map((redemption) => (
                  <div key={redemption.id} className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        {redemption.customer_name ? (
                          <p className="font-bold text-slate-800">{redemption.customer_name}</p>
                        ) : (
                          <p className="font-medium text-slate-400 italic">Deleted Customer</p>
                        )}
                        <p className="text-sm text-slate-500">{redemption.reward_name || 'Reward'}</p>
                      </div>
                      {getStatusBadge(redemption.status)}
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-brand-purple font-bold">-{redemption.points_used?.toLocaleString() || 0} pts</span>
                      <span className="text-slate-400 text-xs">
                        {redemption.created_at
                          ? new Date(redemption.created_at).toLocaleDateString('id-ID', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '-'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table */}
              <table className="w-full table-brutalist hidden md:table">
                <thead>
                  <tr>
                    <th className="text-left">Date</th>
                    <th className="text-left">Customer</th>
                    <th className="text-left">Reward</th>
                    <th className="text-left">Points</th>
                    <th className="text-left">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRedemptions.map((redemption) => (
                    <tr key={redemption.id}>
                      <td className="text-slate-500 font-semibold text-sm">
                        {redemption.created_at
                          ? new Date(redemption.created_at).toLocaleDateString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })
                          : '-'}
                      </td>
                      <td>
                        {redemption.customer_name ? (
                          <p className="font-bold text-slate-800 text-sm">{redemption.customer_name}</p>
                        ) : (
                          <p className="font-medium text-slate-400 italic text-sm">Deleted Customer</p>
                        )}
                      </td>
                      <td>
                        <p className="font-medium text-slate-600 text-sm">
                          {redemption.reward_name || 'Reward'}
                        </p>
                      </td>
                      <td>
                        <span className="badge-modern bg-purple-100 text-purple-700">
                          -{redemption.points_used?.toLocaleString() || 0} pts
                        </span>
                      </td>
                      <td>
                        {getStatusBadge(redemption.status)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              {redemptionTotalPages > 1 && (
                <div className="p-4 border-t border-slate-100 flex justify-between items-center bg-slate-50/50">
                  <button
                    onClick={() => setRedemptionPage(p => Math.max(1, p - 1))}
                    disabled={redemptionPage === 1}
                    className="p-2.5 rounded-xl hover:bg-white hover:shadow-sm disabled:opacity-50 transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-bold text-slate-500">
                    Page {redemptionPage} of {redemptionTotalPages}
                  </span>
                  <button
                    onClick={() => setRedemptionPage(p => Math.min(redemptionTotalPages, p + 1))}
                    disabled={redemptionPage === redemptionTotalPages}
                    className="p-2.5 rounded-xl hover:bg-white hover:shadow-sm disabled:opacity-50 transition-all"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="p-12 text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-purple-50 to-slate-50 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-inner">
                <Gift className="w-8 h-8 text-purple-300" />
              </div>
              <p className="text-slate-600 font-bold">No redemptions yet</p>
              <p className="text-sm text-slate-400 mt-2">
                Customer reward redemptions will appear here
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
