import { useState, useEffect } from 'react';
import { whatsappAPI, rewardsAPI } from '../../services/api';
import useAuthStore from '../../stores/authStore';
import { useToast } from '../Toast';
import { Smartphone, Gem, Trophy, Gift, AlertTriangle } from 'lucide-react';

// Helper to get the currently active reward (first found)
const getActiveReward = (rewards) => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return rewards.find(r => {
    if (r.is_active === false) return false;
    const start = r.valid_from ? new Date(r.valid_from) : null;
    const end = r.valid_until ? new Date(r.valid_until) : null;
    if (start && now < start) return false;
    if (end && now > end) return false;
    return true;
  });
};

export default function NotificationModal({ customer, onClose }) {
  const { user } = useAuthStore();
  const [sending, setSending] = useState(false);
  const [rewards, setRewards] = useState([]);
  const [loadingRewards, setLoadingRewards] = useState(true);
  const toast = useToast();

  if (!customer) return null;

  // Fetch rewards on mount
  useEffect(() => {
    const fetchRewards = async () => {
      try {
        setLoadingRewards(true);
        const response = await rewardsAPI.getAll({ store_id: user?.store_id });
        setRewards(response.data || []);
      } catch (error) {
        setRewards([]);
      } finally {
        setLoadingRewards(false);
      }
    };
    fetchRewards();
  }, [user?.store_id]);

  const activeReward = getActiveReward(rewards);

  const handleSendPromo = async () => {
    if (!activeReward) {
      toast.warning('Tidak ada reward aktif untuk dikirim.');
      return;
    }

    setSending(true);

    try {
      await whatsappAPI.sendRewardToCustomer({
        customer_id: customer.id,
        store_id: user?.store_id,
      });

      toast.success(`Promo berhasil dikirim ke ${customer.name} via WhatsApp!`);
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal mengirim promo. Coba lagi nanti.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 animate-fade-in-scale">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 p-6 rounded-t-2xl text-white">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-black flex items-center gap-2"><Smartphone className="w-6 h-6" /> Kirim Promo WhatsApp</h3>
              <p className="text-sm text-blue-100 mt-1">
                Kirim reward aktif ke pelanggan via WhatsApp
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Customer Info */}
        <div className="p-6 bg-blue-50 border-b border-blue-100">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 bg-blue-600 rounded-xl flex items-center justify-center font-black text-white text-xl shadow-md">
              {customer.name.charAt(0)}
            </div>
            <div>
              <p className="font-bold text-slate-800 text-lg">{customer.name}</p>
              <p className="text-sm text-slate-600 flex items-center gap-1">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 3a1 1 0 011-1h2.153a1 1 0 01.986.836l.74 4.435a1 1 0 01-.54 1.06l-1.548.773a11.037 11.037 0 006.105 6.105l.774-1.548a1 1 0 011.059-.54l4.435.74a1 1 0 01.836.986V17a1 1 0 01-1 1h-2C7.82 18 2 12.18 2 5V3z" />
                </svg>
                {customer.whatsapp}
              </p>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                <span className="flex items-center gap-1"><Gem className="w-3.5 h-3.5" /> {customer.totalPoints} poin</span> <span className="flex items-center gap-1"><Trophy className="w-3.5 h-3.5" /> {customer.tier}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Reward Info */}
        <div className="p-6">
          {loadingRewards ? (
            <div className="text-center py-8">
              <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-sm text-slate-500 mt-3">Memuat reward aktif...</p>
            </div>
          ) : activeReward ? (
            <div className="bg-gradient-to-br from-emerald-50 to-green-50 border-2 border-emerald-200 rounded-xl p-5">
              <p className="text-xs font-black text-emerald-600 uppercase mb-2 flex items-center gap-1"><Gift className="w-3.5 h-3.5" /> Aktif</p>
              <p className="text-xl font-black text-slate-800">{activeReward.name}</p>
              <p className="text-sm text-slate-600 mt-1">{activeReward.points_required} poin</p>
              {activeReward.description && (
                <p className="text-sm text-slate-500 mt-2">{activeReward.description}</p>
              )}
            </div>
          ) : (
            <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl p-5 text-center">
              <p className="text-sm font-bold text-slate-500 flex items-center justify-center gap-1.5"><AlertTriangle className="w-4 h-4" /> Tidak ada reward aktif saat ini</p>
              <p className="text-xs text-slate-400 mt-1">Buat reward terlebih dahulu di menu Reward & Promo</p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="p-6 border-t border-slate-100 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-6 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors"
            disabled={sending}
          >
            Batal
          </button>
          <button
            onClick={handleSendPromo}
            className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-bold hover:from-blue-600 hover:to-blue-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            disabled={sending || loadingRewards || !activeReward}
          >
            {sending ? (
              <>
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Mengirim...
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                </svg>
                Kirim Promo
              </>
            )}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes fade-in-scale {
          0% { transform: scale(0.95); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        .animate-fade-in-scale {
          animation: fade-in-scale 0.3s forwards cubic-bezier(0.25, 0.46, 0.45, 0.94);
        }
      `}</style>
    </div>
  );
}
