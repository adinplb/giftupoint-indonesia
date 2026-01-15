import { useState, useRef, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Store, Users, Receipt, Gift, Key, Copy, Eye, EyeOff, RefreshCw, Camera, MapPin, Trash2 } from 'lucide-react';
import { storesAPI, customersAPI, transactionsAPI, rewardsAPI, authAPI } from '../services/api';
import useAuthStore from '../stores/authStore';
import ConfirmationModal from '../components/ConfirmationModal';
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

  // If user is cashier, render Cashier Dashboard
  if (user?.role === 'cashier') {
    return <CashierDashboard />;
  }
  const [currentView, setCurrentView] = useState('performance');
  const [showSupport, setShowSupport] = useState(false);
  const [accountView, setAccountView] = useState(null); // null | 'profile' | 'cashier' - determines which view to show in modal
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState(user?.whatsapp_number || user?.phone || '');
  const [isSaving, setIsSaving] = useState(false);
  const toast = useToast();
  
  // Cashier Management state
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const refreshAccessCode = useAuthStore((state) => state.refreshAccessCode);
  
  // Store edit state
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const [storeAddress, setStoreAddress] = useState('');
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  // Initialize store address when stores load
  useEffect(() => {
    if (stores?.[0]?.address) {
      setStoreAddress(stores[0].address);
    }
  }, [stores]);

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
    queryFn: () => rewardsAPI.getAll().then(res => res.data),  // Get all rewards, filter in UI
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

  // Cashier Management handlers
  const displayCode = showCode ? storeAccessCode : storeAccessCode?.replace(/./g, '•');
  
  const handleCopy = () => {
    if (storeAccessCode) {
      navigator.clipboard.writeText(storeAccessCode);
      setCopied(true);
      toast.success('Kode berhasil disalin!');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRefreshCode = async () => {
    setIsRegenerating(true);
    try {
      // Get store ID from user or first store in list
      const storeId = user?.store_id || stores?.[0]?.id;
      if (!storeId) {
        throw new Error('No store found');
      }
      await refreshAccessCode(storeId);
      toast.success('Kode akses baru berhasil dibuat!');
      setShowConfirmModal(false);
    } catch (error) {
      console.error('Refresh access code error:', error);
      toast.error('Gagal membuat kode baru. Silakan coba lagi.');
    } finally {
      setIsRegenerating(false);
    }
  };

  // Store image handlers
  const handleImageUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    const store = stores?.[0];
    if (!file || !store) return;

    // Validate file type
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Format tidak didukung. Gunakan JPEG, PNG, atau WebP');
      return;
    }
    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran file maksimal 5MB');
      return;
    }

    setIsUploadingImage(true);
    try {
      await storesAPI.uploadImage(store.id, file);
      queryClient.invalidateQueries(['stores']);
      toast.success('Foto toko berhasil diupload!');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Gagal upload foto');
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleDeleteImage = async () => {
    const store = stores?.[0];
    if (!store?.image_url) return;
    
    try {
      await storesAPI.deleteImage(store.id);
      queryClient.invalidateQueries(['stores']);
      toast.success('Foto toko berhasil dihapus');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Gagal menghapus foto');
    }
  };

  const handleSaveAddress = async () => {
    const store = stores?.[0];
    if (!store) return;

    setIsSavingAddress(true);
    try {
      await storesAPI.update(store.id, { address: storeAddress });
      queryClient.invalidateQueries(['stores']);
      toast.success('Alamat toko berhasil diperbarui');
      setIsEditingAddress(false);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Gagal menyimpan alamat');
    } finally {
      setIsSavingAddress(false);
    }
  };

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
    <div className="flex min-h-screen bg-[#F8FAFC]">
      {/* Sidebar - Desktop Only */}
      <OwnerSidebar
        currentView={currentView}
        onViewChange={setCurrentView}
        onLogout={logout}
        businessName={businessName}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col md:ml-[250px]">
        {/* Header */}
        <OwnerHeader
          businessName={businessName}
          onOpenProfile={() => setAccountView('profile')}
          onOpenCashierManagement={() => setAccountView('cashier')}
          onOpenSupport={() => setShowSupport(true)}
          onLogout={logout}
        />

        {/* Content */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 pb-24 md:pb-8">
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

      {/* Support Modal */}
      {showSupport && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-4xl w-full my-8 animate-in zoom-in duration-300">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-purple-50 rounded-t-3xl">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 bg-brand-purple text-white rounded-full flex items-center justify-center">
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

            <div className="p-6 md:p-8 space-y-6 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 bg-gradient-to-br from-brand-purple to-purple-600 rounded-2xl text-white">
                  <h4 className="font-bold text-lg mb-2">WhatsApp Support</h4>
                  <p className="text-sm text-purple-100 mb-4">Hubungi tim support kami via WhatsApp untuk respon cepat</p>
                  <a
                    href="https://wa.me/6281234567890"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-white text-brand-purple px-4 py-2 rounded-xl font-bold text-sm hover:bg-purple-50 transition-all"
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
                    href="mailto:nexaops.app@gmail.com"
                    className="inline-flex items-center gap-2 bg-slate-800 text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-slate-700 transition-all"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Kirim Email
                  </a>
                </div>
              </div>

              {/* Important Info */}
              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6">
                <h4 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                  <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                  </svg>
                  Important Info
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
                    <span>Untuk mengubah informasi akun, klik tombol Account di header</span>
                  </li>
                </ul>
              </div>

              {/* FAQ */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6">
                <h4 className="font-bold text-slate-800 mb-3">❓ FAQ</h4>
                <div className="space-y-3 text-sm">
                  <details className="group bg-white rounded-xl p-4">
                    <summary className="font-semibold text-slate-700 cursor-pointer list-none flex justify-between items-center">
                      Bagaimana cara menambahkan kasir?
                      <svg className="w-5 h-5 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                      </svg>
                    </summary>
                    <p className="text-slate-600 mt-3">Bagikan Access Code yang ada di dashboard ke kasir Anda. Mereka bisa login menggunakan token tersebut.</p>
                  </details>
                  <details className="group bg-white rounded-xl p-4">
                    <summary className="font-semibold text-slate-700 cursor-pointer list-none flex justify-between items-center">
                      Bagaimana cara customer mendapat poin?
                      <svg className="w-5 h-5 group-open:rotate-180 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                      </svg>
                    </summary>
                    <p className="text-slate-600 mt-3">Setiap transaksi yang dicatat, customer otomatis mendapat poin. Poin dikirim via WhatsApp secara otomatis.</p>
                  </details>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Account Modal - Edit Profile */}
      {accountView === 'profile' && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full my-8 animate-in zoom-in duration-300 max-h-[90vh] overflow-y-auto">
            {/* Hidden file input */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
            />
            
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-purple-50 rounded-t-3xl sticky top-0">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 bg-brand-purple text-white rounded-full flex items-center justify-center">
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <h3 className="font-black text-slate-800">Edit Profile</h3>
                  <p className="text-xs text-slate-500">Update info akun & toko Anda</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setAccountView(null);
                  setIsEditingPhone(false);
                  setIsEditingAddress(false);
                }}
                className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
              >
                &times;
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Store Image */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
                  Foto Toko (untuk WhatsApp)
                </p>
                <div className="relative h-32 bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl overflow-hidden">
                  {stores?.[0]?.image_url ? (
                    <>
                      <img
                        src={stores[0].image_url}
                        alt={stores[0].name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        onClick={handleDeleteImage}
                        className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow-lg"
                        title="Hapus foto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={handleImageUpload}
                        disabled={isUploadingImage}
                        className="absolute bottom-2 right-2 p-2 bg-white/90 text-teal-600 rounded-full hover:bg-white transition-colors shadow-lg"
                        title="Ganti foto"
                      >
                        <Camera className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center">
                      <Store className="w-10 h-10 text-teal-300 mb-2" />
                      <button
                        onClick={handleImageUpload}
                        disabled={isUploadingImage}
                        className="flex items-center px-3 py-1.5 bg-teal-600 text-white text-sm rounded-lg hover:bg-teal-700 transition-colors"
                      >
                        {isUploadingImage ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                            Uploading...
                          </>
                        ) : (
                          <>
                            <Camera className="w-4 h-4 mr-1.5" />
                            Upload Foto
                          </>
                        )}
                      </button>
                      <p className="text-xs text-teal-500 mt-1">Tampil di notifikasi WhatsApp</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Business Name */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Nama Bisnis
                </p>
                <p className="text-lg font-black text-slate-800">{businessName}</p>
              </div>

              {/* Store Address - Editable */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Alamat Toko
                  </p>
                  {!isEditingAddress && (
                    <button
                      onClick={() => setIsEditingAddress(true)}
                      className="text-xs text-brand-purple font-bold hover:underline"
                    >
                      Ubah
                    </button>
                  )}
                </div>
                
                {isEditingAddress ? (
                  <div className="space-y-3 mt-2">
                    <div className="relative">
                      <MapPin className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                      <textarea
                        value={storeAddress}
                        onChange={(e) => setStoreAddress(e.target.value)}
                        placeholder="Jl. Contoh No. 123, Kota"
                        rows={2}
                        className="w-full pl-9 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-purple outline-none transition-all font-medium resize-none"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={handleSaveAddress}
                        disabled={isSavingAddress}
                        className="flex-1 bg-brand-purple text-white py-2 rounded-xl font-bold text-sm hover:bg-[#7C3AED] transition-all disabled:bg-gray-400"
                      >
                        {isSavingAddress ? 'Menyimpan...' : 'Simpan'}
                      </button>
                      <button
                        onClick={() => {
                          setIsEditingAddress(false);
                          setStoreAddress(stores?.[0]?.address || '');
                        }}
                        className="px-4 py-2 text-slate-600 font-bold text-sm hover:bg-slate-100 rounded-xl transition-all"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                    <p className="text-sm font-medium text-slate-800">
                      {stores?.[0]?.address || <span className="text-slate-400 italic">Belum diisi</span>}
                    </p>
                  </div>
                )}
              </div>

              {/* Email */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                  Email
                </p>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-slate-800">{user?.email || '-'}</p>
                  {user?.email_verified && (
                    <span className="flex items-center gap-1 px-2 py-0.5 bg-purple-100 text-brand-purple rounded-full text-[10px] font-bold">
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                      Verified
                    </span>
                  )}
                </div>
              </div>

              {/* Phone - Editable */}
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Nomor WhatsApp
                  </p>
                  {!isEditingPhone && (
                    <button
                      onClick={() => setIsEditingPhone(true)}
                      className="text-xs text-brand-purple font-bold hover:underline"
                    >
                      Ubah
                    </button>
                  )}
                </div>
                
                {isEditingPhone ? (
                  <div className="space-y-3 mt-2">
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
                        <span className="text-slate-400 font-bold text-sm">+62</span>
                      </div>
                      <input
                        type="tel"
                        value={phoneNumber.replace(/^62/, '')}
                        onChange={(e) => {
                          const val = e.target.value.replace(/\D/g, '').slice(0, 12);
                          setPhoneNumber(val);
                        }}
                        placeholder="812xxxxxxxx"
                        className="w-full pl-14 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-purple outline-none transition-all font-bold"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          if (!phoneNumber.trim()) {
                            toast.error('Nomor WhatsApp tidak boleh kosong');
                            return;
                          }
                          setIsSaving(true);
                          try {
                            let formatted = phoneNumber.replace(/\D/g, '');
                            if (formatted.startsWith('0')) {
                              formatted = '62' + formatted.slice(1);
                            } else if (!formatted.startsWith('62')) {
                              formatted = '62' + formatted;
                            }
                            await authAPI.updateProfile({ whatsapp_number: formatted });
                            toast.success('Nomor WhatsApp berhasil diperbarui');
                            setIsEditingPhone(false);
                            updateUser({ ...user, whatsapp_number: formatted });
                          } catch (err) {
                            toast.error(err.response?.data?.detail || 'Gagal menyimpan nomor');
                          } finally {
                            setIsSaving(false);
                          }
                        }}
                        disabled={isSaving}
                        className="flex-1 bg-brand-purple text-white py-2 rounded-xl font-bold text-sm hover:bg-[#7C3AED] transition-all disabled:bg-gray-400"
                      >
                        {isSaving ? 'Menyimpan...' : 'Simpan'}
                      </button>
                      <button
                        onClick={() => {
                          setIsEditingPhone(false);
                          setPhoneNumber(user?.whatsapp_number || user?.phone || '');
                        }}
                        className="px-4 py-2 text-slate-600 font-bold text-sm hover:bg-slate-100 rounded-xl transition-all"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm font-bold text-slate-800">
                    {user?.whatsapp_number ? `+${user.whatsapp_number}` : (user?.phone ? `+${user.phone}` : '-')}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Account Modal - Cashier Management */}
      {accountView === 'cashier' && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full my-8 animate-in zoom-in duration-300">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-amber-50 rounded-t-3xl">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 bg-amber-500 text-white rounded-full flex items-center justify-center">
                  <Key className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-black text-slate-800">Cashier Management</h3>
                  <p className="text-xs text-slate-500">Kelola kode akses kasir</p>
                </div>
              </div>
              <button
                onClick={() => setAccountView(null)}
                className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
              >
                &times;
              </button>
            </div>

            <div className="p-6 space-y-4">
              {storeAccessCode ? (
                <>
                  {/* Access Code Display */}
                  <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
                      Kode Akses Kasir
                    </p>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-3 font-mono text-lg tracking-widest text-slate-800 font-bold text-center">
                        {displayCode}
                      </div>
                      <button
                        onClick={() => setShowCode(!showCode)}
                        className="p-3 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all"
                        title={showCode ? 'Sembunyikan kode' : 'Tampilkan kode'}
                      >
                        {showCode ? (
                          <EyeOff className="w-5 h-5 text-slate-500" />
                        ) : (
                          <Eye className="w-5 h-5 text-slate-500" />
                        )}
                      </button>
                      <button
                        onClick={handleCopy}
                        className={`p-3 rounded-xl border transition-all ${
                          copied 
                            ? 'bg-green-50 border-green-200 text-green-600' 
                            : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-500'
                        }`}
                        title="Salin kode"
                      >
                        <Copy className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  {/* Instructions */}
                  <div className="bg-blue-50 p-4 rounded-2xl border border-blue-200">
                    <p className="text-sm text-blue-800 font-medium">
                      💡 Bagikan kode ini ke kasir Anda untuk login ke sistem.
                    </p>
                  </div>

                  {/* Regenerate Button */}
                  <button
                    onClick={() => setShowConfirmModal(true)}
                    disabled={isRegenerating}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-amber-50 hover:bg-amber-100 text-amber-700 rounded-xl border border-amber-200 transition-all font-bold text-sm disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${isRegenerating ? 'animate-spin' : ''}`} />
                    {isRegenerating ? 'Membuat Kode Baru...' : 'Buat Kode Baru'}
                  </button>

                  <p className="text-xs text-slate-500 text-center">
                    ⚠️ Membuat kode baru akan menonaktifkan kode lama
                  </p>
                </>
              ) : (
                <div className="text-center py-8">
                  <div className="h-16 w-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Key className="w-8 h-8 text-slate-400" />
                  </div>
                  <p className="text-slate-600 font-bold">Tidak ada kode akses</p>
                  <p className="text-slate-400 text-sm mt-1">Buat toko terlebih dahulu untuk mendapatkan kode akses kasir</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Regenerating Access Code */}
      <ConfirmationModal
        isOpen={showConfirmModal}
        onClose={() => setShowConfirmModal(false)}
        onConfirm={handleRefreshCode}
        title="Buat Kode Akses Baru?"
        message="Kode akses lama akan dinonaktifkan dan semua kasir perlu memasukkan kode baru untuk login. Lanjutkan?"
        confirmText={isRegenerating ? 'Memproses...' : 'Ya, Buat Baru'}
        cancelText="Batal"
        isLoading={isRegenerating}
      />
    </div>
  );
}
