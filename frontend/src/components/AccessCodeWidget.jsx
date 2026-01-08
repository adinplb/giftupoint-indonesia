import { useState } from 'react';
import { Copy, Eye, EyeOff, RefreshCw, Key } from 'lucide-react';
import useAuthStore from '../stores/authStore';
import { useToast } from './Toast';

export default function AccessCodeWidget() {
  const { user, accessCode } = useAuthStore();
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const toast = useToast();

  const handleCopy = () => {
    if (accessCode) {
      navigator.clipboard.writeText(accessCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRefreshCode = async () => {
    // TODO: Implement API call to generate new access code
    toast.info('Fitur refresh access code akan diimplementasikan dengan API backend');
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
            <h3 className="text-lg font-bold text-gray-900">Kode Akses Kasir</h3>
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
              title={showCode ? 'Sembunyikan kode' : 'Tampilkan kode'}
            >
              {showCode ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
            </button>
          </div>
          <button
            onClick={handleCopy}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-semibold transition-colors"
          >
            <Copy className="w-4 h-4" />
            {copied ? 'Tersalin!' : 'Salin'}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <div className="bg-yellow-50 border-l-4 border-yellow-400 p-3 rounded">
          <p className="text-xs text-yellow-800">
            <strong>⚠️ Penting:</strong> Jangan bagikan kode ini kepada siapa pun selain kasir yang Anda percaya.
            Kasir dapat mengakses dashboard dengan kode ini.
          </p>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">Ingin ganti kode baru?</span>
          <button
            onClick={handleRefreshCode}
            className="flex items-center gap-2 text-emerald-600 hover:text-emerald-700 font-semibold transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Generate Kode Baru
          </button>
        </div>
      </div>

      <div className="mt-4 pt-4 border-t border-emerald-100">
        <p className="text-xs text-gray-500">
          💡 <strong>Cara Kasir Login:</strong> Buka halaman login GiftuPoint → Pilih tab "Kasir" → Masukkan kode akses ini
        </p>
      </div>
    </div>
  );
}
