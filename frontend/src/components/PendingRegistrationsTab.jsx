import { useState, useEffect } from 'react';
import { registrationAPI, quotaAPI } from '../services/api';
import { Loader2, ShieldCheck, Check, X, Landmark, ExternalLink } from 'lucide-react';

function formatDate(val) {
  if (!val) return '—';
  try {
    return new Date(val).toLocaleDateString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return val;
  }
}

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID').format(value || 0);
}

export default function PendingRegistrationsTab() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actioningId, setActioningId] = useState(null);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    fetchPending();
  }, []);

  const fetchPending = async () => {
    setLoading(true);
    try {
      // Two independent queues: brand-new owners who picked a paid plan at signup
      // (registrationAPI), and existing merchants topping up their quota (quotaAPI).
      // Shown together in one list so admin has a single place to verify all payments.
      const [registrationRes, topupRes] = await Promise.all([
        registrationAPI.getPendingPayments('paid'),
        quotaAPI.adminGetTopups('paid'),
      ]);
      const registrationItems = (registrationRes.data || []).map((p) => ({ ...p, source: 'registration' }));
      const topupItems = (topupRes.data || []).map((t) => ({ ...t, source: 'topup' }));
      const merged = [...registrationItems, ...topupItems].sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );
      setPayments(merged);
    } catch {
      // Silent fail — same convention as the rest of AdminDashboard
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (item) => {
    if (!confirm('Verifikasi pembayaran ini? Kuota akan langsung dikreditkan' + (item.source === 'registration' ? ' dan merchant akan bisa login.' : '.'))) return;
    setActioningId(item.id);
    try {
      if (item.source === 'registration') {
        await registrationAPI.verifyPendingPayment(item.id);
      } else {
        await quotaAPI.adminVerifyTopup(item.id);
      }
      await fetchPending();
    } catch (err) {
      alert(err.response?.data?.detail || 'Gagal memverifikasi pembayaran');
    } finally {
      setActioningId(null);
    }
  };

  const handleReject = async (item) => {
    if (!rejectReason.trim()) return;
    setActioningId(item.id);
    try {
      if (item.source === 'registration') {
        await registrationAPI.rejectPendingPayment(item.id, rejectReason.trim());
      } else {
        await quotaAPI.adminRejectTopup(item.id, rejectReason.trim());
      }
      setRejectingId(null);
      setRejectReason('');
      await fetchPending();
    } catch (err) {
      alert(err.response?.data?.detail || 'Gagal menolak pembayaran');
    } finally {
      setActioningId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-brand-primary" />
            Verifikasi Pembayaran
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Registrasi merchant baru dan top-up kuota merchant existing yang menunggu verifikasi bukti transfer.
          </p>
        </div>
        <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full">
          {payments.length} menunggu
        </span>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 text-brand-primary animate-spin" />
          </div>
        ) : payments.length === 0 ? (
          <div className="text-center py-16 text-slate-400 text-sm font-medium">
            Tidak ada pembayaran yang menunggu verifikasi.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {payments.map((p) => (
              <div key={`${p.source}-${p.id}`} className="p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-black text-slate-900">Paket {p.plan_id}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                        p.source === 'registration' ? 'text-indigo-700 bg-indigo-50' : 'text-teal-700 bg-teal-50'
                      }`}>
                        {p.source === 'registration' ? 'Registrasi Baru' : 'Top-Up'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {p.quota} Token &middot; Rp{formatRupiah(p.amount)} &middot; Diajukan {formatDate(p.created_at)}
                    </p>
                    <p className="text-[11px] text-slate-400 font-mono">
                      Owner: {p.owner_id}{p.store_id ? ` · Store: ${p.store_id}` : ''}
                    </p>
                  </div>

                  {p.payment_proof && (
                    <a
                      href={p.payment_proof.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-primary hover:underline shrink-0"
                    >
                      <Landmark className="w-3.5 h-3.5" />
                      Lihat Bukti Transfer
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {rejectingId === `${p.source}-${p.id}` ? (
                  <div className="mt-4 space-y-2">
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Alasan penolakan (ditampilkan ke merchant)"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:ring-1 focus:ring-red-400 focus:border-red-400 outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleReject(p)}
                        disabled={actioningId === p.id || !rejectReason.trim()}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 text-white text-xs font-bold rounded-lg hover:bg-red-700 disabled:opacity-50"
                      >
                        {actioningId === p.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <X className="w-3.5 h-3.5" />}
                        Konfirmasi Tolak
                      </button>
                      <button
                        onClick={() => { setRejectingId(null); setRejectReason(''); }}
                        className="px-3 py-1.5 border border-slate-200 text-slate-600 text-xs font-bold rounded-lg hover:bg-slate-50"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex gap-2">
                    <button
                      onClick={() => handleVerify(p)}
                      disabled={actioningId === p.id || !p.payment_proof}
                      className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {actioningId === p.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                      Verifikasi &amp; Kredit Kuota
                    </button>
                    <button
                      onClick={() => setRejectingId(`${p.source}-${p.id}`)}
                      disabled={actioningId === p.id}
                      className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 text-slate-600 text-xs font-bold rounded-lg hover:bg-slate-50 disabled:opacity-50"
                    >
                      <X className="w-3.5 h-3.5" />
                      Tolak
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
