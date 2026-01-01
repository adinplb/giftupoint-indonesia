import { useQuery } from '@tanstack/react-query';
import { Store, Users, Receipt, Gift } from 'lucide-react';
import { storesAPI, customersAPI, transactionsAPI, rewardsAPI } from '../services/api';
import useAuthStore from '../stores/authStore';

export default function Dashboard() {
  const user = useAuthStore((state) => state.user);

  const { data: stores } = useQuery({
    queryKey: ['stores'],
    queryFn: () => storesAPI.getAll().then(res => res.data),
  });

  const { data: customers } = useQuery({
    queryKey: ['customers'],
    queryFn: () => customersAPI.getAll().then(res => res.data),
  });

  const { data: transactions } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => transactionsAPI.getAll().then(res => res.data),
  });

  const { data: rewards } = useQuery({
    queryKey: ['rewards'],
    queryFn: () => rewardsAPI.getAll().then(res => res.data),
  });

  const stats = [
    {
      name: 'Total Stores',
      value: stores?.length || 0,
      icon: Store,
      color: 'bg-blue-500',
    },
    {
      name: 'Total Customers',
      value: customers?.length || 0,
      icon: Users,
      color: 'bg-green-500',
    },
    {
      name: 'Transactions Today',
      value: transactions?.length || 0,
      icon: Receipt,
      color: 'bg-purple-500',
    },
    {
      name: 'Active Rewards',
      value: rewards?.filter(r => r.is_active).length || 0,
      icon: Gift,
      color: 'bg-pink-500',
    },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Welcome back, {user?.full_name}!
        </h1>
        <p className="text-gray-600 mt-2">
          Here's what's happening with your coffee shops today.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.name} className="bg-white rounded-lg shadow p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">{stat.name}</p>
                  <p className="text-3xl font-bold text-gray-900 mt-2">{stat.value}</p>
                </div>
                <div className={`${stat.color} p-3 rounded-lg`}>
                  <Icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Activity */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6 border-b">
          <h2 className="text-xl font-bold text-gray-900">Recent Transactions</h2>
        </div>
        <div className="p-6">
          {transactions && transactions.length > 0 ? (
            <div className="space-y-4">
              {transactions.slice(0, 5).map((transaction) => (
                <div key={transaction.id} className="flex items-center justify-between py-3 border-b last:border-b-0">
                  <div>
                    <p className="font-medium text-gray-900">
                      {transaction.transaction_type === 'earn' ? '+' : '-'}{transaction.amount} points
                    </p>
                    <p className="text-sm text-gray-500">{transaction.description}</p>
                  </div>
                  <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                    transaction.transaction_type === 'earn'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {transaction.transaction_type}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">No transactions yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
