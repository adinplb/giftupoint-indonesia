import React, { useState, useEffect } from 'react';
import api, { quotaAPI } from '../services/api';
import { useNavigate, useSearchParams } from 'react-router-dom';
import useAuthStore from '../stores/authStore';
import AdminSidebar from '../components/AdminSidebar';
import AdminHeader from '../components/AdminHeader';
import AdminBottomNav from '../components/AdminBottomNav';
import SurveyResultsTab from '../components/SurveyResultsTab';
import PendingRegistrationsTab from '../components/PendingRegistrationsTab';
import { ShieldCheck, AlertCircle, CheckCircle, Loader2, Lock, Unlock, Trash2, Calendar, AlertTriangle, Tag, Coins } from 'lucide-react';

// Store category labels
const STORE_CATEGORY_LABELS = {
  coffee_bakery: 'Coffee & Bakery Shops',
  general_retail: 'General Retail',
  salon_barbershop: 'Salon & Barbershop',
  laundry_garment: 'Laundry & Garment Care',
  bookstore: 'Bookstore',
  beauty_personal: 'Beauty & Personal Care',
  meat_grocery: 'Meat & Grocery Shops',
  restaurant: 'Restaurant',
  other: 'Other',
};

const QUOTA_PLAN_LABELS = {
  pemikat: 'Pemikat',
  penglaris: 'Penglaris',
  primadona: 'Primadona',
  enterprise: 'Enterprise',
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);

  // Use URL search params to persist current view on refresh
  const [searchParams, setSearchParams] = useSearchParams();
  const validViews = ['dashboard', 'merchants', 'settings', 'invoices', 'support', 'survey', 'pending-registrations'];
  const viewFromUrl = searchParams.get('view');
  const currentView = validViews.includes(viewFromUrl) ? viewFromUrl : 'dashboard';

  const setCurrentView = (view) => {
    setSearchParams({ view }, { replace: true });
  };

  const [summary, setSummary] = useState(null);
  const [merchants, setMerchants] = useState([]);
  const [loading, setLoading] = useState(true);

  // Merchant management states
  const [suspendingMerchant, setSuspendingMerchant] = useState(null);
  const [deletingMerchant, setDeletingMerchant] = useState(null);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedMerchantForAction, setSelectedMerchantForAction] = useState(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  // Truncate helper for consistent display
  const truncateText = (text, maxLength = 12) => {
    if (!text) return 'N/A';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [summaryRes, merchantsRes] = await Promise.all([
        quotaAPI.adminGetDashboardSummary(),
        quotaAPI.adminGetMerchants(),
      ]);
      setSummary(summaryRes.data);
      setMerchants(merchantsRes.data);
    } catch (error) {
      // Silent fail
    } finally {
      setLoading(false);
    }
  };

  // Merchant suspend/unsuspend handler — model-agnostic, unchanged endpoints
  const openSuspendModal = (merchant) => {
    setSelectedMerchantForAction(merchant);
    setShowSuspendModal(true);
  };

  const handleSuspendMerchant = async () => {
    if (!selectedMerchantForAction) return;

    const ownerId = selectedMerchantForAction.merchant_id;
    const isSuspended = selectedMerchantForAction.is_suspended;

    try {
      setSuspendingMerchant(ownerId);
      
      if (isSuspended) {
        await api.post(`/billing/admin/merchant/${ownerId}/unsuspend`);
        alert('Merchant berhasil diaktifkan kembali!');
      } else {
        await api.post(`/billing/admin/merchant/${ownerId}/suspend`);
        alert('Merchant berhasil di-suspend. Owner dan kasir tidak bisa login.');
      }
      setShowSuspendModal(false);
      setSelectedMerchantForAction(null);
      fetchAdminData();
    } catch (error) {
      alert(`Gagal ${isSuspended ? 'mengaktifkan' : 'suspend'} merchant: ${error.response?.data?.detail || 'Error'}`);
    } finally {
      setSuspendingMerchant(null);
    }
  };

  // Merchant delete handler — model-agnostic, unchanged endpoint
  const openDeleteModal = (merchant) => {
    setSelectedMerchantForAction(merchant);
    setDeleteConfirmText('');
    setShowDeleteModal(true);
  };

  const handleDeleteMerchant = async () => {
    if (!selectedMerchantForAction) return;
    if (deleteConfirmText !== 'HAPUS') {
      alert('Ketik "HAPUS" untuk konfirmasi');
      return;
    }

    const ownerId = selectedMerchantForAction.merchant_id;

    try {
      setDeletingMerchant(ownerId);
      
      await api.delete(`/billing/admin/merchant/${ownerId}`);
      alert('Merchant dan semua data terkait berhasil dihapus!');
      setShowDeleteModal(false);
      setSelectedMerchantForAction(null);
      setDeleteConfirmText('');
      fetchAdminData();
    } catch (error) {
      alert(`Gagal menghapus merchant: ${error.response?.data?.detail || 'Error'}`);
    } finally {
      setDeletingMerchant(null);
    }
  };

  // Quota status badge (aman / perlu_top_up / kritis) — replaces the old trial/active-5% badge
  const getQuotaStatusBadge = (status) => {
    switch (status) {
      case 'aman':
        return (
          <span className="badge-modern bg-green-100 text-green-700 flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5" /> Aman
          </span>
        );
      case 'perlu_top_up':
        return (
          <span className="badge-modern bg-amber-100 text-amber-700 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> Perlu Top-Up
          </span>
        );
      case 'kritis':
        return (
          <span className="badge-modern bg-red-100 text-red-700 flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5" /> Kritis
          </span>
        );
      default:
        return (
          <span className="badge-modern bg-gray-100 text-gray-700">
            {status || 'Unknown'}
          </span>
        );
    }
  };

  const formatDate = (val) => val
    ? new Date(val).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
    : '-';

  // Dashboard View
  const renderDashboardView = () => (
    <div className="space-y-8">
      {/* Header with gradient accent */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 p-6 text-white shadow-xl">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-purple-400/20 blur-2xl"></div>
        <div className="relative">
          <h1 className="text-2xl font-black tracking-tight">Admin Dashboard</h1>
          <p className="mt-1 text-indigo-100">Monitor aktivitas merchant dan pendapatan kuota</p>
        </div>
      </div>

      {/* Summary Boxes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Active Merchants */}
        <div className="stat-card" style={{'--stat-color': '#6366F1'}}>
          <div className="flex items-center">
            <div className="flex-shrink-0 gradient-indigo rounded-xl p-3.5 shadow-lg shadow-indigo-500/20">
              <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Active Merchants</p>
              <p className="text-3xl font-black text-slate-900 mt-1">
                {summary?.total_active_merchants || 0}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-3 text-xs flex-wrap">
            <span className="badge-success flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5" /> {summary?.merchants_aman || 0} aman</span>
            <span className="badge-warning flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> {summary?.merchants_perlu_top_up || 0} perlu top-up</span>
            <span className="flex items-center gap-1 text-red-700"><AlertTriangle className="w-3.5 h-3.5" /> {summary?.merchants_kritis || 0} kritis</span>
          </div>
        </div>

        {/* Total Quota Revenue */}
        <div className="stat-card" style={{'--stat-color': '#22C55E'}}>
          <div className="flex items-center">
            <div className="flex-shrink-0 gradient-green rounded-xl p-3.5 shadow-lg shadow-green-500/20">
              <Coins className="h-6 w-6 text-white" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Pendapatan Kuota</p>
              <p className="text-3xl font-black text-slate-900 mt-1">
                Rp {(summary?.total_quota_revenue || 0).toLocaleString('id-ID')}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-500 font-medium flex items-center gap-1.5">
            <Calendar className="w-4 h-4" /> Total top-up &amp; registrasi terverifikasi
          </div>
        </div>

        {/* Pending Verifications */}
        <div className="stat-card" style={{'--stat-color': '#3B82F6'}}>
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl p-3.5 shadow-lg shadow-blue-500/20">
              <ShieldCheck className="h-6 w-6 text-white" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Menunggu Verifikasi</p>
              <p className="text-3xl font-black text-blue-600 mt-1">
                {summary?.pending_payment_verifications || 0}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-500 font-medium">
            <button onClick={() => setCurrentView('pending-registrations')} className="text-blue-600 hover:underline font-semibold">
              Lihat antrian pembayaran &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Merchants View
  const renderMerchantsView = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 to-purple-600 p-6 text-white shadow-xl">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl"></div>
        <div className="relative">
          <h1 className="text-2xl font-black tracking-tight">Merchant Management</h1>
          <p className="mt-1 text-violet-100">Kuota dan status seluruh merchant</p>
        </div>
      </div>

      {/* Merchants List */}
      <div className="table-brutalist-wrapper">
        <div className="section-brutalist-header">
          <h2 className="text-lg font-black">Daftar Merchant</h2>
          <p className="text-sm text-slate-300 mt-0.5">Semua merchant beserta kuota, paket, dan status akun</p>
        </div>

        {merchants.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <div className="text-slate-400 text-sm font-medium">No merchants found</div>
          </div>
        ) : (
          <>
            {/* Mobile Card Layout */}
            <div className="md:hidden divide-y divide-slate-100">
              {merchants.map((merchant) => (
                <div key={merchant.merchant_id} className={`p-4 ${merchant.is_suspended ? 'bg-red-50/50' : merchant.quota_status === 'kritis' ? 'bg-red-50/20' : ''}`}>
                  {/* Top: Name + Status */}
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 truncate">{merchant.merchant_name}</p>
                      <p className="text-xs text-slate-400 truncate">{merchant.business_name || merchant.email}</p>
                    </div>
                    <div className="flex-shrink-0">
                      {getQuotaStatusBadge(merchant.quota_status)}
                    </div>
                  </div>

                  {/* Info Grid */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs mb-3">
                    {merchant.store_category && (
                      <div className="col-span-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 font-semibold bg-teal-50 text-teal-700 rounded-lg">
                          <Tag className="w-3 h-3" />
                          {STORE_CATEGORY_LABELS[merchant.store_category] || merchant.store_category}
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="text-slate-400">Registered</span>
                      <p className="font-semibold text-slate-600">{formatDate(merchant.created_at)}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Customers</span>
                      <p className="font-semibold text-slate-700">{(merchant.total_customers || 0).toLocaleString('id-ID')}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Paket</span>
                      <p className="font-bold text-slate-900">{QUOTA_PLAN_LABELS[merchant.quota_plan] || '—'}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Kuota Tersisa</span>
                      <p className="font-black text-violet-600">{(merchant.quota_balance || 0).toLocaleString('id-ID')} Token</p>
                    </div>
                    {merchant.quota_expires_at && (
                      <div className="col-span-2">
                        <span className="text-slate-400">Masa Aktif Hingga</span>
                        <p className="font-semibold text-slate-600">{formatDate(merchant.quota_expires_at)}</p>
                      </div>
                    )}
                  </div>

                  {/* ID */}
                  <div className="mb-3">
                    <span className="font-mono text-[10px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-lg">{truncateText(merchant.merchant_id, 16)}</span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2 flex-wrap items-center pt-2 border-t border-slate-100">
                    <div className="flex-1" />
                    <button
                      onClick={() => openSuspendModal(merchant)}
                      disabled={suspendingMerchant === merchant.merchant_id}
                      className={`btn-modern px-2.5 py-1.5 text-xs rounded-lg transition font-semibold ${
                        merchant.is_suspended ? 'bg-green-50 text-green-700 hover:bg-green-100' : 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100'
                      }`}
                    >
                      {suspendingMerchant === merchant.merchant_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : merchant.is_suspended ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => openDeleteModal(merchant)}
                      disabled={deletingMerchant === merchant.merchant_id}
                      className="btn-modern px-2.5 py-1.5 text-xs bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition disabled:opacity-50 font-semibold"
                    >
                      {deletingMerchant === merchant.merchant_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table Layout */}
            <div className="hidden md:block overflow-x-auto">
              <table className="min-w-full table-brutalist">
                <thead>
                  <tr>
                    <th className="text-left">Merchant ID</th>
                    <th className="text-left">Merchant Name</th>
                    <th className="text-left">Category</th>
                    <th className="text-left">Registered</th>
                    <th className="text-left">Customers</th>
                    <th className="text-left">Status</th>
                    <th className="text-left">Paket</th>
                    <th className="text-left">Kuota Tersisa</th>
                    <th className="text-left">Masa Aktif Hingga</th>
                    <th className="text-left">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {merchants.map((merchant) => (
                    <tr key={merchant.merchant_id} className={`group ${merchant.is_suspended ? 'bg-red-50/50' : merchant.quota_status === 'kritis' ? 'bg-red-50/20' : ''}`}>
                      <td className="whitespace-nowrap font-mono text-slate-600 text-sm" title={merchant.merchant_id}>
                        <span className="bg-slate-100 px-2 py-1 rounded-lg">{truncateText(merchant.merchant_id, 12)}</span>
                      </td>
                      <td className="whitespace-nowrap">
                        <div className="text-sm font-bold text-slate-900" title={merchant.merchant_name}>
                          {truncateText(merchant.merchant_name, 18)}
                        </div>
                        <div className="text-xs text-slate-400" title={merchant.business_name || merchant.email}>
                          {truncateText(merchant.business_name || merchant.email, 22)}
                        </div>
                      </td>
                      <td className="whitespace-nowrap">
                        {merchant.store_category ? (
                          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold bg-teal-50 text-teal-700 rounded-lg">
                            <Tag className="w-3 h-3" />
                            {STORE_CATEGORY_LABELS[merchant.store_category] || merchant.store_category}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-500">
                        {formatDate(merchant.created_at)}
                      </td>
                      <td className="whitespace-nowrap text-sm font-semibold text-slate-700">
                        {(merchant.total_customers || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="whitespace-nowrap">
                        {getQuotaStatusBadge(merchant.quota_status)}
                      </td>
                      <td className="whitespace-nowrap text-sm font-bold text-slate-900">
                        {QUOTA_PLAN_LABELS[merchant.quota_plan] || '—'}
                      </td>
                      <td className="whitespace-nowrap">
                        <span className="text-sm font-black text-violet-600 bg-violet-50 px-3 py-1.5 rounded-lg">
                          {(merchant.quota_balance || 0).toLocaleString('id-ID')} Token
                        </span>
                      </td>
                      <td className="whitespace-nowrap text-xs text-slate-500">
                        {formatDate(merchant.quota_expires_at)}
                      </td>
                      <td className="whitespace-nowrap">
                        <div className="flex gap-2 flex-wrap items-center">
                          {/* Suspend/Unsuspend Button */}
                          <button
                            onClick={() => openSuspendModal(merchant)}
                            disabled={suspendingMerchant === merchant.merchant_id}
                            className={`btn-modern px-2.5 py-1 text-xs rounded-lg transition font-semibold ${
                              merchant.is_suspended
                                ? 'bg-green-50 text-green-700 hover:bg-green-100'
                                : 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100'
                            }`}
                            title={merchant.is_suspended ? 'Aktifkan' : 'Suspend'}
                          >
                            {suspendingMerchant === merchant.merchant_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : merchant.is_suspended ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                          </button>

                          {/* Delete Button */}
                          <button
                            onClick={() => openDeleteModal(merchant)}
                            disabled={deletingMerchant === merchant.merchant_id}
                            className="btn-modern px-2.5 py-1 text-xs bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition disabled:opacity-50 font-semibold"
                            title="Hapus permanen"
                          >
                            {deletingMerchant === merchant.merchant_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );

  // Settings View (placeholder)
  const renderSettingsView = () => (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-700 to-slate-800 p-6 text-white shadow-xl">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl"></div>
        <div className="relative">
          <h1 className="text-2xl font-black tracking-tight">Settings</h1>
          <p className="mt-1 text-slate-300">Configure admin preferences</p>
        </div>
      </div>
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-8">
        <p className="text-slate-500 font-medium">Admin settings will be available here.</p>
      </div>
    </div>
  );

  const renderSurveyView = () => <SurveyResultsTab />;
  const renderPendingRegistrationsView = () => <PendingRegistrationsTab />;

  // Render current view
  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return renderDashboardView();
      case 'merchants':
        return renderMerchantsView();
      case 'survey':
        return renderSurveyView();
      case 'pending-registrations':
        return renderPendingRegistrationsView();
      case 'settings':
        return renderSettingsView();
      default:
        return renderDashboardView();
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen mesh-bg">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="animate-spin rounded-full h-14 w-14 border-4 border-indigo-200 border-t-indigo-600"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-6 w-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 animate-pulse"></div>
            </div>
          </div>
          <p className="text-slate-500 font-semibold text-sm">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen mesh-bg">
      {/* Sidebar - Desktop Only */}
      <AdminSidebar
        currentView={currentView}
        onViewChange={setCurrentView}
        onLogout={handleLogout}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col md:ml-[250px] min-w-0 overflow-x-hidden">
        {/* Header */}
        <AdminHeader onLogout={handleLogout} />

        {/* Content */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 pb-24 md:pb-8 min-w-0">
          <div className="animate-in fade-in duration-500">
            {renderView()}
          </div>
        </main>
      </div>

      {/* Bottom Navigation - Mobile Only */}
      <AdminBottomNav
        currentView={currentView}
        onViewChange={setCurrentView}
        onLogout={handleLogout}
      />

      {/* Suspend/Unsuspend Modal */}
      {showSuspendModal && selectedMerchantForAction && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className={`text-xl font-bold mb-4 flex items-center gap-2 ${selectedMerchantForAction.is_suspended ? 'text-green-600' : 'text-yellow-600'}`}>
              {selectedMerchantForAction.is_suspended ? <><Unlock className="w-5 h-5" /> Aktifkan Merchant</> : <><Lock className="w-5 h-5" /> Suspend Merchant</>}
            </h2>

            <div className="mb-6">
              <div className="bg-slate-50 rounded-xl p-4 mb-4">
                <p className="text-sm font-bold text-slate-700">{selectedMerchantForAction.merchant_name}</p>
                <p className="text-xs text-slate-500">{selectedMerchantForAction.email || selectedMerchantForAction.business_name}</p>
              </div>

              {selectedMerchantForAction.is_suspended ? (
                <p className="text-slate-600 text-sm">
                  Mengaktifkan kembali merchant ini akan memungkinkan owner dan semua kasir untuk login kembali.
                </p>
              ) : (
                <div className="text-slate-600 text-sm space-y-2">
                  <p className="flex items-center gap-1.5"><AlertTriangle className="w-4 h-4 text-yellow-500" /> Suspend merchant akan:</p>
                  <ul className="list-disc list-inside ml-2 text-slate-500">
                    <li>Memblokir login untuk owner</li>
                    <li>Memblokir login untuk semua kasir</li>
                    <li>Menonaktifkan semua toko</li>
                  </ul>
                  <p className="text-xs text-slate-400 mt-3">Data tidak akan dihapus dan bisa diaktifkan kembali.</p>
                </div>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowSuspendModal(false);
                  setSelectedMerchantForAction(null);
                }}
                className="flex-1 px-4 py-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition font-medium text-sm"
                disabled={suspendingMerchant}
              >
                Batal
              </button>
              <button
                onClick={handleSuspendMerchant}
                disabled={suspendingMerchant}
                className={`flex-1 px-4 py-3 text-white rounded-xl transition disabled:opacity-50 disabled:cursor-not-allowed font-bold text-sm ${
                  selectedMerchantForAction.is_suspended
                    ? 'bg-green-600 hover:bg-green-700'
                    : 'bg-yellow-600 hover:bg-yellow-700'
                }`}
              >
                {suspendingMerchant
                  ? 'Processing...'
                  : selectedMerchantForAction.is_suspended
                    ? 'Aktifkan'
                    : 'Suspend'
                }
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Merchant Modal */}
      {showDeleteModal && selectedMerchantForAction && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4 text-red-600 flex items-center gap-2"><Trash2 className="w-5 h-5" /> Hapus Merchant Permanen</h2>

            <div className="mb-6">
              <div className="bg-red-50 rounded-xl p-4 mb-4 border border-red-200">
                <p className="text-sm font-bold text-red-700">{selectedMerchantForAction.merchant_name}</p>
                <p className="text-xs text-red-500">{selectedMerchantForAction.email || selectedMerchantForAction.business_name}</p>
              </div>

              <div className="text-slate-600 text-sm space-y-2 mb-4">
                <p className="font-bold text-red-600 flex items-center gap-1.5"><AlertTriangle className="w-4 h-4" /> PERHATIAN! Tindakan ini TIDAK BISA DIBATALKAN!</p>
                <p>Menghapus merchant akan menghapus:</p>
                <ul className="list-disc list-inside ml-2 text-slate-500">
                  <li>Akun owner</li>
                  <li>Semua toko ({selectedMerchantForAction.total_stores || 0} toko)</li>
                  <li>Semua kasir</li>
                  <li>Semua pelanggan ({selectedMerchantForAction.total_customers || 0} pelanggan)</li>
                  <li>Semua transaksi</li>
                  <li>Semua reward &amp; redemption</li>
                  <li>Riwayat kuota &amp; pembayaran</li>
                </ul>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  Ketik <span className="text-red-600">HAPUS</span> untuk konfirmasi:
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="HAPUS"
                  className="w-full px-4 py-3 border border-red-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 text-sm"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setSelectedMerchantForAction(null);
                  setDeleteConfirmText('');
                }}
                className="flex-1 px-4 py-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition font-medium text-sm"
                disabled={deletingMerchant}
              >
                Batal
              </button>
              <button
                onClick={handleDeleteMerchant}
                disabled={deleteConfirmText !== 'HAPUS' || deletingMerchant}
                className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed font-bold text-sm"
              >
                {deletingMerchant ? 'Menghapus...' : 'Hapus Permanen'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
