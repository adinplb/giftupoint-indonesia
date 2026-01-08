import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import useAuthStore from '../stores/authStore';
import { useToast } from '../components/Toast';

// Format phone number to 62XXXXXXXXXX format
const formatPhoneNumber = (input: string): string => {
  // Remove all non-digits
  let digits = input.replace(/\D/g, '');
  
  // If starts with 0, replace with 62
  if (digits.startsWith('0')) {
    digits = '62' + digits.slice(1);
  }
  // If doesn't start with 62, add it
  else if (!digits.startsWith('62')) {
    digits = '62' + digits;
  }
  
  return digits;
};

const GetStarted: React.FC = () => {
  const navigate = useNavigate();
  const { registerOwner } = useAuthStore();
  const toast = useToast();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAccessCodeModal, setShowAccessCodeModal] = useState(false);
  const [ownerAccessCode, setOwnerAccessCode] = useState<string>('');

  const [formData, setFormData] = useState({
    coffeeShopName: '',
    whatsappNumber: '',
    email: '',
    ownerName: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    // Format phone number to 62XXXXXXXXXX
    const formattedPhone = formatPhoneNumber(formData.whatsappNumber);
    console.log('📤 Registering owner with phone:', formattedPhone);

    try {
      const result = await registerOwner({
        full_name: formData.ownerName,
        coffee_shop_name: formData.coffeeShopName,
        whatsapp_number: formattedPhone,
        email: formData.email
      });

      if (result.success && result.accessCode) {
        setOwnerAccessCode(result.accessCode);
        setShowAccessCodeModal(true);
        return;
      } else if (result.error) {
        setError(result.error);
      }
    } catch (err) {
      setError('Terjadi kesalahan. Silakan coba lagi.');
      console.error('Registration error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const closeAccessCodeModal = () => {
    setShowAccessCodeModal(false);
    navigate('/dashboard');
  };

  const copyAccessCode = () => {
    navigator.clipboard.writeText(ownerAccessCode);
    toast.success('Kode akses berhasil disalin!');
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col justify-center items-center p-4">
      <div className="w-full max-w-2xl bg-white rounded-xl shadow-lg p-8">
        <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-800">Daftar GiftuPoint</h1>
            <p className="text-gray-500 mt-2">Tingkatkan loyalitas pelanggan Anda hari ini.</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label className="block text-sm font-medium text-gray-700">Nama Bisnis Anda</label>
                    <input
                        type="text"
                        name="coffeeShopName"
                        value={formData.coffeeShopName}
                        onChange={handleChange}
                        required
                        disabled={isLoading}
                        className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 disabled:bg-gray-100"
                        placeholder="e.g. Kopi Kenangan"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Nama Pemilik</label>
                    <input
                        type="text"
                        name="ownerName"
                        value={formData.ownerName}
                        onChange={handleChange}
                        required
                        disabled={isLoading}
                        className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 disabled:bg-gray-100"
                        placeholder="e.g. Budi Santoso"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Nomor HP Owner (WhatsApp Aktif)</label>
                    <div className="mt-1 relative">
                        <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                            <span className="text-gray-500">+62</span>
                        </div>
                        <input
                            type="tel"
                            name="whatsappNumber"
                            value={formData.whatsappNumber}
                            onChange={(e) => {
                                // Only allow digits, max 12 chars
                                const val = e.target.value.replace(/\D/g, '').slice(0, 12);
                                setFormData({ ...formData, whatsappNumber: val });
                            }}
                            required
                            maxLength={12}
                            disabled={isLoading}
                            className="w-full pl-12 pr-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 disabled:bg-gray-100"
                            placeholder="812xxxxxxxx"
                        />
                    </div>
                    <p className="mt-1 text-xs text-gray-500">Contoh: 812xxxxxxxx (tanpa 0 di depan)</p>
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700">Email Aktif (untuk login)</label>
                    <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        required
                        disabled={isLoading}
                        className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 disabled:bg-gray-100"
                        placeholder="e.g. owner@kopiku.com"
                    />
                </div>
            </div>

            <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-emerald-600 text-white font-bold py-3 px-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-transform transform active:scale-95 disabled:bg-gray-400 disabled:cursor-not-allowed disabled:transform-none"
            >
                {isLoading ? 'Memproses...' : 'Daftar dan Lanjutkan'}
            </button>

            <div className="text-center">
                <Link to="/login" className="text-sm font-medium text-gray-600 hover:text-emerald-500">
                    &larr; Kembali ke Login
                </Link>
            </div>
        </form>
      </div>

      {/* Access Code Modal for Owner */}
      {showAccessCodeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-8">
            <div className="text-center mb-6">
              <div className="text-6xl mb-4">🎉</div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">Registrasi Berhasil!</h3>
              <p className="text-gray-600">
                Akun Anda telah dibuat. Berikut adalah kode akses untuk kasir Anda:
              </p>
            </div>

            <div className="bg-emerald-50 border-2 border-emerald-500 rounded-lg p-6 mb-6">
              <p className="text-sm text-gray-600 mb-2">Kode Akses Kasir:</p>
              <div className="flex items-center justify-between bg-white p-4 rounded border border-emerald-300">
                <span className="text-3xl font-mono font-bold text-emerald-700">
                  {ownerAccessCode}
                </span>
                <button
                  onClick={copyAccessCode}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded text-sm"
                >
                  📋 Copy
                </button>
              </div>
            </div>

            <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 mb-6">
              <p className="text-sm text-yellow-800">
                <strong>⚠️ Penting:</strong> Simpan kode ini dengan aman! Berikan kepada kasir Anda
                untuk akses dashboard. Kode ini juga bisa dilihat di dashboard owner.
              </p>
            </div>

            <button
              onClick={closeAccessCodeModal}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-lg"
            >
              Lanjut ke Dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GetStarted;
