import { useState, useEffect } from 'react';
import api from '../services/api';
import { Download, Loader2, ClipboardList, TrendingUp, Users, MapPin, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import ConfirmationModal from './ConfirmationModal';

const PAGE_SIZE = 50;

function getMode(arr) {
  if (!arr || arr.length === 0) return 'N/A';
  const freq = {};
  arr.forEach((v) => { freq[v] = (freq[v] || 0) + 1; });
  return Object.entries(freq).sort((a, b) => b[1] - a[1])[0][0];
}

function formatDate(val) {
  if (!val) return '—';
  try {
    return new Date(val).toLocaleDateString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  } catch {
    return val;
  }
}

const COLUMNS = [
  'Tanggal', 'Nama Bisnis', 'WhatsApp', 'Email', 'Kategori', 'Usia Bisnis', 'Omzet/Bulan',
  'Rata-rata Transaksi', 'Jam Ramai', 'Segmen Pelanggan', 'Program Loyalitas Sebelumnya',
  'POS System', 'Aktivitas Promosi', 'Tujuan', 'Target Loyalitas',
  'Ekspektasi Pendapatan', 'Sumber Info', 'Catatan', 'Aksi',
];

function SkeletonRow() {
  return (
    <tr>
      {COLUMNS.map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 bg-slate-100 rounded animate-pulse" style={{ width: `${60 + (i * 13) % 40}%` }} />
        </td>
      ))}
    </tr>
  );
}

export default function SurveyResultsTab() {
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchResponses();
  }, [page]);

  const fetchResponses = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/survey/admin?page=${page}&page_size=${PAGE_SIZE}`);
      const data = res.data || [];
      setResponses(data);
      setHasMore(data.length === PAGE_SIZE);
    } catch (err) {
      alert('Gagal memuat data survey. Pastikan Anda login sebagai admin.');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await api.get('/survey/admin/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `survey_responses_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      alert('Export CSV berhasil diunduh!');
    } catch {
      alert('Gagal export CSV. Coba lagi.');
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/survey/admin/${deleteTarget.id}`);
      setResponses((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch {
      alert('Gagal menghapus data survey. Coba lagi.');
    } finally {
      setDeleting(false);
    }
  };

  // Summary stats — computed from current page data
  const topCategory = getMode(responses.map((r) => r.business_category));
  const topReferral = getMode(responses.map((r) => r.referral_source));

  return (
    <div className="space-y-8 min-w-0">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 p-6 text-white shadow-xl">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-purple-400/20 blur-2xl" />
        <div className="relative flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-2xl font-black tracking-tight flex items-center gap-2">
              <ClipboardList className="w-6 h-6" /> Survey Results
            </h1>
            <p className="mt-1 text-indigo-100">Data pre-registrasi dari calon merchant</p>
          </div>
          <button
            onClick={handleExport}
            disabled={exporting || loading}
            className="flex items-center gap-2 bg-white text-indigo-700 font-bold px-5 py-2.5 rounded-xl hover:bg-indigo-50 transition-all disabled:opacity-60 disabled:cursor-not-allowed shadow-md"
          >
            {exporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      {!loading && responses.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 flex items-center gap-4">
            <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <Users className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Total Responses</p>
              <p className="text-2xl font-black text-slate-800">{responses.length}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 flex items-center gap-4">
            <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <TrendingUp className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Kategori Terbanyak</p>
              <p className="text-base font-black text-slate-800 truncate">{topCategory}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-5 flex items-center gap-4">
            <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
              <MapPin className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Sumber Referral Utama</p>
              <p className="text-base font-black text-slate-800 truncate">{topReferral}</p>
            </div>
          </div>
        </div>
      )}

      {/* Table Card */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden max-w-full">
        <div className="overflow-x-auto w-full">
          <table className="min-w-max divide-y divide-slate-100">
            <thead className="bg-slate-50">
              <tr>
                {COLUMNS.map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-bold text-slate-500 uppercase tracking-wider whitespace-nowrap"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
              ) : responses.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-4 py-12 text-center text-slate-400 font-medium">
                    Belum ada data survey.
                  </td>
                </tr>
              ) : (
                responses.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(r.submitted_at || r.created_at)}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-slate-800 whitespace-nowrap">
                      {r.business_name || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap font-mono">
                      {r.whatsapp_number || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {r.email || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 whitespace-nowrap">
                        {r.business_category || '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {r.business_age || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {r.monthly_revenue || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {r.avg_transaction_value || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {r.peak_hours || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {r.customer_segment || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {r.previous_loyalty || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {r.pos_system || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {r.promotion_activity || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 max-w-[200px]">
                      <span className="line-clamp-2">
                        {Array.isArray(r.goals) && r.goals.length > 0 ? r.goals.join(' · ') : '—'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {r.loyalty_target || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {r.revenue_expectation || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {r.referral_source || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 max-w-[160px]">
                      <span className="line-clamp-2">{r.additional_notes || '—'}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <button
                        onClick={() => setDeleteTarget(r)}
                        className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Hapus data ini"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && (responses.length > 0 || page > 1) && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/50">
            <p className="text-xs text-slate-500 font-medium">
              Halaman {page} · {responses.length} baris
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1 || loading}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft className="w-3 h-3" /> Prev
              </button>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={!hasMore || loading}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-all"
              >
                Next <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmationModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Hapus Data Survey?"
        message={`Anda yakin ingin menghapus data survey dari "${deleteTarget?.business_name || 'bisnis ini'}"? Tindakan ini tidak dapat dibatalkan.`}
        confirmText="Hapus"
        cancelText="Batal"
        type="danger"
        isLoading={deleting}
      />
    </div>
  );
}
