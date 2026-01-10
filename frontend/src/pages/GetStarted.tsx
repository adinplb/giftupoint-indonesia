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

// Required field label component
const RequiredLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="block text-sm font-medium text-gray-700">
    {children} <span className="text-red-500">*</span>
  </label>
);

const GetStarted: React.FC = () => {
  const navigate = useNavigate();
  const { registerOwner } = useAuthStore();
  const toast = useToast();

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAccessCodeModal, setShowAccessCodeModal] = useState(false);
  const [ownerAccessCode, setOwnerAccessCode] = useState<string>('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [formData, setFormData] = useState({
    coffeeShopName: '',
    whatsappNumber: '',
    email: '',
    ownerName: '',
    password: '',
    confirmPassword: ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    // Validate password
    if (formData.password.length < 6) {
      setError('Password minimal 6 karakter');
      setIsLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Password dan konfirmasi password tidak sama');
      setIsLoading(false);
      return;
    }

    // Format phone number to 62XXXXXXXXXX
    const formattedPhone = formatPhoneNumber(formData.whatsappNumber);
    console.log('📤 Registering owner with phone:', formattedPhone);

    try {
      const result = await registerOwner({
        full_name: formData.ownerName,
        coffee_shop_name: formData.coffeeShopName,
        whatsapp_number: formattedPhone,
        email: formData.email,
        password: formData.password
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
      {/* Logo Header */}
      <div 
        className="flex items-center cursor-pointer mb-8" 
        onClick={() => navigate('/')}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 text-emerald-600 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
        </svg>
        <h1 className="text-3xl font-bold text-slate-800 tracking-tight">GiftuPoint</h1>
      </div>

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
                    <RequiredLabel>Nama Bisnis Anda</RequiredLabel>
                    <input
                        type="text"
                        name="coffeeShopName"
                        value={formData.coffeeShopName}
                        onChange={handleChange}
                        required
                        disabled={isLoading}
                        className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 disabled:bg-gray-100"
                        placeholder="Misal: Kopi Nusantara"
                    />
                </div>
                <div>
                    <RequiredLabel>Nama Lengkap Pemilik</RequiredLabel>
                    <input
                        type="text"
                        name="ownerName"
                        value={formData.ownerName}
                        onChange={handleChange}
                        required
                        disabled={isLoading}
                        className="mt-1 w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 disabled:bg-gray-100"
                        placeholder="Misal: Budi Santoso"
                    />
                </div>
                <div>
                    <RequiredLabel>Nomor WhatsApp Aktif</RequiredLabel>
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
                    <RequiredLabel>Email (untuk login)</RequiredLabel>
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
                <div>
                    <RequiredLabel>Password</RequiredLabel>
                    <div className="mt-1 relative">
                        <input
                            type={showPassword ? "text" : "password"}
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            required
                            minLength={6}
                            disabled={isLoading}
                            className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 disabled:bg-gray-100"
                            placeholder="Minimal 6 karakter"
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                        >
                            {showPassword ? (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                </svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                            )}
                        </button>
                    </div>
                </div>
                <div>
                    <RequiredLabel>Konfirmasi Password</RequiredLabel>
                    <div className="mt-1 relative">
                        <input
                            type={showConfirmPassword ? "text" : "password"}
                            name="confirmPassword"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            required
                            minLength={6}
                            disabled={isLoading}
                            className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-emerald-500 focus:border-emerald-500 disabled:bg-gray-100"
                            placeholder="Ulangi password"
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600"
                        >
                            {showConfirmPassword ? (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                                </svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            <p className="text-xs text-gray-500">
              <span className="text-red-500">*</span> Wajib diisi
            </p>

            <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-emerald-600 text-white font-bold py-3 px-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-transform transform active:scale-95 disabled:bg-gray-400 disabled:cursor-not-allowed disabled:transform-none"
            >
                {isLoading ? 'Mendaftarkan...' : 'Daftar Sekarang →'}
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
              <h3 className="text-2xl font-bold text-gray-800 mb-2">Selamat! Akun Berhasil Dibuat 🎉</h3>
              <p className="text-gray-600">
                Berikut kode akses untuk kasir Anda:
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

            <div className="bg-blue-50 border-l-4 border-blue-500 p-4 mb-4">
              <p className="text-sm text-blue-800">
                <strong>📧 Verifikasi Email:</strong> Kami telah mengirim email verifikasi ke <strong>{formData.email}</strong>. 
                Silakan cek inbox (atau folder spam) dan klik link untuk mengaktifkan akun Anda.
              </p>
            </div>

            <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 mb-6">
              <p className="text-sm text-yellow-800">
                <strong>⚠️ Penting:</strong> Simpan kode kasir ini dengan aman! Berikan kepada kasir Anda
                untuk akses dashboard. Kode ini juga bisa dilihat di dashboard owner.
              </p>
            </div>

            <button
              onClick={() => navigate('/login')}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-lg"
            >
              Ke Halaman Login
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default GetStarted;
