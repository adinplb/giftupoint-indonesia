import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import useAuthStore from '../stores/authStore';
import { useToast } from './Toast';
import api, { customersAPI, rewardsAPI, pointRulesAPI, transactionsAPI, redemptionsAPI, storesAPI, quotaAPI } from '../services/api';
import CashierSidebar from './cashier/CashierSidebar';
import CashierHeader from './cashier/CashierHeader';
import CashierBottomNav from './cashier/CashierBottomNav';
import MainHub from './cashier/MainHub';
import ManualRedeemView from './cashier/ManualRedeemView';
import PointRulesView from './cashier/PointRulesView';
import ScannerView from './cashier/ScannerView';
import SuccessView from './cashier/SuccessView';
import FailureView from './cashier/FailureView';
import DeactivateConfirmationModal from './cashier/DeactivateConfirmationModal';
import NotificationModal from './cashier/NotificationModal';
import CashierSupportView from './cashier/CashierSupportView';
import CashierAccountView from './cashier/CashierAccountView';
import CashierRewardsView from './cashier/CashierRewardsView';
import { Gift, Clock, Smartphone, XCircle, Check, ShieldCheck } from 'lucide-react';

export default function CashierDashboard() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const toast = useToast();

  // Use URL search params to persist current view on refresh
  const [searchParams, setSearchParams] = useSearchParams();
  const validViews = ['new', 'registered', 'rules', 'rewards', 'support', 'account'];
  const viewFromUrl = searchParams.get('view');
  const view = validViews.includes(viewFromUrl) ? viewFromUrl : 'new';
  
  const setView = (newView) => {
    setSearchParams({ view: newView }, { replace: true });
  };

  const [customers, setCustomers] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [pointRules, setPointRules] = useState([]);
  const [storeData, setStoreData] = useState(null); // Store data including image_url
  const [quotaBalance, setQuotaBalance] = useState(null); // Owner's quota balance, for the low-quota warning banner
  const [isScannerOpen, setScannerOpen] = useState(false);
  const [scanResult, setScanResult] = useState(null);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [isInputModalOpen, setInputModalOpen] = useState(false);
  const [isRedeemModalOpen, setRedeemModalOpen] = useState(false);
  const [rewardForSuccess, setRewardForSuccess] = useState(null);
  const [isOfferModalOpen, setOfferModalOpen] = useState(false);
  const [customerForOffer, setCustomerForOffer] = useState(null);
  const [generatedMessage, setGeneratedMessage] = useState('');
  const [isGeneratingMessage, setIsGeneratingMessage] = useState(false);
  const [isNewCustomerFlow, setIsNewCustomerFlow] = useState(false);
  const [isDeactivateModalOpen, setDeactivateModalOpen] = useState(false);
  const [customerToDeactivate, setCustomerToDeactivate] = useState(null);
  const [isNotificationModalOpen, setNotificationModalOpen] = useState(false);
  const [customerForNotification, setCustomerForNotification] = useState(null);
  const [isEditModalOpen, setEditModalOpen] = useState(false);
  const [customerToEdit, setCustomerToEdit] = useState(null);

  // Load Point Rules from API (only active ones)
  useEffect(() => {
    const fetchPointRules = async () => {
      try {
        if (user?.store_id) {
          const response = await pointRulesAPI.getAll({ store_id: user.store_id, is_active: true });
          const rules = response.data || [];
          // Transform API response to match component format
          const transformedRules = rules.map(rule => ({
            id: rule.id,
            description: rule.name, // API uses 'name', component uses 'description'
            points_awarded: rule.points_awarded || 0, // Bonus points, NOT a multiplier
            startDate: rule.valid_from ? new Date(rule.valid_from).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-',
            endDate: rule.valid_until ? new Date(rule.valid_until).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-',
            createdAt: rule.created_at,
          }));
          setPointRules(transformedRules);
        }
      } catch (error) {
        setPointRules([]);
      }
    };
    fetchPointRules();
  }, [user?.store_id, view]); // Reload when view changes

  // Fetch store data (including image_url) for header
  useEffect(() => {
    const fetchStoreData = async () => {
      try {
        if (user?.store_id) {
          const response = await storesAPI.getOne(user.store_id);
          setStoreData(response.data);
        }
      } catch (error) {
        // Silent fail for store data
      }
    };
    fetchStoreData();
  }, [user?.store_id]);

  // Fetch owner's quota balance, for the low-quota warning banner
  useEffect(() => {
    const fetchQuotaBalance = async () => {
      try {
        const response = await quotaAPI.getBalance();
        setQuotaBalance(response.data);
      } catch (error) {
        // Silent fail - quota balance not critical for cashier
      }
    };
    fetchQuotaBalance();
  }, []);

  const businessName = user?.store_name || storeData?.name || 'Kopi Kenangan Demo';
  const storeCategory = storeData?.category || 'other';
  const ownerId = user?.user_id || 'owner-123';
  const accessCode = user?.access_code || '';

  // Fetch customers from API
  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        if (user?.store_id) {
          const response = await customersAPI.getAll({ store_id: user.store_id });
          const apiCustomers = response.data || [];
          
          // Transform API response to match component format
          const transformedCustomers = apiCustomers.map(c => {
            // Find membership for this store
            const membership = c.memberships?.find(m => m.store_id === user.store_id) || {};
            const visits = membership.total_transactions || c.total_transactions || 0;
            // Use store-specific name if available, fallback to global name
            const customerName = membership.full_name || c.full_name;
            return {
              id: c.id || c.customer_id,
              ownerId: membership.owner_id || c.owner_id,
              name: customerName,
              whatsapp: c.whatsapp_number,
              lastVisit: c.updated_at ? new Date(c.updated_at).toLocaleDateString('id-ID') : '-',
              totalVisits: visits > 0 ? visits : 1, // At least 1 visit if customer exists
              totalPoints: membership.total_points || c.total_points || 0,
              tier: membership.tier || c.tier || 'BRONZE',
              transactionHistory: []
            };
          });
          setCustomers(transformedCustomers);
        }
      } catch (error) {
        // Silent fail for customers fetch
      }
    };
    fetchCustomers();
  }, [user?.store_id]);

  // Fetch rewards from API (only active ones)
  useEffect(() => {
    const fetchRewards = async () => {
      try {
        if (user?.store_id) {
          const response = await rewardsAPI.getAll({ store_id: user.store_id, is_active: true });
          const apiRewards = response.data || [];
          // Transform to match component format
          const transformedRewards = apiRewards.map(r => ({
            id: r.id || r.reward_id,
            name: r.name,
            description: r.description || '',
            pointsRequired: r.points_required,
            stock: r.stock,
            ownerId: r.owner_id,
            valid_from: r.valid_from,
            valid_until: r.valid_until
          }));
          setRewards(transformedRewards);
        }
      } catch (error) {
        setRewards([]);
      }
    };
    fetchRewards();
  }, [user?.store_id, view]); // Reload when view changes, so owner-side reward changes show up without a full page reload

  // Function to refresh customers from API
  const refreshCustomers = async () => {
    try {
      if (user?.store_id) {
        const response = await customersAPI.getAll({ store_id: user.store_id });
        const apiCustomers = response.data || [];
        const transformedCustomers = apiCustomers.map(c => {
          const membership = c.memberships?.find(m => m.store_id === user.store_id) || {};
          const visits = membership.total_transactions || c.total_transactions || 0;
          // Use store-specific name if available, fallback to global name
          const customerName = membership.full_name || c.full_name;
          return {
            id: c.id || c.customer_id,
            ownerId: membership.owner_id || c.owner_id,
            name: customerName,
            whatsapp: c.whatsapp_number,
            lastVisit: c.updated_at ? new Date(c.updated_at).toLocaleDateString('id-ID') : '-',
            totalVisits: visits > 0 ? visits : 1, // At least 1 visit if customer exists
            totalPoints: membership.total_points || c.total_points || 0,
            tier: membership.tier || c.tier || 'BRONZE',
            transactionHistory: []
          };
        });
        setCustomers(transformedCustomers);
      }
    } catch (error) {
      // Silent fail for refresh
    }
  };

  const handleAddCustomer = async (data) => {
    try {
      // Format phone number
      let phone = data.whatsapp.replace(/\D/g, '');
      if (phone.startsWith('0')) phone = '62' + phone.substring(1);
      if (!phone.startsWith('62')) phone = '62' + phone;

      // Call API to create customer with initial transaction amount
      await customersAPI.create({
        full_name: data.name,
        whatsapp_number: phone,
        store_id: user.store_id,
        initial_points: data.points || 0,
        initial_transaction_amount: data.transactionAmount || 0
      });

      toast.success(`Pelanggan baru ${data.name} berhasil ditambahkan dengan ${data.points} poin!`);
      
      // Refresh customers list from API
      await refreshCustomers();
      setView('registered');
    } catch (error) {
      // Handle Pydantic validation errors (array of objects) or simple string errors
      let message = 'Gagal menambahkan pelanggan';
      const detail = error.response?.data?.detail;
      if (typeof detail === 'string') {
        message = detail;
      } else if (Array.isArray(detail) && detail.length > 0) {
        // Pydantic validation error - extract message from first error
        const firstError = detail[0];
        if (firstError.msg) {
          // Format: "field: message"
          const field = firstError.loc?.slice(-1)[0] || 'Data';
          message = `${field}: ${firstError.msg}`;
        }
      }
      toast.error(message);
    }
  };

  const handleScanResult = (result) => {
    setScannerOpen(false);
    setScanResult(result);
    if ((result === 'failure' || result === 'timeout') && selectedCustomer && rewardForSuccess) {
      // Return points if scan failed
      setCustomers(customers.map(c =>
        c.id === selectedCustomer.id
          ? { ...c, totalPoints: c.totalPoints + rewardForSuccess.pointsRequired }
          : c
      ));
    }
  };

  const handleSavePoints = async (totalSpend, calculatedPoints) => {
    if (!selectedCustomer) return;
    
    try {
      // Call API to create transaction and persist to MongoDB
      const transactionData = {
        customer_id: selectedCustomer.id,
        store_id: user?.store_id,
        transaction_amount: totalSpend,
        description: `Transaksi kasir: Rp ${totalSpend.toLocaleString('id-ID')}`
      };
      
      const response = await transactionsAPI.create(transactionData);
      
      // Update local state with response data
      const earnedPoints = response.data?.points_earned || calculatedPoints;
      setCustomers(customers.map(c =>
        c.id === selectedCustomer.id
          ? {
              ...c,
              totalPoints: c.totalPoints + earnedPoints,
              totalVisits: c.totalVisits + 1,
              lastVisit: new Date().toLocaleDateString('id-ID')
            }
          : c
      ));
      
      setInputModalOpen(false);
      toast.success(`${earnedPoints} poin berhasil ditambahkan ke ${selectedCustomer.name}!`);
      
      // Refresh customers to get latest data from server
      await refreshCustomers();
    } catch (error) {
      const message = error.response?.data?.detail || 'Gagal menyimpan transaksi';
      toast.error(message);
    }
  };

  const handleRedeemReward = async () => {
    // Called when redemption is complete (modal handles all the flow)
    try {
      setRedeemModalOpen(false);
      setScanResult('success');
      toast.success('Reward berhasil ditukar!');
      
      // Refresh customers to get latest data from server
      await refreshCustomers();
    } catch (error) {
      // Silent fail for refresh
    }
  };

  const renderContent = () => {
    switch (view) {
      case 'new':
        return <MainHub onAddCustomer={handleAddCustomer} pointRules={pointRules} />;
      case 'registered':
        return (
          <ManualRedeemView
            customers={customers}
            onOpenInputModal={(c) => {
              setSelectedCustomer(c);
              setInputModalOpen(true);
            }}
            onOpenRedeemModal={(c) => {
              setSelectedCustomer(c);
              setRedeemModalOpen(true);
            }}
            onOpenNotificationModal={(c) => {
              setCustomerForNotification(c);
              setNotificationModalOpen(true);
            }}
            onOpenDeactivateModal={(c) => {
              setCustomerToDeactivate(c);
              setDeactivateModalOpen(true);
            }}
            onOpenEditModal={(c) => {
              setCustomerToEdit(c);
              setEditModalOpen(true);
            }}
            tieringUnlocked={Boolean(quotaBalance?.quota_plan) && quotaBalance.quota_plan !== 'pemikat'}
          />
        );
      case 'rules':
        return <PointRulesView rules={pointRules} />;
      case 'rewards':
        return <CashierRewardsView rewards={rewards} />;
      case 'support':
        return <CashierSupportView businessName={businessName} />;
      case 'account':
        return (
          <CashierAccountView
            businessName={businessName}
            onLogout={logout}
            onOpenSupport={() => setView('support')}
          />
        );
      default:
        return <MainHub onAddCustomer={handleAddCustomer} pointRules={pointRules} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      <CashierSidebar currentView={view} setView={setView} />
      <div className="flex-1 flex flex-col overflow-hidden md:ml-[250px]">
        <CashierHeader 
          businessName={businessName}
          storeCategory={storeCategory}
          cashierName={user?.full_name || 'Cashier'}
          onOpenSupport={() => setView('support')}
          onLogout={logout}
        />
        <main className="flex-1 p-4 md:p-8 pb-24 overflow-y-auto">
          {/* Quota Status Banner */}
          {quotaBalance?.status === 'kritis' && (quotaBalance?.quota_balance ?? 0) > 0 && (
            <div className="mb-4 relative overflow-hidden rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 p-3 text-white shadow-lg">
              <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-white/10 blur-xl"></div>
              <div className="relative flex items-center gap-3">
                <div className="flex-shrink-0 bg-white/20 rounded-lg p-2">
                  <Gift className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-sm">
                    {quotaBalance.status_reason === 'expiry_soon'
                      ? 'Perpanjang Masa Aktif Dengan Top Up Kuota'
                      : 'Perpanjang Penggunaan Giftupoint Dengan Top Up Kuota'}
                  </h3>
                  <p className="text-blue-100 text-xs">
                    {quotaBalance.status_reason === 'expiry_soon'
                      ? 'Masa aktif akan segera berakhir, segera top up.'
                      : `Sisa ${quotaBalance.quota_balance} token, segera top up.`}
                  </p>
                </div>
              </div>
            </div>
          )}

          {(quotaBalance?.quota_balance ?? 0) <= 0 && quotaBalance != null && (
            <div className="mb-4 relative overflow-hidden rounded-xl bg-gradient-to-r from-orange-500 to-red-500 p-3 text-white shadow-lg">
              <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-white/10 blur-xl"></div>
              <div className="relative flex items-center gap-3">
                <div className="flex-shrink-0 bg-white/20 rounded-lg p-2">
                  <Clock className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-sm">Kuota Habis</h3>
                  <p className="text-orange-100 text-xs">Hubungi owner untuk top up kuota agar notifikasi WhatsApp tetap terkirim.</p>
                </div>
              </div>
            </div>
          )}

          {(quotaBalance?.quota_plan === 'pemikat' || quotaBalance?.quota_plan === 'penglaris') && (
            <div className="mb-4 rounded-xl bg-brand-purple/5 border-2 border-dashed border-brand-purple/20 p-3">
              <div className="flex items-center gap-3">
                <div className="flex-shrink-0 bg-brand-purple/10 rounded-lg p-2">
                  <ShieldCheck className="w-5 h-5 text-brand-purple" />
                </div>
                <div className="flex-1">
                  <h3 className="font-bold text-sm text-slate-800">Sampaikan ke Owner: Upgrade ke Paket Primadona untuk buka Skor Kesehatan Bisnis</h3>
                </div>
              </div>
            </div>
          )}

          {renderContent()}
        </main>
      </div>
      <CashierBottomNav currentView={view} setView={setView} onLogout={logout} />

      {/* Modals */}
      {isScannerOpen && (
        <ScannerView
          onScanResult={handleScanResult}
          onBack={() => setScannerOpen(false)}
        />
      )}
      {scanResult === 'success' && selectedCustomer && rewardForSuccess && (
        <SuccessView
          customer={selectedCustomer}
          reward={rewardForSuccess}
          onDone={() => {
            setScanResult(null);
            setSelectedCustomer(null);
            setRewardForSuccess(null);
          }}
        />
      )}
      {scanResult === 'failure' && (
        <FailureView
          title="GAGAL"
          message="Voucher Invalid"
          onDone={() => setScanResult(null)}
        />
      )}
      {scanResult === 'timeout' && (
        <FailureView
          title="TIMEOUT"
          message="Waktu scan habis"
          onDone={() => setScanResult(null)}
        />
      )}

      {/* Input Transaction Modal */}
      {isInputModalOpen && selectedCustomer && (
        <POSIntegrationModal
          customer={selectedCustomer}
          onSave={handleSavePoints}
          onClose={() => setInputModalOpen(false)}
          rules={pointRules}
        />
      )}

      {/* Redeem Modal - Two-step: Select Reward → Input Code */}
      {isRedeemModalOpen && selectedCustomer && (
        <RedeemPointsModal
          customer={selectedCustomer}
          rewards={rewards}
          onComplete={handleRedeemReward}
          onClose={() => {
            setRedeemModalOpen(false);
            setSelectedCustomer(null);
          }}
        />
      )}

      {/* Deactivate Confirmation */}
      {isDeactivateModalOpen && (
        <DeactivateConfirmationModal
          customer={customerToDeactivate}
          onConfirm={async () => {
            try {
              // Call API to delete customer from database
              await customersAPI.delete(customerToDeactivate?.id);
              
              // Update local state
              setCustomers(prev => prev.filter(c => c.id !== customerToDeactivate?.id));
              setDeactivateModalOpen(false);
              setCustomerToDeactivate(null);
              toast.success(`Keanggotaan ${customerToDeactivate?.name} berhasil dinonaktifkan`);
            } catch (error) {
              toast.error(error.response?.data?.detail || 'Gagal menonaktifkan keanggotaan');
            }
          }}
          onClose={() => {
            setDeactivateModalOpen(false);
            setCustomerToDeactivate(null);
          }}
        />
      )}

      {/* Send Notification/Promo Modal */}
      {isNotificationModalOpen && (
        <NotificationModal
          customer={customerForNotification}
          onClose={() => {
            setNotificationModalOpen(false);
            setCustomerForNotification(null);
          }}
        />
      )}

      {/* Edit Customer Modal */}
      {isEditModalOpen && customerToEdit && (
        <EditCustomerModal
          customer={customerToEdit}
          onSave={async (updatedData) => {
            try {
              await customersAPI.update(customerToEdit.id, updatedData);
              // Update local state
              setCustomers(prev => prev.map(c => 
                c.id === customerToEdit.id 
                  ? { ...c, name: updatedData.full_name, whatsapp: updatedData.whatsapp_number }
                  : c
              ));
              setEditModalOpen(false);
              setCustomerToEdit(null);
              toast.success('Data customer berhasil diupdate!');
            } catch (error) {
              toast.error(error.response?.data?.detail || 'Gagal update data customer');
            }
          }}
          onClose={() => {
            setEditModalOpen(false);
            setCustomerToEdit(null);
          }}
        />
      )}
    </div>
  );
}

