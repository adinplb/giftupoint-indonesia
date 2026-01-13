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
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          {status === 'verifying' && (
            <>
              {/* Header */}
              <div className="bg-purple-50 p-8 text-center border-b border-purple-100">
                <div className="flex items-center justify-center gap-2 mb-6">
                  <div className="bg-brand-purple p-1.5 rounded-lg">
                    <Gift className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-xl font-serif-elegant font-bold tracking-tight text-slate-900">GiftuPoint</span>
                </div>
                <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-2xl mb-4 animate-pulse">
                  <Loader2 className="h-8 w-8 text-brand-purple animate-spin" />
                </div>
                <h2 className="text-xl font-black text-slate-800">Memverifikasi Email...</h2>
              </div>
              <div className="p-6 text-center">
                <p className="text-slate-500 text-sm">Mohon tunggu sebentar</p>
              </div>
            </>
          )}

          {status === 'success' && (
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
                <h2 className="text-xl font-black text-slate-800">Email Terverifikasi! 🎉</h2>
              </div>
              <div className="p-6">
                <div className="bg-slate-50 rounded-2xl p-4 mb-6 border border-slate-100 text-center">
                  <p className="text-sm text-slate-600">{message}</p>
                </div>
                <Link
                  to="/login"
                  className="block w-full bg-brand-purple text-white font-bold py-4 rounded-xl hover:bg-[#7C3AED] transition-all text-center text-sm"
                >
                  Login Sekarang
                </Link>
                <div className="mt-4 text-center">
                  <Link to="/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-brand-purple transition-colors">
                    <ArrowLeft className="h-4 w-4" />
                    Kembali ke Beranda
                  </Link>
                </div>
              </div>
            </>
          )}

          {status === 'error' && (
            <>
              {/* Error Header */}
              <div className="bg-red-50 p-8 text-center border-b border-red-100">
                <div className="flex items-center justify-center gap-2 mb-6">
                  <div className="bg-brand-purple p-1.5 rounded-lg">
                    <Gift className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-xl font-serif-elegant font-bold tracking-tight text-slate-900">GiftuPoint</span>
                </div>
                <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-2xl mb-4">
                  <X className="h-8 w-8 text-red-600" />
                </div>
                <h2 className="text-xl font-black text-slate-800">Verifikasi Gagal</h2>
              </div>
              <div className="p-6">
                <div className="bg-slate-50 rounded-2xl p-4 mb-6 border border-slate-100 text-center">
                  <p className="text-sm text-slate-600">{message}</p>
                </div>
                <Link
                  to="/login"
                  className="block w-full bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-slate-800 transition-all text-center text-sm mb-3"
                >
                  Ke Halaman Login
                </Link>
                <p className="text-xs text-slate-400 text-center">
                  Butuh link baru? Login dengan email Anda untuk kirim ulang.
                </p>
              </div>
            </>
          )}

          {status === 'no-token' && (
            <>
              {/* Warning Header */}
              <div className="bg-amber-50 p-8 text-center border-b border-amber-100">
                <div className="flex items-center justify-center gap-2 mb-6">
                  <div className="bg-brand-purple p-1.5 rounded-lg">
                    <Gift className="h-5 w-5 text-white" />
                  </div>
                  <span className="text-xl font-serif-elegant font-bold tracking-tight text-slate-900">GiftuPoint</span>
                </div>
                <div className="inline-flex items-center justify-center w-16 h-16 bg-amber-100 rounded-2xl mb-4">
                  <AlertTriangle className="h-8 w-8 text-amber-600" />
                </div>
                <h2 className="text-xl font-black text-slate-800">Link Tidak Valid</h2>
              </div>
              <div className="p-6">
                <div className="bg-slate-50 rounded-2xl p-4 mb-6 border border-slate-100 text-center">
                  <p className="text-sm text-slate-600">{message}</p>
                </div>
                <Link
                  to="/login"
                  className="block w-full bg-slate-900 text-white font-bold py-3 rounded-xl hover:bg-slate-800 transition-all text-center text-sm"
                >
                  Ke Halaman Login
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
