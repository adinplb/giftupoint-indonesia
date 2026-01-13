import React, { useState } from 'react';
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
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center p-6 font-sans">
      {/* Logo Header */}
      <div 
        className="flex items-center gap-2 cursor-pointer mb-10" 
        onClick={() => { window.location.href = '/'; }}
      >
        <div className="bg-brand-purple p-1.5 rounded-lg">
          <Gift className="h-5 w-5 text-white" />
        </div>
        <span className="text-xl font-serif-elegant font-bold tracking-tight text-slate-900">GiftuPoint</span>
      </div>

      <div className="w-full max-w-2xl bg-white rounded-3xl border-2 border-slate-100 shadow-2xl p-10 md:p-12">
        <div className="text-center mb-10">
          <h1 className="text-3xl md:text-4xl font-black text-slate-900 mb-3">Daftar GiftuPoint</h1>
          <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">Tingkatkan loyalitas pelanggan Anda hari ini</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 bg-red-50 border-2 border-red-200 p-4 rounded-xl">
            <p className="text-red-700 font-bold text-sm">{error}</p>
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
                className="w-full px-5 py-4 bg-slate-50 border-2 border-slate-100 rounded-xl focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all font-bold text-slate-900 disabled:bg-gray-100"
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
                className="w-full px-5 py-4 bg-slate-50 border-2 border-slate-100 rounded-xl focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all font-bold text-slate-900 disabled:bg-gray-100"
                placeholder="Misal: Budi Santoso"
              />
            </div>
            <div>
              <RequiredLabel>Nomor WhatsApp Aktif</RequiredLabel>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-5 pointer-events-none">
                  <span className="text-slate-400 font-bold">+62</span>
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
                  className="w-full pl-14 pr-5 py-4 bg-slate-50 border-2 border-slate-100 rounded-xl focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all font-bold text-slate-900 disabled:bg-gray-100"
                  placeholder="812xxxxxxxx"
                />
              </div>
              <p className="mt-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Tanpa 0 di depan</p>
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
                className="w-full px-5 py-4 bg-slate-50 border-2 border-slate-100 rounded-xl focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all font-bold text-slate-900 disabled:bg-gray-100"
                placeholder="email@bisnis.com"
              />
            </div>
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
                  className="w-full px-5 py-4 pr-14 bg-slate-50 border-2 border-slate-100 rounded-xl focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all font-bold text-slate-900 disabled:bg-gray-100"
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
                  className="w-full px-5 py-4 pr-14 bg-slate-50 border-2 border-slate-100 rounded-xl focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all font-bold text-slate-900 disabled:bg-gray-100"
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

          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            <span className="text-red-500">*</span> Wajib diisi
          </p>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-brand-purple text-white font-black py-5 rounded-xl shadow-xl hover:bg-[#7C3AED] transition-all disabled:bg-gray-400 disabled:cursor-not-allowed uppercase tracking-[0.2em] flex items-center justify-center gap-3"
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

          <div className="text-center pt-4">
            <Link to="/login" className="inline-flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-brand-purple transition-all">
              <ArrowLeft className="w-4 h-4" />
              Kembali ke Login
            </Link>
          </div>
        </form>
      </div>

      {/* Access Code Modal for Owner */}
      {showAccessCodeModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-10">
            <div className="text-center mb-8">
              <div className="text-6xl mb-4">🎉</div>
              <h3 className="text-2xl font-black text-slate-900 mb-3">Selamat! Akun Berhasil Dibuat</h3>
              <p className="text-sm font-bold text-slate-500">
                Berikut kode akses untuk kasir Anda:
              </p>
            </div>

            <div className="bg-brand-purple/10 border-2 border-brand-purple/30 rounded-2xl p-6 mb-6">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Kode Akses Kasir</p>
              <div className="flex items-center justify-between bg-white p-4 rounded-xl border-2 border-brand-purple/20">
                <span className="text-3xl font-mono font-black text-brand-purple tracking-[0.3em]">
                  {ownerAccessCode}
                </span>
                <button
                  onClick={copyAccessCode}
                  className="bg-brand-purple hover:bg-[#7C3AED] text-white px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all"
                >
                  📋 Copy
                </button>
              </div>
            </div>

            <div className="bg-blue-50 border-2 border-blue-200 p-4 rounded-xl mb-4">
              <p className="text-xs text-blue-800 font-bold">
                <strong>📧 Verifikasi Email:</strong> Kami telah mengirim email verifikasi ke <strong>{formData.email}</strong>. 
                Silakan cek inbox (atau folder spam) dan klik link untuk mengaktifkan akun.
              </p>
            </div>

            <div className="bg-amber-50 border-2 border-amber-200 p-4 rounded-xl mb-8">
              <p className="text-xs text-amber-800 font-bold">
                <strong>⚠️ Penting:</strong> Simpan kode kasir ini dengan aman! Berikan kepada kasir Anda
                untuk akses dashboard. Kode ini juga bisa dilihat di dashboard owner.
              </p>
            </div>

            <button
              onClick={() => navigate('/login')}
              className="w-full bg-brand-purple text-white font-black py-4 rounded-xl hover:bg-[#7C3AED] transition-all uppercase tracking-[0.2em]"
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
