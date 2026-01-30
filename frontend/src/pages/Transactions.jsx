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
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Transaction History</h1>
        <p className="text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base">View all points transactions</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-4 sm:p-6">
          {isLoading ? (
            <p className="text-gray-500 text-center py-8">Loading transactions...</p>
          ) : transactions && transactions.length > 0 ? (
            <div className="space-y-2 sm:space-y-3">
              {transactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex items-center justify-between p-3 sm:p-4 border border-gray-100 rounded-xl hover:bg-gray-50"
                >
                  <div className="flex items-center space-x-3 min-w-0 flex-1">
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
                        {transaction.description || 'Points Transaction'}
                      </p>
                      <div className="flex items-center text-xs sm:text-sm text-gray-500 mt-0.5 sm:mt-1">
                        <Calendar className="w-3 h-3 mr-1 flex-shrink-0" />
                        <span className="truncate">{formatDate(transaction.created_at)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0 ml-2">
                    <p className={`text-base sm:text-lg font-bold ${
                      transaction.transaction_type === 'earn'
                        ? 'text-green-600'
                        : 'text-red-600'
                    }`}>
                      {transaction.transaction_type === 'earn' ? '+' : '-'}{transaction.amount} pts
                    </p>
                    <p className="text-xs sm:text-sm text-gray-500">
                      ≈ Rp {(transaction.amount * 1000).toLocaleString('id-ID')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 sm:py-12">
              <Receipt className="w-10 h-10 sm:w-12 sm:h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-2 text-sm sm:text-base">No transactions yet</p>
              <p className="text-xs sm:text-sm text-gray-400">Start sending points to customers to see transactions here</p>
            </div>
          )}
        </div>
      </div>

      {/* Summary Stats */}
      {transactions && transactions.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4 md:gap-6 mt-4 sm:mt-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
            <p className="text-xs sm:text-sm text-gray-600 mb-1 sm:mb-2">Total Transactions</p>
            <p className="text-xl sm:text-2xl font-bold text-gray-900">{transactions.length}</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
            <p className="text-xs sm:text-sm text-gray-600 mb-1 sm:mb-2">Points Given</p>
            <p className="text-xl sm:text-2xl font-bold text-green-600">
              +{transactions
                .filter(t => t.transaction_type === 'earn')
                .reduce((sum, t) => sum + t.amount, 0)} pts
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
            <p className="text-xs sm:text-sm text-gray-600 mb-1 sm:mb-2">Points Redeemed</p>
            <p className="text-xl sm:text-2xl font-bold text-red-600">
              -{transactions
                .filter(t => t.transaction_type === 'redeem')
                .reduce((sum, t) => sum + t.amount, 0)} pts
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
