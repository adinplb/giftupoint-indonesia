import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Store, Users, Receipt, Gift } from 'lucide-react';
import { storesAPI, customersAPI, transactionsAPI, rewardsAPI } from '../services/api';
import useAuthStore from '../stores/authStore';
import AccessCodeWidget from '../components/AccessCodeWidget';
import OwnerSidebar from '../components/OwnerSidebar';
import OwnerHeader from '../components/OwnerHeader';
import OwnerBottomNav from '../components/OwnerBottomNav';

// Owner View Components
import PerformanceView from '../views/PerformanceView';
import CustomersView from '../views/CustomersView';
import RewardsView from '../views/RewardsView';
import SupportView from '../views/SupportView';
import AccountView from '../views/AccountView';

// Cashier Components
import CashierDashboard from '../components/CashierDashboard';

export default function Dashboard() {
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const accessCode = useAuthStore((state) => state.accessCode);
  const logout = useAuthStore((state) => state.logout);

  // If user is cashier, render Cashier Dashboard
  if (user?.role === 'cashier') {
    return <CashierDashboard />;
  }
  const [currentView, setCurrentView] = useState('performance');

  const { data: stores } = useQuery({
    queryKey: ['stores'],
    queryFn: () => storesAPI.getAll().then(res => res.data),
  });

  const { data: customers, refetch: refetchCustomers } = useQuery({
    queryKey: ['customers'],
    queryFn: () => customersAPI.getAll().then(res => res.data),
    staleTime: 0, // Always refetch on mount
    refetchOnWindowFocus: true,
  });

  const { data: transactions } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => transactionsAPI.getAll().then(res => res.data),
  });

  const { data: rewards } = useQuery({
    queryKey: ['rewards'],
    queryFn: () => rewardsAPI.getAll({ is_active: true }).then(res => res.data),
  });

  const businessName = user?.store_name || user?.full_name || 'My Business';
  
  // Get access code from authStore or from the first store
  const storeAccessCode = accessCode || stores?.[0]?.access_code || null;

  // Stats for Performance View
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

  // Render current view
  const renderView = () => {
    switch (currentView) {
      case 'performance':
        return (
          <PerformanceView
            stats={stats}
            transactions={transactions}
          />
        );
      case 'customers':
        console.log('📊 Passing customers to CustomersView:', customers?.length, customers);
        return (
          <CustomersView
            customers={customers}
            ownerId={user?.user_id}
            businessName={businessName}
            stores={stores}
            isOwner={user?.role === 'owner'}
          />
        );
      case 'rewards':
        return (
          <RewardsView
            rewards={rewards}
            ownerId={user?.user_id}
            stores={stores}
          />
        );
      case 'support':
        return <SupportView />;
      case 'account':
        return (
          <AccountView
            user={user}
            businessName={businessName}
            onLogout={logout}
            onUpdateUser={updateUser}
          />
        );
      default:
        return <PerformanceView stats={stats} transactions={transactions} />;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar - Desktop Only */}
      <OwnerSidebar
        currentView={currentView}
        onViewChange={setCurrentView}
        onLogout={logout}
        businessName={businessName}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <OwnerHeader
          businessName={businessName}
        />

        {/* Content */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 pb-24 md:pb-8">
          {/* Access Code Widget - Only for Owner */}
          {user?.role === 'owner' && currentView === 'performance' && (
            <div className="mb-8 animate-in fade-in duration-500">
              <AccessCodeWidget />
            </div>
          )}

          {/* View Content */}
          <div className="animate-in fade-in duration-500">
            {renderView()}
          </div>
        </main>
      </div>

      {/* Bottom Navigation - Mobile Only */}
      <OwnerBottomNav
        currentView={currentView}
        onViewChange={setCurrentView}
      />
    </div>
  );
}
