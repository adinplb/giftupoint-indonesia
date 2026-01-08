import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Send, User, Phone, Award } from 'lucide-react';
import { customersAPI, transactionsAPI } from '../services/api';
import useAuthStore from '../stores/authStore';

export default function Customers() {
  const [showSendPoints, setShowSendPoints] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [points, setPoints] = useState('');
  const [description, setDescription] = useState('');
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  const { data: customers, isLoading } = useQuery({
    queryKey: ['customers'],
    queryFn: () => customersAPI.getAll().then(res => res.data),
  });

  const sendPointsMutation = useMutation({
    mutationFn: async (data) => {
      // First, create or get customer
      const customerData = {
        whatsapp_number: data.phone_number,
        full_name: data.customer_name,
        store_id: user?.store_id
      };

      const customerResponse = await customersAPI.create(customerData);
      const customerId = customerResponse.data.id;

      // Then create manual transaction (with WhatsApp notification)
      const transactionData = {
        customer_id: customerId,
        store_id: user?.store_id,
        transaction_type: 'earn',
        points_earned: parseInt(data.points),
        description: data.description || `Bonus points from ${user?.store_name || 'Coffee Shop'}`
      };

      return await transactionsAPI.createManual(transactionData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['customers']);
      queryClient.invalidateQueries(['transactions']);
      setShowSendPoints(false);
      setPhoneNumber('');
      setCustomerName('');
      setPoints('');
      setDescription('');
      alert('✅ Points sent successfully via WhatsApp!');
    },
    onError: (error) => {
      alert('❌ Failed to send points: ' + error.message);
    }
  });

  const handleSendPoints = (e) => {
    e.preventDefault();

    if (!phoneNumber || !points) {
      alert('Please fill in phone number and points');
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
      phone_number: formattedPhone,
      customer_name: customerName || 'Customer',
      points: points,
      description: description
    });
  };

  const handleSendToExisting = (customer) => {
    setSelectedCustomer(customer);
    setPhoneNumber(customer.phone_number);
    setCustomerName(customer.name);
    setShowSendPoints(true);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Customers</h1>
          <p className="text-gray-600 mt-2">Manage your customers and send loyalty points</p>
        </div>
        <button
          onClick={() => {
            setSelectedCustomer(null);
            setPhoneNumber('');
            setCustomerName('');
            setPoints('');
            setDescription('');
            setShowSendPoints(true);
          }}
          className="flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
        >
          <Send className="w-4 h-4 mr-2" />
          Send Points via WhatsApp
        </button>
      </div>

      {/* Send Points Form */}
      {showSendPoints && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-gray-900 mb-4">
              {selectedCustomer ? 'Send Points to ' + selectedCustomer.name : 'Send Points to New Customer'}
            </h2>

            <form onSubmit={handleSendPoints}>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    WhatsApp Number *
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-3 border border-r-0 border-gray-300 bg-gray-50 text-gray-500 rounded-l-lg">
                      <Phone className="w-4 h-4 mr-1" />
                      +62
                    </span>
                    <input
                      type="text"
                      value={phoneNumber.startsWith('62') ? phoneNumber.substring(2) : phoneNumber.startsWith('0') ? phoneNumber.substring(1) : phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="8123456789"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-r-lg focus:ring-2 focus:ring-primary-500"
                      required
                      disabled={!!selectedCustomer}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Format: 8123456789 (without 0 or +62)</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Customer Name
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
                    Points to Send *
                  </label>
                  <div className="relative">
                    <Award className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
                    <input
                      type="number"
                      value={points}
                      onChange={(e) => setPoints(e.target.value)}
                      placeholder="e.g. 10"
                      min="1"
                      className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                      required
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Each point = Rp 1,000 value</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Message (optional)
                  </label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Thank you for your purchase!"
                    rows="3"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              </div>

              <div className="flex space-x-3 mt-6">
                <button
                  type="button"
                  onClick={() => setShowSendPoints(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sendPointsMutation.isPending}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:bg-gray-400"
                >
                  {sendPointsMutation.isPending ? 'Sending...' : 'Send via WhatsApp'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customers List */}
      <div className="bg-white rounded-lg shadow">
        <div className="p-6">
          {isLoading ? (
            <p className="text-gray-500 text-center py-8">Loading customers...</p>
          ) : customers && customers.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">Name</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">Phone</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">Total Points</th>
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((customer) => (
                    <tr key={customer.id} className="border-b last:border-b-0 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <div className="flex items-center">
                          <div className="w-8 h-8 bg-primary-100 rounded-full flex items-center justify-center mr-3">
                            <User className="w-4 h-4 text-primary-600" />
                          </div>
                          <span className="font-medium text-gray-900">{customer.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-600">+{customer.phone_number}</td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center px-3 py-1 bg-green-100 text-green-700 rounded-full font-medium">
                          <Award className="w-4 h-4 mr-1" />
                          {customer.total_points || 0} pts
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <button
                          onClick={() => handleSendToExisting(customer)}
                          className="text-primary-600 hover:text-primary-700 font-medium text-sm"
                        >
                          Send More Points
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <User className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500 mb-4">No customers yet</p>
              <button
                onClick={() => setShowSendPoints(true)}
                className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700"
              >
                <Send className="w-4 h-4 mr-2" />
                Send Points to First Customer
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
