import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ShieldCheck, ShieldAlert, Loader2, Building2, CalendarCheck } from 'lucide-react';
import { analyticsAPI } from '../services/api';

const BAND_META = {
  sehat: { label: 'Sehat', color: '#3F7A5C', bg: '#EAF4EE' },
  berkembang: { label: 'Berkembang', color: '#A17A2E', bg: '#FAF3E4' },
  perlu_perhatian: { label: 'Perlu Perhatian', color: '#A34438', bg: '#FBEAE8' },
  belum_cukup_data: { label: 'Belum Cukup Data', color: '#6B7280', bg: '#F3F4F6' },
};

export default function VerifyExport() {
  const { exportId } = useParams();
  const [status, setStatus] = useState('loading'); // loading | valid | invalid
  const [result, setResult] = useState(null);

  useEffect(() => {
    let cancelled = false;
    analyticsAPI.verifyExport(exportId)
      .then((res) => {
        if (cancelled) return;
        setResult(res.data);
        setStatus('valid');
      })
      .catch(() => {
        if (cancelled) return;
        setStatus('invalid');
      });
    return () => { cancelled = true; };
  }, [exportId]);

  const bandMeta = result ? (BAND_META[result.band] || BAND_META.belum_cukup_data) : null;

  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="font-poppins text-xl font-black text-slate-900">
            Giftu<span className="text-brand-primary">Point</span>
          </Link>
          <p className="text-xs text-slate-400 mt-1">Verifikasi Dokumen Ringkasan Bisnis</p>
        </div>

        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8">
          {status === 'loading' && (
            <div className="flex flex-col items-center py-10 text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin mb-3" />
              <p className="text-sm">Memeriksa dokumen...</p>
            </div>
          )}

          {status === 'invalid' && (
            <div className="flex flex-col items-center py-6 text-center">
              <div className="h-14 w-14 rounded-2xl bg-red-50 flex items-center justify-center mb-4">
                <ShieldAlert className="w-7 h-7 text-red-500" />
              </div>
              <h1 className="font-poppins text-lg font-bold text-slate-900 mb-1">Dokumen Tidak Ditemukan</h1>
              <p className="text-sm text-slate-500 leading-relaxed">
                ID verifikasi ini tidak valid atau dokumen belum pernah diterbitkan oleh GiftuPoint.
              </p>
            </div>
          )}

          {status === 'valid' && result && (
            <div>
              <div className="flex flex-col items-center text-center mb-6">
                <div className="h-14 w-14 rounded-2xl bg-emerald-50 flex items-center justify-center mb-4">
                  <ShieldCheck className="w-7 h-7 text-emerald-600" />
                </div>
                <h1 className="font-poppins text-lg font-bold text-slate-900 mb-1">Dokumen Terverifikasi Asli</h1>
                <p className="text-sm text-slate-500">Diterbitkan resmi oleh GiftuPoint</p>
              </div>

              <div className="space-y-3 border-t border-slate-100 pt-5">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-slate-50 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4 text-slate-400" />
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Nama Bisnis</p>
                    <p className="text-sm font-bold text-slate-900">{result.business_name}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-xl bg-slate-50 flex items-center justify-center shrink-0">
                    <CalendarCheck className="w-4 h-4 text-slate-400" />
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Diterbitkan</p>
                    <p className="text-sm font-bold text-slate-900">
                      {new Date(result.issued_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl p-4 mt-2" style={{ backgroundColor: bandMeta.bg }}>
                  <p className="text-[11px] text-slate-500 mb-1">Business Health Score</p>
                  {result.score !== null && result.score !== undefined ? (
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-black tabular-nums" style={{ color: bandMeta.color }}>{result.score}</span>
                      <span className="text-xs text-slate-400">/100</span>
                      <span className="ml-auto text-xs font-bold" style={{ color: bandMeta.color }}>{bandMeta.label}</span>
                    </div>
                  ) : (
                    <p className="text-sm font-bold" style={{ color: bandMeta.color }}>{bandMeta.label}</p>
                  )}
                </div>
              </div>

              <p className="text-[11px] text-slate-400 leading-relaxed mt-5 pt-4 border-t border-slate-100">
                ID Verifikasi: <span className="font-mono">{result.export_id}</span>. Skor ini adalah indikator internal
                GiftuPoint berdasarkan data transaksi merchant, bukan penilaian kredit resmi dari OJK/SLIK.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
