import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import useAuthStore from '../stores/authStore';
import { authAPI, registrationAPI } from '../services/api';

// Check if current domain is demo environment
const isDemoMode = () => {
  const hostname = window.location.hostname;
  return hostname.includes('demo.') || hostname === 'localhost' || hostname === '127.0.0.1';
};

// Login Category Button Component
const LoginCategoryButton = ({ label, isActive, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex-1 py-3 text-sm font-bold rounded-xl focus:outline-none transition-all ${
      isActive
        ? 'bg-emerald-600 text-white shadow-lg scale-105'
        : 'bg-white text-slate-400 hover:bg-slate-50 border border-slate-200'
    }`}
  >
    {label}
  </button>
);

export default function Login() {
  const navigate = useNavigate();
  const [category, setCategory] = useState('owner'); // 'owner' or 'kasir'
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [token, setToken] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const isDemo = isDemoMode();

  const { register, handleSubmit, formState: { errors } } = useForm();

  // Demo mode login (bypass validation)
  const demoLogin = (role) => {
    const fakeUser = {
      user_id: `${role}-demo-123`,
      id: `${role}-demo-123`,
      email: `${role}@demo.com`,
      full_name: role === 'owner' ? 'Demo Owner' : 'Demo Kasir',
      role: role,
      store_id: 'store-demo-123',
      store_name: 'Toko Demo GiftuPoint',
      access_code: 'DEMO-88'
    };

    const fakeToken = `demo-jwt-token-${role}-123`;

    localStorage.setItem('token', fakeToken);
    localStorage.setItem('user', JSON.stringify(fakeUser));
    localStorage.setItem('accessCode', 'DEMO-88');

    useAuthStore.setState({
      user: fakeUser,
      token: fakeToken,
      isAuthenticated: true,
      accessCode: 'DEMO-88'
    });

    navigate('/dashboard');
  };

  // Production login (real validation)
  const onSubmit = async (data) => {
    setIsLoading(true);
    setError('');

    // Demo mode: bypass validation
    if (isDemo) {
      demoLogin('owner');
      setIsLoading(false);
      return;
    }

    // Production mode: real login
    try {
      const response = await authAPI.login({
        email: data.email,
        password: data.password
      });

      const { access_token, user } = response.data;

      localStorage.setItem('token', access_token);
      localStorage.setItem('user', JSON.stringify(user));
      if (user.access_code) {
        localStorage.setItem('accessCode', user.access_code);
      }

      useAuthStore.setState({
        user: user,
        token: access_token,
        isAuthenticated: true,
        accessCode: user.access_code || null
      });

      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.detail || 'Email atau password salah');
    } finally {
      setIsLoading(false);
    }
  };

  const handleTokenSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // Demo mode: bypass validation
    if (isDemo) {
      demoLogin('cashier');
      setIsLoading(false);
      return;
    }

    // Production mode: validate access token
    try {
      const response = await registrationAPI.loginCashierByToken(token);
      const { access_token, user } = response.data;

      localStorage.setItem('token', access_token);
      localStorage.setItem('user', JSON.stringify(user));
      localStorage.setItem('accessCode', token);

      useAuthStore.setState({
        user: user,
        token: access_token,
        isAuthenticated: true,
        accessCode: token
      });

      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.detail || 'Token akses tidak valid');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md">
        <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-600 rounded-3xl shadow-xl shadow-emerald-200 mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7" />
                </svg>
            </div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tighter">GiftuPoint</h1>
            <p className="text-slate-500 mt-2">Masuk ke pusat kendali bisnis Anda</p>
            {isDemo && (
              <span className="inline-block mt-2 px-3 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-full">
                🎮 Mode Demo
              </span>
            )}
        </div>

        <div className="bg-white p-8 rounded-3xl shadow-2xl shadow-slate-200 border border-slate-100">
            {/* Category Toggle Buttons */}
            <div className="flex gap-2 mb-8">
                <LoginCategoryButton
                  label="Owner"
                  isActive={category === 'owner'}
                  onClick={() => setCategory('owner')}
                />
                <LoginCategoryButton
                  label="Kasir"
                  isActive={category === 'kasir'}
                  onClick={() => setCategory('kasir')}
                />
            </div>

            {/* Kasir Login Form */}
            {category === 'kasir' ? (
              <form onSubmit={handleTokenSubmit} className="space-y-5">
                <div>
                  {isDemo && (
                    <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl mb-4">
                      <p className="text-xs text-blue-700 font-bold text-center">
                        💡 Mode Demo: Bisa isi apapun atau kosongkan, langsung masuk!
                      </p>
                    </div>
                  )}
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                    Token Akses Kasir {isDemo && '(Opsional)'}
                  </label>
                  <input
                    type="text"
                    placeholder={isDemo ? "Isi bebas atau kosongkan" : "Masukkan token dari Owner"}
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-lg font-bold tracking-wider text-center focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    disabled={isLoading}
                    required={!isDemo}
                  />
                  {isDemo && (
                    <p className="text-[10px] text-slate-400 mt-3 text-center italic">
                      Mode Demo: Tidak perlu validasi, langsung klik "Masuk Sekarang"
                    </p>
                  )}
                </div>

                {error && (
                  <div className="p-3 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-100">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-slate-900 text-white font-black py-4 rounded-2xl shadow-xl hover:bg-slate-800 active:scale-95 transition-all mt-4 disabled:bg-gray-400 disabled:cursor-not-allowed disabled:transform-none"
                >
                  {isLoading ? 'Memproses...' : 'Masuk Sekarang'}
                </button>
              </form>
            ) : (
              /* Owner Login Form */
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                {isDemo && (
                  <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl mb-4">
                    <p className="text-xs text-blue-700 font-bold text-center">
                      💡 Mode Demo: Bisa isi apapun atau kosongkan, langsung masuk!
                    </p>
                  </div>
                )}

                {error && (
                  <div className="p-3 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-100">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                    Email {isDemo && '(Opsional)'}
                  </label>
                  <input
                    type={isDemo ? "text" : "email"}
                    {...register('email', { required: !isDemo })}
                    disabled={isLoading}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all disabled:bg-gray-100"
                    placeholder={isDemo ? "Isi bebas atau kosongkan" : "Masukkan email Anda"}
                  />
                  {errors.email && !isDemo && (
                    <p className="text-xs text-red-500 mt-1">Email wajib diisi</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                    Password {isDemo && '(Opsional)'}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      {...register('password', { required: !isDemo })}
                      disabled={isLoading}
                      className="w-full px-5 py-3.5 pr-12 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all disabled:bg-gray-100"
                      placeholder={isDemo ? "Isi bebas atau kosongkan" : "Masukkan password"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none transition-colors"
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
                  {errors.password && !isDemo && (
                    <p className="text-xs text-red-500 mt-1">Password wajib diisi</p>
                  )}
                  {isDemo && (
                    <p className="text-[10px] text-slate-400 mt-2 italic text-center">
                      Mode Demo: Tidak perlu validasi, langsung klik "Masuk Sekarang"
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-slate-900 text-white font-black py-4 rounded-2xl shadow-xl hover:bg-slate-800 active:scale-95 transition-all mt-4 disabled:bg-gray-400 disabled:cursor-not-allowed disabled:transform-none"
                >
                  {isLoading ? 'Memproses...' : 'Masuk Sekarang'}
                </button>
              </form>
            )}

            {/* Register Link - Only show for Owner */}
            {category === 'owner' && (
              <div className="mt-8 pt-6 border-t border-slate-50 text-center">
                <p className="text-xs text-slate-400">
                  Belum punya akun?{' '}
                  <Link to="/get-started" className="text-emerald-600 font-bold hover:underline">
                    Daftar Gratis
                  </Link>
                </p>
              </div>
            )}
        </div>

        <div className="text-center mt-6">
            <Link to="/" className="text-sm text-slate-600 hover:text-emerald-600 transition-colors">
                ← Kembali ke Beranda
            </Link>
        </div>
      </div>
    </div>
  );
}
