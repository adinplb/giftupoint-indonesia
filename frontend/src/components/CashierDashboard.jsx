import { useState, useEffect } from 'react';
import useAuthStore from '../stores/authStore';
import { useToast } from './Toast';
import { customersAPI, rewardsAPI, pointRulesAPI, transactionsAPI, redemptionsAPI, storesAPI } from '../services/api';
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

export default function CashierDashboard() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const toast = useToast();

  // Persist view state in localStorage to survive page refresh
  const [view, setView] = useState(() => {
    const savedView = localStorage.getItem('cashierView');
    return savedView || 'new';
  }); // 'new' | 'registered' | 'rules'

  // Save view to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('cashierView', view);
  }, [view]);
  const [customers, setCustomers] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [pointRules, setPointRules] = useState([]);
  const [storeData, setStoreData] = useState(null); // Store data including image_url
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
            multiplier: rule.points_awarded || 1,
            startDate: rule.valid_from ? new Date(rule.valid_from).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-',
            endDate: rule.valid_until ? new Date(rule.valid_until).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-',
            createdAt: rule.created_at,
          }));
          setPointRules(transformedRules);
        }
      } catch (error) {
        console.error('Error loading point rules:', error);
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
        console.error('Error loading store data:', error);
      }
    };
    fetchStoreData();
  }, [user?.store_id]);

  const businessName = user?.store_name || storeData?.name || 'Kopi Kenangan Demo';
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
            return {
              id: c.id || c.customer_id,
              ownerId: membership.owner_id || c.owner_id,
              name: c.full_name,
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
        console.error('Error fetching customers:', error);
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
            ownerId: r.owner_id
          }));
          setRewards(transformedRewards);
        }
      } catch (error) {
        console.error('Error fetching rewards:', error);
        // Fallback to empty array
        setRewards([]);
      }
    };
    fetchRewards();
  }, [user?.store_id]);

  // Function to refresh customers from API
  const refreshCustomers = async () => {
    try {
      if (user?.store_id) {
        const response = await customersAPI.getAll({ store_id: user.store_id });
        const apiCustomers = response.data || [];
        const transformedCustomers = apiCustomers.map(c => {
          const membership = c.memberships?.find(m => m.store_id === user.store_id) || {};
          const visits = membership.total_transactions || c.total_transactions || 0;
          return {
            id: c.id || c.customer_id,
            ownerId: membership.owner_id || c.owner_id,
            name: c.full_name,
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
      console.error('Error refreshing customers:', error);
    }
  };

  const handleAddCustomer = async (data) => {
    try {
      // Format phone number
      let phone = data.whatsapp.replace(/\D/g, '');
      if (phone.startsWith('0')) phone = '62' + phone.substring(1);
      if (!phone.startsWith('62')) phone = '62' + phone;

      // Call API to create customer
      await customersAPI.create({
        full_name: data.name,
        whatsapp_number: phone,
        store_id: user.store_id,
        initial_points: data.points || 0
      });

      toast.success(`Pelanggan baru ${data.name} berhasil ditambahkan dengan ${data.points} poin!`);
      
      // Refresh customers list from API
      await refreshCustomers();
      setView('registered');
    } catch (error) {
      console.error('Error adding customer:', error);
      const message = error.response?.data?.detail || 'Gagal menambahkan pelanggan';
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
      console.error('❌ Failed to create transaction:', error);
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
      console.error('❌ Failed to refresh after redemption:', error);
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
          />
        );
      case 'rules':
        return <PointRulesView rules={pointRules} />;
      case 'rewards':
        return <CashierRewardsView rewards={rewards} />;
      case 'support':
        return <CashierSupportView />;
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
          cashierName={user?.full_name || 'Cashier'}
          onOpenSupport={() => setView('support')}
          onLogout={logout}
        />
        <main className="flex-1 p-4 md:p-8 pb-24 overflow-y-auto">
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
              console.error('Failed to deactivate customer:', error);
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
              console.error('Failed to update customer:', error);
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
  const [isScanningNominal, setIsScanningNominal] = useState(false);

  const calculatePreviewPoints = (amount) => {
    if (!amount || isNaN(amount)) return 0;
    
    // Base points: 1 point per 10K
    let points = Math.floor(amount / 10000);

    // Apply tier multiplier (handle both uppercase and lowercase tier values)
    // Tier thresholds: Bronze (0-119), Silver (120-719), Gold (720-999), Platinum (1000+)
    const tierMultipliers = { BRONZE: 1.0, SILVER: 1.2, GOLD: 1.5, PLATINUM: 2.0 };
    const customerTier = (customer?.tier || 'BRONZE').toUpperCase();
    const tierMult = tierMultipliers[customerTier] || 1.0;
    points = Math.floor(points * tierMult);

    // Apply point rules multiplier automatically (with safe checks)
    let totalMultiplier = 1.0;
    if (Array.isArray(rules) && rules.length > 0) {
      rules.forEach(rule => {
        const mult = Number(rule?.multiplier);
        if (!isNaN(mult) && mult > totalMultiplier) {
          totalMultiplier = mult;
        }
      });
    }

    return Math.floor(points * totalMultiplier) || 0;
  };

  const calculatedPoints = spend ? calculatePreviewPoints(Number(spend)) : 0;

  const handleScanReceipt = () => {
    setIsScanningNominal(true);
    setTimeout(() => {
      const detectedNominal = Math.floor(Math.random() * 30 + 1) * 10000;
      setSpend(detectedNominal.toString());
      setIsScanningNominal(false);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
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
              <button
                onClick={handleScanReceipt}
                disabled={isScanningNominal}
                className="text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-1 hover:underline disabled:opacity-50"
              >
                {isScanningNominal ? 'Memindai...' : 'Scan Struk'}
              </button>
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
            onClick={() => onSave(Number(spend), calculatedPoints)}
            disabled={!spend}
            className="py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-800 active:scale-95 transition-all shadow-xl disabled:bg-slate-300"
          >
            Konfirmasi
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
      console.error('Error creating pending redemption:', err);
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
      console.error('Validation error:', err);
      setError('Terjadi kesalahan server. Silakan coba lagi.');
    } finally {
      setIsValidating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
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
                <p className="text-amber-600 font-bold text-sm">📱 Kode Telah Dikirim!</p>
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
                  <p className="text-red-600 font-bold text-sm">❌ {error}</p>
                </div>
              )}

              {/* Validate Button */}
              <button
                onClick={handleValidateCode}
                disabled={isValidating || !redemptionCode.trim()}
                className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 active:scale-95 transition-all disabled:bg-slate-300 shadow-lg shadow-emerald-200"
              >
                {isValidating ? 'Memvalidasi...' : '✓ Validasi & Selesaikan'}
              </button>
            </div>
          )}

          {/* Error for Step 1 */}
          {step === 1 && error && (
            <div className="mt-4 bg-red-50 border-2 border-red-200 rounded-2xl p-4 text-center">
              <p className="text-red-600 font-bold text-sm">❌ {error}</p>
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
  const [formData, setFormData] = useState({
    full_name: customer.name || '',
    whatsapp_number: customer.whatsapp?.replace(/^\+/, '') || ''
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.full_name.trim()) return;
    
    setIsSaving(true);
    await onSave(formData);
    setIsSaving(false);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in duration-300">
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
            <div className="relative">
              <div className="absolute inset-y-0 left-6 flex items-center pointer-events-none">
                <span className="text-lg font-bold text-slate-300">+</span>
              </div>
              <input
                type="text"
                value={formData.whatsapp_number}
                onChange={(e) => setFormData(prev => ({ ...prev, whatsapp_number: e.target.value.replace(/\D/g, '') }))}
                placeholder="628123456789"
                className="w-full pl-10 pr-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl text-lg font-bold text-slate-800 focus:bg-white focus:border-emerald-500 outline-none transition-all placeholder:text-slate-300"
              />
            </div>
            <p className="text-xs text-slate-400 mt-2">Format: 628xxxxxxxxxx (tanpa tanda +)</p>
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
