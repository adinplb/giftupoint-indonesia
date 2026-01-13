import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { authAPI } from '../services/api';
import { Gift, Eye, EyeOff, Check, ArrowLeft } from 'lucide-react';

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setError('Token tidak valid. Silakan minta link reset password baru.');
    }
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Validate password
    if (password.length < 6) {
      setError('Password minimal 6 karakter');
      return;
    }

    if (password !== confirmPassword) {
      setError('Password dan konfirmasi tidak cocok');
      return;
    }

    setIsLoading(true);

    try {
      await authAPI.resetPassword(token, password);
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.detail || 'Gagal reset password. Token mungkin sudah kadaluarsa.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          {success ? (
            <>
              {/* Success Header */}
              <div className="bg-purple-50 p-8 text-center border-b border-purple-100">
                <div className="flex items-center justify-center gap-2 mb-6">
                  <div className="bg-brand-purple p-1.5 rounded-lg">
                    <Gift className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-xl font-serif-elegant font-bold tracking-tight text-slate-900">GiftuPoint</span>
                </div>
                <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-2xl mb-4">
                  <Check className="h-8 w-8 text-brand-purple" />
                </div>
                <h2 className="text-xl font-black text-slate-800">Password Berhasil Diubah!</h2>
              </div>
              <div className="p-6">
                <div className="bg-slate-50 rounded-2xl p-4 mb-6 border border-slate-100 text-center">
                  <p className="text-sm text-slate-600">Silakan login dengan password baru Anda.</p>
                </div>
                <Link
                  to="/login"
                  className="block w-full bg-brand-purple text-white font-bold py-4 rounded-xl hover:bg-[#7C3AED] transition-all text-center text-sm"
                >
                  Ke Halaman Login
                </Link>
                <div className="mt-4 text-center">
                  <Link to="/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-purple transition-colors">
                    <ArrowLeft className="h-4 w-4" />
                    Kembali ke Beranda
                  </Link>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Form Header */}
              <div className="bg-purple-50 p-8 text-center border-b border-purple-100">
                <div className="flex items-center justify-center gap-2 mb-6">
                  <div className="bg-brand-purple p-1.5 rounded-lg">
                    <Gift className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-xl font-serif-elegant font-bold tracking-tight text-slate-900">GiftuPoint</span>
                </div>
                <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-2xl mb-4">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-brand-purple" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                  </svg>
                </div>
                <h2 className="text-xl font-black text-slate-800">Reset Password</h2>
              </div>
              
              {/* Form Body */}
              <div className="p-6">
                <p className="text-slate-500 text-sm text-center mb-6">
                  Masukkan password baru Anda di bawah ini.
                </p>

                <form onSubmit={handleSubmit} className="space-y-5">
                  {error && (
                    <div className="p-3 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-100">
                      {error}
                    </div>
                  )}

                  {/* New Password */}
                  <div>
                    <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                      Password Baru <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="w-full px-5 py-3.5 pr-12 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-brand-purple outline-none transition-all"
                        placeholder="Minimal 6 karakter"
                        required
                        minLength={6}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                      Konfirmasi Password <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full px-5 py-3.5 pr-12 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-brand-purple outline-none transition-all"
                        placeholder="Ulangi password baru"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                      </button>
                    </div>
                    {password && confirmPassword && password !== confirmPassword && (
                      <p className="text-xs text-red-500 mt-1">Password tidak cocok</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || !token}
                    className="w-full bg-brand-purple text-white font-bold py-4 rounded-xl hover:bg-[#7C3AED] transition-all disabled:bg-gray-400 disabled:cursor-not-allowed text-sm"
                  >
                    {isLoading ? 'Memproses...' : 'Reset Password'}
                  </button>
                </form>

                <div className="mt-6 text-center">
                  <Link to="/login" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-purple transition-colors">
                    <ArrowLeft className="h-4 w-4" />
                    Kembali ke Login
                  </Link>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
