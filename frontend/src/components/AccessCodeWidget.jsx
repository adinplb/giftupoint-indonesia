import { useState } from 'react';
import { Copy, Eye, EyeOff, RefreshCw, Key } from 'lucide-react';
import useAuthStore from '../stores/authStore';
import { useToast } from './Toast';
import { storesAPI } from '../services/api';

export default function AccessCodeWidget({ storeId }) {
  const { user, accessCode, setAccessCode } = useAuthStore();
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const toast = useToast();

  const handleCopy = () => {
    if (accessCode) {
      navigator.clipboard.writeText(accessCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRefreshCode = async () => {
    if (!storeId) {
      toast.error('Store ID tidak ditemukan');
      return;
    }

    if (!window.confirm('Anda yakin ingin generate kode akses baru? Kode lama tidak akan bisa digunakan lagi oleh kasir.')) {
      return;
    }

    setIsRegenerating(true);
    try {
      const response = await storesAPI.regenerateAccessCode(storeId);
      const newCode = response.data.access_code;
      setAccessCode(newCode);
      toast.success('Kode akses baru berhasil di-generate!');
    } catch (error) {
      console.error('Failed to regenerate access code:', error);
      toast.error('Gagal generate kode baru. Coba lagi.');
    } finally {
      setIsRegenerating(false);
    }
  };

  if (!accessCode) return null;

  return (
    <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-lg shadow-lg p-6 border border-emerald-200">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-600 p-3 rounded-lg">
            <Key className="w-6 h-6 text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">Cashier Access Code</h3>
            <p className="text-sm text-gray-600">Bagikan ke kasir Anda untuk login</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg p-4 mb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-2xl font-mono font-black text-emerald-700">
              {showCode ? accessCode : '••••••••'}
            </span>
            <button
              onClick={() => setShowCode(!showCode)}
              className="text-gray-400 hover:text-gray-600 transition-colors"
              title={showCode ? 'Hide code' : 'Show code'}
            >
              {showCode ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          <button
            onClick={handleCopy}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
          >
            <Copy className="w-4 h-4" />
            {copied ? 'Copied!' : 'Copy'}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-3 rounded">
          <p className="text-xs text-yellow-800">
            <strong>⚠️ Important:</strong> Jangan bagikan kode ini kepada siapa pun selain kasir yang Anda percaya.
            Kasir dapat mengakses dashboard dengan kode ini.
          </p>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Need a new code?</span>
          <button
            onClick={handleRefreshCode}
            disabled={isRegenerating}
            className="flex items-center gap-2 text-emerald-600 hover:text-emerald-700 font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw className={`w-4 h-4 ${isRegenerating ? 'animate-spin' : ''}`} />
            {isRegenerating ? 'Generating...' : 'Generate New Code'}
          </button>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-emerald-100">
        <p className="text-xs text-gray-500">
          💡 <strong>How Cashiers Login:</strong> Buka halaman login GiftuPoint → Pilih tab "Cashier" → Masukkan kode akses ini
        </p>
      </div>
    </div>
  );
}
