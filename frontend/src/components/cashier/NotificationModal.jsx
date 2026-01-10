import { useState } from 'react';
import { whatsappAPI } from '../../services/api';
import useAuthStore from '../../stores/authStore';
import { useToast } from '../Toast';

export default function NotificationModal({ customer, onClose }) {
  const { user } = useAuthStore();
  const [promoMessage, setPromoMessage] = useState('');
  const [sending, setSending] = useState(false);
  const toast = useToast();

  if (!customer) return null;

  const handleSendPromo = async (e) => {
    e.preventDefault();

    if (!promoMessage.trim()) {
      toast.warning('Silakan tulis pesan promo terlebih dahulu.');
      return;
    }

    setSending(true);

    try {
      await whatsappAPI.sendPromo({
        customer_phone: customer.whatsapp,
        customer_name: customer.name,
        business_name: user?.store_name || 'GiftuPoint',
        promo_message: promoMessage,
      });

      toast.success(`Promo berhasil dikirim ke ${customer.name} via WhatsApp!`);
      setPromoMessage('');
      onClose();
    } catch (error) {
      console.error('Failed to send promo:', error);
      toast.error('Gagal mengirim promo. Coba lagi nanti.');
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
              <h3 className="text-2xl font-black">📱 Send WhatsApp Promo</h3>
              <p className="text-sm text-blue-100 mt-1">
                Kirim promo spesial ke pelanggan via WhatsApp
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
              <p className="text-xs text-slate-500 mt-1">
                💎 {customer.totalPoints} poin • 🏆 {customer.tier}
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSendPromo} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-black text-slate-700 mb-2">
              Promo Message
            </label>
            <textarea
              value={promoMessage}
              onChange={(e) => setPromoMessage(e.target.value)}
              placeholder="Contoh: Dapatkan diskon 50% untuk pembelian kedua Anda hari ini! Tunjukkan pesan ini ke kasir."
              className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 outline-none transition-all resize-none font-medium text-slate-800 placeholder:text-slate-400"
              rows={5}
              disabled={sending}
            />
            <p className="text-xs text-slate-500 mt-2">
              💡 Tip: Jelaskan promo dengan jelas dan tambahkan batas waktu untuk menciptakan urgensi
            </p>
          </div>

          {/* Preview */}
          {promoMessage && (
            <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl p-4">
              <p className="text-xs font-black text-slate-400 uppercase mb-2">Message Preview</p>
              <div className="bg-white rounded-lg p-3 shadow-sm border border-slate-100">
                <p className="text-xs text-slate-500 mb-1">📱 Via WhatsApp ke {customer.name}:</p>
                <div className="text-sm text-slate-700 whitespace-pre-wrap font-medium">
                  🎉 <strong>Promo Spesial untuk Anda!</strong>
                  {'\n\n'}
                  Halo {customer.name},
                  {'\n\n'}
                  {promoMessage}
                  {'\n\n'}
                  Jangan lewatkan kesempatan ini!
                  {'\n\n'}
                  ---
                  {'\n'}
                  <em>{user?.store_name || 'GiftuPoint'}</em>
                  {'\n'}
                  <em>Powered by GiftuPoint</em>
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors"
              disabled={sending}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl font-bold hover:from-blue-600 hover:to-blue-700 transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              disabled={sending || !promoMessage.trim()}
            >
              {sending ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Sending...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                  </svg>
                  Send Promo
                </>
              )}
            </button>
          </div>
        </form>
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
