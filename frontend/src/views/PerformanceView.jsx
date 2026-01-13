import { useMemo, useState } from 'react';
import { TrendingUp, TrendingDown, ChevronLeft, ChevronRight, Landmark, Users, Wallet } from 'lucide-react';

// Period options
const PERIOD_OPTIONS = [
  { value: 7, label: '7 Hari' },
  { value: 14, label: '14 Hari' },
  { value: 30, label: '30 Hari' },
];

const ITEMS_PER_PAGE = 5;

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
              className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300"
            >
              <div className={`w-10 h-10 ${colors.bg} rounded-xl flex items-center justify-center mb-4`}>
                <Icon className={`w-5 h-5 ${colors.icon}`} />
              </div>
              <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                {stat.name}
              </p>
              <p className="text-3xl font-black text-slate-800">
                {stat.value.toLocaleString('id-ID')}
              </p>
            </div>
          );
        })}
      </div>

      {/* Transaction Trend Chart */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
          <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-lg">
            <button className="px-4 py-1.5 text-xs font-bold rounded-md bg-white shadow-sm text-slate-800">
              Transaksi
            </button>
          </div>
          <div className="flex items-center gap-2 p-1 border border-slate-200 rounded-lg">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setPeriod(opt.value)}
                className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                  period === opt.value
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-500 hover:text-slate-700'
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
            const heightPx = maxCount > 0 ? (data.count / maxCount) * 160 : 0;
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
                    className={`w-full ${period > 14 ? 'max-w-[16px]' : 'max-w-[40px]'} bg-brand-teal rounded-t-lg transition-all duration-500 hover:opacity-80 cursor-pointer`}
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
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 border border-slate-100 rounded-xl">
            <p className="text-[10px] font-bold uppercase text-slate-400">TOTAL VOLUME</p>
            <p className="text-2xl font-black text-slate-800">{summaryMetrics.totalVolume}</p>
            <p className="text-xs text-slate-400 font-semibold">Last {period} days</p>
          </div>
          <div className="p-4 border border-slate-100 rounded-xl">
            <p className="text-[10px] font-bold uppercase text-slate-400">RATA-RATA / HARI</p>
            <p className="text-2xl font-black text-slate-800">{summaryMetrics.avgPerDay}</p>
            <p className={`text-xs font-bold ${summaryMetrics.trend === 'up' ? 'text-green-500' : 'text-red-500'}`}>
              {summaryMetrics.trend === 'up' ? '+' : ''}{summaryMetrics.trendPercent}% from last period
            </p>
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="bg-white rounded-[2rem] border-2 border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100">
          <h3 className="text-base font-black text-slate-800 uppercase tracking-wider">Recent Transactions</h3>
          <p className="text-xs font-bold uppercase text-brand-teal tracking-wider">Aktivitas pelanggan terkini</p>
        </div>

        <div className="overflow-x-auto">
          {transactions && transactions.length > 0 ? (
            <>
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50">
                    <th className="p-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="p-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Customer
                    </th>
                    <th className="p-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Amount
                    </th>
                    <th className="p-4 text-left text-xs font-bold text-slate-500 uppercase tracking-wider">
                      Points
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedTransactions.map((tx, index) => (
                    <tr
                      key={tx.id || index}
                      className="hover:bg-slate-50"
                    >
                      <td className="p-4 text-slate-500 font-semibold">
                        {new Date(tx.created_at || tx.date).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="p-4">
                        {tx.customer_name ? (
                          <p className="font-bold text-slate-800">{tx.customer_name}</p>
                        ) : (
                          <p className="font-medium text-slate-400 italic">Deleted Customer</p>
                        )}
                      </td>
                      <td className="p-4 font-bold text-slate-800">
                        Rp {(tx.transaction_amount || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="p-4">
                        <span className="font-bold text-brand-purple">
                          +{tx.points_earned || 0} pts
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="p-4 border-t border-slate-100 flex justify-between items-center">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-md hover:bg-slate-100 disabled:opacity-50"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-xs font-bold text-slate-500">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-md hover:bg-slate-100 disabled:opacity-50"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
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
