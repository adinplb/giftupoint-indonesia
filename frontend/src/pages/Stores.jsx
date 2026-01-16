import { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Store, MapPin, Phone, X, Building, Camera, Upload, Trash2 } from 'lucide-react';
import { storesAPI } from '../services/api';
import { useToast } from '../components/Toast';

export default function Stores() {
  const [showAddStore, setShowAddStore] = useState(false);
  const [storeName, setStoreName] = useState('');
  const [storeAddress, setStoreAddress] = useState('');
  const [storePhone, setStorePhone] = useState('');
  const [uploadingStoreId, setUploadingStoreId] = useState(null);
  const fileInputRef = useRef(null);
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
      toast.success('Toko berhasil ditambahkan!');
    },
    onError: (error) => {
      const errorMessage = error.response?.data?.detail || error.message;
      toast.error('Gagal menambahkan toko: ' + errorMessage);
    }
  });

  const uploadImageMutation = useMutation({
    mutationFn: async ({ storeId, file }) => {
      return await storesAPI.uploadImage(storeId, file);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['stores']);
      setUploadingStoreId(null);
      toast.success('Foto toko berhasil diupload!');
    },
    onError: (error) => {
      const errorMessage = error.response?.data?.detail || error.message;
      toast.error('Gagal upload foto: ' + errorMessage);
      setUploadingStoreId(null);
    }
  });

  const deleteImageMutation = useMutation({
    mutationFn: async (storeId) => {
      return await storesAPI.deleteImage(storeId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['stores']);
      toast.success('Foto toko berhasil dihapus!');
    },
    onError: (error) => {
      const errorMessage = error.response?.data?.detail || error.message;
      toast.error('Gagal menghapus foto: ' + errorMessage);
    }
  });

  const handleImageUpload = (storeId) => {
    setUploadingStoreId(storeId);
    fileInputRef.current?.click();
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file && uploadingStoreId) {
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
      uploadImageMutation.mutate({ storeId: uploadingStoreId, file });
    }
    // Reset file input
    e.target.value = '';
  };

  const handleAddStore = (e) => {
    e.preventDefault();

    if (!storeName) {
      toast.warning('Mohon isi nama toko');
      return;
    }

    createStoreMutation.mutate({
      name: storeName,
      address: storeAddress || '',
      phone_number: storePhone || ''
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

      {/* Hidden file input for image upload */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {isLoading ? (
          // Skeleton loaders
          [...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl shadow-sm p-5 sm:p-6 animate-pulse border border-gray-100">
              <div className="h-32 bg-gray-200 rounded-lg mb-3"></div>
              <div className="h-5 bg-gray-200 rounded w-3/4 mb-3"></div>
              <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
            </div>
          ))
        ) : stores && stores.length > 0 ? (
          stores.map((store) => (
            <div key={store.id} className="bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow overflow-hidden">
              {/* Store Image */}
              <div className="relative h-40 bg-gradient-to-br from-teal-50 to-teal-100">
                {store.image_url ? (
                  <>
                    <img
                      src={store.image_url}
                      alt={store.name}
                      className="w-full h-full object-cover"
                    />
                    {/* Delete image button */}
                    <button
                      onClick={() => deleteImageMutation.mutate(store.id)}
                      disabled={deleteImageMutation.isPending}
                      className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition-colors shadow-lg"
                      title="Hapus foto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center">
                    <Store className="w-12 h-12 text-teal-300 mb-2" />
                    <button
                      onClick={() => handleImageUpload(store.id)}
                      disabled={uploadImageMutation.isPending && uploadingStoreId === store.id}
                      className="flex items-center px-3 py-1.5 bg-teal-600 text-white text-sm rounded-lg hover:bg-teal-700 transition-colors"
                    >
                      {uploadImageMutation.isPending && uploadingStoreId === store.id ? (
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
                    <p className="text-xs text-teal-500 mt-1">Foto akan tampil di WhatsApp</p>
                  </div>
                )}
                {/* Upload overlay button when image exists */}
                {store.image_url && (
                  <button
                    onClick={() => handleImageUpload(store.id)}
                    disabled={uploadImageMutation.isPending && uploadingStoreId === store.id}
                    className="absolute bottom-2 right-2 p-2 bg-white/90 text-teal-600 rounded-full hover:bg-white transition-colors shadow-lg"
                    title="Ganti foto"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                )}
              </div>
              
              {/* Store Info */}
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <h3 className="text-lg font-bold text-gray-900">{store.name}</h3>
                  <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                    store.is_active
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600'
                  }`}>
                    {store.is_active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <div className="space-y-2 text-sm text-gray-600">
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
