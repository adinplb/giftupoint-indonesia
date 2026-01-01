import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../stores/authStore';

type Role = 'owner' | 'cashier' | 'admin' | null;

const GetStarted: React.FC = () => {
  const navigate = useNavigate();
  const { registerOwner, registerCashier, loginAdmin, accessCode } = useAuthStore();

  const [selectedRole, setSelectedRole] = useState<Role>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAccessCodeModal, setShowAccessCodeModal] = useState(false);
  const [ownerAccessCode, setOwnerAccessCode] = useState<string>('');

  const [formData, setFormData] = useState({
    coffeeShopName: '',
    whatsappNumber: '',
    email: '',
    ownerName: '',
    cashierName: '',
    accessCode: ''
  });

  const handleRoleSelect = (role: Role) => {
    setSelectedRole(role);
    setError(null);
    // Reset form data when changing role
    setFormData({
      coffeeShopName: '',
      whatsappNumber: '',
      email: '',
      ownerName: '',
      cashierName: '',
      accessCode: ''
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      let result;

      if (selectedRole === 'owner') {
        result = await registerOwner({
          full_name: formData.ownerName,
          coffee_shop_name: formData.coffeeShopName,
          whatsapp_number: formData.whatsappNumber,
          email: formData.email
        });

        if (result.success && result.accessCode) {
          setOwnerAccessCode(result.accessCode);
          setShowAccessCodeModal(true);
          // Don't navigate yet, show access code modal first
          return;
        }
      } else if (selectedRole === 'cashier') {
        result = await registerCashier({
          full_name: formData.cashierName,
          coffee_shop_name: formData.coffeeShopName,
          access_code: formData.accessCode
        });
      } else if (selectedRole === 'admin') {
        result = await loginAdmin({
          email: formData.email,
          access_code: formData.accessCode
        });
      }

      if (result && result.success) {
        // Navigate to dashboard after successful registration
        navigate('/dashboard');
      } else if (result && result.error) {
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
    alert('Kode akses berhasil disalin!');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-teal-50 to-teal-100 py-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-teal-700 mb-4">Mulai Dengan GiftuPoint</h1>
          <p className="text-gray-600 text-lg">Pilih role Anda untuk memulai</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 p-4 rounded">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Role Selection */}
        {!selectedRole && (
          <div className="grid md:grid-cols-3 gap-6">
            {/* Owner Card */}
            <button
              onClick={() => handleRoleSelect('owner')}
              className="bg-white p-8 rounded-lg shadow-lg hover:shadow-xl transition-all transform hover:scale-105 border-2 border-transparent hover:border-teal-500 text-left"
            >
              <div className="text-5xl mb-4">👔</div>
              <h3 className="text-2xl font-bold text-gray-800 mb-3">Owner</h3>
              <p className="text-gray-600 mb-4">
                Pemilik coffee shop yang ingin memulai program loyalitas
              </p>
              <div className="text-sm text-teal-600 font-semibold">
                → Kelola semua aspek bisnis
              </div>
            </button>

            {/* Cashier Card */}
            <button
              onClick={() => handleRoleSelect('cashier')}
              className="bg-white p-8 rounded-lg shadow-lg hover:shadow-xl transition-all transform hover:scale-105 border-2 border-transparent hover:border-green-500 text-left"
            >
              <div className="text-5xl mb-4">🧑‍💼</div>
              <h3 className="text-2xl font-bold text-gray-800 mb-3">Kasir</h3>
              <p className="text-gray-600 mb-4">
                Staff kasir yang mengelola transaksi harian
              </p>
              <div className="text-sm text-green-600 font-semibold">
                → Catat transaksi & beri poin
              </div>
            </button>

            {/* Admin GiftuPoint Card */}
            <button
              onClick={() => handleRoleSelect('admin')}
              className="bg-white p-8 rounded-lg shadow-lg hover:shadow-xl transition-all transform hover:scale-105 border-2 border-transparent hover:border-purple-500 text-left"
            >
              <div className="text-5xl mb-4">⚙️</div>
              <h3 className="text-2xl font-bold text-gray-800 mb-3">Admin GiftuPoint</h3>
              <p className="text-gray-600 mb-4">
                Tim internal GiftuPoint (PT. NEXAOPS)
              </p>
              <div className="text-sm text-purple-600 font-semibold">
                → Akses penuh platform
              </div>
            </button>
          </div>
        )}

        {/* Owner Form */}
        {selectedRole === 'owner' && (
          <div className="bg-white rounded-lg shadow-xl p-8">
            <button
              onClick={() => setSelectedRole(null)}
              className="text-teal-600 hover:text-teal-700 mb-6 flex items-center"
            >
              ← Kembali ke pilihan role
            </button>

            <h2 className="text-2xl font-bold text-gray-800 mb-6">Daftar Sebagai Owner</h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Nama Lengkap Anda <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="ownerName"
                  value={formData.ownerName}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent disabled:bg-gray-100"
                  placeholder="e.g. Budi Santoso"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Nama Coffee Shop <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="coffeeShopName"
                  value={formData.coffeeShopName}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent disabled:bg-gray-100"
                  placeholder="e.g. Kopi Kenangan"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Nomor WhatsApp Aktif <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  name="whatsappNumber"
                  value={formData.whatsappNumber}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent disabled:bg-gray-100"
                  placeholder="e.g. 08123456789"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Pastikan nomor WhatsApp aktif untuk notifikasi penting
                </p>
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Email Aktif <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent disabled:bg-gray-100"
                  placeholder="e.g. owner@kopiku.com"
                />
              </div>

              <div className="bg-teal-50 p-4 rounded-lg">
                <h4 className="font-semibold text-teal-800 mb-2">Sebagai Owner, Anda Bisa:</h4>
                <ul className="space-y-1 text-sm text-teal-700">
                  <li>✓ Kelola semua aspek program loyalitas</li>
                  <li>✓ Tambah/kelola kasir dengan kode akses unik</li>
                  <li>✓ Atur aturan poin & reward</li>
                  <li>✓ Lihat analytics & laporan lengkap</li>
                  <li>✓ Broadcast promosi via WhatsApp</li>
                  <li>✓ Monitoring invoice & pembayaran 2% fee</li>
                </ul>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-4 rounded-lg transition-all transform hover:scale-105 shadow-lg disabled:bg-gray-400 disabled:cursor-not-allowed disabled:transform-none"
              >
                {isLoading ? 'Memproses...' : 'Daftar & Akses Dashboard 👔'}
              </button>
            </form>
          </div>
        )}

        {/* Cashier Form */}
        {selectedRole === 'cashier' && (
          <div className="bg-white rounded-lg shadow-xl p-8">
            <button
              onClick={() => setSelectedRole(null)}
              className="text-green-600 hover:text-green-700 mb-6 flex items-center"
            >
              ← Kembali ke pilihan role
            </button>

            <h2 className="text-2xl font-bold text-gray-800 mb-6">Daftar Sebagai Kasir</h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Nama Lengkap Anda <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="cashierName"
                  value={formData.cashierName}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent disabled:bg-gray-100"
                  placeholder="e.g. Siti Nurhaliza"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Nama Coffee Shop <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="coffeeShopName"
                  value={formData.coffeeShopName}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent disabled:bg-gray-100"
                  placeholder="e.g. Kopi Kenangan"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Pastikan nama persis seperti yang didaftarkan owner
                </p>
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Kode Akses dari Owner <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="accessCode"
                  value={formData.accessCode}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent disabled:bg-gray-100"
                  placeholder="Masukkan 8-digit kode akses"
                  maxLength={8}
                />
                <p className="text-sm text-gray-500 mt-1">
                  Minta kode akses ke owner coffee shop Anda
                </p>
              </div>

              <div className="bg-green-50 p-4 rounded-lg">
                <h4 className="font-semibold text-green-800 mb-2">Sebagai Kasir, Anda Bisa:</h4>
                <ul className="space-y-1 text-sm text-green-700">
                  <li>✓ Input transaksi pelanggan</li>
                  <li>✓ Memberikan poin loyalitas otomatis</li>
                  <li>✓ Lihat daftar pelanggan & poin mereka</li>
                  <li>✓ Proses penukaran reward</li>
                </ul>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-4 rounded-lg transition-all transform hover:scale-105 shadow-lg disabled:bg-gray-400 disabled:cursor-not-allowed disabled:transform-none"
              >
                {isLoading ? 'Memproses...' : 'Akses Dashboard Kasir 🧑‍💼'}
              </button>
            </form>
          </div>
        )}

        {/* Admin Form */}
        {selectedRole === 'admin' && (
          <div className="bg-white rounded-lg shadow-xl p-8">
            <button
              onClick={() => setSelectedRole(null)}
              className="text-purple-600 hover:text-purple-700 mb-6 flex items-center"
            >
              ← Kembali ke pilihan role
            </button>

            <h2 className="text-2xl font-bold text-gray-800 mb-6">Admin GiftuPoint Access</h2>

            <div className="bg-purple-50 border-l-4 border-purple-500 p-6 mb-6">
              <h4 className="font-semibold text-purple-800 mb-2">⚠️ Akses Terbatas</h4>
              <p className="text-purple-700">
                Halaman ini hanya untuk tim internal PT. NEXAOPS SOLUSI LOYALITAS DIGITAL.
                Silakan hubungi IT Support atau Founder untuk mendapatkan akses.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Email Admin <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-100"
                  placeholder="admin@nexaops.com"
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">
                  Access Code <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  name="accessCode"
                  value={formData.accessCode}
                  onChange={handleChange}
                  required
                  disabled={isLoading}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-100"
                  placeholder="Masukkan kode akses dari IT Support"
                />
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold text-gray-800 mb-2">Admin Capabilities:</h4>
                <ul className="space-y-1 text-sm text-gray-700">
                  <li>✓ Monitor semua coffee shop yang terdaftar</li>
                  <li>✓ Kelola invoicing & payment (2% fee)</li>
                  <li>✓ Platform-wide analytics</li>
                  <li>✓ Technical support management</li>
                  <li>✓ User management & permissions</li>
                </ul>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-4 rounded-lg transition-all transform hover:scale-105 shadow-lg disabled:bg-gray-400 disabled:cursor-not-allowed disabled:transform-none"
              >
                {isLoading ? 'Memproses...' : 'Login as Admin ⚙️'}
              </button>
            </form>

            <p className="text-center text-sm text-gray-500 mt-6">
              Tidak punya akses? Hubungi: support@nexaops.com
            </p>
          </div>
        )}

        {/* Back to Home */}
        <div className="text-center mt-8">
          <button
            onClick={() => navigate('/')}
            className="text-teal-600 hover:text-teal-700 font-semibold"
          >
            ← Kembali ke Halaman Utama
          </button>
        </div>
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

            <div className="bg-teal-50 border-2 border-teal-500 rounded-lg p-6 mb-6">
              <p className="text-sm text-gray-600 mb-2">Kode Akses Kasir:</p>
              <div className="flex items-center justify-between bg-white p-4 rounded border border-teal-300">
                <span className="text-3xl font-mono font-bold text-teal-700">
                  {ownerAccessCode}
                </span>
                <button
                  onClick={copyAccessCode}
                  className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded text-sm"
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
              className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 rounded-lg"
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
