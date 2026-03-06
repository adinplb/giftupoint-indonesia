import React, { useState, useEffect, useMemo } from 'react';
import api, { storesAPI } from '../services/api';
import useAuthStore from '../stores/authStore';
import { 
  ChevronLeft, ChevronRight, Gift, Clock, Ban, CheckCircle, 
  CreditCard, FileText, AlertTriangle, XCircle, Calendar, 
  Lock, RefreshCw, Loader2, Phone, Sparkles, Info,
  TrendingUp, Percent, Rocket, Calculator
} from 'lucide-react';

export default function BillingView() {
  const user = useAuthStore((state) => state.user);
  const [billingData, setBillingData] = useState(null);
  const [billingStatus, setBillingStatus] = useState(null);
  const [stores, setStores] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentProof, setPaymentProof] = useState(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Truncate helper for consistent display
  const truncateText = (text, maxLength = 12) => {
    if (!text) return 'N/A';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Calculate available years based on user registration date
  const { availableYears, availableMonths } = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    
    // Get registration date from user, default to current date if not available
    const registrationDate = user?.created_at ? new Date(user.created_at) : new Date();
    const regYear = registrationDate.getFullYear();
    const regMonth = registrationDate.getMonth() + 1;
    
    // Generate years from registration year to current year
    const years = [];
    for (let y = regYear; y <= currentYear; y++) {
      years.push(y);
    }
    
    // Generate available months for the selected year
    let monthsForYear = [];
    for (let m = 1; m <= 12; m++) {
      // Skip months before registration
      if (selectedYear === regYear && m < regMonth) continue;
      // Skip months after current date
      if (selectedYear === currentYear && m > currentMonth) continue;
      monthsForYear.push(m);
    }
    
    // Fallback: if no months available (edge case), show current month
    if (monthsForYear.length === 0) {
      monthsForYear = [currentMonth];
    }
    
    return { availableYears: years, availableMonths: monthsForYear };
  }, [user?.created_at, selectedYear]);

  // Adjust selected month when year changes to ensure valid selection
  useEffect(() => {
    if (availableMonths.length > 0 && !availableMonths.includes(selectedMonth)) {
      // Select the latest available month for the selected year
      setSelectedMonth(availableMonths[availableMonths.length - 1]);
    }
  }, [availableMonths, selectedMonth]);

  useEffect(() => {
    fetchBillingData();
  }, [selectedMonth, selectedYear]);

  // Reset to page 1 when transactions change
  useEffect(() => {
    setCurrentPage(1);
  }, [transactions]);

  const fetchBillingData = async () => {
    try {
      setLoading(true);
      const [invoiceRes, transactionsRes, billingStatusRes, storesRes] = await Promise.all([
        api.get(`/billing/owner/invoice?month=${selectedMonth}&year=${selectedYear}`),
        api.get(`/billing/owner/transactions?month=${selectedMonth}&year=${selectedYear}`),
        api.get('/billing/owner/billing-status'),
        storesAPI.getAll()
      ]);
      setBillingData(invoiceRes.data);
      setTransactions(transactionsRes.data);
      setBillingStatus(billingStatusRes.data);
      setStores(storesRes.data || []);
    } catch (error) {
      // Silent fail
    } finally {
      setLoading(false);
    }
  };

  // Pagination logic
  const totalPages = Math.ceil(transactions.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentTransactions = transactions.slice(startIndex, endIndex);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPaymentProof(file);
    }
  };

  const uploadPaymentProof = async () => {
    if (!paymentProof || !billingData?.invoice?.id) return;

    try {
      setUploadingProof(true);
      
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          await api.post('/billing/owner/payment-proof', {
            invoice_id: billingData.invoice.id,
            file_name: paymentProof.name,
            file_url: reader.result
          });
          
          setShowPaymentModal(false);
          setPaymentProof(null);
          fetchBillingData();
          alert('Payment proof uploaded successfully!');
        } catch (error) {
          alert('Failed to upload payment proof');
        }
      };
      reader.readAsDataURL(paymentProof);
    } catch (error) {
      // Silent fail
    } finally {
      setUploadingProof(false);
    }
  };

  const generatePDFReport = () => {
    const printWindow = window.open('', '_blank');
    const invoice = billingData?.invoice;
    
    // Merchant details from user and store
    const merchantName = user?.full_name || 'N/A';
    // Business name should be the store/coffee shop name, not owner name
    const businessName = stores?.[0]?.name || user?.store_name || user?.business_name || merchantName;
    const merchantEmail = user?.email || 'N/A';
    const merchantPhone = user?.phone || user?.whatsapp_number || 'N/A';
    const merchantAddress = stores?.[0]?.address || user?.address || 'N/A';
    
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Invoice Report - ${months[selectedMonth - 1]} ${selectedYear}</title>
        <style>
          body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
          h1 { color: #4F46E5; margin-bottom: 5px; }
          .subtitle { color: #666; margin-bottom: 30px; }
          .merchant-info { background: #f8f9fa; border-radius: 8px; padding: 20px; margin-bottom: 20px; }
          .merchant-info h3 { margin-top: 0; color: #333; border-bottom: 2px solid #4F46E5; padding-bottom: 10px; }
          .merchant-info p { margin: 8px 0; }
          .merchant-info strong { color: #555; min-width: 120px; display: inline-block; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th, td { border: 1px solid #ddd; padding: 10px 8px; text-align: left; }
          th { background-color: #4F46E5; color: white; }
          tr:nth-child(even) { background-color: #f9f9f9; }
          .summary { margin: 20px 0; padding: 20px; background: #EEF2FF; border-radius: 8px; border-left: 4px solid #4F46E5; }
          .summary h2 { margin-top: 0; color: #4F46E5; }
          .total-row { font-weight: bold; background-color: #f0f0f0 !important; }
          .footer { margin-top: 40px; text-align: center; color: #888; font-size: 12px; border-top: 1px solid #ddd; padding-top: 20px; }
          .status-badge { padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: bold; }
          .status-pending { background: #FEF3C7; color: #92400E; }
          .status-paid { background: #DBEAFE; color: #1E40AF; }
          .status-verified { background: #D1FAE5; color: #065F46; }
          .status-rejected { background: #FEE2E2; color: #991B1B; }
          @media print {
            body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
          }
        </style>
      </head>
      <body>
        <h1>GiftuPoint Invoice Report</h1>
        <p class="subtitle">Period: ${months[selectedMonth - 1]} ${selectedYear}</p>
        
        <div class="merchant-info">
          <h3>Merchant Information</h3>
          <p><strong>Business Name:</strong> ${businessName}</p>
          <p><strong>Owner Name:</strong> ${merchantName}</p>
          <p><strong>Email:</strong> ${merchantEmail}</p>
          <p><strong>Phone:</strong> ${merchantPhone}</p>
          <p><strong>Address:</strong> ${merchantAddress}</p>
        </div>
        
        <div class="summary">
          <h2>Invoice Summary</h2>
          <p><strong>Invoice Period:</strong> ${months[selectedMonth - 1]} ${selectedYear}</p>
          <p><strong>Total Transactions:</strong> ${invoice?.total_transactions || 0}</p>
          <p><strong>Gross Revenue:</strong> Rp ${(invoice?.total_transaction_amount || 0).toLocaleString('id-ID')}</p>
          <p><strong>Success Fee (5%):</strong> Rp ${(invoice?.total_fee_amount || 0).toLocaleString('id-ID')}</p>
          ${invoice?.unique_code ? `<p><strong>Kode Unik:</strong> + ${invoice.unique_code}</p>` : ''}
          ${invoice?.unique_code ? `<p style="font-size: 16px; color: #B45309;"><strong>TOTAL TRANSFER:</strong> Rp ${(invoice?.total_with_unique_code || 0).toLocaleString('id-ID')}</p>` : ''}
          <p><strong>Status:</strong> <span class="status-badge status-${invoice?.invoice_status || 'pending'}">${invoice?.invoice_status?.toUpperCase() || 'PENDING'}</span></p>
        </div>
        
        <h3>Transaction Details</h3>
        <table>
          <thead>
            <tr>
              <th>No</th>
              <th>Transaction ID</th>
              <th>Customer</th>
              <th>Phone</th>
              <th>Date</th>
              <th>Amount</th>
              <th>Success Fee (5%)</th>
            </tr>
          </thead>
          <tbody>
            ${transactions.map((t, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td>${t.transaction_id?.substring(0, 8) || 'N/A'}</td>
                <td>${t.customer_name || '<i style="color: #9ca3af;">Deleted Customer</i>'}</td>
                <td>${t.customer_phone || '-'}</td>
                <td>${new Date(t.order_date).toLocaleDateString('id-ID')}</td>
                <td>Rp ${t.order_amount.toLocaleString('id-ID')}</td>
                <td>Rp ${t.success_fee.toLocaleString('id-ID')}</td>
              </tr>
            `).join('')}
            <tr class="total-row">
              <td colspan="5" style="text-align: right;"><strong>TOTAL</strong></td>
              <td><strong>Rp ${(invoice?.total_transaction_amount || 0).toLocaleString('id-ID')}</strong></td>
              <td><strong>Rp ${(invoice?.total_fee_amount || 0).toLocaleString('id-ID')}</strong></td>
            </tr>
          </tbody>
        </table>
        
        <div class="footer">
          <p>Generated on ${new Date().toLocaleString('id-ID')}</p>
          <p>© ${new Date().getFullYear()} GiftuPoint - Platform Loyalti untuk UMKM Indonesia</p>
        </div>
      </body>
      </html>
    `;
    
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };

  const getNextBillingDate = () => {
    const nextMonth = selectedMonth === 12 ? 1 : selectedMonth + 1;
    const nextYear = selectedMonth === 12 ? selectedYear + 1 : selectedYear;
    return `01 ${months[nextMonth - 1]} ${nextYear}`;
  };

  // Check if payment can be made for selected period
  const canMakePayment = () => {
    // If invoice has can_pay flag, use it
    if (billingData?.invoice?.can_pay !== undefined) {
      return billingData.invoice.can_pay;
    }
    // Fallback: check if billing period has ended (current date >= 1st of next month)
    const now = new Date();
    const paymentAvailableDate = new Date(selectedYear, selectedMonth, 1); // 1st of next month (month is 0-indexed)
    return now >= paymentAvailableDate;
  };

  const getPaymentAvailableDate = () => {
    if (billingData?.invoice?.payment_available_date) {
      return new Date(billingData.invoice.payment_available_date).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      });
    }
    const nextMonth = selectedMonth === 12 ? 1 : selectedMonth + 1;
    const nextYear = selectedMonth === 12 ? selectedYear + 1 : selectedYear;
    return `1 ${months[nextMonth - 1]} ${nextYear}`;
  };

  const getBillingPeriodText = () => {
    const lastDay = new Date(selectedYear, selectedMonth, 0).getDate(); // Last day of selected month
    return `1 - ${lastDay} ${months[selectedMonth - 1]} ${selectedYear}`;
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

  const getStatusMessage = (status) => {
    switch (status) {
      case 'verified':
        return 'Payment verified by GiftuPoint';
      case 'paid':
        return 'Waiting for admin verification';
      case 'pending':
        return 'Please pay and upload payment proof';
      case 'rejected':
        return 'Payment rejected - please re-upload';
      case 'overdue':
        return 'Payment overdue - please pay immediately';
      default:
        return '';
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12">
        <div className="relative">
          <div className="animate-spin rounded-full h-14 w-14 border-4 border-indigo-200 border-t-indigo-600"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="h-6 w-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 animate-pulse"></div>
          </div>
        </div>
        <p className="text-slate-500 font-medium text-sm mt-4">Loading billing data...</p>
      </div>
    );
  }

  const invoice = billingData?.invoice;
  
  // Get fee percentage based on billing status
  const feePercentage = billingStatus?.billing_status === 'active' ? 5 : 0;
  const isTrialActive = billingStatus?.billing_status === 'trial';
  const isTrialExpired = billingStatus?.billing_status === 'trial_expired';
  const isSuspended = billingStatus?.billing_status === 'suspended';
  const trialDaysRemaining = billingStatus?.trial_days_remaining;

  return (
    <div className="space-y-6">
      {/* Billing Status Banner */}
      {isTrialActive && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-500 to-cyan-500 p-4 text-white shadow-lg">
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10 blur-xl"></div>
          <div className="relative flex items-center gap-4">
            <div className="flex-shrink-0 bg-white/20 rounded-xl p-3">
              <Gift className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg">Free Trial</h3>
              <p className="text-blue-100 text-sm">
                Anda dalam masa trial gratis. Fee 0% untuk semua transaksi.
                {trialDaysRemaining !== null && trialDaysRemaining !== undefined && (
                  <span className="font-bold ml-1">{trialDaysRemaining} hari tersisa</span>
                )}
              </p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-black">0%</p>
              <p className="text-xs text-blue-100">Fee Transaksi</p>
            </div>
          </div>
        </div>
      )}
      
      {isTrialExpired && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-orange-500 to-red-500 p-4 text-white shadow-lg">
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10 blur-xl"></div>
          <div className="relative flex items-center gap-4">
            <div className="flex-shrink-0 bg-white/20 rounded-xl p-3">
              <Clock className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg">Trial Berakhir</h3>
              <p className="text-orange-100 text-sm">
                Masa trial telah berakhir. Hubungi admin untuk mengaktifkan akun Anda.
              </p>
            </div>
          </div>
        </div>
      )}
      
      {isSuspended && !isTrialExpired && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-red-600 to-red-700 p-4 text-white shadow-lg">
          <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/10 blur-xl"></div>
          <div className="relative flex items-center gap-4">
            <div className="flex-shrink-0 bg-white/20 rounded-xl p-3">
              <Ban className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-lg">Akun Suspended</h3>
              <p className="text-red-100 text-sm">
                Akun Anda sedang di-suspend. Hubungi admin untuk informasi lebih lanjut.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-700 p-4 sm:p-6 text-white shadow-xl">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-purple-400/20 blur-2xl"></div>
        <div className="relative flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 sm:gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">Billing & Invoice</h1>
            <p className="mt-1 text-sm sm:text-base text-indigo-100">Manage your monthly fees and payments</p>
          </div>
          
          {/* Month/Year Selector */}
          <div className="flex gap-2">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              className="px-3 sm:px-4 py-2 sm:py-2.5 border-2 border-white/20 rounded-xl bg-white/10 backdrop-blur text-sm font-semibold text-white focus:border-white/40 transition-all cursor-pointer flex-1 sm:flex-none"
            >
              {availableMonths.map((monthNum) => (
                <option key={monthNum} value={monthNum} className="text-slate-900">{months[monthNum - 1]}</option>
              ))}
            </select>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="px-4 py-2.5 border-2 border-white/20 rounded-xl bg-white/10 backdrop-blur text-sm font-semibold text-white focus:border-white/40 transition-all cursor-pointer"
            >
              {availableYears.map(year => (
                <option key={year} value={year} className="text-slate-900">{year}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Summary Boxes */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
        {/* Total Fee Due */}
        <div className="stat-card sm:col-span-2 md:col-span-1" style={{'--stat-color': '#6366F1'}}>
          <h3 className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">Total Fee Due ({feePercentage}%)</h3>
          <p className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
            {isTrialActive ? (
              <span className="text-green-600">Rp 0 (Trial)</span>
            ) : (
              <>Rp {(invoice?.total_fee_amount || 0).toLocaleString('id-ID')}</>
            )}
          </p>
          {/* Unique Code Display */}
          {!isTrialActive && invoice?.unique_code > 0 && (
            <div className="mt-2 p-2 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-xs font-bold text-amber-800">
                + Kode Unik: <span className="text-amber-600">{invoice.unique_code}</span>
              </p>
              <p className="text-sm font-black text-amber-900 mt-1">
                Total Transfer: Rp {(invoice?.total_with_unique_code || 0).toLocaleString('id-ID')}
              </p>
            </div>
          )}
          <div className="mt-3 pt-3 border-t border-slate-100">
            <p className="text-xs text-slate-500 font-medium">
              Billing period: {getBillingPeriodText()}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              {canMakePayment() 
                ? `Due date: ${invoice?.due_date ? new Date(invoice.due_date).toLocaleDateString('id-ID') : getNextBillingDate()}`
                : `Payment available: ${getPaymentAvailableDate()}`
              }
            </p>
          </div>
        </div>

        {/* Gross Revenue */}
        <div className="stat-card" style={{'--stat-color': '#22C55E'}}>
          <h3 className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">Gross Revenue</h3>
          <p className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
            Rp {(invoice?.total_transaction_amount || 0).toLocaleString('id-ID')}
          </p>
          <div className="mt-3 pt-3 border-t border-slate-100">
            <p className="text-[10px] sm:text-xs text-slate-500 font-medium flex items-center gap-1.5">
              <span className="w-2 h-2 bg-green-500 rounded-full"></span>
              {invoice?.total_transactions || 0} transactions
            </p>
          </div>
        </div>

        {/* System Status / Billing Status */}
        <div className="stat-card" style={{'--stat-color': '#3B82F6'}}>
          <h3 className="text-[10px] sm:text-xs font-bold text-slate-400 uppercase tracking-wider">
            {isTrialActive ? 'Trial Status' : 'System Status'}
          </h3>
          
          {isTrialActive ? (
            <>
              <p className="text-xl sm:text-2xl font-black text-blue-600 mt-2 flex items-center gap-2">
                <Gift className="w-6 h-6" />
                FREE TRIAL
              </p>
              <div className="mt-3 pt-3 border-t border-slate-100">
                <span className="badge-modern bg-blue-100 text-blue-700">
                  {trialDaysRemaining !== null && trialDaysRemaining !== undefined 
                    ? `${trialDaysRemaining} hari tersisa` 
                    : 'Trial Aktif'}
                </span>
                <p className="text-xs text-slate-500 mt-2">
                  Nikmati semua fitur gratis selama masa trial
                </p>
              </div>
            </>
          ) : isTrialExpired ? (
            <>
              <p className="text-xl sm:text-2xl font-black text-orange-600 mt-2 flex items-center gap-2">
                <Clock className="w-6 h-6" />
                EXPIRED
              </p>
              <div className="mt-3 pt-3 border-t border-slate-100">
                <span className="badge-modern bg-orange-100 text-orange-700">
                  Trial Berakhir
                </span>
                <p className="text-xs text-slate-500 mt-2">
                  Hubungi admin untuk mengaktifkan akun
                </p>
              </div>
            </>
          ) : isSuspended ? (
            <>
              <p className="text-xl sm:text-2xl font-black text-red-600 mt-2 flex items-center gap-2">
                <Ban className="w-6 h-6" />
                SUSPENDED
              </p>
              <div className="mt-3 pt-3 border-t border-slate-100">
                <span className="badge-modern bg-red-100 text-red-700">
                  Akun Di-suspend
                </span>
                <p className="text-xs text-slate-500 mt-2">
                  Hubungi admin untuk info lebih lanjut
                </p>
              </div>
            </>
          ) : (
            <>
              <p className="text-xl sm:text-2xl font-black text-green-600 mt-2 flex items-center gap-2">
                <span className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></span>
                ACTIVE
              </p>
              <div className="mt-3 pt-3 border-t border-slate-100">
                <span className={`badge-modern ${
                  invoice?.invoice_status === 'verified' ? 'badge-success' :
                  invoice?.invoice_status === 'paid' ? 'badge-info' :
                  invoice?.invoice_status === 'pending' ? 'badge-warning' :
                  invoice?.invoice_status === 'rejected' ? 'badge-danger' :
                  invoice?.invoice_status === 'overdue' ? 'badge-danger' : 'bg-slate-100 text-slate-600'
                }`}>
                  Payment: {invoice?.invoice_status || 'pending'}
                </span>
                <p className="text-xs text-slate-500 mt-2">
                  {getStatusMessage(invoice?.invoice_status)}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Billing Period Active Notice - can't pay yet (only show for ACTIVE billing status) */}
      {billingStatus?.billing_status === 'active' && invoice?.invoice_status === 'pending' && !canMakePayment() && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <Calendar className="w-6 h-6 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-blue-800">Billing Period In Progress</h3>
              <p className="text-sm text-blue-700 mt-1">
                The billing period for <strong>{months[selectedMonth - 1]} {selectedYear}</strong> is still ongoing.
              </p>
              <p className="text-sm text-blue-600 mt-2">
                Payment will be available starting <strong>{getPaymentAvailableDate()}</strong>. 
                You'll have until <strong>{invoice?.due_date ? new Date(invoice.due_date).toLocaleDateString('id-ID') : getNextBillingDate()}</strong> to complete payment.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Rejection Notice - only for ACTIVE billing */}
      {billingStatus?.billing_status === 'active' && invoice?.invoice_status === 'rejected' && invoice?.rejection_reason && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <XCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-red-800">Payment Rejected</h3>
              <p className="text-sm text-red-700 mt-1">
                <strong>Reason:</strong> {invoice.rejection_reason}
              </p>
              <p className="text-sm text-red-600 mt-2">
                Please upload a new payment proof to resolve this issue.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Overdue Notice - only for ACTIVE billing */}
      {billingStatus?.billing_status === 'active' && invoice?.invoice_status === 'overdue' && (
        <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-orange-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-bold text-orange-800">Payment Overdue</h3>
              <p className="text-sm text-orange-700 mt-1">
                Your payment was due on {new Date(invoice.due_date).toLocaleDateString('id-ID')}. 
                Please pay immediately to avoid service interruption.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Transactions Table */}
      <div className="table-brutalist-wrapper">
        <div className="section-brutalist-header flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
            <h2 className="text-base sm:text-lg font-black">Customer Transactions</h2>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={generatePDFReport}
                className="btn-modern px-3 sm:px-4 py-2 sm:py-2.5 bg-white text-slate-800 rounded-xl hover:bg-slate-100 transition text-xs sm:text-sm font-semibold shadow-sm border-2 border-slate-300 flex items-center gap-1.5"
              >
                <FileText className="w-4 h-4" /> PDF
              </button>
              {/* Show pay button only if billing is ACTIVE AND payment is available AND status allows */}
              {billingStatus?.billing_status === 'active' && (invoice?.invoice_status === 'pending' || invoice?.invoice_status === 'rejected' || invoice?.invoice_status === 'overdue') && canMakePayment() && (
                <button
                  onClick={() => setShowPaymentModal(true)}
                  className={`btn-modern px-3 sm:px-4 py-2 sm:py-2.5 text-white rounded-xl transition text-xs sm:text-sm font-bold shadow-md ${
                    invoice?.invoice_status === 'rejected' 
                      ? 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 shadow-red-500/20' 
                      : invoice?.invoice_status === 'overdue'
                      ? 'bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 shadow-orange-500/20'
                      : 'bg-gradient-to-r from-brand-teal to-teal-500 hover:from-teal-500 hover:to-teal-600 shadow-teal-500/20'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    {invoice?.invoice_status === 'rejected' ? <><RefreshCw className="w-4 h-4" /> Re-upload</> : <><CreditCard className="w-4 h-4" /> Pay Fee</>}
                  </span>
                </button>
              )}
              {/* Show disabled button with info if billing period hasn't ended (only for ACTIVE billing) */}
              {billingStatus?.billing_status === 'active' && (invoice?.invoice_status === 'pending') && !canMakePayment() && (
                <button
                  disabled
                  className="btn-modern px-3 sm:px-4 py-2 sm:py-2.5 bg-slate-200 text-slate-400 rounded-xl text-xs sm:text-sm font-bold cursor-not-allowed hidden sm:block"
                  title={`Payment available from ${getPaymentAvailableDate()}`}
                >
                  <span className="flex items-center gap-1.5"><Lock className="w-4 h-4" /> {getPaymentAvailableDate()}</span>
                </button>
              )}
              {/* Show trial badge instead of payment buttons during trial */}
              {isTrialActive && (
                <span className="badge-modern bg-blue-100 text-blue-700 text-xs px-3 py-2 flex items-center gap-1.5">
                  <Gift className="w-4 h-4" /> No Payment Required (Trial)
                </span>
              )}
              {billingStatus?.billing_status === 'active' && invoice?.invoice_status === 'paid' && (
                <span className="badge-modern badge-info text-xs flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Verifying
                </span>
              )}
              {billingStatus?.billing_status === 'active' && invoice?.invoice_status === 'verified' && (
                <span className="badge-modern badge-success text-xs flex items-center gap-1">
                  <CheckCircle className="w-3 h-3" /> Verified
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="md:hidden divide-y divide-slate-100">
          {currentTransactions.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-slate-400 font-medium">No transactions found</p>
            </div>
          ) : (
            currentTransactions.map((transaction, idx) => (
              <div key={idx} className="p-4">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex-1 min-w-0">
                    {transaction.customer_name ? (
                      <p className="font-bold text-slate-900 text-sm truncate">{transaction.customer_name}</p>
                    ) : (
                      <p className="font-medium text-slate-400 italic text-sm">Deleted Customer</p>
                    )}
                    <p className="text-xs text-slate-400">{transaction.customer_phone || '-'}</p>
                  </div>
                  <span className={`badge-modern text-[10px] flex items-center gap-0.5 ${invoice?.invoice_status === 'verified' ? 'badge-success' : 'badge-warning'}`}>
                    {invoice?.invoice_status === 'verified' ? <CheckCircle className="w-3 h-3" /> : <Loader2 className="w-3 h-3 animate-spin" />}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs text-slate-500">
                      {new Date(transaction.order_date).toLocaleDateString('id-ID')}
                    </p>
                    <p className="font-bold text-slate-900 text-sm">
                      Rp {transaction.order_amount.toLocaleString('id-ID')}
                    </p>
                  </div>
                  <span className="text-sm font-black text-violet-600 bg-violet-50 px-2 py-1 rounded-lg">
                    Fee: Rp {transaction.success_fee.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View */}
        <div className="overflow-x-auto hidden md:block">
          <table className="min-w-full table-brutalist">
            <thead>
              <tr>
                <th className="text-left">Transaction ID</th>
                <th className="text-left">Customer Info</th>
                <th className="text-left">Order Date</th>
                <th className="text-left">Order Amount</th>
                <th className="text-left">Success Fee (5%)</th>
                <th className="text-left">Verification</th>
              </tr>
            </thead>
            <tbody>
              {currentTransactions.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center">
                    <div className="text-slate-400 font-medium">No transactions found for this period</div>
                  </td>
                </tr>
              ) : (
                currentTransactions.map((transaction, idx) => (
                  <tr key={idx}>
                    <td className="whitespace-nowrap text-sm" title={transaction.transaction_id}>
                      <span className="font-mono bg-slate-100 px-2 py-1 rounded-lg text-slate-600">{truncateText(transaction.transaction_id, 12)}</span>
                    </td>
                    <td className="whitespace-nowrap">
                      {transaction.customer_name ? (
                        <>
                          <div className="text-sm font-bold text-slate-900" title={transaction.customer_name}>
                            {truncateText(transaction.customer_name, 18)}
                          </div>
                          <div className="text-xs text-slate-400">{transaction.customer_phone || '-'}</div>
                        </>
                      ) : (
                        <>
                          <div className="text-sm font-medium text-slate-400 italic">Deleted Customer</div>
                          <div className="text-xs text-slate-400">-</div>
                        </>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-sm text-slate-600 font-medium">
                      {new Date(transaction.order_date).toLocaleDateString('id-ID')}
                    </td>
                    <td className="whitespace-nowrap text-sm font-bold text-slate-900">
                      Rp {transaction.order_amount.toLocaleString('id-ID')}
                    </td>
                    <td className="whitespace-nowrap">
                      <span className="text-sm font-black text-violet-600 bg-violet-50 px-3 py-1.5 rounded-lg">
                        Rp {transaction.success_fee.toLocaleString('id-ID')}
                      </span>
                    </td>
                    <td className="whitespace-nowrap">
                      {billingStatus?.billing_status === 'trial' ? (
                        <span className="badge-modern flex items-center gap-1 badge-info">
                          <Gift className="w-3 h-3" /> Free (Trial)
                        </span>
                      ) : (
                        <span className={`badge-modern flex items-center gap-1 ${
                          invoice?.invoice_status === 'verified' 
                            ? 'badge-success' 
                            : 'badge-warning'
                        }`}>
                          {invoice?.invoice_status === 'verified' ? <><CheckCircle className="w-3 h-3" /> Verified</> : <><Clock className="w-3 h-3" /> Pending</>}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 sm:px-6 py-3 sm:py-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4">
            <p className="text-xs sm:text-sm text-slate-500 order-2 sm:order-1">
              {startIndex + 1}-{Math.min(endIndex, transactions.length)} of {transactions.length}
            </p>
            <div className="flex items-center gap-2 order-1 sm:order-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                disabled={currentPage === 1}
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <ChevronLeft className="w-4 h-4 text-slate-600" />
              </button>
              
              {/* Page Numbers */}
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(page => {
                    // Show first, last, current, and pages around current
                    if (page === 1 || page === totalPages) return true;
                    if (Math.abs(page - currentPage) <= 1) return true;
                    return false;
                  })
                  .map((page, idx, arr) => (
                    <React.Fragment key={page}>
                      {idx > 0 && arr[idx - 1] !== page - 1 && (
                        <span className="px-2 text-slate-400">...</span>
                      )}
                      <button
                        onClick={() => setCurrentPage(page)}
                        className={`w-8 h-8 rounded-lg text-sm font-medium transition ${
                          currentPage === page
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {page}
                      </button>
                    </React.Fragment>
                  ))}
              </div>
              
              <button
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                disabled={currentPage === totalPages}
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                <ChevronRight className="w-4 h-4 text-slate-600" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* How Success Fee Works - Info Section */}
      <div className="table-brutalist-wrapper mt-6">
        <div className="section-brutalist-header">
          <h2 className="section-brutalist-title flex items-center gap-2">
            <Info className="w-5 h-5" />
            HOW OUR SUCCESS FEE WORKS?
          </h2>
          <p className="text-xs text-slate-500 mt-1">Bagaimana sistem success fee kami bekerja</p>
        </div>
        
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Incremental Revenue */}
            <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl p-5 border-2 border-emerald-200">
              <div className="w-12 h-12 bg-emerald-500 rounded-xl flex items-center justify-center mb-4">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-black text-slate-900 text-base sm:text-lg mb-2">INCREMENTAL REVENUE</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Kami hanya menghitung fee dari transaksi member yang kembali berbelanja. 
                Bukan dari semua transaksi, tapi khusus dari repeat customers yang datang 
                karena program loyalty Anda.
              </p>
            </div>

            {/* Fair 5% Model */}
            <div className="bg-gradient-to-br from-violet-50 to-indigo-50 rounded-xl p-5 border-2 border-violet-200">
              <div className="w-12 h-12 bg-violet-500 rounded-xl flex items-center justify-center mb-4">
                <Percent className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-black text-slate-900 text-base sm:text-lg mb-2">FAIR 5% MODEL</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Cukup 5% dari nilai transaksi repeat customer. Tidak ada biaya bulanan, 
                tidak ada setup fee, tidak ada biaya tersembunyi. Anda hanya membayar 
                ketika program kami berhasil mendatangkan pelanggan kembali.
              </p>
            </div>

            {/* Sustainable Growth */}
            <div className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-xl p-5 border-2 border-amber-200">
              <div className="w-12 h-12 bg-amber-500 rounded-xl flex items-center justify-center mb-4">
                <Rocket className="w-6 h-6 text-white" />
              </div>
              <h3 className="font-black text-slate-900 text-base sm:text-lg mb-2">SUSTAINABLE GROWTH</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Model bisnis kami selaras dengan kesuksesan Anda. Semakin banyak repeat 
                customer, semakin berkembang bisnis Anda, dan kami turut bertumbuh bersama. 
                Win-win solution untuk pertumbuhan berkelanjutan.
              </p>
            </div>
          </div>

          {/* Additional Info */}
          <div className="mt-6 bg-slate-50 rounded-xl p-4 border border-slate-200">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-slate-200 rounded-lg flex items-center justify-center flex-shrink-0">
                <Calculator className="w-4 h-4 text-slate-600" />
              </div>
              <div>
                <h4 className="font-bold text-slate-800 text-sm">Contoh Perhitungan</h4>
                <p className="text-xs text-slate-600 mt-1">
                  Member A berbelanja Rp 100.000 → Success Fee = Rp 5.000 (5%). 
                  Jika member tersebut tidak pernah kembali, Anda tidak perlu membayar fee apapun untuk member tersebut.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-2 text-slate-900">Pay Success Fee</h2>
            
            {/* Billing Period Confirmation */}
            <div className="mb-4 bg-indigo-50 border-2 border-indigo-200 rounded-xl p-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                <div>
                  <span className="text-xs text-indigo-600 font-medium">Billing Period:</span>
                  <p className="font-black text-lg text-indigo-800">
                    {months[selectedMonth - 1]} {selectedYear}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="mb-6">
              <h3 className="font-bold text-slate-700 mb-2">Bank Details - GiftuPoint</h3>
              <div className="bg-slate-50 p-4 rounded-xl space-y-2">
                <div>
                  <span className="text-xs text-slate-500">Bank Name:</span>
                  <p className="font-bold text-slate-900">BNI (Bank Negara Indonesia)</p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Account Number:</span>
                  <p className="font-bold text-slate-900">1884353429</p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Account Name:</span>
                  <p className="font-bold text-slate-900">Muhammad Adin Palimbani</p>
                </div>
                <div className="border-t border-slate-200 pt-2 mt-2">
                  <span className="text-xs text-slate-500">Success Fee (5%):</span>
                  <p className="font-bold text-slate-900">
                    Rp {(invoice?.total_fee_amount || 0).toLocaleString('id-ID')}
                  </p>
                </div>
                {invoice?.unique_code > 0 && (
                  <>
                    <div>
                      <span className="text-xs text-slate-500">Kode Unik:</span>
                      <p className="font-bold text-amber-600">+ {invoice.unique_code}</p>
                    </div>
                    <div className="bg-amber-50 border-2 border-amber-300 rounded-lg p-3 -mx-1">
                      <span className="text-xs text-amber-700 font-semibold flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> TOTAL YANG HARUS DITRANSFER:</span>
                      <p className="font-black text-2xl text-amber-900">
                        Rp {(invoice?.total_with_unique_code || 0).toLocaleString('id-ID')}
                      </p>
                      <p className="text-xs text-amber-600 mt-1">
                        Pastikan nominal transfer sesuai agar pembayaran terverifikasi otomatis
                      </p>
                    </div>
                  </>
                )}
                {!invoice?.unique_code && (
                  <div className="border-t border-slate-200 pt-2">
                    <span className="text-xs text-slate-500">Amount to Pay:</span>
                    <p className="font-bold text-xl text-indigo-600">
                      Rp {(invoice?.total_fee_amount || 0).toLocaleString('id-ID')}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="mb-6">
              <label className="block text-sm font-bold text-slate-700 mb-2">
                Upload Payment Proof (PNG/JPG)
              </label>
              <input
                type="file"
                accept="image/png,image/jpeg,image/jpg"
                onChange={handleFileChange}
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
              />
              {paymentProof && (
                <p className="text-sm text-slate-600 mt-2">
                  Selected: {paymentProof.name}
                </p>
              )}
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowPaymentModal(false);
                  setPaymentProof(null);
                }}
                className="flex-1 px-4 py-3 border border-slate-200 rounded-xl hover:bg-slate-50 transition font-medium text-sm"
                disabled={uploadingProof}
              >
                Cancel
              </button>
              <button
                onClick={uploadPaymentProof}
                disabled={!paymentProof || uploadingProof}
                className="flex-1 px-4 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed font-bold text-sm"
              >
                {uploadingProof ? 'Uploading...' : 'Upload Proof'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
