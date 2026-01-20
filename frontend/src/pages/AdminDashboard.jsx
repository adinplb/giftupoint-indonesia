import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../stores/authStore';
import AdminSidebar from '../components/AdminSidebar';
import AdminHeader from '../components/AdminHeader';
import AdminBottomNav from '../components/AdminBottomNav';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);
  const [currentView, setCurrentView] = useState('dashboard');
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
      console.error('Error fetching admin data:', error);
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
      console.error('Error verifying payment:', error);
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
      console.error('Error downloading proof:', error);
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
      console.error('Error rejecting payment:', error);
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
            <span className="badge-success">✓ {summary?.merchants_paid || 0} paid</span>
            <span className="badge-warning">⏳ {summary?.merchants_pending || 0} pending</span>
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
          <div className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-500 font-medium">
            📅 {months[selectedMonth - 1]} {selectedYear}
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

      {/* Merchants Table */}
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
                <th className="text-left">Customers</th>
                <th className="text-left">Revenue (Month)</th>
                <th className="text-left">Fee Due (5%)</th>
                <th className="text-left">Status</th>
                <th className="text-left">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {merchants.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center">
                    <div className="text-slate-400 text-sm font-medium">No merchants found</div>
                  </td>
                </tr>
              ) : (
                merchants.map((merchant) => (
                  <tr key={merchant.merchant_id} className="group">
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
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                        <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        {merchant.total_customers}
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-sm font-bold text-slate-900">
                      Rp {merchant.month_revenue.toLocaleString('id-ID')}
                    </td>
                    <td className="whitespace-nowrap">
                      <span className="text-sm font-black text-violet-600 bg-violet-50 px-3 py-1.5 rounded-lg">
                        Rp {merchant.month_fee_due.toLocaleString('id-ID')}
                      </span>
                    </td>
                    <td className="whitespace-nowrap">
                      <span className={`badge-modern ${
                        merchant.invoice_status === 'verified' ? 'badge-success' :
                        merchant.invoice_status === 'paid' ? 'badge-info' :
                        merchant.invoice_status === 'pending' ? 'badge-warning' :
                        merchant.invoice_status === 'rejected' ? 'badge-danger' :
                        merchant.invoice_status === 'overdue' ? 'badge-danger' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {merchant.invoice_status === 'verified' && '✓ '}
                        {merchant.invoice_status === 'rejected' && '✕ '}
                        {merchant.invoice_status === 'overdue' && '⚠ '}
                        {merchant.invoice_status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="flex gap-2 flex-wrap">
                        {merchant.payment_proof && merchant.invoice_status === 'paid' && (
                          <>
                            <button
                              onClick={() => handleDownloadProof(merchant.invoice_id)}
                              className="btn-modern px-3 py-1.5 text-xs bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition font-semibold"
                            >
                              📥 View
                            </button>
                            <button
                              onClick={() => handleVerifyPayment(merchant.invoice_id)}
                              disabled={verifyingInvoice === merchant.invoice_id}
                              className="btn-modern px-3 py-1.5 text-xs bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition disabled:opacity-50 font-semibold"
                            >
                              {verifyingInvoice === merchant.invoice_id ? '⏳' : '✓'} Verify
                            </button>
                            <button
                              onClick={() => openRejectModal(merchant.invoice_id)}
                              disabled={rejectingInvoice === merchant.invoice_id}
                              className="btn-modern px-3 py-1.5 text-xs bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition disabled:opacity-50 font-semibold"
                            >
                              {rejectingInvoice === merchant.invoice_id ? '⏳' : '✕'} Reject
                            </button>
                          </>
                        )}
                        {merchant.invoice_status === 'verified' && (
                          <span className="text-green-600 text-xs font-bold flex items-center gap-1">
                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                            Verified
                          </span>
                        )}
                        {merchant.invoice_status === 'rejected' && (
                          <span className="text-red-600 text-xs font-bold" title={merchant.rejection_reason}>
                            ❌ Rejected
                          </span>
                        )}
                        {(merchant.invoice_status === 'pending' || merchant.invoice_status === 'overdue') && !merchant.payment_proof && (
                          <span className="text-slate-400 text-xs font-medium">
                            {merchant.invoice_status === 'overdue' ? '⚠️ Overdue' : '⏳ Awaiting payment'}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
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

  // Render current view
  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return renderDashboardView();
      case 'merchants':
        return renderMerchantsView();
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
      <div className="flex-1 flex flex-col md:ml-[250px]">
        {/* Header */}
        <AdminHeader onLogout={handleLogout} />

        {/* Content */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 pb-24 md:pb-8">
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
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-4 text-red-600">❌ Reject Payment</h2>
            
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
    </div>
  );
}
