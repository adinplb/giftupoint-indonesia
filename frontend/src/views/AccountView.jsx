import { useState, useEffect, useRef } from 'react';
import { useToast } from '../components/Toast';
import { authAPI, storesAPI } from '../services/api';
import { User, LogOut, Store, MapPin, Phone, Camera, Trash2, Building } from 'lucide-react';

export default function AccountView({ user, businessName, onLogout, onUpdateUser }) {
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
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef(null);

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
        console.error('Error fetching store:', error);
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

  const handleImageUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !store) return;

    // Validate file type
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Format file tidak didukung. Gunakan JPEG, PNG, atau WebP');
      return;
    }
    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran file terlalu besar. Maksimal 5MB');
      return;
    }

    setIsUploadingImage(true);
    try {
      const response = await storesAPI.uploadImage(store.id, file);
      setStore(response.data);
      toast.success('Foto toko berhasil diupload!');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Gagal upload foto');
    } finally {
      setIsUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleDeleteImage = async () => {
    if (!store?.image_url) return;
    
    try {
      const response = await storesAPI.deleteImage(store.id);
      setStore(response.data);
      toast.success('Foto toko berhasil dihapus');
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Gagal menghapus foto');
    }
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
      />
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="h-12 w-12 bg-brand-purple text-white rounded-full flex items-center justify-center">
          <User className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-black text-slate-800">My Profile</h2>
          <p className="text-sm text-slate-500">Kelola informasi akun Anda</p>
        </div>
      </div>

      {/* Profile Info */}
      <div className="space-y-4">
        {/* Business Name */}
        <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
            Nama Bisnis
          </p>
          <p className="text-lg font-black text-slate-800 truncate" title={businessName}>
            {businessName}
          </p>
        </div>

        {/* Email */}
        <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
            Email
          </p>
          <p className="text-sm font-bold text-slate-800 break-all">
            {user?.email || '-'}
          </p>
        </div>

        {/* Phone - Editable */}
        <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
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
              <p className="text-xs text-slate-500">Foto & detail toko Anda</p>
            </div>
          </div>

          {/* Store Image */}
          <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 shadow-sm">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">
              Foto Toko
            </p>
            <div className="relative w-full h-40 bg-gradient-to-br from-teal-50 to-teal-100 rounded-xl overflow-hidden">
              {store.image_url ? (
                <>
                  <img
                    src={store.image_url}
                    alt={store.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    onClick={handleDeleteImage}
                    className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow-lg"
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
                  <Building className="w-12 h-12 text-teal-300 mb-2" />
                  <button
                    onClick={handleImageUpload}
                    disabled={isUploadingImage}
                    className="flex items-center px-4 py-2 bg-teal-600 text-white text-sm rounded-lg hover:bg-teal-700 transition-colors font-bold"
                  >
                    {isUploadingImage ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Camera className="w-4 h-4 mr-2" />
                        Upload Foto
                      </>
                    )}
                  </button>
                  <p className="text-xs text-teal-500 mt-2">Foto akan tampil di notifikasi WhatsApp</p>
                </div>
              )}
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
