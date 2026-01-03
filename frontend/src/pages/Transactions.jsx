import { useQuery } from '@tanstack/react-query';
import { ArrowUpCircle, ArrowDownCircle, Receipt, Calendar } from 'lucide-react';
import { transactionsAPI } from '../services/api';

export default function Transactions() {
  const { data: transactions, isLoading } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => transactionsAPI.getAll().then(res => res.data),
  });

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div>
      <div className="mb-4 sm:mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Riwayat Transaksi</h1>
        <p className="text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base">Lihat semua transaksi poin</p>
      </div>

      {/* Summary Stats - Mobile optimized */}
      {transactions && transactions.length > 0 && (
        <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-4 sm:mb-6">
          <div className="bg-white rounded-xl shadow-sm p-3 sm:p-5 border border-gray-100">
            <p className="text-xs sm:text-sm text-gray-500 mb-1">Total</p>
            <p className="text-lg sm:text-2xl font-bold text-gray-900">{transactions.length}</p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-3 sm:p-5 border border-gray-100">
            <p className="text-xs sm:text-sm text-gray-500 mb-1">Diberikan</p>
            <p className="text-lg sm:text-2xl font-bold text-green-600">
              +{transactions
                .filter(t => t.transaction_type === 'earn')
                .reduce((sum, t) => sum + t.amount, 0)}
            </p>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-3 sm:p-5 border border-gray-100">
            <p className="text-xs sm:text-sm text-gray-500 mb-1">Ditukar</p>
            <p className="text-lg sm:text-2xl font-bold text-red-600">
              -{transactions
                .filter(t => t.transaction_type === 'redeem')
                .reduce((sum, t) => sum + t.amount, 0)}
            </p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-4 sm:p-6">
          {isLoading ? (
            // Skeleton loaders
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center justify-between p-3 sm:p-4 border border-gray-100 rounded-xl animate-pulse">
                  <div className="flex items-center space-x-3 sm:space-x-4">
                    <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                    <div>
                      <div className="h-4 bg-gray-200 rounded w-32 sm:w-48 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-24"></div>
                    </div>
                  </div>
                  <div className="h-5 bg-gray-200 rounded w-16"></div>
                </div>
              ))}
            </div>
          ) : transactions && transactions.length > 0 ? (
            <div className="space-y-2 sm:space-y-3">
              {transactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between p-3 sm:p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center space-x-3 sm:space-x-4 min-w-0 flex-1">
                    <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                      transaction.transaction_type === 'earn'
                        ? 'bg-green-100'
                        : 'bg-red-100'
                    }`}>
                      {transaction.transaction_type === 'earn' ? (
                        <ArrowUpCircle className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
                      ) : (
                        <ArrowDownCircle className="w-4 h-4 sm:w-5 sm:h-5 text-red-600" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-900 text-sm sm:text-base truncate">
                        {transaction.description || 'Transaksi Poin'}
                      </p>
                      <div className="flex items-center text-xs sm:text-sm text-gray-500 mt-0.5">
                        <Calendar className="w-3 h-3 mr-1" />
                        {formatDate(transaction.created_at)}
                      </div>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0 ml-2">
                    <p className={`text-base sm:text-lg font-bold ${
                      transaction.transaction_type === 'earn'
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}>
                      {transaction.transaction_type === 'earn' ? '+' : '-'}{transaction.amount}
                    </p>
                    <p className="text-xs text-gray-400 hidden sm:block">
                      ≈ Rp {(transaction.amount * 1000).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 sm:py-12">
              <Receipt className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-2">Belum ada transaksi</p>
              <p className="text-sm text-gray-400">Mulai kirim poin ke pelanggan</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
