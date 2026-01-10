import { useMemo, useState } from 'react';
import { TrendingUp, TrendingDown, ChevronLeft, ChevronRight } from 'lucide-react';

// Period options
const PERIOD_OPTIONS = [
  { value: 7, label: '7 Hari' },
  { value: 14, label: '14 Hari' },
  { value: 30, label: '30 Hari' },
];

const ITEMS_PER_PAGE = 10;

export default function PerformanceView({ stats, transactions = [] }) {
  const [period, setPeriod] = useState(7);
  const [currentPage, setCurrentPage] = useState(1);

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
        count: 0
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
        }
      } catch (e) {
        // Skip invalid dates
      }
    });

    return periodDays.map(d => ({ day: d.label, count: d.count }));
  }, [transactions, period]);

  const maxCount = Math.max(...chartData.map(d => d.count), 1);

  // Calculate summary metrics
  const summaryMetrics = useMemo(() => {
    const totalVolume = chartData.reduce((a, b) => a + b.count, 0);
    const avgPerDay = (totalVolume / period).toFixed(1);

    // Calculate trend (comparing first half vs second half)
    const midPoint = Math.floor(period / 2);
    const firstHalf = chartData.slice(0, midPoint).reduce((a, b) => a + b.count, 0);
    const secondHalf = chartData.slice(midPoint).reduce((a, b) => a + b.count, 0);
    const trend = secondHalf >= firstHalf ? 'up' : 'down';
    const trendPercent = firstHalf > 0 ? (((secondHalf - firstHalf) / firstHalf) * 100).toFixed(1) : (secondHalf > 0 ? 100 : 0);

    return { totalVolume, avgPerDay, trend, trendPercent };
  }, [chartData, period]);

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={index}
              className="bg-white rounded-3xl shadow-xl border border-slate-100 p-6 hover:shadow-2xl transition-all duration-300 hover:scale-[1.02]"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`${stat.color} p-3 rounded-2xl shadow-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
              <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
                {stat.name}
              </p>
              <p className="text-3xl font-black text-slate-800 mt-2">
                {stat.value.toLocaleString('id-ID')}
              </p>
            </div>
          );
        })}
      </div>

      {/* Transaction Trend Chart */}
      <div className="bg-white p-6 md:p-8 rounded-3xl shadow-xl border border-slate-100">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div>
            <h3 className="text-2xl font-black text-slate-800">Transaction Trend</h3>
            <p className="text-sm text-slate-500 mt-1">
              Data kunjungan pelanggan {period} hari terakhir
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Period Selector */}
            <div className="flex bg-slate-100 rounded-full p-1">
              {PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setPeriod(opt.value)}
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                    period === opt.value
                      ? 'bg-white text-slate-800 shadow-sm'
                      : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {/* Trend Indicator */}
            <div className="bg-emerald-50 px-4 py-2 rounded-full border border-emerald-100 flex items-center gap-2">
              {summaryMetrics.trend === 'up' ? (
                <TrendingUp className="w-4 h-4 text-emerald-600" />
              ) : (
                <TrendingDown className="w-4 h-4 text-red-600" />
              )}
              <span className={`text-xs font-bold ${summaryMetrics.trend === 'up' ? 'text-emerald-600' : 'text-red-600'}`}>
                {summaryMetrics.trendPercent}%
              </span>
            </div>
          </div>
        </div>

        {/* Bar Chart */}
        <div className="flex items-end justify-between gap-1 pt-4 overflow-x-auto" style={{ height: '200px' }}>
          {chartData.map((data, i) => {
            const heightPx = maxCount > 0 ? (data.count / maxCount) * 160 : 0; // 160px max height for bars
            // Show label every N items based on period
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
                    className={`w-full ${period > 14 ? 'max-w-[16px]' : 'max-w-[40px]'} bg-gradient-to-t from-emerald-500 to-emerald-400 rounded-t-lg transition-all duration-500 hover:from-emerald-400 hover:to-emerald-300 cursor-pointer shadow-md`}
                    style={{ height: `${Math.max(heightPx, 4)}px` }}
                  >
                    {/* Tooltip */}
                    <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-800 text-white text-[10px] py-1.5 px-3 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 shadow-xl">
                      {data.day}: {data.count} Transaksi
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
        <div className="mt-8 grid grid-cols-2 gap-4">
          <div className="p-4 bg-slate-50 rounded-2xl">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
              Total Volume
            </p>
            <p className="text-2xl font-black text-slate-800 mt-1">
              {summaryMetrics.totalVolume}
            </p>
          </div>
          <div className="p-4 bg-slate-50 rounded-2xl">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">
              Rerata/Hari
            </p>
            <p className="text-2xl font-black text-slate-800 mt-1">
              {summaryMetrics.avgPerDay}
            </p>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
          <h3 className="text-xl font-black text-slate-800">Recent Transactions</h3>
          <p className="text-sm text-slate-500 mt-1">
            Aktivitas pelanggan terkini di toko Anda
          </p>
        </div>

        <div className="overflow-x-auto">
          {transactions && transactions.length > 0 ? (
            <>
              <table className="w-full">
                <thead>
                  <tr className="bg-slate-50/50 text-left border-b border-slate-100">
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase">
                      Date
                    </th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase">
                      Customer
                    </th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase">
                      Amount
                    </th>
                    <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase">
                      Points
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {paginatedTransactions.map((tx, index) => (
                    <tr
                      key={tx.id || index}
                      className="hover:bg-slate-50/80 transition-all"
                    >
                      <td className="px-6 py-4 text-sm text-slate-600">
                        {new Date(tx.created_at || tx.date).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="px-6 py-4">
                        {tx.customer_name ? (
                          <>
                            <p className="font-bold text-slate-800 text-sm">
                              {tx.customer_name}
                            </p>
                            <p className="text-xs text-slate-400">
                              {tx.customer_whatsapp || '-'}
                            </p>
                          </>
                        ) : (
                          <p className="font-medium text-slate-400 text-sm italic">
                            Deleted Customer
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <p className="font-bold text-slate-800">
                          Rp {(tx.transaction_amount || 0).toLocaleString('id-ID')}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-600 border border-emerald-100">
                          +{tx.points_earned || 0} Poin
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50/50">
                  <p className="text-sm text-slate-500">
                    Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, transactions.length)} of {transactions.length} transactions
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4 text-slate-600" />
                    </button>
                    <span className="px-4 py-2 text-sm font-semibold text-slate-700">
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight className="w-4 h-4 text-slate-600" />
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="p-12 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-slate-500 font-semibold">Belum ada transaksi</p>
              <p className="text-sm text-slate-400 mt-2">
                Transaksi akan muncul di sini setelah pelanggan melakukan pembelian
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
