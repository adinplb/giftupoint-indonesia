import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useNavigate, useSearchParams } from 'react-router-dom';
import useAuthStore from '../stores/authStore';
import AdminSidebar from '../components/AdminSidebar';
import AdminHeader from '../components/AdminHeader';
import AdminBottomNav from '../components/AdminBottomNav';
import SurveyResultsTab from '../components/SurveyResultsTab';
import { Gift, Clock, Ban, CheckCircle, Loader2, Rocket, Lock, Unlock, Trash2, XCircle, Calendar, Download, Check, X, AlertTriangle, Tag } from 'lucide-react';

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

export default function AdminDashboard() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  
  // Use URL search params to persist current view on refresh
  const [searchParams, setSearchParams] = useSearchParams();
  const validViews = ['dashboard', 'merchants', 'settings', 'invoices', 'support', 'survey'];
  const viewFromUrl = searchParams.get('view');
  const currentView = validViews.includes(viewFromUrl) ? viewFromUrl : 'dashboard';
  
  const setCurrentView = (view) => {
    setSearchParams({ view }, { replace: true });
  };
  
  const [summary, setSummary] = useState(null);
  const [merchants, setMerchants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [verifyingInvoice, setVerifyingInvoice] = useState(null);
  const [rejectingInvoice, setRejectingInvoice] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [selectedInvoiceForReject, setSelectedInvoiceForReject] = useState(null);
  
  // Merchant management states
  const [suspendingMerchant, setSuspendingMerchant] = useState(null);
  const [deletingMerchant, setDeletingMerchant] = useState(null);
  const [activatingMerchant, setActivatingMerchant] = useState(null);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showActivateModal, setShowActivateModal] = useState(false);
  const [selectedMerchantForAction, setSelectedMerchantForAction] = useState(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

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
  }, [selectedMonth, selectedYear]);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [summaryRes, merchantsRes] = await Promise.all([
        api.get(`/billing/admin/dashboard?month=${selectedMonth}&year=${selectedYear}`),
        api.get(`/billing/admin/merchants?month=${selectedMonth}&year=${selectedYear}`)
      ]);
      setSummary(summaryRes.data);
      setMerchants(merchantsRes.data);
    } catch (error) {
      // Silent fail
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyPayment = async (invoiceId) => {
    if (!confirm('Are you sure you want to verify this payment?')) return;

    try {
      setVerifyingInvoice(invoiceId);
      await api.post('/billing/admin/verify-payment', {
        invoice_id: invoiceId,
        verified: true
      });
      alert('Payment verified successfully!');
      fetchAdminData();
    } catch (error) {
      alert('Failed to verify payment');
    } finally {
      setVerifyingInvoice(null);
    }
  };

  const handleDownloadProof = async (invoiceId) => {
    try {
      const response = await api.get(`/billing/admin/payment-proof/${invoiceId}`);
      const paymentProof = response.data;
      
      if (paymentProof && paymentProof.file_url) {
        // If it's a base64 data URL, open in new window with image preview
        if (paymentProof.file_url.startsWith('data:')) {
          const newWindow = window.open('', '_blank');
          newWindow.document.write(`
            <!DOCTYPE html>
            <html>
            <head>
              <title>Payment Proof - ${paymentProof.file_name || 'Proof'}</title>
              <style>
                body { margin: 0; display: flex; justify-content: center; align-items: center; min-height: 100vh; background: #1a1a2e; }
                img { max-width: 100%; max-height: 100vh; object-fit: contain; }
                .container { text-align: center; padding: 20px; }
                h3 { color: white; font-family: Arial, sans-serif; }
              </style>
            </head>
            <body>
              <div class="container">
                <h3>${paymentProof.file_name || 'Payment Proof'}</h3>
                <img src="${paymentProof.file_url}" alt="Payment Proof" />
              </div>
            </body>
            </html>
          `);
          newWindow.document.close();
        } else {
          window.open(paymentProof.file_url, '_blank');
        }
      } else {
        alert('No payment proof available');
      }
    } catch (error) {
      alert('Failed to download payment proof');
    }
  };

  const openRejectModal = (invoiceId) => {
    setSelectedInvoiceForReject(invoiceId);
    setRejectReason('');
    setShowRejectModal(true);
  };

  const handleRejectPayment = async () => {
    if (!rejectReason.trim()) {
      alert('Please provide a reason for rejection');
      return;
    }

    try {
      setRejectingInvoice(selectedInvoiceForReject);
      await api.post('/billing/admin/reject-payment', {
        invoice_id: selectedInvoiceForReject,
        reason: rejectReason
      });
      alert('Payment rejected. Owner will be notified via email.');
      setShowRejectModal(false);
      setRejectReason('');
      setSelectedInvoiceForReject(null);
      fetchAdminData();
    } catch (error) {
      alert('Failed to reject payment');
    } finally {
      setRejectingInvoice(null);
    }
  };

  const getStatusBadgeColor = (status) => {
    switch (status) {
      case 'verified':
        return 'bg-green-100 text-green-800';
      case 'paid':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'overdue':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Merchant suspend/unsuspend handler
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

  // Merchant delete handler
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

  // Merchant activate billing handler
  const openActivateModal = (merchant) => {
    setSelectedMerchantForAction(merchant);
    setShowActivateModal(true);
  };

  const handleActivateMerchant = async () => {
    if (!selectedMerchantForAction) return;
    
    const ownerId = selectedMerchantForAction.merchant_id;
    
    try {
      setActivatingMerchant(ownerId);
      await api.post(`/billing/admin/merchant/${ownerId}/activate`);
      alert('Merchant billing berhasil diaktifkan! Fee 5% sekarang berlaku.');
      setShowActivateModal(false);
      setSelectedMerchantForAction(null);
      fetchAdminData();
    } catch (error) {
      alert(`Gagal mengaktifkan billing: ${error.response?.data?.detail || 'Error'}`);
    } finally {
      setActivatingMerchant(null);
    }
  };

  // Get billing status badge
  const getBillingStatusBadge = (status, trialDaysRemaining) => {
    switch (status) {
      case 'trial':
        return (
          <span className="badge-modern bg-blue-100 text-blue-700 flex items-center gap-1">
            <Gift className="w-3.5 h-3.5" /> Trial {trialDaysRemaining !== null && trialDaysRemaining !== undefined ? `(${trialDaysRemaining} hari)` : ''}
          </span>
        );
      case 'trial_expired':
        return (
          <span className="badge-modern bg-orange-100 text-orange-700 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Trial Expired
          </span>
        );
      case 'suspended':
        return (
          <span className="badge-modern bg-red-100 text-red-700 flex items-center gap-1">
            <Ban className="w-3.5 h-3.5" /> Suspended
          </span>
        );
      case 'active':
        return (
          <span className="badge-modern bg-green-100 text-green-700 flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5" /> Active (5%)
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

  // Dashboard View
  const renderDashboardView = () => (
    <div className="space-y-8">
      {/* Header with gradient accent */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 p-6 text-white shadow-xl">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-purple-400/20 blur-2xl"></div>
        <div className="relative">
          <h1 className="text-2xl font-black tracking-tight">Admin Dashboard</h1>
          <p className="mt-1 text-indigo-100">Monitor all merchant activities and revenue</p>
        </div>
      </div>

      {/* Month/Year Selector */}
      <div className="flex gap-3 items-center">
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
          className="px-4 py-2.5 border-2 border-slate-200 rounded-xl bg-white text-sm font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
        >
          {months.map((month, idx) => (
            <option key={idx} value={idx + 1}>{month}</option>
          ))}
        </select>
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(parseInt(e.target.value))}
          className="px-4 py-2.5 border-2 border-slate-200 rounded-xl bg-white text-sm font-semibold focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all cursor-pointer"
        >
          {[2024, 2025, 2026].map(year => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>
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
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center gap-4 text-sm">
            <span className="badge-success flex items-center gap-1"><Check className="w-3.5 h-3.5" /> {summary?.merchants_paid || 0} paid</span>
            <span className="badge-warning flex items-center gap-1"><Loader2 className="w-3.5 h-3.5" /> {summary?.merchants_pending || 0} pending</span>
          </div>
        </div>

        {/* Total Revenue (5%) */}
        <div className="stat-card" style={{'--stat-color': '#22C55E'}}>
          <div className="flex items-center">
            <div className="flex-shrink-0 gradient-green rounded-xl p-3.5 shadow-lg shadow-green-500/20">
              <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Revenue (5% Fee)</p>
              <p className="text-3xl font-black text-slate-900 mt-1">
                Rp {(summary?.total_revenue || 0).toLocaleString('id-ID')}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-500 font-medium flex items-center gap-1.5">
            <Calendar className="w-4 h-4" /> {months[selectedMonth - 1]} {selectedYear}
          </div>
        </div>

        {/* System Status */}
        <div className="stat-card" style={{'--stat-color': '#3B82F6'}}>
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl p-3.5 shadow-lg shadow-blue-500/20">
              <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">System Status</p>
              <p className="text-3xl font-black text-green-600 mt-1">
                {summary?.system_status || 'ACTIVE'}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-500 font-medium flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
            All systems operational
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
          <p className="mt-1 text-violet-100">View and manage all merchant billing</p>
        </div>
      </div>

      {/* Month/Year Selector */}
      <div className="flex gap-3 items-center">
        <select
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
          className="px-4 py-2.5 border-2 border-slate-200 rounded-xl bg-white text-sm font-semibold focus:border-violet-500 focus:ring-2 focus:ring-violet-100 transition-all cursor-pointer"
        >
          {months.map((month, idx) => (
            <option key={idx} value={idx + 1}>{month}</option>
          ))}
        </select>
        <select
          value={selectedYear}
          onChange={(e) => setSelectedYear(parseInt(e.target.value))}
          className="px-4 py-2.5 border-2 border-slate-200 rounded-xl bg-white text-sm font-semibold focus:border-violet-500 focus:ring-2 focus:ring-violet-100 transition-all cursor-pointer"
        >
          {[2024, 2025, 2026].map(year => (
            <option key={year} value={year}>{year}</option>
          ))}
        </select>
      </div>

      {/* Merchants List */}
      <div className="table-brutalist-wrapper">
        <div className="section-brutalist-header">
          <h2 className="text-lg font-black">Merchant Transactions</h2>
          <p className="text-sm text-slate-300 mt-0.5">All merchants and their billing status for {months[selectedMonth - 1]} {selectedYear}</p>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full table-brutalist">
            <thead>
              <tr>
                <th className="text-left">Merchant ID</th>
                <th className="text-left">Merchant Name</th>
                <th className="text-left">Category</th>
                <th className="text-left">Registered</th>
                <th className="text-left">Customers</th>
                <th className="text-left">Billing Status</th>
                <th className="text-left">Revenue (Month)</th>
                <th className="text-left">Fee Due</th>
                <th className="text-left">Unique Code</th>
                <th className="text-left">Total to Pay</th>
                <th className="text-left">Payment</th>
                <th className="text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {merchants.length === 0 ? (
                <tr>
                  <td colSpan="12" className="px-6 py-12 text-center">
                    <div className="text-slate-400 text-sm font-medium">No merchants found</div>
                  </td>
                </tr>
              ) : (
                merchants.map((merchant) => (
                  <tr key={merchant.merchant_id} className={`group ${merchant.is_suspended ? 'bg-red-50/50' : merchant.billing_status === 'trial' ? 'bg-blue-50/30' : ''}`}>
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
                      {merchant.created_at ? new Date(merchant.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                    </td>
                    <td className="whitespace-nowrap text-sm font-semibold text-slate-700">
                      {(merchant.total_customers || 0).toLocaleString('id-ID')}
                    </td>
                    <td className="whitespace-nowrap">
                      {getBillingStatusBadge(merchant.billing_status, merchant.trial_days_remaining)}
                    </td>
                    <td className="whitespace-nowrap text-sm font-bold text-slate-900">
                      Rp {(merchant.month_revenue || 0).toLocaleString('id-ID')}
                    </td>
                    <td className="whitespace-nowrap">
                      {merchant.billing_status === 'active' ? (
                        <span className="text-sm font-black text-violet-600 bg-violet-50 px-3 py-1.5 rounded-lg">
                          Rp {(merchant.month_fee_due || 0).toLocaleString('id-ID')} (5%)
                        </span>
                      ) : (
                        <span className="text-sm font-semibold text-slate-400 bg-slate-100 px-3 py-1.5 rounded-lg">
                          Rp 0 (Trial)
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      {merchant.billing_status === 'active' && merchant.unique_code > 0 ? (
                        <span className="text-sm font-semibold text-amber-600 bg-amber-50 px-2 py-1 rounded-lg">
                          +{(merchant.unique_code || 0).toLocaleString('id-ID')}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      {merchant.billing_status === 'active' ? (
                        <span className="text-sm font-black text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg">
                          Rp {(merchant.total_with_unique_code || 0).toLocaleString('id-ID')}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="flex gap-2 flex-wrap items-center">
                        {/* Activate Billing Button - Only show for trial/trial_expired AND not suspended */}
                        {(merchant.billing_status === 'trial' || merchant.billing_status === 'trial_expired') && !merchant.is_suspended && (
                          <button
                            onClick={() => openActivateModal(merchant)}
                            disabled={activatingMerchant === merchant.merchant_id}
                            className="btn-modern px-2.5 py-1 text-xs bg-green-500 text-white rounded-lg hover:bg-green-600 transition disabled:opacity-50 font-semibold"
                            title="Aktifkan Billing (5%)"
                          >
                            {activatingMerchant === merchant.merchant_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <><Rocket className="w-3.5 h-3.5 inline" /> Activate</>}
                          </button>
                        )}
                        
                        {/* Payment Actions */}
                        {merchant.billing_status === 'active' && merchant.payment_proof && merchant.invoice_status === 'paid' && (
                          <>
                            <button
                              onClick={() => handleDownloadProof(merchant.invoice_id)}
                              className="btn-modern px-2.5 py-1 text-xs bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition font-semibold"
                              title="Lihat bukti"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleVerifyPayment(merchant.invoice_id)}
                              disabled={verifyingInvoice === merchant.invoice_id}
                              className="btn-modern px-2.5 py-1 text-xs bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition disabled:opacity-50 font-semibold"
                              title="Verifikasi"
                            >
                              {verifyingInvoice === merchant.invoice_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              onClick={() => openRejectModal(merchant.invoice_id)}
                              disabled={rejectingInvoice === merchant.invoice_id}
                              className="btn-modern px-2.5 py-1 text-xs bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition disabled:opacity-50 font-semibold"
                              title="Tolak"
                            >
                              {rejectingInvoice === merchant.invoice_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                            </button>
                          </>
                        )}
                        
                        {/* Separator */}
                        <span className="text-slate-200">|</span>
                        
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
                    )}
                    <div>
                      <span className="text-slate-400">Registered</span>
                      <p className="font-semibold text-slate-600">
                        {merchant.created_at ? new Date(merchant.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-400">Customers</span>
                      <p className="font-semibold text-slate-700">{(merchant.total_customers || 0).toLocaleString('id-ID')}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Revenue</span>
                      <p className="font-bold text-slate-900">Rp {(merchant.month_revenue || 0).toLocaleString('id-ID')}</p>
                    </div>
                    <div>
                      <span className="text-slate-400">Fee Due</span>
                      <p className="font-bold text-violet-600">
                        {merchant.billing_status === 'active'
                          ? `Rp ${(merchant.month_fee_due || 0).toLocaleString('id-ID')}`
                          : 'Rp 0 (Trial)'}
                      </p>
                    </div>
                    {merchant.billing_status === 'active' && merchant.unique_code > 0 && (
                      <div>
                        <span className="text-slate-400">Unique Code</span>
                        <p className="font-semibold text-amber-600">+{(merchant.unique_code || 0).toLocaleString('id-ID')}</p>
                      </div>
                    )}
                    {merchant.billing_status === 'active' && (
                      <div>
                        <span className="text-slate-400">Total to Pay</span>
                        <p className="font-black text-emerald-700">Rp {(merchant.total_with_unique_code || 0).toLocaleString('id-ID')}</p>
                      </div>
                    )}
                  </div>

                  {/* ID */}
                  <div className="mb-3">
                    <span className="font-mono text-[10px] text-slate-400 bg-slate-100 px-2 py-0.5 rounded-lg">{truncateText(merchant.merchant_id, 16)}</span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2 flex-wrap items-center pt-2 border-t border-slate-100">
                    {(merchant.billing_status === 'trial' || merchant.billing_status === 'trial_expired') && !merchant.is_suspended && (
                      <button
                        onClick={() => openActivateModal(merchant)}
                        disabled={activatingMerchant === merchant.merchant_id}
                        className="btn-modern px-3 py-1.5 text-xs bg-green-500 text-white rounded-lg hover:bg-green-600 transition disabled:opacity-50 font-semibold"
                      >
                        {activatingMerchant === merchant.merchant_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <><Rocket className="w-3.5 h-3.5 inline mr-1" />Activate</>}
                      </button>
                    )}
                    {merchant.billing_status === 'active' && merchant.payment_proof && merchant.invoice_status === 'paid' && (
                      <>
                        <button onClick={() => handleDownloadProof(merchant.invoice_id)} className="btn-modern px-2.5 py-1.5 text-xs bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition font-semibold">
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => handleVerifyPayment(merchant.invoice_id)} disabled={verifyingInvoice === merchant.invoice_id} className="btn-modern px-2.5 py-1.5 text-xs bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition disabled:opacity-50 font-semibold">
                          {verifyingInvoice === merchant.invoice_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                        </button>
                        <button onClick={() => openRejectModal(merchant.invoice_id)} disabled={rejectingInvoice === merchant.invoice_id} className="btn-modern px-2.5 py-1.5 text-xs bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition disabled:opacity-50 font-semibold">
                          {rejectingInvoice === merchant.invoice_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                        </button>
                      </>
                    )}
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
                    <th className="text-left">Billing Status</th>
                    <th className="text-left">Revenue (Month)</th>
                    <th className="text-left">Fee Due</th>
                    <th className="text-left">Unique Code</th>
                    <th className="text-left">Total to Pay</th>
                    <th className="text-left">Payment</th>
                    <th className="text-left">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {merchants.map((merchant) => (
                    <tr key={merchant.merchant_id} className={`group ${merchant.is_suspended ? 'bg-red-50/50' : merchant.billing_status === 'trial' ? 'bg-blue-50/30' : ''}`}>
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
                        {merchant.created_at ? new Date(merchant.created_at).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}
                      </td>
                      <td className="whitespace-nowrap text-sm font-semibold text-slate-700">
                        {(merchant.total_customers || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="whitespace-nowrap">
                        {getBillingStatusBadge(merchant.billing_status, merchant.trial_days_remaining)}
                      </td>
                      <td className="whitespace-nowrap text-sm font-bold text-slate-900">
                        Rp {(merchant.month_revenue || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="whitespace-nowrap">
                        {merchant.billing_status === 'active' ? (
                          <span className="text-sm font-black text-violet-600 bg-violet-50 px-3 py-1.5 rounded-lg">
                            Rp {(merchant.month_fee_due || 0).toLocaleString('id-ID')} (5%)
                          </span>
                        ) : (
                          <span className="text-sm font-semibold text-slate-400 bg-slate-100 px-3 py-1.5 rounded-lg">
                            Rp 0 (Trial)
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap">
                        {merchant.billing_status === 'active' && merchant.unique_code > 0 ? (
                          <span className="text-sm font-semibold text-amber-600 bg-amber-50 px-2 py-1 rounded-lg">
                            +{(merchant.unique_code || 0).toLocaleString('id-ID')}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap">
                        {merchant.billing_status === 'active' ? (
                          <span className="text-sm font-black text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg">
                            Rp {(merchant.total_with_unique_code || 0).toLocaleString('id-ID')}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap">
                        <div className="flex gap-2 flex-wrap items-center">
                          {/* Activate Billing Button - Only show for trial/trial_expired AND not suspended */}
                          {(merchant.billing_status === 'trial' || merchant.billing_status === 'trial_expired') && !merchant.is_suspended && (
                            <button
                              onClick={() => openActivateModal(merchant)}
                              disabled={activatingMerchant === merchant.merchant_id}
                              className="btn-modern px-2.5 py-1 text-xs bg-green-500 text-white rounded-lg hover:bg-green-600 transition disabled:opacity-50 font-semibold"
                              title="Aktifkan Billing (5%)"
                            >
                              {activatingMerchant === merchant.merchant_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <><Rocket className="w-3.5 h-3.5 inline" /> Activate</>}
                            </button>
                          )}
                          
                          {/* Payment Actions */}
                          {merchant.billing_status === 'active' && merchant.payment_proof && merchant.invoice_status === 'paid' && (
                            <>
                              <button
                                onClick={() => handleDownloadProof(merchant.invoice_id)}
                                className="btn-modern px-2.5 py-1 text-xs bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition font-semibold"
                                title="Lihat bukti"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleVerifyPayment(merchant.invoice_id)}
                                disabled={verifyingInvoice === merchant.invoice_id}
                                className="btn-modern px-2.5 py-1 text-xs bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition disabled:opacity-50 font-semibold"
                                title="Verifikasi"
                              >
                                {verifyingInvoice === merchant.invoice_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                onClick={() => openRejectModal(merchant.invoice_id)}
                                disabled={rejectingInvoice === merchant.invoice_id}
                                className="btn-modern px-2.5 py-1 text-xs bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition disabled:opacity-50 font-semibold"
                                title="Tolak"
                              >
                                {rejectingInvoice === merchant.invoice_id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                              </button>
                            </>
                          )}
                          
                          {/* Separator */}
                          <span className="text-slate-200">|</span>
                          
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

  // Render current view
  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return renderDashboardView();
      case 'merchants':
        return renderMerchantsView();
      case 'survey':
        return renderSurveyView();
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

      {/* Reject Payment Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4 text-red-600 flex items-center gap-2"><XCircle className="w-5 h-5" /> Reject Payment</h2>
            
            <p className="text-slate-600 mb-4 text-sm">
              Please provide a reason for rejecting this payment. The merchant will be notified via email.
            </p>
            
            <div className="mb-6">
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Rejection Reason *
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g., Payment amount doesn't match, Invalid proof, Wrong account, etc."
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:border-red-500 h-32 text-sm"
                required
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectReason('');
                  setSelectedInvoiceForReject(null);
                }}
                className="flex-1 px-4 py-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition font-medium text-sm"
                disabled={rejectingInvoice}
              >
                Cancel
              </button>
              <button
                onClick={handleRejectPayment}
                disabled={!rejectReason.trim() || rejectingInvoice}
                className="flex-1 px-4 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition disabled:opacity-50 disabled:cursor-not-allowed font-bold text-sm"
              >
                {rejectingInvoice ? 'Rejecting...' : 'Reject Payment'}
              </button>
            </div>
          </div>
        </div>
      )}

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
                  <li>Semua reward & redemption</li>
                  <li>Semua invoice</li>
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

      {/* Activate Billing Modal */}
      {showActivateModal && selectedMerchantForAction && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4 text-green-600 flex items-center gap-2"><Rocket className="w-5 h-5" /> Aktifkan Billing Merchant</h2>
            
            <div className="mb-6">
              <div className="bg-green-50 rounded-xl p-4 mb-4 border border-green-200">
                <p className="text-sm font-bold text-green-700">{selectedMerchantForAction.merchant_name}</p>
                <p className="text-xs text-green-600">{selectedMerchantForAction.email || selectedMerchantForAction.business_name}</p>
                <div className="mt-2">
                  {getBillingStatusBadge(selectedMerchantForAction.billing_status, selectedMerchantForAction.trial_days_remaining)}
                </div>
              </div>
              
              <div className="text-slate-600 text-sm space-y-3">
                <p className="font-semibold">Setelah diaktifkan:</p>
                <ul className="list-disc list-inside ml-2 text-slate-500 space-y-1">
                  <li>Status berubah menjadi <span className="font-bold text-green-600">ACTIVE</span></li>
                  <li>Fee <span className="font-bold text-violet-600">5%</span> mulai berlaku untuk semua transaksi</li>
                  <li>Billing bulanan akan aktif</li>
                  <li>Trial period selesai</li>
                </ul>
                <div className="bg-violet-50 rounded-lg p-3 mt-4 border border-violet-200">
                  <p className="text-xs text-violet-700">
                    <span className="font-semibold">Catatan:</span> Aktivasi tidak bisa dibatalkan. Pastikan merchant sudah siap untuk billing aktif.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowActivateModal(false);
                  setSelectedMerchantForAction(null);
                }}
                className="flex-1 px-4 py-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition font-medium text-sm"
                disabled={activatingMerchant}
              >
                Batal
              </button>
              <button
                onClick={handleActivateMerchant}
                disabled={activatingMerchant}
                className="flex-1 px-4 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed font-bold text-sm"
              >
                {activatingMerchant ? 'Mengaktifkan...' : <><Check className="w-4 h-4 inline" /> Aktifkan Billing</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
