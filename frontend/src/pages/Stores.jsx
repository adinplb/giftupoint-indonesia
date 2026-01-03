import { useQuery } from '@tanstack/react-query';
import { Plus, Store, MapPin, Phone } from 'lucide-react';
import { storesAPI } from '../services/api';

export default function Stores() {
  const { data: stores, isLoading } = useQuery({
    queryKey: ['stores'],
    queryFn: () => storesAPI.getAll().then(res => res.data),
  });

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Toko Saya</h1>
          <p className="text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base">Kelola lokasi toko Anda</p>
        </div>
        <button className="flex items-center justify-center px-4 py-2.5 bg-teal-600 text-white rounded-xl hover:bg-teal-700 transition-colors font-medium">
          <Plus className="w-5 h-5 mr-2" />
          Tambah Toko
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {isLoading ? (
          // Skeleton loaders
          [...Array(3)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl shadow-sm p-5 sm:p-6 animate-pulse border border-gray-100">
              <div className="h-5 bg-gray-200 rounded w-3/4 mb-3"></div>
              <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2 mb-4"></div>
              <div className="h-6 bg-gray-200 rounded w-16"></div>
            </div>
          ))
        ) : stores && stores.length > 0 ? (
          stores.map((store) => (
            <div key={store.id} className="bg-white rounded-xl shadow-sm p-5 sm:p-6 border border-gray-100 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-teal-100 rounded-lg flex items-center justify-center mr-3">
                    <Store className="w-5 h-5 text-teal-600" />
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
                <div className="flex items-start">
                  <MapPin className="w-4 h-4 mr-2 mt-0.5 text-gray-400 flex-shrink-0" />
                  <span>{store.address}</span>
                </div>
                <div className="flex items-center">
                  <Phone className="w-4 h-4 mr-2 text-gray-400" />
                  <span>{store.phone_number}</span>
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
