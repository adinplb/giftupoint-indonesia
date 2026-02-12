import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Store, MapPin, Phone, X, Building, Tag } from 'lucide-react';
import { storesAPI } from '../services/api';
import { useToast } from '../components/Toast';

// Store category options
const STORE_CATEGORIES = [
  { value: 'coffee_bakery', label: 'Coffee & Bakery Shops' },
  { value: 'general_retail', label: 'General Retail' },
  { value: 'salon_barbershop', label: 'Salon & Barbershop' },
  { value: 'laundry_garment', label: 'Laundry & Garment Care' },
  { value: 'bookstore', label: 'Bookstore' },
  { value: 'beauty_personal', label: 'Beauty & Personal Care' },
  { value: 'meat_grocery', label: 'Meat & Grocery Shops' },
  { value: 'restaurant', label: 'Restaurant' },
  { value: 'other', label: 'Other' },
];

const getCategoryLabel = (value) => {
  const category = STORE_CATEGORIES.find(c => c.value === value);
  return category ? category.label : 'Other';
};

export default function Stores() {
  const [showAddStore, setShowAddStore] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [storeAddress, setStoreAddress] = useState('');
  const [storePhone, setStorePhone] = useState('');
  const [storeCategory, setStoreCategory] = useState('other');
  const queryClient = useQueryClient();
  const toast = useToast();

  const { data: stores, isLoading } = useQuery({
    queryKey: ['stores'],
    queryFn: () => storesAPI.getAll().then(res => res.data),
  });

  const createStoreMutation = useMutation({
    mutationFn: async (data) => {
      return await storesAPI.create(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['stores']);
      setShowAddStore(false);
      setStoreName('');
      setStoreAddress('');
      setStorePhone('');
      setStoreCategory('other');
      toast.success('Toko berhasil ditambahkan!');
    },
    onError: (error) => {
      const errorMessage = error.response?.data?.detail || error.message;
      toast.error('Gagal menambahkan toko: ' + errorMessage);
    }
  });

  const handleAddStore = (e) => {
    e.preventDefault();

    if (!storeName) {
      toast.warning('Mohon isi nama toko');
      return;
    }

    createStoreMutation.mutate({
      name: storeName,
      address: storeAddress || '',
      phone_number: storePhone || '',
      category: storeCategory
    });
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Toko Saya</h1>
          <p className="text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base">Kelola lokasi toko Anda</p>
        </div>
        <button 
          onClick={() => setShowAddStore(true)}
          className="flex items-center justify-center px-4 py-2.5 bg-teal-600 text-white rounded-xl hover:bg-teal-700 transition-colors font-medium"
        >
          <Plus className="w-5 h-5 mr-2" />
          Tambah Toko
        </button>
      </div>

      {/* Add Store Modal */}
      {showAddStore && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 w-full sm:max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">Tambah Toko Baru</h2>
              <button
                onClick={() => setShowAddStore(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleAddStore}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nama Toko *
                  </label>
                  <div className="relative">
                    <Building className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      placeholder="Contoh: Kopi Nusantara Cabang Sudirman"
                      className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 text-base"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Alamat
                  </label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={storeAddress}
                      onChange={(e) => setStoreAddress(e.target.value)}
                      placeholder="Contoh: Jl. Sudirman No. 123, Jakarta"
                      className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 text-base"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nomor Telepon
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={storePhone}
                      onChange={(e) => setStorePhone(e.target.value)}
                      placeholder="Contoh: 021-12345678"
                      className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 text-base"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Kategori Toko
                  </label>
                  <div className="relative">
                    <Tag className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <select
                      value={storeCategory}
                      onChange={(e) => setStoreCategory(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-teal-500 text-base appearance-none bg-white"
                    >
                      {STORE_CATEGORIES.map((cat) => (
                        <option key={cat.value} value={cat.value}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddStore(false)}
                    className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors font-medium"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={createStoreMutation.isPending}
                    className="flex-1 px-4 py-2.5 bg-teal-600 text-white rounded-xl hover:bg-teal-700 transition-colors font-medium disabled:opacity-50"
                  >
                    {createStoreMutation.isPending ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {isLoading ? (
          // Skeleton loaders
          [...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl shadow-sm p-5 sm:p-6 animate-pulse border border-gray-100">
              <div className="h-5 bg-gray-200 rounded w-3/4 mb-3"></div>
              <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
            </div>
          ))
        ) : stores && stores.length > 0 ? (
          stores.map((store) => (
            <div key={store.id} className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow overflow-hidden">
              {/* Store Info */}
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 bg-teal-100 text-teal-600 rounded-lg flex items-center justify-center">
                      <Store className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900">{store.name}</h3>
                  </div>
                  <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                    store.is_active
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {store.is_active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <div className="space-y-2 text-sm text-gray-600">
                  {store.category && (
                    <div className="flex items-center">
                      <Tag className="w-4 h-4 mr-2 text-gray-400" />
                      <span className="text-teal-600 font-medium">{getCategoryLabel(store.category)}</span>
                    </div>
                  )}
                  {store.address && (
                    <div className="flex items-start">
                      <MapPin className="w-4 h-4 mr-2 mt-0.5 text-gray-400 flex-shrink-0" />
                      <span>{store.address}</span>
                    </div>
                  )}
                  {store.phone_number && (
                    <div className="flex items-center">
                      <Phone className="w-4 h-4 mr-2 text-gray-400" />
                      <span>{store.phone_number}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : (
          <div className="col-span-full text-center py-12 bg-white rounded-xl border border-gray-100">
            <Store className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 mb-1">Belum ada toko</p>
            <p className="text-sm text-gray-400">Tambahkan toko pertama Anda</p>
          </div>
        )}
      </div>
    </div>
  );
}
