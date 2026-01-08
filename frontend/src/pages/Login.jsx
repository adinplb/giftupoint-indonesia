import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import useAuthStore from '../stores/authStore';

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

  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setIsLoading(true);
    setError('');

    // BYPASS: Langsung login tanpa validasi backend
    // Buat fake user data untuk Owner
    const fakeUser = {
      user_id: 'owner-123',
      id: 'owner-123',
      email: data.email || 'owner@demo.com',
      full_name: 'Demo Owner',
      role: 'owner',
      store_id: 'store-123',
      store_name: 'Kopi Kenangan Demo',
      access_code: 'DEMO-88'
    };

    const fakeToken = 'fake-jwt-token-owner-123';

    // Simpan ke localStorage
    localStorage.setItem('token', fakeToken);
    localStorage.setItem('user', JSON.stringify(fakeUser));
    localStorage.setItem('accessCode', 'DEMO-88');

    // Update store
    useAuthStore.setState({
      user: fakeUser,
      token: fakeToken,
      isAuthenticated: true,
      accessCode: 'DEMO-88'
    });

    setIsLoading(false);
    navigate('/dashboard');
  };

  const handleTokenSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    // BYPASS: Langsung login tanpa validasi backend
    // Buat fake user data untuk Kasir
    const fakeUser = {
      user_id: 'cashier-123',
      id: 'cashier-123',
      email: 'kasir@demo.com',
      full_name: 'Demo Kasir',
      role: 'cashier',
      store_id: 'store-123',
      store_name: 'Kopi Kenangan Demo',
      access_code: token || 'DEMO-88'
    };

    const fakeToken = 'fake-jwt-token-cashier-123';

    // Simpan ke localStorage
    localStorage.setItem('token', fakeToken);
    localStorage.setItem('user', JSON.stringify(fakeUser));
    localStorage.setItem('accessCode', token || 'DEMO-88');

    // Update store
    useAuthStore.setState({
      user: fakeUser,
      token: fakeToken,
      isAuthenticated: true,
      accessCode: token || 'DEMO-88'
    });

    setIsLoading(false);
    navigate('/dashboard');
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
                  <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl mb-4">
                    <p className="text-xs text-blue-700 font-bold text-center">
                      💡 Bisa isi apapun atau kosongkan, langsung masuk!
                    </p>
                  </div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                    Token Akses Kasir (Opsional)
                  </label>
                  <input
                    type="text"
                    placeholder="Isi bebas atau kosongkan"
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                    className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-lg font-bold tracking-wider text-center focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
                    disabled={isLoading}
                  />
                  <p className="text-[10px] text-slate-400 mt-3 text-center italic">
                    Tidak perlu validasi, langsung klik "Masuk Sekarang"
                  </p>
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
                <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl mb-4">
                  <p className="text-xs text-blue-700 font-bold text-center">
                    💡 Bisa isi apapun atau kosongkan, langsung masuk!
                  </p>
                </div>

                {error && (
                  <div className="p-3 bg-red-50 text-red-600 text-xs font-bold rounded-xl border border-red-100">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                    Email / Username (Opsional)
                  </label>
                  <input
                    type="text"
                    {...register('email')}
                    disabled={isLoading}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all disabled:bg-gray-100"
                    placeholder="Isi bebas atau kosongkan"
                  />
                </div>

                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-2">
                    Password (Opsional)
                  </label>
                  <input
                    type="password"
                    {...register('password')}
                    disabled={isLoading}
                    className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-2xl focus:ring-2 focus:ring-emerald-500 outline-none transition-all disabled:bg-gray-100"
                    placeholder="Isi bebas atau kosongkan"
                  />
                  <p className="text-[10px] text-slate-400 mt-2 italic text-center">
                    Tidak perlu validasi, langsung klik "Masuk Sekarang"
                  </p>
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
