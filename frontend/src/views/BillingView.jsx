import React, { useState, useEffect, useMemo } from 'react';
import { quotaAPI } from '../services/api';
import {
  Coins, Clock, AlertTriangle, CheckCircle, XCircle, RefreshCw, Loader2,
  ChevronLeft, ChevronRight, TrendingUp, TrendingDown, Upload, X, Sparkles, MessageCircle
} from 'lucide-react';
import PricingTokenCards from '../components/PricingTokenCards';

const REASON_LABELS = {
  topup: 'Top-Up Kuota',
  tx_notification: 'Notifikasi Transaksi (WA)',
  reward_redemption: 'Klaim Reward',
  admin_adjustment: 'Penyesuaian Admin',
};

const STATUS_META = {
  aman: { label: 'Aman', badgeClass: 'badge-success', icon: CheckCircle },
  perlu_top_up: { label: 'Perlu Top Up', badgeClass: 'badge-warning', icon: AlertTriangle },
  kritis: { label: 'Kritis', badgeClass: 'badge-danger', icon: XCircle },
};

function formatRupiah(value) {
  return new Intl.NumberFormat('id-ID').format(value || 0);
}

function formatDateTime(value) {
  if (!value) return '-';
  try {
    return new Date(value).toLocaleString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

function daysRemaining(expiresAt) {
  if (!expiresAt) return null;
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export default function BillingView() {
  const [balance, setBalance] = useState(null);
  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const [showTopupModal, setShowTopupModal] = useState(false);
  const [topupStep, setTopupStep] = useState('select'); // 'select' | 'pay' | 'proof' | 'done'
  const [activeTopup, setActiveTopup] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer');
  const [proofFile, setProofFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [topupError, setTopupError] = useState('');

  const fetchQuotaData = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [balanceRes, ledgerRes] = await Promise.all([
        quotaAPI.getBalance(),
        quotaAPI.getLedger({ limit: 200 }),
      ]);
      setBalance(balanceRes.data);
      setLedger(ledgerRes.data || []);
    } catch (err) {
      setError(err.response?.data?.detail || 'Gagal memuat data kuota');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchQuotaData();
  }, []);

  const statusMeta = STATUS_META[balance?.status] || STATUS_META.kritis;
  const StatusIcon = statusMeta.icon;
  const remainingDays = daysRemaining(balance?.quota_expires_at);

  const totalPages = Math.ceil(ledger.length / itemsPerPage) || 1;
  const paginatedLedger = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return ledger.slice(start, start + itemsPerPage);
  }, [ledger, currentPage]);

  const openTopupModal = () => {
    setTopupStep('select');
    setActiveTopup(null);
    setProofFile(null);
    setTopupError('');
    setShowTopupModal(true);
  };

  const handleSelectPlan = async (planId) => {
    if (planId === 'enterprise') {
      const message = 'Halo Tim Eksekutif GiftuPoint, saya tertarik dengan solusi loyalty untuk skala Enterprise/Corporate. Kami [nama perusahaan] bergerak di bidang [industri], dengan [jumlah cabang/outlet] cabang. Kami ingin mendiskusikan kebutuhan integrasi sistem loyalty yang sesuai dengan kebutuhan bisnis kami, termasuk kemungkinan integrasi dengan sistem POS yang sudah kami gunakan. Mohon informasi lebih lanjut mengenai penawaran khusus untuk Enterprise.';
      window.open(`https://wa.me/6282363341964?text=${encodeURIComponent(message)}`, '_blank', 'noopener');
      return;
    }
    setSubmitting(true);
    setTopupError('');
    try {
      const res = await quotaAPI.createTopup({ plan_id: planId, payment_method: paymentMethod });
      setActiveTopup(res.data);
      setTopupStep('pay');
    } catch (err) {
      setTopupError(err.response?.data?.detail || 'Gagal membuat permintaan top-up');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadProof = async () => {
    if (!proofFile || !activeTopup) return;
    setSubmitting(true);
    setTopupError('');
    try {
      const fileDataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(proofFile);
      });
      await quotaAPI.uploadTopupProof(activeTopup.id, {
        file_name: proofFile.name,
        file_url: fileDataUrl,
      });
      setTopupStep('done');
      fetchQuotaData(true);
    } catch (err) {
      setTopupError(err.response?.data?.detail || 'Gagal mengunggah bukti pembayaran');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 text-brand-purple animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900">Kuota & Billing</h1>
          <p className="text-sm text-slate-500">Pantau pemakaian token dan kelola top-up kuota toko Anda.</p>
        </div>
        <button
          onClick={() => fetchQuotaData(true)}
          disabled={refreshing}
          className="btn-modern flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-600 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600 font-medium">
          {error}
        </div>
      )}

      {/* Quota Status Card */}
      <div className="stat-card" style={{ '--stat-color': balance?.status === 'aman' ? '#22c55e' : '#ef4444' }}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-brand-purple/10 flex items-center justify-center shrink-0">
              <Coins className="w-7 h-7 text-brand-purple" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-3xl font-black text-slate-900">{formatRupiah(balance?.quota_balance)}</span>
                <span className="text-sm font-semibold text-slate-400">Token</span>
                <span className={`badge-modern ${statusMeta.badgeClass} flex items-center gap-1`}>
                  <StatusIcon className="w-3.5 h-3.5" />
                  {statusMeta.label}
                </span>
              </div>
              <div className="text-sm text-slate-500">
                Paket: <span className="font-semibold text-slate-700">{balance?.quota_plan ? balance.quota_plan.charAt(0).toUpperCase() + balance.quota_plan.slice(1) : 'Belum ada'}</span>
                {balance?.quota_expires_at && (
                  <>
                    {' '}&middot; <Clock className="w-3.5 h-3.5 inline -mt-0.5" /> Aktif {remainingDays} hari lagi
                  </>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={openTopupModal}
            className="btn-modern flex items-center justify-center gap-2 px-6 py-3 bg-brand-purple text-white font-bold rounded-xl hover:bg-brand-purple/90 transition-all shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            Top Up Kuota
          </button>
        </div>

        {balance?.status !== 'aman' && (
          <div className={`mt-4 flex items-start gap-2 text-sm p-3 rounded-xl ${balance?.status === 'kritis' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'}`}>
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            {balance?.quota_balance <= 0
              ? 'Kuota Anda habis. Transaksi baru dan klaim reward akan ditolak sampai Anda melakukan top-up.'
              : balance?.status_reason === 'expiry_soon'
                ? 'Masa aktif paket Anda akan segera berakhir. Segera top-up untuk memperpanjang masa aktif.'
                : balance?.status_reason === 'both'
                  ? 'Sisa token dan masa aktif paket Anda sama-sama mulai menipis. Segera top-up untuk menghindari gangguan layanan.'
                  : 'Sisa token Anda mulai menipis. Segera top-up untuk menghindari gangguan layanan.'}
          </div>
        )}
      </div>

      {/* Ledger Table */}
      <div className="section-brutalist bg-white rounded-2xl border border-slate-100 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-900">Riwayat Pemakaian & Top-Up Kuota</h3>
        </div>

        {ledger.length === 0 ? (
          <div className="p-10 text-center text-slate-400 text-sm">Belum ada riwayat kuota.</div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3 text-left">Waktu</th>
                    <th className="px-6 py-3 text-left">Aksi</th>
                    <th className="px-6 py-3 text-right">Perubahan</th>
                    <th className="px-6 py-3 text-right">Saldo Akhir</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedLedger.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50/50">
                      <td className="px-6 py-3 text-slate-500">{formatDateTime(entry.created_at)}</td>
                      <td className="px-6 py-3">
                        <div className="font-semibold text-slate-800">{REASON_LABELS[entry.reason] || entry.reason}</div>
                        <div className="text-xs text-slate-400">{entry.description}</div>
                      </td>
                      <td className="px-6 py-3 text-right">
                        <span className={`inline-flex items-center gap-1 font-bold ${entry.delta >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                          {entry.delta >= 0 ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                          {entry.delta >= 0 ? '+' : ''}{entry.delta}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-right font-semibold text-slate-700">{entry.balance_after}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {paginatedLedger.map((entry) => (
                <div key={entry.id} className="p-4">
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-semibold text-slate-800 text-sm">{REASON_LABELS[entry.reason] || entry.reason}</span>
                    <span className={`font-bold text-sm ${entry.delta >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                      {entry.delta >= 0 ? '+' : ''}{entry.delta}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 mb-1">{entry.description}</div>
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>{formatDateTime(entry.created_at)}</span>
                    <span>Saldo: {entry.balance_after}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm text-slate-500">Halaman {currentPage} dari {totalPages}</span>
                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Top-Up Modal */}
      {showTopupModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full my-8 p-6 sm:p-8 relative max-h-[95vh] overflow-y-auto">
            <button
              onClick={() => setShowTopupModal(false)}
              className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-700"
            >
              <X className="w-5 h-5" />
            </button>

            {topupStep === 'select' && (
              <div className="ref-theme">
                <h3 className="ref-heading text-xl font-black text-slate-900 mb-1">Pilih Paket Top-Up</h3>
                <p className="text-sm text-slate-500 mb-6">Kuota akan aktif setelah bukti pembayaran Anda diverifikasi admin.</p>
                {topupError && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">{topupError}</div>
                )}
                <PricingTokenCards onSelectPlan={handleSelectPlan} highlightPlanId="primadona" excludePlanIds={['enterprise']} />
                {submitting && (
                  <div className="flex justify-center mt-4">
                    <Loader2 className="w-6 h-6 text-ref-primary animate-spin" />
                  </div>
                )}
              </div>
            )}

            {topupStep === 'pay' && activeTopup && (
              <div>
                <h3 className="text-xl font-black text-slate-900 mb-1">Selesaikan Pembayaran</h3>
                <p className="text-sm text-slate-500 mb-6">Transfer sesuai nominal berikut, lalu unggah bukti pembayaran.</p>

                <div className="bg-slate-50 rounded-2xl p-6 mb-6">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-slate-500">Paket</span>
                    <span className="font-bold text-slate-800">{activeTopup.plan_id} &middot; {activeTopup.quota} Token</span>
                  </div>
                  <div className="flex justify-between text-2xl font-black text-slate-900 mt-3">
                    <span>Total Transfer</span>
                    <span>Rp{formatRupiah(activeTopup.amount)}</span>
                  </div>
                  <div className="text-xs text-slate-400 mt-2">
                    Bank BNI &middot; 1884353429 a.n. Muhammad Adin Palimbani
                  </div>
                </div>

                <label className="block text-sm font-semibold text-slate-700 mb-2">Upload Bukti Transfer</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                  className="w-full px-3 py-2.5 bg-slate-50 border-2 border-slate-200 rounded-xl text-sm mb-4"
                />

                {topupError && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-sm text-red-600">{topupError}</div>
                )}

                <button
                  onClick={handleUploadProof}
                  disabled={!proofFile || submitting}
                  className="w-full flex items-center justify-center gap-2 bg-brand-purple text-white font-bold py-3.5 rounded-xl hover:bg-brand-purple/90 transition-all disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                  {submitting ? 'Mengunggah...' : 'Kirim Bukti Pembayaran'}
                </button>
              </div>
            )}

            {topupStep === 'done' && (
              <div className="text-center py-6">
                <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <CheckCircle className="w-8 h-8 text-emerald-600" />
                </div>
                <h3 className="text-xl font-black text-slate-900 mb-2">Bukti Pembayaran Terkirim</h3>
                <p className="text-sm text-slate-500 mb-6">
                  Admin akan memverifikasi pembayaran Anda. Kuota akan otomatis bertambah setelah terverifikasi.
                </p>
                <a
                  href={`https://wa.me/6281255411444?text=${encodeURIComponent(
                    `Halo tim GiftuPoint, saya sudah upload bukti pembayaran top-up ${activeTopup?.plan_id || ''} (${activeTopup ? `Rp${formatRupiah(activeTopup.amount)}` : ''}). Mohon bantu percepat verifikasinya.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 w-full border-2 border-emerald-500 bg-emerald-50 text-emerald-700 font-bold py-3 rounded-xl hover:bg-emerald-100 transition-all mb-3"
                >
                  <MessageCircle className="w-4 h-4" /> Chat CS untuk Percepat Verifikasi
                </a>
                <button
                  onClick={() => setShowTopupModal(false)}
                  className="bg-brand-purple text-white font-bold px-6 py-3 rounded-xl hover:bg-brand-purple/90 transition-all"
                >
                  Selesai
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
