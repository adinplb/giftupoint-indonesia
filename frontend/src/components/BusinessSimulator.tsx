import React, { useState, useEffect } from 'react';

interface SimulationResult {
  monthlyRevenue: number;
  withoutGiftupoint: {
    repeatRate: number;
    repeatRevenue: number;
    customerDatabase: number;
  };
  withGiftupoint: {
    repeatRate: number;
    repeatRevenue: number;
    customerDatabase: number;
    additionalRevenue: number;
    annualAdditionalRevenue: number;
    giftuPointCost: number;
    netProfit: number;
    roi: number;
  };
  alternatives: {
    marketingTeam: {
      monthlyCost: number;
      annualCost: number;
      estimatedImpact: string;
    };
    digitalAds: {
      monthlyCost: number;
      annualCost: number;
      estimatedImpact: string;
    };
    traditionalLoyalty: {
      monthlyCost: number;
      annualCost: number;
      estimatedImpact: string;
    };
  };
}

const BusinessSimulator: React.FC = () => {
  const [monthlyRevenue, setMonthlyRevenue] = useState<number>(30000000); // Default 30 juta
  const [result, setResult] = useState<SimulationResult | null>(null);

  useEffect(() => {
    calculateImpact(monthlyRevenue);
  }, [monthlyRevenue]);

  const calculateImpact = (revenue: number) => {
    // Assumptions based on industry standards
    const baseRepeatRate = 0.2; // 20% without loyalty program
    const giftuPointRepeatRate = 0.45; // 45% with GiftuPoint (after 6 months)
    const avgTransactionCount = revenue / 35000; // Avg transaction Rp 35,000
    const giftuPointFeePercentage = 0.02; // 2% of transaction

    // Without GiftuPoint
    const repeatRevenueWithout = revenue * baseRepeatRate;

    // With GiftuPoint
    const repeatRevenueWith = revenue * giftuPointRepeatRate;
    const additionalRevenue = repeatRevenueWith - repeatRevenueWithout;
    const annualAdditionalRevenue = additionalRevenue * 12;

    // GiftuPoint costs only on additional revenue generated
    const giftuPointMonthlyCost = repeatRevenueWith * giftuPointFeePercentage;
    const giftuPointAnnualCost = giftuPointMonthlyCost * 12;

    const netProfit = annualAdditionalRevenue - giftuPointAnnualCost;
    const roi = giftuPointAnnualCost > 0 ? annualAdditionalRevenue / giftuPointAnnualCost : 0;

    // Customer database estimation (1 customer per 2 transactions on average)
    const monthlyCustomers = avgTransactionCount / 2;
    const customerDatabaseSize = Math.floor(monthlyCustomers * 6); // 6 months accumulation

    // Alternatives comparison
    const alternatives = {
      marketingTeam: {
        monthlyCost: 8000000, // Rp 8 juta/month for 1 marketing staff
        annualCost: 96000000,
        estimatedImpact: '10-15% revenue increase (uncertain, needs 6-12 months)',
      },
      digitalAds: {
        monthlyCost: revenue * 0.05, // 5% of revenue for digital ads
        annualCost: revenue * 0.05 * 12,
        estimatedImpact: '5-10% new customer acquisition (not retention)',
      },
      traditionalLoyalty: {
        monthlyCost: 1500000, // Rp 1.5 juta/month subscription
        annualCost: 18000000,
        estimatedImpact: '15-25% repeat rate (fixed cost, no ownership)',
      },
    };

    setResult({
      monthlyRevenue: revenue,
      withoutGiftupoint: {
        repeatRate: baseRepeatRate,
        repeatRevenue: repeatRevenueWithout,
        customerDatabase: 0,
      },
      withGiftupoint: {
        repeatRate: giftuPointRepeatRate,
        repeatRevenue: repeatRevenueWith,
        customerDatabase: customerDatabaseSize,
        additionalRevenue,
        annualAdditionalRevenue,
        giftuPointCost: giftuPointAnnualCost,
        netProfit,
        roi,
      },
      alternatives,
    });
  };

  const formatCurrency = (amount: number): string => {
    if (amount >= 1000000) {
      return `Rp ${(amount / 1000000).toFixed(1)} Jt`;
    }
    return `Rp ${(amount / 1000).toFixed(0)} Rb`;
  };

  const formatPercentage = (value: number): string => {
    return `${(value * 100).toFixed(0)}%`;
  };

  return (
    <div className="bg-white rounded-xl shadow-2xl p-4 sm:p-6 md:p-8 max-w-6xl mx-auto">
      <div className="text-center mb-6 sm:mb-8">
        <h3 className="text-xl sm:text-2xl md:text-3xl font-heading font-bold text-gray-900 mb-2 sm:mb-3">
          Simulasi Dampak Bisnis GiftuPoint
        </h3>
        <p className="text-sm sm:text-base text-gray-600 font-body px-2">
          Lihat bagaimana GiftuPoint dapat meningkatkan retensi pelanggan dan revenue bisnis Anda
        </p>
      </div>

      {/* Input Section */}
      <div className="bg-gradient-to-br from-giftu-purple/20 to-accent-mint/20 rounded-xl p-4 sm:p-6 mb-6 sm:mb-8">
        <label className="block text-gray-700 font-heading font-semibold mb-3 text-sm sm:text-base">
          Masukkan Omzet Bulanan Anda:
        </label>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-4">
          <div className="flex items-center gap-2 flex-1">
            <span className="text-lg sm:text-2xl font-body font-bold text-gray-700">Rp</span>
            <input
              type="number"
              value={monthlyRevenue}
              onChange={(e) => setMonthlyRevenue(Number(e.target.value))}
              className="flex-1 px-4 sm:px-6 py-3 sm:py-4 text-lg sm:text-2xl font-body font-bold border-2 border-giftu-purple rounded-lg focus:outline-none focus:ring-2 focus:ring-giftu-purple focus:border-transparent w-full"
              step="1000000"
              min="1000000"
            />
          </div>
          <span className="text-sm sm:text-xl font-body text-gray-600 text-center sm:text-left">/bulan</span>
        </div>
        <div className="mt-3 flex gap-2 flex-wrap justify-center sm:justify-start">
          <button
            onClick={() => setMonthlyRevenue(30000000)}
            className="px-3 sm:px-4 py-2 bg-white border border-giftu-purple rounded-lg hover:bg-giftu-purple/10 transition font-body text-xs sm:text-sm active:scale-95"
          >
            30 Jt
          </button>
          <button
            onClick={() => setMonthlyRevenue(50000000)}
            className="px-3 sm:px-4 py-2 bg-white border border-giftu-purple rounded-lg hover:bg-giftu-purple/10 transition font-body text-xs sm:text-sm active:scale-95"
          >
            50 Jt
          </button>
          <button
            onClick={() => setMonthlyRevenue(100000000)}
            className="px-3 sm:px-4 py-2 bg-white border border-giftu-purple rounded-lg hover:bg-giftu-purple/10 transition font-body text-xs sm:text-sm active:scale-95"
          >
            100 Jt
          </button>
          <button
            onClick={() => setMonthlyRevenue(200000000)}
            className="px-3 sm:px-4 py-2 bg-white border border-giftu-purple rounded-lg hover:bg-giftu-purple/10 transition font-body text-xs sm:text-sm active:scale-95"
          >
            200 Jt
          </button>
        </div>
      </div>

      {result && (
        <>
          {/* Comparison Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
            {/* Without GiftuPoint */}
            <div className="bg-gray-50 border-2 border-gray-300 rounded-xl p-4 sm:p-6">
              <div className="flex items-center mb-3 sm:mb-4">
                <span className="text-2xl sm:text-3xl mr-2 sm:mr-3">❌</span>
                <h4 className="text-base sm:text-xl font-heading font-bold text-gray-800">Tanpa Program Loyalitas</h4>
              </div>
              <div className="space-y-2 sm:space-y-3 font-body text-sm sm:text-base">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Repeat Purchase Rate</span>
                  <span className="font-bold text-xl sm:text-2xl text-gray-700">
                    {formatPercentage(result.withoutGiftupoint.repeatRate)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Revenue dari Repeat</span>
                  <span className="font-bold text-base sm:text-xl text-gray-700">
                    {formatCurrency(result.withoutGiftupoint.repeatRevenue)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Database Pelanggan</span>
                  <span className="font-bold text-base sm:text-xl text-red-600">Tidak Ada</span>
                </div>
                <div className="flex justify-between items-center pt-2 sm:pt-3 border-t border-gray-300">
                  <span className="text-gray-600">Revenue/Tahun</span>
                  <span className="font-bold text-base sm:text-xl text-gray-700">
                    {formatCurrency(result.withoutGiftupoint.repeatRevenue * 12)}
                  </span>
                </div>
              </div>
            </div>

            {/* With GiftuPoint */}
            <div className="bg-gradient-to-br from-expressive-green/20 to-accent-mint/30 border-2 border-expressive-green rounded-xl p-4 sm:p-6">
              <div className="flex items-center mb-3 sm:mb-4">
                <span className="text-2xl sm:text-3xl mr-2 sm:mr-3">✅</span>
                <h4 className="text-base sm:text-xl font-heading font-bold text-expressive-green">Dengan GiftuPoint</h4>
              </div>
              <div className="space-y-2 sm:space-y-3 font-body text-sm sm:text-base">
                <div className="flex justify-between items-center">
                  <span className="text-gray-700">Repeat Purchase Rate</span>
                  <span className="font-bold text-xl sm:text-2xl text-expressive-green">
                    {formatPercentage(result.withGiftupoint.repeatRate)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-700">Revenue dari Repeat</span>
                  <span className="font-bold text-base sm:text-xl text-expressive-green">
                    {formatCurrency(result.withGiftupoint.repeatRevenue)}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-700">Database Pelanggan</span>
                  <span className="font-bold text-base sm:text-xl text-expressive-green">
                    {result.withGiftupoint.customerDatabase.toLocaleString('id-ID')}+ kontak
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 sm:pt-3 border-t border-expressive-green/30">
                  <span className="text-gray-700">Revenue/Tahun</span>
                  <span className="font-bold text-base sm:text-xl text-expressive-green">
                    {formatCurrency(result.withGiftupoint.repeatRevenue * 12)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* ROI Calculation */}
          <div className="bg-gradient-to-br from-giftu-purple to-accent-mint text-white rounded-xl p-4 sm:p-6 md:p-8 mb-6 sm:mb-8">
            <h4 className="text-xl sm:text-2xl font-heading font-bold mb-4 sm:mb-6 text-center">Kalkulasi ROI GiftuPoint</h4>
            <div className="space-y-3 sm:space-y-4 max-w-3xl mx-auto font-body">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 text-sm sm:text-lg">
                <span className="opacity-90">(A) Tambahan Revenue/Tahun</span>
                <span className="font-bold text-xl sm:text-2xl">
                  + {formatCurrency(result.withGiftupoint.annualAdditionalRevenue)}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 text-sm sm:text-lg">
                <span className="opacity-90">(B) Biaya GiftuPoint/Tahun (2%)</span>
                <span className="font-bold text-xl sm:text-2xl">
                  - {formatCurrency(result.withGiftupoint.giftuPointCost)}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 text-sm sm:text-lg border-t-2 border-white/30 pt-3 sm:pt-4">
                <span className="font-semibold">(C) Net Profit Tambahan (A-B)</span>
                <span className="font-bold text-2xl sm:text-3xl">
                  = {formatCurrency(result.withGiftupoint.netProfit)}
                </span>
              </div>
            </div>

            <div className="mt-6 sm:mt-8 bg-expressive-yellow rounded-xl p-4 sm:p-6 text-center">
              <p className="text-gray-900 font-body font-semibold mb-2 text-sm sm:text-base">ROI = Revenue / Biaya</p>
              <p className="text-4xl sm:text-5xl md:text-6xl font-heading font-bold text-gray-900">
                {result.withGiftupoint.roi.toFixed(1)}x
              </p>
              <p className="text-gray-900 font-body mt-2 text-xs sm:text-base">
                Setiap Rp 1 yang dikeluarkan menghasilkan Rp {result.withGiftupoint.roi.toFixed(0)}
              </p>
            </div>
          </div>

          {/* Alternatives Comparison - Mobile Card Layout */}
          <div className="bg-gray-50 rounded-xl p-4 sm:p-6">
            <h4 className="text-xl sm:text-2xl font-heading font-bold text-gray-900 mb-4 sm:mb-6 text-center">
              Bandingkan dengan Alternatif Lain
            </h4>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full font-body">
                <thead>
                  <tr className="border-b-2 border-gray-300">
                    <th className="text-left py-3 px-4 font-heading font-semibold">Marketing Tools</th>
                    <th className="text-right py-3 px-4 font-heading font-semibold">Biaya/Tahun</th>
                    <th className="text-right py-3 px-4 font-heading font-semibold">Estimasi Dampak</th>
                    <th className="text-right py-3 px-4 font-heading font-semibold">ROI</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-gray-200 hover:bg-gray-100">
                    <td className="py-4 px-4">
                      <div className="font-semibold text-gray-800">Hiring Marketing Team</div>
                      <div className="text-sm text-gray-600">1 staff marketing full-time</div>
                    </td>
                    <td className="text-right py-4 px-4 font-bold text-expressive-coral">
                      {formatCurrency(result.alternatives.marketingTeam.annualCost)}
                    </td>
                    <td className="text-right py-4 px-4 text-sm text-gray-600">
                      {result.alternatives.marketingTeam.estimatedImpact}
                    </td>
                    <td className="text-right py-4 px-4 font-bold text-gray-700">1-2x</td>
                  </tr>
                  <tr className="border-b border-gray-200 hover:bg-gray-100">
                    <td className="py-4 px-4">
                      <div className="font-semibold text-gray-800">Digital Advertising</div>
                      <div className="text-sm text-gray-600">Facebook Ads, Google Ads, Instagram</div>
                    </td>
                    <td className="text-right py-4 px-4 font-bold text-expressive-coral">
                      {formatCurrency(result.alternatives.digitalAds.annualCost)}
                    </td>
                    <td className="text-right py-4 px-4 text-sm text-gray-600">
                      {result.alternatives.digitalAds.estimatedImpact}
                    </td>
                    <td className="text-right py-4 px-4 font-bold text-gray-700">0.5-1.5x</td>
                  </tr>
                  <tr className="border-b border-gray-200 hover:bg-gray-100">
                    <td className="py-4 px-4">
                      <div className="font-semibold text-gray-800">Traditional Loyalty App</div>
                      <div className="text-sm text-gray-600">Subscription-based (Rp 1.5jt/bulan)</div>
                    </td>
                    <td className="text-right py-4 px-4 font-bold text-expressive-coral">
                      {formatCurrency(result.alternatives.traditionalLoyalty.annualCost)}
                    </td>
                    <td className="text-right py-4 px-4 text-sm text-gray-600">
                      {result.alternatives.traditionalLoyalty.estimatedImpact}
                    </td>
                    <td className="text-right py-4 px-4 font-bold text-gray-700">2-3x</td>
                  </tr>
                  <tr className="bg-gradient-to-r from-giftu-purple/20 to-accent-mint/20 font-bold">
                    <td className="py-4 px-4">
                      <div className="font-bold text-giftu-purple text-lg flex items-center">
                        <span className="mr-2">⭐</span> GiftuPoint
                      </div>
                      <div className="text-sm text-gray-700 font-normal">Customer Retention via WhatsApp</div>
                    </td>
                    <td className="text-right py-4 px-4 font-bold text-expressive-green text-lg">
                      {formatCurrency(result.withGiftupoint.giftuPointCost)}
                    </td>
                    <td className="text-right py-4 px-4 text-sm font-normal text-gray-700">
                      25% repeat rate increase (proven)
                    </td>
                    <td className="text-right py-4 px-4 font-bold text-expressive-green text-2xl">
                      {result.withGiftupoint.roi.toFixed(1)}x
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Mobile Card Layout */}
            <div className="md:hidden space-y-4">
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <div className="font-semibold text-gray-800 mb-2">Hiring Marketing Team</div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Biaya/Tahun:</span>
                  <span className="font-bold text-expressive-coral">{formatCurrency(result.alternatives.marketingTeam.annualCost)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">ROI:</span>
                  <span className="font-bold text-gray-700">1-2x</span>
                </div>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <div className="font-semibold text-gray-800 mb-2">Digital Advertising</div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Biaya/Tahun:</span>
                  <span className="font-bold text-expressive-coral">{formatCurrency(result.alternatives.digitalAds.annualCost)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">ROI:</span>
                  <span className="font-bold text-gray-700">0.5-1.5x</span>
                </div>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <div className="font-semibold text-gray-800 mb-2">Traditional Loyalty App</div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Biaya/Tahun:</span>
                  <span className="font-bold text-expressive-coral">{formatCurrency(result.alternatives.traditionalLoyalty.annualCost)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">ROI:</span>
                  <span className="font-bold text-gray-700">2-3x</span>
                </div>
              </div>
              <div className="bg-gradient-to-r from-giftu-purple/20 to-accent-mint/20 border-2 border-expressive-green rounded-lg p-4">
                <div className="font-bold text-giftu-purple text-lg flex items-center mb-2">
                  <span className="mr-2">⭐</span> GiftuPoint
                </div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-700">Biaya/Tahun:</span>
                  <span className="font-bold text-expressive-green">{formatCurrency(result.withGiftupoint.giftuPointCost)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-700">ROI:</span>
                  <span className="font-bold text-expressive-green text-xl">{result.withGiftupoint.roi.toFixed(1)}x</span>
                </div>
              </div>
            </div>

            <div className="mt-4 sm:mt-6 bg-gradient-to-r from-expressive-green/20 to-accent-mint/20 border-l-4 border-expressive-green p-3 sm:p-4 rounded">
              <p className="text-xs sm:text-sm text-gray-700 font-body">
                <span className="font-bold">Catatan:</span> GiftuPoint adalah customer retention tool dengan model pay-per-success.
                Anda hanya bayar 2% saat ada transaksi repeat customer. Tidak ada biaya tetap bulanan.
              </p>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default BusinessSimulator;
