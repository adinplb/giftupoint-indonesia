import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, User, Phone, Award, Users, X, Store } from 'lucide-react';
import { customersAPI, storesAPI, transactionsAPI } from '../services/api';
import useAuthStore from '../stores/authStore';
import { useToast } from '../components/Toast';

// Helper function to format phone number to Indonesian format (62 + digits)
const formatPhoneNumber = (phone) => {
  // Remove any non-digit characters
  let cleaned = phone.replace(/\D/g, '');
  
  // Remove leading 0 if present
  if (cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  }
  
  // Remove leading 62 if user entered it (we'll add it back)
  if (cleaned.startsWith('62')) {
    cleaned = cleaned.substring(2);
  }
  
  // Limit to 12 digits (after 62)
  cleaned = cleaned.substring(0, 12);
  
  // Always prepend 62
  return '62' + cleaned;
};

export default function Customers() {
  const [showSendPoints, setShowSendPoints] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [points, setPoints] = useState('');
  const [description, setDescription] = useState('');
  const [selectedStoreId, setSelectedStoreId] = useState('');
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const toast = useToast();

  // Fetch stores for owners (to select which store to add customer to)
  const { data: stores } = useQuery({
    queryKey: ['stores'],
    queryFn: () => storesAPI.getAll().then(res => res.data),
    enabled: user?.role === 'owner', // Only fetch for owners
  });

  // Get effective store_id (from user or selected store)
  const effectiveStoreId = user?.store_id || selectedStoreId || (stores && stores.length > 0 ? (stores[0].id || stores[0].store_id) : null);

  // Owners can view all customers, cashiers need store_id
  const { data: customers, isLoading } = useQuery({
    queryKey: ['customers', user?.store_id],
    queryFn: () => {
      const params = user?.store_id ? { store_id: user.store_id } : {};
      return customersAPI.getAll(params).then(res => res.data);
    },
  });

  const sendPointsMutation = useMutation({
    mutationFn: async (data) => {
      // Determine which store to use
      const storeId = user?.store_id || data.store_id;
      
      if (!storeId) {
        throw new Error('Silakan pilih toko terlebih dahulu');
      }

      // Get store name for description
      const storeName = stores?.find(s => s.id === storeId)?.name || user?.store_name || 'Coffee Shop';

      // If we have a selected customer with ID, use manual transaction API
      if (data.customer_id) {
        // Existing customer - add points via manual transaction
        const transactionData = {
          customer_id: data.customer_id,
          store_id: storeId,
          points_earned: parseInt(data.points),
          transaction_type: 'earn',
          description: data.description || `Bonus poin dari ${storeName}`
        };
        return await transactionsAPI.createManual(transactionData);
      }

      // New customer - create customer with initial points (single API call, single WhatsApp message)
      const formattedPhone = formatPhoneNumber(data.phone_number);
      
      const customerData = {
        whatsapp_number: formattedPhone,
        full_name: data.customer_name,
        store_id: storeId,
        initial_points: parseInt(data.points) || 0,
        points_description: data.description || `Welcome bonus from ${storeName}`
      };

      return await customersAPI.create(customerData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['customers', user?.store_id]);
      queryClient.invalidateQueries(['transactions']);
      setShowSendPoints(false);
      setPhoneNumber('');
      setCustomerName('');
      setPoints('');
      setDescription('');
      setSelectedStoreId('');
      toast.success('Poin berhasil dikirim via WhatsApp!');
    },
    onError: (error) => {
      let errorMessage = 'Unknown error';
      if (error.response?.data?.detail) {
        const detail = error.response.data.detail;
        if (typeof detail === 'string') {
          errorMessage = detail;
        } else if (Array.isArray(detail)) {
          errorMessage = detail.map(d => d.msg || d.message || JSON.stringify(d)).join(', ');
        } else {
          errorMessage = JSON.stringify(detail);
        }
      } else {
        errorMessage = error.message;
      }
      toast.error('Gagal mengirim poin: ' + errorMessage);
    }
  });

  const handleSendPoints = (e) => {
    e.preventDefault();

    if (!points) {
      toast.warning('Mohon isi jumlah poin');
      return;
    }

    // For new customers, require phone number
    if (!selectedCustomer && !phoneNumber) {
      toast.warning('Mohon isi nomor telepon');
      return;
    }

    // Validate phone number length for new customers
    if (!selectedCustomer && phoneNumber.length < 9) {
      toast.warning(`Nomor WhatsApp terlalu pendek (minimal 9 digit, sekarang ${phoneNumber.length} digit)`);
      return;
    }

    // For owners without store_id, require store selection
    if (!user?.store_id && !selectedStoreId) {
      toast.warning('Mohon pilih toko terlebih dahulu');
      return;
    }

    // Format phone number (remove leading 0, add 62)
    let formattedPhone = phoneNumber.trim();
    if (formattedPhone.startsWith('0')) {
      formattedPhone = '62' + formattedPhone.substring(1);
    } else if (!formattedPhone.startsWith('62')) {
      formattedPhone = '62' + formattedPhone;
    }

    sendPointsMutation.mutate({
      customer_id: selectedCustomer?.id || null, // Pass customer_id if existing
      phone_number: formattedPhone,
      customer_name: customerName || 'Customer',
      points: points,
      description: description,
      store_id: selectedStoreId || user?.store_id
    });
  };

  const handleSendToExisting = (customer) => {
    setSelectedCustomer(customer);
    setPhoneNumber(customer.whatsapp_number || customer.phone_number || '');
    setCustomerName(customer.full_name || customer.name || '');
    setShowSendPoints(true);
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 sm:mb-6 gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Pelanggan</h1>
          <p className="text-gray-600 mt-1 sm:mt-2 text-sm sm:text-base">Kelola pelanggan dan kirim poin loyalti</p>
        </div>
        <button
          onClick={() => {
            setSelectedCustomer(null);
            setPhoneNumber('');
            setCustomerName('');
            setPoints('');
            setDescription('');
            setSelectedStoreId(stores && stores.length === 1 ? stores[0].id : '');
            setShowSendPoints(true);
          }}
          className="flex items-center justify-center px-4 py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors w-full sm:w-auto"
        >
          <Send className="w-4 h-4 mr-2" />
          Kirim Poin
        </button>
      </div>

      {/* Summary Stats */}
      {customers && customers.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className="bg-white rounded-xl shadow-sm p-4 sm:p-5 border border-gray-100">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center">
                <Users className="w-5 h-5 text-primary-600" />
              </div>
              <div>
                <p className="text-xs sm:text-sm text-gray-500">Total Pelanggan</p>
                <p className="text-xl sm:text-2xl font-bold text-gray-900">{customers.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-4 sm:p-5 border border-gray-100">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <Award className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs sm:text-sm text-gray-500">Total Poin</p>
                <p className="text-xl sm:text-2xl font-bold text-green-600">
                  {customers.reduce((sum, c) => sum + (c.total_points || 0), 0)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Send Points Modal */}
      {showSendPoints && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 w-full sm:max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                {selectedCustomer ? 'Kirim Poin ke ' + selectedCustomer.name : 'Kirim Poin'}
              </h2>
              <button
                onClick={() => setShowSendPoints(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <form onSubmit={handleSendPoints}>
              <div className="space-y-4">
                {/* Store selector for owners */}
                {user?.role === 'owner' && stores && stores.length > 0 && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Toko *
                    </label>
                    <div className="relative">
                      <Store className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                      <select
                        value={selectedStoreId || (stores.length === 1 ? stores[0].id : '')}
                        onChange={(e) => setSelectedStoreId(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 text-base appearance-none bg-white"
                        required
                      >
                        {stores.length > 1 && <option value="">Pilih Toko</option>}
                        {stores.map((store) => (
                          <option key={store.id} value={store.id}>{store.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                  <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nomor WhatsApp *
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 border border-r-0 border-gray-300 bg-gray-50 text-gray-500 rounded-l-xl text-sm font-medium">
                      <Phone className="w-4 h-4 mr-1" />
                      +62
                    </span>
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => {
                        // Only allow digits, max 12 characters
                        const value = e.target.value.replace(/\D/g, '').substring(0, 12);
                        setPhoneNumber(value);
                      }}
                      placeholder="81234567890"
                      minLength={9}
                      maxLength={12}
                      className={`flex-1 px-3 py-2.5 border rounded-r-xl focus:ring-2 focus:ring-primary-500 text-base ${
                        phoneNumber && phoneNumber.length < 9 ? 'border-red-300' : 'border-gray-300'
                      }`}
                      required
                      disabled={!!selectedCustomer}
                    />
                  </div>
                  <p className={`text-xs mt-1 ${phoneNumber && phoneNumber.length < 9 ? 'text-red-500' : 'text-gray-500'}`}>
                    {phoneNumber && phoneNumber.length < 9 
                      ? `Nomor terlalu pendek (minimal 9 digit, sekarang ${phoneNumber.length} digit)` 
                      : 'Masukkan 9-12 digit setelah +62 (contoh: 81234567890)'}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nama Pelanggan
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Enter customer name (optional)"
                      className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Poin yang Dikirim *
                  </label>
                  <div className="relative">
                    <Award className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                    <input
                      type="number"
                      value={points}
                      onChange={(e) => setPoints(e.target.value)}
                      placeholder="contoh: 10"
                      min="1"
                      className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 text-base"
                      required
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">1 poin = Rp 1.000</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Pesan (opsional)
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="contoh: Terima kasih atas pembelian Anda!"
                    rows="3"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 text-base"
                  />
                </div>
              </div>

              <div className="flex space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowSendPoints(false)}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={sendPointsMutation.isPending}
                  className="flex-1 px-4 py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 disabled:bg-gray-400 transition-colors"
                >
                  {sendPointsMutation.isPending ? 'Mengirim...' : 'Kirim via WhatsApp'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customers List */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100">
        <div className="p-4 sm:p-6">
          {isLoading ? (
            // Skeleton loaders
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-center justify-between p-3 sm:p-4 border border-gray-100 rounded-xl animate-pulse">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 bg-gray-200 rounded-full"></div>
                    <div>
                      <div className="h-4 bg-gray-200 rounded w-28 sm:w-40 mb-2"></div>
                      <div className="h-3 bg-gray-200 rounded w-24"></div>
                    </div>
                  </div>
                  <div className="h-6 bg-gray-200 rounded-full w-16"></div>
                </div>
              ))}
            </div>
          ) : customers && customers.length > 0 ? (
            <div className="space-y-2 sm:space-y-3">
              {customers.map((customer) => (
                <div
                  key={customer.id}
                  className="flex items-center justify-between p-3 sm:p-4 border border-gray-100 rounded-xl hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center space-x-3 min-w-0 flex-1">
                    <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <User className="w-5 h-5 text-primary-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-900 truncate text-sm sm:text-base">{customer.full_name || customer.name || 'Pelanggan'}</p>
                      <p className="text-xs sm:text-sm text-gray-500">+{customer.whatsapp_number || customer.phone_number || ''}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 sm:space-x-3 flex-shrink-0">
                    <span className="inline-flex items-center px-2 sm:px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs sm:text-sm font-medium">
                      <Award className="w-3 h-3 sm:w-4 sm:h-4 mr-1" />
                      {customer.total_points || 0}
                    </span>
                    <button
                      onClick={() => handleSendToExisting(customer)}
                      className="text-primary-600 hover:text-primary-700 font-medium text-xs sm:text-sm whitespace-nowrap"
                    >
                      <span className="hidden sm:inline">Kirim Poin</span>
                      <Send className="w-4 h-4 sm:hidden" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 sm:py-12">
              <User className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 mb-2">Belum ada pelanggan</p>
              <p className="text-sm text-gray-400 mb-4">Mulai kirim poin ke pelanggan pertama</p>
              <button
                onClick={() => setShowSendPoints(true)}
                className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-colors"
              >
                <Send className="w-4 h-4 mr-2" />
                Kirim Poin Pertama
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
