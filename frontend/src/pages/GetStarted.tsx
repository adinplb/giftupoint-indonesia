import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import useAuthStore from '../stores/authStore';
import { useToast } from '../components/Toast';
import { Gift, Eye, EyeOff, Rocket, ArrowLeft } from 'lucide-react';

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

// Email validation function
const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Required field label component
const RequiredLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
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

  // Scroll to top when page loads
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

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

  const [formData, setFormData] = useState({
    coffeeShopName: '',
    storeCategory: 'coffee_bakery',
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

    // Validate WhatsApp number length (9-12 digits)
    if (formData.whatsappNumber.length < 9) {
      setError(`Nomor WhatsApp terlalu pendek (minimal 9 digit, sekarang ${formData.whatsappNumber.length} digit)`);
      setIsLoading(false);
      return;
    }

    // Validate email format
    if (!isValidEmail(formData.email)) {
      setError('Format email tidak valid. Contoh: nama@domain.com');
      setIsLoading(false);
      return;
    }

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

    try {
      const result = await registerOwner({
        full_name: formData.ownerName,
        coffee_shop_name: formData.coffeeShopName,
        store_category: formData.storeCategory,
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

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-100 flex flex-col justify-center items-center p-6 font-sans">
      {/* Background decorations */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-brand-purple/10 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-brand-teal/10 rounded-full blur-3xl"></div>
      </div>

      {/* Logo Header */}
      <div 
        className="relative flex items-center gap-2 cursor-pointer mb-8" 
        onClick={() => { window.location.href = '/'; }}
      >
        <img 
          src="/img/logo-full-light.png" 
          alt="GiftuPoint" 
          className="h-12 w-auto"
        />
      </div>

      <div className="relative w-full max-w-2xl bg-white rounded-[2rem] border-4 border-slate-900 shadow-[6px_6px_0_#1e1e1e] sm:shadow-[12px_12px_0_#1e1e1e] p-6 sm:p-10 md:p-12">
        <div className="text-center mb-6 sm:mb-10">
          <h1 className="text-3xl md:text-4xl font-black text-slate-900 mb-3 uppercase tracking-tight">Daftar GiftuPoint</h1>
          <p className="text-sm font-bold text-slate-500">Tingkatkan loyalitas pelanggan Anda hari ini</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border-4 border-red-200 p-4 rounded-2xl">
            <p className="text-red-700 font-bold text-sm">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Row 1: Nama Bisnis + Kategori */}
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
                className="w-full px-5 py-4 bg-slate-50 border-4 border-slate-200 rounded-2xl focus:ring-0 focus:border-slate-900 outline-none transition-all font-bold text-slate-900 disabled:bg-gray-100"
                placeholder="Misal: Kopi Nusantara"
              />
            </div>
            <div>
              <RequiredLabel>Kategori Bisnis</RequiredLabel>
              <select
                name="storeCategory"
                value={formData.storeCategory}
                onChange={handleSelectChange}
                required
                disabled={isLoading}
                className="w-full px-5 py-4 bg-slate-50 border-4 border-slate-200 rounded-2xl focus:ring-0 focus:border-slate-900 outline-none transition-all font-bold text-slate-900 disabled:bg-gray-100 cursor-pointer"
              >
                {STORE_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Nama Pemilik + WhatsApp */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <RequiredLabel>Nama Lengkap Pemilik</RequiredLabel>
              <input
                type="text"
                name="ownerName"
                value={formData.ownerName}
                onChange={handleChange}
                required
                disabled={isLoading}
                className="w-full px-5 py-4 bg-slate-50 border-4 border-slate-200 rounded-2xl focus:ring-0 focus:border-slate-900 outline-none transition-all font-bold text-slate-900 disabled:bg-gray-100"
                placeholder="Misal: Budi Santoso"
              />
            </div>
            <div>
              <RequiredLabel>Nomor WhatsApp Aktif</RequiredLabel>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-5 pointer-events-none">
                  <span className="text-slate-500 font-black">+62</span>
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
                  minLength={9}
                  maxLength={12}
                  disabled={isLoading}
                  className={`w-full pl-14 pr-5 py-4 bg-slate-50 border-4 rounded-2xl focus:ring-0 focus:border-slate-900 outline-none transition-all font-bold text-slate-900 disabled:bg-gray-100 ${
                    formData.whatsappNumber && formData.whatsappNumber.length < 9 ? 'border-red-300' : 'border-slate-200'
                  }`}
                  placeholder="812xxxxxxxx"
                />
              </div>
              <p className={`mt-2 text-[10px] font-bold uppercase tracking-widest ${formData.whatsappNumber && formData.whatsappNumber.length < 9 ? 'text-red-500' : 'text-slate-400'}`}>
                {formData.whatsappNumber && formData.whatsappNumber.length < 9 
                  ? `Nomor terlalu pendek (minimal 9 digit, sekarang ${formData.whatsappNumber.length} digit)` 
                  : 'Tanpa 0 di depan, minimal 9 digit'}
              </p>
            </div>
          </div>

          {/* Row 3: Email (full width) */}
          <div>
            <RequiredLabel>Email (untuk login)</RequiredLabel>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
              disabled={isLoading}
              className={`w-full px-5 py-4 bg-slate-50 border-4 rounded-2xl focus:ring-0 focus:border-slate-900 outline-none transition-all font-bold text-slate-900 disabled:bg-gray-100 ${
                formData.email && !isValidEmail(formData.email) ? 'border-red-300' : 'border-slate-200'
              }`}
              placeholder="email@bisnis.com"
            />
            {formData.email && !isValidEmail(formData.email) && (
              <p className="mt-2 text-[10px] font-bold text-red-500 uppercase tracking-widest">
                Format email tidak valid
              </p>
            )}
          </div>

          {/* Row 4: Password + Konfirmasi Password */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <RequiredLabel>Password</RequiredLabel>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength={6}
                  disabled={isLoading}
                  className="w-full px-5 py-4 pr-14 bg-slate-50 border-4 border-slate-200 rounded-2xl focus:ring-0 focus:border-slate-900 outline-none transition-all font-bold text-slate-900 disabled:bg-gray-100"
                  placeholder="Minimal 6 karakter"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-purple transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
            <div>
              <RequiredLabel>Konfirmasi Password</RequiredLabel>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                  minLength={6}
                  disabled={isLoading}
                  className="w-full px-5 py-4 pr-14 bg-slate-50 border-4 border-slate-200 rounded-2xl focus:ring-0 focus:border-slate-900 outline-none transition-all font-bold text-slate-900 disabled:bg-gray-100"
                  placeholder="Ulangi password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-purple transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>
          </div>

          <p className="text-xs font-bold text-slate-400">
            <span className="text-red-500">*</span> Wajib diisi
          </p>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-brand-purple text-white font-black py-5 rounded-2xl border-4 border-slate-900 shadow-[6px_6px_0_#1e1e1e] hover:shadow-[3px_3px_0_#1e1e1e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-widest flex items-center justify-center gap-3"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Mendaftarkan...
              </>
            ) : (
              <>
                <Rocket className="w-5 h-5" />
                Daftar Sekarang
              </>
            )}
          </button>

          <div className="text-center pt-6 border-t-2 border-slate-100 mt-2">
            <Link to="/login" className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-brand-purple transition-all">
              <ArrowLeft className="w-4 h-4" />
              Sudah punya akun? <span className="text-brand-purple font-black">Masuk</span>
            </Link>
          </div>
        </form>
      </div>

      {/* Access Code Modal for Owner */}
      {showAccessCodeModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
          <div className="bg-white rounded-t-[2rem] sm:rounded-[2rem] border-4 border-slate-900 shadow-[6px_6px_0_#1e1e1e] sm:shadow-[12px_12px_0_#1e1e1e] max-w-md w-full p-6 sm:p-10 max-h-[90vh] overflow-y-auto">
            <div className="text-center mb-8">
              <div className="text-6xl mb-4">🎉</div>
              <h3 className="text-2xl font-black text-slate-900 mb-3 uppercase">Akun Berhasil Dibuat!</h3>
              <p className="text-sm font-bold text-slate-500">
                Berikut kode akses untuk kasir Anda:
              </p>
            </div>

            <div className="bg-brand-purple/10 border-4 border-brand-purple/30 rounded-2xl p-6 mb-6">
              <p className="text-xs font-black text-slate-500 uppercase tracking-widest mb-3">Kode Akses Kasir</p>
              <div className="flex items-center justify-between bg-white p-4 rounded-xl border-2 border-brand-purple/30">
                <span className="text-3xl font-mono font-black text-brand-purple tracking-[0.3em]">
                  {ownerAccessCode}
                </span>
                <button
                  onClick={copyAccessCode}
                  className="bg-brand-purple hover:bg-[#7C3AED] text-white px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all border-2 border-slate-900 shadow-[3px_3px_0_#1e1e1e] hover:shadow-[1px_1px_0_#1e1e1e] hover:translate-x-[1px] hover:translate-y-[1px]"
                >
                  📋 Copy
                </button>
              </div>
            </div>

            <div className="bg-blue-50 border-2 border-blue-200 p-4 rounded-2xl mb-4">
              <p className="text-xs text-blue-800 font-bold">
                <strong>📧 Verifikasi Email:</strong> Kami telah mengirim email verifikasi ke <strong>{formData.email}</strong>. 
                Silakan cek inbox (atau folder spam) dan klik link untuk mengaktifkan akun.
              </p>
            </div>

            <div className="bg-amber-50 border-2 border-amber-200 p-4 rounded-2xl mb-8">
              <p className="text-xs text-amber-800 font-bold">
                <strong>⚠️ Penting:</strong> Simpan kode kasir ini dengan aman! Berikan kepada kasir Anda
                untuk akses dashboard. Kode ini juga bisa dilihat di dashboard owner.
              </p>
            </div>

            <button
              onClick={() => navigate('/login')}
              className="w-full bg-brand-purple text-white font-black py-4 rounded-2xl border-4 border-slate-900 shadow-[6px_6px_0_#1e1e1e] hover:shadow-[3px_3px_0_#1e1e1e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all uppercase tracking-widest"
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
