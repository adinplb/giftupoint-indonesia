import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { storesAPI } from '../services/api';

export default function Stores() {
  const { data: stores, isLoading } = useQuery({
    queryKey: ['stores'],
    queryFn: () => storesAPI.getAll().then(res => res.data),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Stores</h1>
          <p className="text-gray-600 mt-2">Manage your coffee shop locations</p>
        </div>
        <button className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700">
          <Plus className="w-5 h-5 mr-2" />
          Add Store
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <p>Loading...</p>
        ) : stores && stores.length > 0 ? (
          stores.map((store) => (
            <div key={store.id} className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-900">{store.name}</h3>
              <p className="text-sm text-gray-600 mt-2">{store.address}</p>
              <p className="text-sm text-gray-600">{store.phone_number}</p>
              <span className={`inline-block px-3 py-1 mt-4 text-xs font-medium rounded-full ${
                store.is_active
                  ? 'bg-green-100 text-green-700'
                  : 'bg-gray-100 text-gray-700'
              }`}>
                {store.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
          ))
        ) : (
          <p className="text-gray-500">No stores found</p>
        )}
      </div>
    </div>
  );
}
