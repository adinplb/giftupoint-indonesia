import { useQuery } from '@tanstack/react-query';
import { Store, Users, Receipt, Gift } from 'lucide-react';
import { storesAPI, customersAPI, transactionsAPI, rewardsAPI } from '../services/api';
import useAuthStore from '../stores/authStore';

export default function Dashboard() {
  const user = useAuthStore((state) => state.user);

  const { data: stores, isLoading: storesLoading } = useQuery({
    queryKey: ['stores'],
    queryFn: () => storesAPI.getAll().then(res => res.data),
  });

  const { data: customers, isLoading: customersLoading } = useQuery({
    queryKey: ['customers'],
    queryFn: () => customersAPI.getAll().then(res => res.data),
  });

  const { data: transactions, isLoading: transactionsLoading } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => transactionsAPI.getAll().then(res => res.data),
  });

  const { data: rewards, isLoading: rewardsLoading } = useQuery({
    queryKey: ['rewards'],
    queryFn: () => rewardsAPI.getAll().then(res => res.data),
  });

  const isLoading = storesLoading || customersLoading || transactionsLoading || rewardsLoading;

  const stats = [
    {
      name: 'Total Toko',
      value: stores?.length || 0,
      icon: Store,
      color: 'bg-blue-500',
    },
    {
      name: 'Pelanggan',
      value: customers?.length || 0,
      icon: Users,
      color: 'bg-green-500',
    },
    {
      name: 'Transaksi',
      value: transactions?.length || 0,
      icon: Receipt,
      color: 'bg-purple-500',
    },
    {
      name: 'Hadiah Aktif',
      value: rewards?.filter(r => r.is_active).length || 0,
      icon: Gift,
      color: 'bg-pink-500',
    },
  ];

  return (
    <div>
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
          Selamat datang, {user?.full_name?.split(' ')[0]}! 👋
        </h1>
        <p className="text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base">
          Ini ringkasan bisnis Anda hari ini.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-6 sm:mb-8">
        {isLoading ? (
          // Skeleton loaders for stats
          [...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl shadow-sm p-4 sm:p-6 border border-gray-100 animate-pulse">
              <div className="flex items-center justify-between">
                <div>
                  <div className="h-3 bg-gray-200 rounded w-16 sm:w-20 mb-2"></div>
                  <div className="h-7 sm:h-8 bg-gray-200 rounded w-10 sm:w-12"></div>
                </div>
                <div className="w-9 h-9 sm:w-12 sm:h-12 bg-gray-200 rounded-xl"></div>
              </div>
            </div>
          ))
        ) : (
          stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.name} className="bg-white rounded-xl shadow-sm p-4 sm:p-6 border border-gray-100 hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs sm:text-sm font-medium text-gray-500">{stat.name}</p>
                    <p className="text-2xl sm:text-3xl font-bold text-gray-900 mt-1">{stat.value}</p>
                  </div>
                  <div className={`${stat.color} p-2 sm:p-3 rounded-xl`}>
                    <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-4 sm:p-6 border-b">
          <h2 className="text-lg sm:text-xl font-bold text-gray-900">Transaksi Terbaru</h2>
        </div>
        <div className="p-4 sm:p-6">
          {transactionsLoading ? (
            // Skeleton loaders for transactions
            <div className="space-y-3 sm:space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center justify-between py-2 sm:py-3 border-b last:border-b-0 animate-pulse">
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-20 mb-2"></div>
                    <div className="h-3 bg-gray-200 rounded w-32"></div>
                  </div>
                  <div className="h-6 bg-gray-200 rounded-full w-14"></div>
                </div>
              ))}
            </div>
          ) : transactions && transactions.length > 0 ? (
            <div className="space-y-3 sm:space-y-4">
              {transactions.slice(0, 5).map((transaction) => (
                <div key={transaction.id} className="flex items-center justify-between py-2 sm:py-3 border-b last:border-b-0">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 text-sm sm:text-base">
                      {transaction.transaction_type === 'earn' ? '+' : '-'}{transaction.amount} poin
                    </p>
                    <p className="text-xs sm:text-sm text-gray-500 truncate">{transaction.description}</p>
                  </div>
                  <span className={`ml-2 px-2 sm:px-3 py-1 text-xs sm:text-sm font-medium rounded-full whitespace-nowrap ${
                    transaction.transaction_type === 'earn'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {transaction.transaction_type === 'earn' ? 'Dapat' : 'Tukar'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 sm:py-12">
              <Receipt className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">Belum ada transaksi</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
