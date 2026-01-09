import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Store, Users, Receipt, Gift } from 'lucide-react';
import { storesAPI, customersAPI, transactionsAPI, rewardsAPI } from '../services/api';
import useAuthStore from '../stores/authStore';
import AccessCodeWidget from '../components/AccessCodeWidget';
import OwnerSidebar from '../components/OwnerSidebar';
import OwnerHeader from '../components/OwnerHeader';
import OwnerBottomNav from '../components/OwnerBottomNav';
import { useToast } from '../components/Toast';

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
  const toast = useToast();

  // If user is cashier, render Cashier Dashboard
  if (user?.role === 'cashier') {
    return <CashierDashboard />;
  }
  const [currentView, setCurrentView] = useState('performance');
  const [showSupport, setShowSupport] = useState(false);
  const [showAccount, setShowAccount] = useState(false);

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
          onOpenSupport={() => setShowSupport(true)}
          onOpenAccount={() => setShowAccount(true)}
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

      {/* Support Modal - Desktop Only */}
      {showSupport && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full my-8 animate-in zoom-in duration-300">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-teal-50">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 bg-teal-600 text-white rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-black text-slate-800">Support Center</h3>
                  <p className="text-xs text-slate-500">Kami siap membantu Anda</p>
                </div>
              </div>
              <button
                onClick={() => setShowSupport(false)}
                className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
              >
                &times;
              </button>
            </div>

            <div className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="p-6 bg-gradient-to-br from-teal-500 to-emerald-600 rounded-2xl text-white">
                  <h4 className="font-bold text-lg mb-2">WhatsApp Support</h4>
                  <p className="text-sm text-teal-50 mb-4">Hubungi tim support kami via WhatsApp untuk respon cepat</p>
                  <a
                    href="https://wa.me/6281234567890"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-white text-teal-600 px-4 py-2 rounded-xl font-bold text-sm hover:bg-teal-50 transition-all"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                    </svg>
                    Chat Support
                  </a>
                </div>

                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200">
                  <h4 className="font-bold text-lg mb-2 text-slate-800">Email Support</h4>
                  <p className="text-sm text-slate-600 mb-4">Kirim email untuk pertanyaan detail</p>
                  <a
                    href="mailto:support@giftupoint.com"
                    className="inline-flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-slate-700 transition-all"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Kirim Email
                  </a>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6">
                <h4 className="font-bold text-slate-800 mb-3">FAQ - Pertanyaan Umum</h4>
                <div className="space-y-3 text-sm">
                  <details className="group">
                    <summary className="font-semibold text-slate-700 cursor-pointer list-none flex justify-between items-center">
                      Bagaimana cara menambahkan kasir?
                      <svg className="w-5 h-5 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                      </svg>
                    </summary>
                    <p className="text-slate-600 mt-2 pl-4">Bagikan Access Code yang ada di dashboard ke kasir Anda. Mereka bisa login menggunakan token tersebut.</p>
                  </details>
                  <details className="group">
                    <summary className="font-semibold text-slate-700 cursor-pointer list-none flex justify-between items-center">
                      Bagaimana cara customer mendapat poin?
                      <svg className="w-5 h-5 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                      </svg>
                    </summary>
                    <p className="text-slate-600 mt-2 pl-4">Setiap transaksi yang dicatat, customer otomatis mendapat poin. Poin dikirim via WhatsApp secara otomatis.</p>
                  </details>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Account & Staff Modal - Desktop Only */}
      {showAccount && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-slate-50 rounded-3xl shadow-2xl max-w-2xl w-full my-8 animate-in zoom-in duration-300 overflow-hidden">
            <div className="p-6 border-b border-slate-200 flex justify-between items-center bg-white rounded-t-3xl">
              <div className="min-w-0 flex-1">
                <h3 className="font-black text-slate-800 text-xl">Account & Staff</h3>
                <p className="text-sm text-slate-500 mt-1">Kelola akun dan tim kasir Anda</p>
              </div>
              <button
                onClick={() => setShowAccount(false)}
                className="text-slate-400 hover:text-slate-600 text-2xl leading-none flex-shrink-0 ml-4"
              >
                &times;
              </button>
            </div>

            <div className="p-6 md:p-8 space-y-6 max-h-[70vh] overflow-y-auto">
              {/* Access Code Card */}
              <div className="bg-gradient-to-br from-slate-900 to-slate-800 p-6 rounded-2xl text-white shadow-2xl">
                <div className="flex items-start justify-between mb-4">
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-1">
                      Token Akses Kasir
                    </p>
                    <p className="text-xs text-slate-300">
                      Bagikan token ini ke kasir Anda untuk login
                    </p>
                  </div>
                  <div className="bg-emerald-500/10 p-2 rounded-xl flex-shrink-0 ml-3">
                    <svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                    </svg>
                  </div>
                </div>
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="text-2xl md:text-3xl font-black tracking-widest text-emerald-400">
                    {storeAccessCode || 'Loading...'}
                  </span>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(storeAccessCode || '');
                      toast.success('Token disalin ke clipboard!');
                    }}
                    className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-all flex-shrink-0"
                    title="Salin token"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                    </svg>
                  </button>
                </div>
              </div>

              {/* Account Info Grid */}
              <div className="space-y-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                    Nama Bisnis
                  </p>
                  <p className="text-lg font-black text-slate-800 truncate" title={businessName}>{businessName}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                    Email Owner
                  </p>
                  <p className="text-sm font-bold text-slate-800 break-all" title={user?.email || '-'}>{user?.email || '-'}</p>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                    Tipe Akun
                  </p>
                  <span className="inline-flex px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-black uppercase">
                    {user?.role || 'Owner'}
                  </span>
                </div>
              </div>

              {/* Info Section */}
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6">
                <h4 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                  <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  Informasi Penting
                </h4>
                <ul className="space-y-2 text-sm text-slate-700">
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500 mt-1">•</span>
                    <span>Token akses digunakan oleh kasir untuk login ke sistem</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500 mt-1">•</span>
                    <span>Jangan bagikan token ke orang yang tidak berkepentingan</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-500 mt-1">•</span>
                    <span>Untuk mengubah informasi akun, hubungi support kami</span>
                  </li>
                </ul>
              </div>

              {/* Logout Button */}
              <button
                onClick={() => {
                  setShowAccount(false);
                  logout();
                }}
                className="w-full flex items-center justify-center gap-3 p-4 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl border border-red-200 transition-all font-bold"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
