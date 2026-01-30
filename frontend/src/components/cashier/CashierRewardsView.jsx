import { Gift, Star, Calendar } from 'lucide-react';

// Helper to format date
const formatDate = (dateString) => {
  if (!dateString) return null;
  const date = new Date(dateString);
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function CashierRewardsView({ rewards = [] }) {
  return (
    <div className="max-w-4xl mx-auto space-y-5 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="text-center md:text-left px-2 sm:px-4">
        <h3 className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight uppercase">REWARD & PROMO</h3>
        <p className="text-xs sm:text-sm text-slate-500 mt-1 sm:mt-2 font-medium">
          Daftar reward yang tersedia untuk pelanggan.
        </p>
      </div>

      {/* Rewards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {rewards.length > 0 ? (
          rewards.map((reward, idx) => (
            <div
              key={reward.id || idx}
              className="bg-white rounded-2xl sm:rounded-[2rem] border-4 border-slate-900 shadow-[6px_6px_0_#1e1e1e] sm:shadow-[8px_8px_0_#1e1e1e] p-4 sm:p-6 relative overflow-hidden group hover:shadow-[4px_4px_0_#1e1e1e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all"
            >
              {/* Vertical Accent */}
              <div className="absolute top-0 left-0 w-3 h-full bg-brand-teal"></div>

              <div className="flex items-start gap-4 pl-4">
                <div className="flex-shrink-0 h-14 w-14 bg-brand-teal/10 rounded-2xl flex items-center justify-center text-brand-teal border-2 border-brand-teal/30">
                  <Gift className="w-7 h-7" />
                </div>

                <div className="flex-1">
                  <h4 className="text-lg font-black text-slate-800 leading-tight mb-2">
                    {reward.name}
                  </h4>
                  
                  {reward.description && (
                    <p className="text-sm text-slate-500 mb-3">{reward.description}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-brand-purple/10 rounded-xl border-2 border-brand-purple/30">
                      <Star className="w-4 h-4 text-brand-purple" />
                      <span className="text-sm font-black text-brand-purple">
                        {reward.points_required || reward.pointsRequired} Points
                      </span>
                    </div>
                    
                    {/* Validity Date */}
                    {(reward.valid_from || reward.valid_until) && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 rounded-xl border-2 border-amber-200">
                        <Calendar className="w-4 h-4 text-amber-600" />
                        <span className="text-xs font-semibold text-amber-700">
                          {reward.valid_from && reward.valid_until 
                            ? `${formatDate(reward.valid_from)} - ${formatDate(reward.valid_until)}`
                            : reward.valid_until 
                              ? `s/d ${formatDate(reward.valid_until)}`
                              : `Mulai ${formatDate(reward.valid_from)}`
                          }
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Aesthetic Circle */}
              <div className="absolute -bottom-6 -right-6 h-20 w-20 bg-brand-teal/10 rounded-full opacity-50 group-hover:scale-110 transition-transform"></div>
            </div>
          ))
        ) : (
          <div className="col-span-full bg-white p-16 rounded-[2rem] border-4 border-dashed border-slate-300 text-center">
            <div className="h-20 w-20 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-6 border-2 border-slate-200">
              <Gift className="w-10 h-10 text-slate-400" />
            </div>
            <h4 className="text-xl font-black text-slate-800 uppercase">Belum Ada Reward</h4>
            <p className="text-slate-500 mt-2 max-w-sm mx-auto">
              Owner belum membuat reward. Hubungi owner untuk menambahkan reward & promo.
            </p>
          </div>
        )}
      </div>

      {/* Info Card */}
      <div className="bg-[#0F172A] rounded-2xl sm:rounded-[2rem] border-4 border-slate-900 shadow-[6px_6px_0_#1e1e1e] sm:shadow-[8px_8px_0_#1e1e1e] p-5 sm:p-8 text-white">
        <h5 className="text-lg sm:text-xl font-black tracking-tight uppercase mb-3 sm:mb-4">CARA TUKAR</h5>
        <ul className="space-y-2 text-xs sm:text-sm text-slate-300">
          <li className="flex items-start gap-2">
            <span className="text-brand-teal font-black">1.</span>
            <span>Pelanggan menyebutkan nomor WhatsApp yang terdaftar</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-brand-teal font-black">2.</span>
            <span>Cari di <strong>Member List</strong> dan pilih pelanggan</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-brand-teal font-black">3.</span>
            <span>Klik tombol <strong>Tukar Poin</strong> dan pilih reward yang diinginkan</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-brand-teal font-black">4.</span>
            <span>Pelanggan akan menerima kode via WhatsApp, minta kode tersebut</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-brand-teal font-black">5.</span>
            <span>Input kode di <strong>Validasi Kode</strong>, poin akan berkurang otomatis</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
