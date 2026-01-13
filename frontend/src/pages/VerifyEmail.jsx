import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { registrationAPI } from '../services/api';
import { Gift, Check, X, AlertTriangle, Loader2, ArrowLeft } from 'lucide-react';

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [status, setStatus] = useState('verifying'); // verifying, success, error, no-token
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('no-token');
      setMessage('Token tidak ditemukan. Silakan cek link dari email Anda.');
      return;
    }

    verifyEmail();
  }, [token]);

  const verifyEmail = async () => {
    try {
      const response = await registrationAPI.verifyEmail(token);
      setStatus('success');
      setMessage(response.data.message || 'Email berhasil diverifikasi!');
    } catch (err) {
      setStatus('error');
      setMessage(err.response?.data?.detail || 'Gagal memverifikasi email. Link mungkin sudah kadaluarsa.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-white p-10 rounded-3xl shadow-2xl border-2 border-slate-200 text-center">
          {/* Logo */}
          <div className="mb-8">
            <div className="flex items-center justify-center gap-2">
              <div className="bg-brand-purple p-1.5 rounded-lg">
                <Gift className="h-5 w-5 text-white" />
              </div>
              <span className="text-xl font-serif-elegant font-bold tracking-tight text-slate-900">GiftuPoint</span>
            </div>
          </div>

          {status === 'verifying' && (
            <div>
              <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mb-4 animate-pulse">
                <Loader2 className="h-8 w-8 text-brand-purple animate-spin" />
              </div>
              <h2 className="text-2xl font-black text-slate-800 mb-2">Memverifikasi Email...</h2>
              <p className="text-slate-500 text-sm">Mohon tunggu sebentar</p>
            </div>
          )}

          {status === 'success' && (
            <div>
              <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mb-4">
                <Check className="h-8 w-8 text-brand-purple" />
              </div>
              <h2 className="text-2xl font-black text-slate-800 mb-2">Email Terverifikasi! 🎉</h2>
              <p className="text-slate-500 text-sm mb-6">{message}</p>
              <Link
                to="/login"
                className="inline-block w-full bg-brand-purple text-white font-bold py-4 rounded-xl hover:bg-[#7C3AED] transition-all"
              >
                Login Sekarang
              </Link>
            </div>
          )}

          {status === 'error' && (
            <div>
              <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
                <X className="h-8 w-8 text-red-600" />
              </div>
              <h2 className="text-2xl font-black text-slate-800 mb-2">Verifikasi Gagal</h2>
              <p className="text-slate-500 text-sm mb-6">{message}</p>
              <div className="space-y-3">
                <Link
                  to="/login"
                  className="inline-block w-full bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-slate-800 transition-all"
                >
                  Ke Halaman Login
                </Link>
                <p className="text-xs text-slate-400">
                  Butuh link baru? Login dengan email Anda untuk kirim ulang.
                </p>
              </div>
            </div>
          )}

          {status === 'no-token' && (
            <div>
              <div className="inline-flex items-center justify-center w-16 h-16 bg-amber-100 rounded-full mb-4">
                <AlertTriangle className="h-8 w-8 text-amber-600" />
              </div>
              <h2 className="text-2xl font-black text-slate-800 mb-2">Link Tidak Valid</h2>
              <p className="text-slate-500 text-sm mb-6">{message}</p>
              <Link
                to="/login"
                className="inline-block w-full bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-slate-800 transition-all"
              >
                Ke Halaman Login
              </Link>
            </div>
          )}

          <div className="mt-6">
            <Link to="/" className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-brand-purple transition-colors">
              <ArrowLeft className="h-4 w-4" />
              Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