// POS Integration Modal Component
function POSIntegrationModal({ customer, onSave, onClose, rules = [] }) {
  const [spend, setSpend] = useState('');
  const [showConfirmation, setShowConfirmation] = useState(false);

  const calculatePreviewPoints = (amount) => {
    if (!amount || isNaN(amount)) return 0;
    
    // Simple: 1 point per 10K Rupiah
    return Math.floor(amount / 10000) || 0;
  };

  const calculatedPoints = spend ? calculatePreviewPoints(Number(spend)) : 0;
  const customerName = customer?.name || customer?.full_name || 'Customer';

  // Format currency for display
  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID').format(amount);
  };

  // Confirmation step
  if (showConfirmation) {
    return (
      <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
        <div className="bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto animate-in zoom-in duration-300">
          <div className="p-8 border-b border-slate-100 bg-amber-50 flex justify-between items-center">
            <h2 className="text-xl font-black text-slate-800 tracking-tight">Konfirmasi Transaksi</h2>
            <button onClick={() => setShowConfirmation(false)} className="text-slate-400 hover:text-slate-600 text-2xl leading-none">
              &times;
            </button>
          </div>
          <div className="p-8 space-y-6">
            <p className="text-center text-slate-600 font-medium">
              Pastikan data transaksi sudah benar:
            </p>
            
            <div className="bg-slate-50 rounded-2xl p-6 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500">Member</span>
                <span className="font-bold text-slate-800">{customerName}</span>
              </div>
              <div className="border-t border-slate-200"></div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500">Nominal</span>
                <span className="font-bold text-slate-800 text-lg">Rp {formatCurrency(Number(spend))}</span>
              </div>
              <div className="border-t border-slate-200"></div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-slate-500">Poin Didapat</span>
                <span className="font-bold text-emerald-600 text-lg">+{calculatedPoints} poin</span>
              </div>
            </div>
          </div>
          <div className="p-8 pt-0 grid grid-cols-2 gap-4">
            <button
              onClick={() => setShowConfirmation(false)}
              className="py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all"
            >
              Kembali
            </button>
            <button
              onClick={() => onSave(Number(spend), calculatedPoints)}
              className="py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 active:scale-95 transition-all shadow-xl"
            >
              Ya, Simpan
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
      <div className="bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto animate-in zoom-in duration-300">
        <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <h2 className="text-xl font-black text-slate-800 tracking-tight">Input Transaksi</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-2xl leading-none">
            &times;
          </button>
        </div>
        <div className="p-8 space-y-8">
          <div className="group">
            <div className="flex justify-between items-end mb-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                Nominal Struk
              </label>
            </div>
            <div className="relative">
              <div className="absolute inset-y-0 left-6 flex items-center pointer-events-none">
                <span className="text-xl font-black text-slate-300">Rp</span>
              </div>
              <input
                type="number"
                value={spend}
                onChange={e => setSpend(e.target.value)}
                placeholder="0"
                className="w-full pl-16 pr-6 py-6 bg-slate-50 border-2 border-slate-50 rounded-2xl text-3xl font-black text-slate-800 focus:bg-white focus:border-indigo-500 outline-none transition-all placeholder:text-slate-200"
              />
            </div>
          </div>

          <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-3xl p-6 text-white shadow-lg flex justify-between items-center">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest opacity-80 mb-1">
                Loyalty Points
              </p>
              <p className="text-xs font-medium opacity-60">Terhitung berdasarkan tier</p>
            </div>
            <div className="text-5xl font-black">{calculatedPoints}</div>
          </div>
        </div>
        <div className="p-8 pt-0 grid grid-cols-2 gap-4">
          <button
            onClick={onClose}
            className="py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all"
          >
            Batal
          </button>
          <button
            onClick={() => setShowConfirmation(true)}
            disabled={!spend}
            className="py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-800 active:scale-95 transition-all shadow-xl disabled:bg-slate-300"
          >
            Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
}

// Redeem Points Modal Component - Two-Step Flow
// Step 1: Select reward → Send WhatsApp code
// Step 2: Input code from customer to validate
function RedeemPointsModal({ customer, rewards, onComplete, onClose }) {
  const [step, setStep] = useState(1);
  const [selectedReward, setSelectedReward] = useState(null);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [pendingRedemption, setPendingRedemption] = useState(null);
  const [redemptionCode, setRedemptionCode] = useState('');
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState('');
  const user = useAuthStore((state) => state.user);

  // Get customer's points - use totalPoints from transformed customer or fallback to memberships
  const customerPoints = customer?.totalPoints || customer?.total_points || 0;
  const customerName = customer?.name || customer?.full_name || 'Customer';

  // Filter available rewards (has enough points)
  // Note: rewards come transformed with pointsRequired, or raw with points_required
  const availableRewards = rewards?.filter(reward => {
    const pointsRequired = reward.pointsRequired || reward.points_required || 0;
    const hasPoints = customerPoints >= pointsRequired;
    return hasPoints;
  }) || [];

  // Handle selecting reward and sending code
  const handleSelectReward = async (reward) => {
    setSelectedReward(reward);
    setIsSendingCode(true);
    setError('');

    try {
      const response = await redemptionsAPI.createPending({
        customer_id: customer.id,
        reward_id: reward.id,
        store_id: user?.store_id,
      });
      
      setPendingRedemption(response.data);
      setStep(2); // Move to code input step
    } catch (err) {
      setError(err.response?.data?.detail || 'Gagal mengirim kode. Silakan coba lagi.');
      setSelectedReward(null);
    } finally {
      setIsSendingCode(false);
    }
  };

  // Handle validating the code
  const handleValidateCode = async () => {
    if (!redemptionCode.trim()) {
      setError('Masukkan kode penukaran');
      return;
    }

    setIsValidating(true);
    setError('');

    try {
      const result = await redemptionsAPI.validate({
        redemption_code: redemptionCode.toUpperCase(),
        store_id: user?.store_id,
      });
      
      if (result.success) {
        // Success! Complete the flow
        onComplete();
      } else {
        // Invalid code - show error message (no console error)
        setError(result.error || 'Kode tidak valid atau sudah digunakan');
      }
    } catch (err) {
      // Only 5xx errors reach here
      setError('Terjadi kesalahan server. Silakan coba lagi.');
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
      <div className="bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] shadow-2xl w-full max-w-md max-h-[90vh] overflow-hidden animate-in zoom-in duration-300">
        {/* Header */}
        <div className="p-8 border-b border-slate-100 text-center bg-gradient-to-r from-emerald-500 to-teal-500">
          <h2 className="text-xl font-black text-white tracking-tight">
            {step === 1 ? 'Pilih Reward' : 'Masukkan Kode'}
          </h2>
          <p className="text-emerald-100 font-medium mt-1 text-sm">
            {step === 1 
              ? `${customerName} • ${customerPoints} Poin`
              : `Kode dikirim ke WhatsApp ${customerName}`
            }
          </p>
        </div>

        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {/* Step 1: Select Reward */}
          {step === 1 && (
            <div className="space-y-3">
              {availableRewards.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-slate-400 font-medium">Tidak ada reward yang tersedia</p>
                  <p className="text-slate-300 text-sm mt-1">Poin: {customerPoints}</p>
                </div>
              ) : (
                availableRewards.map((reward) => {
                  const pointsRequired = reward.pointsRequired || reward.points_required || 0;
                  return (
                    <button
                      key={reward.id}
                      onClick={() => handleSelectReward(reward)}
                      disabled={isSendingCode}
                      className="w-full p-4 bg-slate-50 hover:bg-emerald-50 border-2 border-slate-100 hover:border-emerald-200 rounded-2xl text-left transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-bold text-slate-800">{reward.name}</p>
                          <p className="text-sm text-slate-500">{reward.description || ''}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-black text-emerald-600">{pointsRequired}</p>
                          <p className="text-xs text-slate-400 uppercase">Poin</p>
                        </div>
                      </div>
                      {isSendingCode && selectedReward?.id === reward.id && (
                        <div className="mt-2 text-center text-emerald-600 text-sm font-medium">
                          Mengirim kode ke WhatsApp...
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}

          {/* Step 2: Input Code */}
          {step === 2 && (
            <div className="space-y-6">
              {/* Pending Redemption Info */}
              <div className="bg-amber-50 border-2 border-amber-200 rounded-2xl p-4 text-center">
                <p className="text-amber-600 font-bold text-sm flex items-center justify-center gap-1.5"><Smartphone className="w-4 h-4" /> Kode Telah Dikirim!</p>
                <p className="text-amber-500 text-xs mt-1">
                  Minta customer menunjukkan kode dari WhatsApp
                </p>
              </div>

              {/* Reward Info */}
              <div className="bg-slate-50 rounded-2xl p-4 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 text-sm">Reward</span>
                  <span className="font-bold text-slate-800">{selectedReward?.name}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 text-sm">Poin Terpakai</span>
                  <span className="font-bold text-emerald-600">{selectedReward?.pointsRequired || selectedReward?.points_required} poin</span>
                </div>
              </div>

              {/* Code Input */}
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
                  Kode Penukaran
                </label>
                <input
                  type="text"
                  value={redemptionCode}
                  onChange={(e) => {
                    setRedemptionCode(e.target.value.toUpperCase());
                    setError('');
                  }}
                  placeholder="Contoh: ABC123"
                  maxLength={6}
                  className="w-full px-6 py-5 bg-slate-50 border-2 border-slate-100 rounded-2xl text-2xl font-black text-center text-slate-800 tracking-[0.5em] focus:bg-white focus:border-emerald-500 outline-none transition-all placeholder:text-slate-300 placeholder:tracking-normal placeholder:text-base"
                  autoFocus
                />
              </div>

              {/* Error Message */}
              {error && (
                <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-4 text-center">
                  <p className="text-red-600 font-bold text-sm flex items-center justify-center gap-1.5"><XCircle className="w-4 h-4" /> {error}</p>
                </div>
              )}

              {/* Validate Button */}
              <button
                onClick={handleValidateCode}
                disabled={isValidating || !redemptionCode.trim()}
                className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 active:scale-95 transition-all disabled:bg-slate-300 shadow-lg shadow-emerald-200"
              >
                {isValidating ? 'Memvalidasi...' : <><Check className="w-4 h-4 inline" /> Validasi & Selesaikan</>}
              </button>
            </div>
          )}

          {/* Error for Step 1 */}
          {step === 1 && error && (
            <div className="mt-4 bg-red-50 border-2 border-red-200 rounded-2xl p-4 text-center">
              <p className="text-red-600 font-bold text-sm flex items-center justify-center gap-1.5"><XCircle className="w-4 h-4" /> {error}</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 pt-0">
          <button
            onClick={onClose}
            className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all"
          >
            Batal
          </button>
        </div>
      </div>
    </div>
  );
}

// Edit Customer Modal Component
function EditCustomerModal({ customer, onSave, onClose }) {
  // Extract phone number without +62 prefix for editing
  const extractLocalNumber = (phone) => {
    if (!phone) return '';
    let cleaned = phone.replace(/^\+/, '').replace(/\D/g, '');
    // Remove 62 prefix if present
    if (cleaned.startsWith('62')) {
      cleaned = cleaned.substring(2);
    }
    // Remove leading 0 if present
    if (cleaned.startsWith('0')) {
      cleaned = cleaned.substring(1);
    }
    return cleaned;
  };

  const [formData, setFormData] = useState({
    full_name: customer.name || '',
    local_number: extractLocalNumber(customer.whatsapp)
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.full_name.trim()) return;
    
    // Combine +62 with local number
    const fullWhatsappNumber = '62' + formData.local_number;
    
    setIsSaving(true);
    await onSave({
      full_name: formData.full_name,
      whatsapp_number: fullWhatsappNumber
    });
    setIsSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
      <div className="bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto animate-in zoom-in duration-300">
        <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">Edit Customer</h2>
            <p className="text-sm text-slate-500 mt-1">Update customer information</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 text-2xl leading-none">
            &times;
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
              Full Name
            </label>
            <input
              type="text"
              value={formData.full_name}
              onChange={(e) => setFormData(prev => ({ ...prev, full_name: e.target.value }))}
              placeholder="Customer name"
              className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl text-lg font-bold text-slate-800 focus:bg-white focus:border-emerald-500 outline-none transition-all placeholder:text-slate-300"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
              WhatsApp Number
            </label>
            <div className="flex gap-2">
              <div className="flex items-center justify-center px-4 py-4 bg-slate-200 border-2 border-slate-200 rounded-2xl">
                <span className="text-lg font-bold text-slate-600">+62</span>
              </div>
              <input
                type="text"
                value={formData.local_number}
                onChange={(e) => setFormData(prev => ({ ...prev, local_number: e.target.value.replace(/\D/g, '') }))}
                placeholder="81234567890"
                className="flex-1 px-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl text-lg font-bold text-slate-800 focus:bg-white focus:border-emerald-500 outline-none transition-all placeholder:text-slate-300"
              />
            </div>
            <p className="text-xs text-slate-400 mt-2">Masukkan nomor tanpa awalan 0 atau 62</p>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || !formData.full_name.trim()}
              className="py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 active:scale-95 transition-all shadow-xl disabled:bg-slate-300"
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
