export default function PointRulesView({ rules }) {
  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="text-center md:text-left px-4">
        <h3 className="text-2xl font-black text-slate-800 tracking-tight">Aturan Poin Aktif</h3>
        <p className="text-sm text-slate-500 mt-1">
          Program loyalti yang sedang berjalan untuk pelanggan Anda.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {rules.length > 0 ? (
          rules.map((rule, idx) => (
            <div
              key={rule.id || idx}
              className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/40 p-8 flex gap-6 relative overflow-hidden group hover:scale-[1.02] transition-all"
            >
              {/* Vertical Accent */}
              <div className="absolute top-0 left-0 w-2 h-full bg-emerald-500"></div>

              <div className="flex-shrink-0 h-16 w-16 bg-emerald-100 rounded-3xl flex items-center justify-center text-emerald-600 shadow-sm border border-emerald-50">
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>

              <div className="flex-1">
                <div className="flex justify-between items-start mb-2">
                  <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase tracking-widest rounded-full">
                    Active Program
                  </span>
                </div>
                <h4 className="text-xl font-black text-slate-800 leading-tight mb-4">
                  {rule.description}
                </h4>

                <div className="flex items-center gap-4 pt-4 border-t border-slate-50">
                  <div>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
                      Berlaku Dari
                    </p>
                    <p className="text-xs font-bold text-slate-600">{rule.startDate}</p>
                  </div>
                  <div className="h-6 w-px bg-slate-100"></div>
                  <div>
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Hingga</p>
                    <p className="text-xs font-bold text-slate-600">{rule.endDate}</p>
                  </div>
                </div>
              </div>

              {/* Aesthetic Circles */}
              <div className="absolute -bottom-6 -right-6 h-24 w-24 bg-emerald-50 rounded-full opacity-50 group-hover:scale-110 transition-transform"></div>
            </div>
          ))
        ) : (
          <div className="col-span-full bg-white p-20 rounded-[3rem] border-2 border-dashed border-slate-200 text-center">
            <div className="h-20 w-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-10 h-10 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h4 className="text-xl font-black text-slate-800">Belum ada aturan poin khusus</h4>
            <p className="text-slate-500 mt-2 max-w-sm mx-auto">
              Owner belum mengatur program poin tambahan. Hubungi owner untuk membuat promo menarik!
            </p>
          </div>
        )}
      </div>

      {/* Default Rule Notice */}
      <div className="bg-slate-900 rounded-3xl p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">
        <div>
          <h5 className="text-xl font-black tracking-tight">Aturan Dasar Selalu Aktif</h5>
          <p className="text-slate-400 text-sm mt-1">
            Setiap transaksi Rp 10.000 otomatis mendapatkan 1 Poin Dasar.
          </p>
        </div>
        <div className="bg-white/10 px-6 py-4 rounded-2xl border border-white/10 text-center">
          <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Base Rate</p>
          <p className="text-2xl font-black">1 Poin / 10K</p>
        </div>
      </div>
    </div>
  );
}
