import { useState, useEffect } from 'react';
import { useToast } from '../components/Toast';
import { authAPI, storesAPI } from '../services/api';
import { User, LogOut, Store, MapPin, Phone, Key, HelpCircle } from 'lucide-react';

export default function AccountView({ user, businessName, onLogout, onUpdateUser, onOpenCashierManagement, onOpenSupport }) {
  const toast = useToast();
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState(user?.whatsapp_number || user?.phone || '');
  const [isSaving, setIsSaving] = useState(false);
  
  // Store data state
  const [store, setStore] = useState(null);
  const [isEditingStore, setIsEditingStore] = useState(false);
  const [storeAddress, setStoreAddress] = useState('');
  const [storePhone, setStorePhone] = useState('');
  const [isSavingStore, setIsSavingStore] = useState(false);

  // Fetch store data on mount
  useEffect(() => {
    const fetchStore = async () => {
      try {
        const response = await storesAPI.getAll();
        const stores = response.data || [];
        if (stores.length > 0) {
          setStore(stores[0]); // Get first store
          setStoreAddress(stores[0].address || '');
          setStorePhone(stores[0].phone_number || '');
        }
      } catch (error) {
        // Silent fail
      }
    };
    fetchStore();
  }, []);

  const handleSavePhone = async () => {
    if (!phoneNumber.trim()) {
      toast.error('Nomor WhatsApp tidak boleh kosong');
      return;
    }

    setIsSaving(true);
    try {
      // Format phone number
      let formatted = phoneNumber.replace(/\D/g, '');
      if (formatted.startsWith('0')) {
        formatted = '62' + formatted.slice(1);
      } else if (!formatted.startsWith('62')) {
        formatted = '62' + formatted;
      }

      await authAPI.updateProfile({ whatsapp_number: formatted });
      toast.success('Nomor WhatsApp berhasil diperbarui');
      setIsEditingPhone(false);
      if (onUpdateUser) {
        onUpdateUser({ ...user, whatsapp_number: formatted });
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Gagal menyimpan nomor');
    } finally {
      setIsSaving(false);
    }
  };

  // Format phone for display
  const formatPhoneDisplay = (phone) => {
    if (!phone) return '-';
    let formatted = phone.replace(/\D/g, '');
    if (formatted.startsWith('62')) {
      return '+' + formatted;
    }
    return phone;
  };

  // Store handlers
  const handleSaveStore = async () => {
    setIsSavingStore(true);
    try {
      await storesAPI.update(store.id, {
        address: storeAddress,
        phone_number: storePhone
      });
      setStore({ ...store, address: storeAddress, phone_number: storePhone });
      toast.success('Informasi toko berhasil diperbarui');
      setIsEditingStore(false);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Gagal menyimpan informasi toko');
    } finally {
      setIsSavingStore(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-purple via-violet-600 to-purple-700 p-4 sm:p-6 text-white shadow-xl">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-purple-400/20 blur-2xl"></div>
        <div className="relative flex items-center gap-3 sm:gap-4">
          <div className="bg-white/20 p-3 sm:p-3.5 rounded-2xl backdrop-blur-sm">
            <User className="w-6 h-6 sm:w-7 sm:h-7" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">My Account</h2>
            <p className="text-purple-100 mt-0.5">Kelola profil dan pengaturan akun</p>
          </div>
        </div>
      </div>

      {/* Profile Info */}
      <div className="space-y-4">
        {/* Business Name */}
        <div className="stat-card" style={{'--stat-color': '#8B5CF6'}}>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
            Nama Bisnis
          </p>
          <p className="text-lg font-black text-slate-800 truncate" title={businessName}>
            {businessName}
          </p>
        </div>

        {/* Email */}
        <div className="stat-card" style={{'--stat-color': '#3B82F6'}}>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
            Email
          </p>
          <p className="text-sm font-bold text-slate-800 break-all">
            {user?.email || '-'}
          </p>
        </div>

        {/* Phone - Editable */}
        <div className="stat-card" style={{'--stat-color': '#22C55E'}}>
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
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
            <div className="space-y-3">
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
                  className="w-full pl-14 pr-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all font-bold"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleSavePhone}
                  disabled={isSaving}
                  className="flex-1 bg-brand-purple text-white py-2 rounded-xl font-bold text-sm hover:bg-brand-purple/90 transition-all disabled:bg-gray-400"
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
              {formatPhoneDisplay(user?.whatsapp_number || user?.phone)}
            </p>
          )}
        </div>
      </div>

      {/* Store Information Section */}
      {store && (
        <div className="space-y-4">
          <div className="flex items-center gap-3 mt-8 mb-4">
            <div className="h-10 w-10 bg-teal-100 text-teal-600 rounded-full flex items-center justify-center">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-800">Informasi Toko</h3>
              <p className="text-xs text-slate-500">Detail toko Anda</p>
            </div>
          </div>

          {/* Store Name (read-only) */}
          <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 shadow-sm">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
              Nama Toko
            </p>
            <p className="text-lg font-black text-slate-800">{store.name}</p>
          </div>

          {/* Store Address & Phone - Editable */}
          <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Alamat & Kontak Toko
              </p>
              {!isEditingStore && (
                <button
                  onClick={() => setIsEditingStore(true)}
                  className="text-xs text-brand-purple font-bold hover:underline"
                >
                  Ubah
                </button>
              )}
            </div>

            {isEditingStore ? (
              <div className="space-y-4">
                {/* Address */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Alamat</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={storeAddress}
                      onChange={(e) => setStoreAddress(e.target.value)}
                      placeholder="Jl. Sudirman No. 123, Jakarta"
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all font-medium"
                    />
                  </div>
                </div>
                
                {/* Phone */}
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Nomor Telepon Toko</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      value={storePhone}
                      onChange={(e) => setStorePhone(e.target.value)}
                      placeholder="021-12345678"
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all font-medium"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleSaveStore}
                    disabled={isSavingStore}
                    className="flex-1 bg-brand-purple text-white py-2.5 rounded-xl font-bold text-sm hover:bg-brand-purple/90 transition-all disabled:bg-gray-400"
                  >
                    {isSavingStore ? 'Menyimpan...' : 'Simpan'}
                  </button>
                  <button
                    onClick={() => {
                      setIsEditingStore(false);
                      setStoreAddress(store.address || '');
                      setStorePhone(store.phone_number || '');
                    }}
                    className="px-4 py-2.5 text-slate-600 font-bold text-sm hover:bg-slate-100 rounded-xl transition-all"
                  >
                    Batal
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                  <p className="text-sm font-medium text-slate-800">
                    {store.address || <span className="text-slate-400 italic">Belum diisi</span>}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <p className="text-sm font-medium text-slate-800">
                    {store.phone_number || <span className="text-slate-400 italic">Belum diisi</span>}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Cashier Management Button - visible on mobile */}
      {onOpenCashierManagement && (
        <button
          onClick={onOpenCashierManagement}
          className="w-full flex items-center justify-center gap-3 p-4 bg-violet-50 hover:bg-violet-100 text-violet-700 rounded-2xl border-2 border-violet-200 transition-all font-bold"
        >
          <Key className="w-5 h-5" />
          Cashier Management
        </button>
      )}

      {/* Support Button - visible on mobile */}
      {onOpenSupport && (
        <button
          onClick={onOpenSupport}
          className="w-full flex items-center justify-center gap-3 p-4 bg-teal-50 hover:bg-teal-100 text-teal-700 rounded-2xl border-2 border-teal-200 transition-all font-bold"
        >
          <HelpCircle className="w-5 h-5" />
          Support Center
        </button>
      )}

      {/* Logout Button */}
      <button
        onClick={onLogout}
        className="w-full flex items-center justify-center gap-3 p-4 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl border-2 border-red-200 transition-all font-bold"
      >
        <LogOut className="w-5 h-5" />
        Log Out
      </button>
    </div>
  );
}
