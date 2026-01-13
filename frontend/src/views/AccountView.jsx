import { useState } from 'react';
import { useToast } from '../components/Toast';
import { authAPI } from '../services/api';
import { User, LogOut } from 'lucide-react';

export default function AccountView({ user, businessName, onLogout, onUpdateUser }) {
  const toast = useToast();
  const [isEditingPhone, setIsEditingPhone] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState(user?.whatsapp_number || user?.phone || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleSavePhone = async () => {
    if (!phoneNumber.trim()) {
      toast.error('Nomor WhatsApp tidak boleh kosong');
      return;
    }

    setIsSaving(true);
    try {
      // Format phone number
      let formatted = phoneNumber.replace(/\D/g, '');
      if (formatted.startsWith('0')) {
        formatted = '62' + formatted.slice(1);
      } else if (!formatted.startsWith('62')) {
        formatted = '62' + formatted;
      }

      await authAPI.updateProfile({ whatsapp_number: formatted });
      toast.success('Nomor WhatsApp berhasil diperbarui');
      setIsEditingPhone(false);
      if (onUpdateUser) {
        onUpdateUser({ ...user, whatsapp_number: formatted });
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Gagal menyimpan nomor');
    } finally {
      setIsSaving(false);
    }
  };

  // Format phone for display
  const formatPhoneDisplay = (phone) => {
    if (!phone) return '-';
    let formatted = phone.replace(/\D/g, '');
    if (formatted.startsWith('62')) {
      return '+' + formatted;
    }
    return phone;
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="h-12 w-12 bg-brand-purple text-white rounded-full flex items-center justify-center">
          <User className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-xl font-black text-slate-800">My Profile</h2>
          <p className="text-sm text-slate-500">Kelola informasi akun Anda</p>
        </div>
      </div>

      {/* Profile Info */}
      <div className="space-y-4">
        {/* Business Name */}
        <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
            Nama Bisnis
          </p>
          <p className="text-lg font-black text-slate-800 truncate" title={businessName}>
            {businessName}
          </p>
        </div>

        {/* Email */}
        <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
            Email
          </p>
          <p className="text-sm font-bold text-slate-800 break-all">
            {user?.email || '-'}
          </p>
        </div>

        {/* Phone - Editable */}
        <div className="bg-white p-5 rounded-2xl border-2 border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Nomor WhatsApp
            </p>
            {!isEditingPhone && (
              <button
                onClick={() => setIsEditingPhone(true)}
                className="text-xs text-brand-purple font-bold hover:underline"
              >
                Ubah
              </button>
            )}
          </div>
          
          {isEditingPhone ? (
            <div className="space-y-3">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
                  <span className="text-slate-400 font-bold text-sm">+62</span>
                </div>
                <input
                  type="tel"
                  value={phoneNumber.replace(/^62/, '')}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 12);
                    setPhoneNumber(val);
                  }}
                  placeholder="812xxxxxxxx"
                  className="w-full pl-14 pr-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all font-bold"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleSavePhone}
                  disabled={isSaving}
                  className="flex-1 bg-brand-purple text-white py-2 rounded-xl font-bold text-sm hover:bg-brand-purple/90 transition-all disabled:bg-gray-400"
                >
                  {isSaving ? 'Menyimpan...' : 'Simpan'}
                </button>
                <button
                  onClick={() => {
                    setIsEditingPhone(false);
                    setPhoneNumber(user?.whatsapp_number || user?.phone || '');
                  }}
                  className="px-4 py-2 text-slate-600 font-bold text-sm hover:bg-slate-100 rounded-xl transition-all"
                >
                  Batal
                </button>
              </div>
            </div>
          ) : (
            <p className="text-sm font-bold text-slate-800">
              {formatPhoneDisplay(user?.whatsapp_number || user?.phone)}
            </p>
          )}
        </div>
      </div>

      {/* Logout Button */}
      <button
        onClick={onLogout}
        className="w-full flex items-center justify-center gap-3 p-4 bg-red-50 hover:bg-red-100 text-red-600 rounded-2xl border-2 border-red-200 transition-all font-bold"
      >
        <LogOut className="w-5 h-5" />
        Log Out
      </button>
    </div>
  );
}
