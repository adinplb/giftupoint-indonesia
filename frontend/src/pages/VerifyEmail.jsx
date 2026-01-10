import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { registrationAPI } from '../services/api';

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
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-emerald-50 to-slate-100 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-white p-10 rounded-3xl shadow-2xl border border-slate-100 text-center">
          {/* Logo */}
          <div className="mb-8">
            <h1 className="text-4xl font-black text-slate-800 mb-2">
              🎁 GiftuPoint
            </h1>
          </div>

          {status === 'verifying' && (
            <div>
              <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4 animate-pulse">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-blue-600 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
              <h2 className="text-2xl font-black text-slate-800 mb-2">Memverifikasi Email...</h2>
              <p className="text-slate-500 text-sm">Mohon tunggu sebentar</p>
            </div>
          )}

          {status === 'success' && (
            <div>
              <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 rounded-full mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-2xl font-black text-slate-800 mb-2">Email Terverifikasi! 🎉</h2>
              <p className="text-slate-500 text-sm mb-6">{message}</p>
              <Link
                to="/login"
                className="inline-block w-full bg-emerald-600 text-white font-bold py-4 rounded-xl hover:bg-emerald-700 transition-all"
              >
                Login Sekarang
              </Link>
            </div>
          )}

          {status === 'error' && (
            <div>
              <div className="inline-flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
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
                <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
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
            <Link to="/" className="text-sm text-slate-600 hover:text-emerald-600 transition-colors">
              ← Kembali ke Beranda
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
