import { useState, useEffect } from 'react';

// Format phone number to 62XXXXXXXXXX format
const formatPhoneNumber = (input) => {
  // Remove all non-digits
  let digits = input.replace(/\D/g, '');
  
  // If starts with 0, replace with 62
  if (digits.startsWith('0')) {
    digits = '62' + digits.slice(1);
  }
  // If doesn't start with 62, add it
  else if (!digits.startsWith('62')) {
    digits = '62' + digits;
  }
  
  return digits;
};

export default function MainHub({ onAddCustomer, pointRules }) {
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState(''); // Store WITHOUT 62 prefix
  const [transactionAmount, setTransactionAmount] = useState('');
  const [calculatedPoints, setCalculatedPoints] = useState(0);
  const [isScanningNominal, setIsScanningNominal] = useState(false);

  useEffect(() => {
    const amount = Number(transactionAmount) || 0;

    // Base points: 1 point per 10K
    let basePoints = Math.floor(amount / 10000);

    // Apply point rules multiplier automatically from owner's settings
    let totalMultiplier = 1.0;
    pointRules.forEach(rule => {
      if (rule.multiplier) {
        totalMultiplier = Math.max(totalMultiplier, Number(rule.multiplier));
      }
    });

    let totalPoints = Math.floor(basePoints * totalMultiplier);

    // Add bonus for new registration if applicable
    const regRule = pointRules.find(r =>
      r.description && (
        r.description.toLowerCase().includes('registrasi') ||
        r.description.toLowerCase().includes('pelanggan baru') ||
        r.description.toLowerCase().includes('new customer')
      )
    );
    if (regRule) {
      const match = regRule.description.match(/(\d+)\s*poin/i);
      totalPoints += match ? parseInt(match[1]) : 10;
    }

    setCalculatedPoints(totalPoints);
  }, [transactionAmount, pointRules]);

  const handleScanNominal = () => {
    setIsScanningNominal(true);
    setTimeout(() => {
      const detectedNominal = Math.floor(Math.random() * 20 + 1) * 10000;
      setTransactionAmount(detectedNominal);
      setIsScanningNominal(false);
    }, 1500);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !whatsapp.trim()) return;
    
    // Format phone number to 62XXXXXXXXXX
    const formattedPhone = formatPhoneNumber(whatsapp);
    console.log('Submitting customer with phone:', formattedPhone);
    
    onAddCustomer({ name, whatsapp: formattedPhone, points: calculatedPoints });
    setName('');
    setWhatsapp('');
    setTransactionAmount('');
  };

  return (
    <div className="max-w-xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200 border border-slate-100 overflow-hidden">
        <div className="p-8 pb-0">
          <h3 className="text-2xl font-black text-slate-800 tracking-tight">New Customer</h3>
          <p className="text-sm text-slate-500 mt-1">Daftarkan member baru dalam hitungan detik.</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          {/* Identity Section */}
          <div className="grid grid-cols-1 gap-5">
            <div className="group">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 ml-1 group-focus-within:text-emerald-600 transition-colors">
                Customer Name
              </label>
              <input
                type="text"
                placeholder="Misal: Kak Adin"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all font-bold text-slate-800 placeholder:text-slate-300"
              />
            </div>
            <div className="group">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 ml-1 group-focus-within:text-emerald-600 transition-colors">
                WhatsApp Number
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 flex items-center pl-5 pointer-events-none">
                  <span className="text-slate-400 font-bold">+62</span>
                </div>
                <input
                  type="tel"
                  placeholder="812xxxxxxxx"
                  value={whatsapp}
                  onChange={(e) => {
                    // Only allow digits, max 12 chars
                    const val = e.target.value.replace(/\D/g, '').slice(0, 12);
                    setWhatsapp(val);
                  }}
                  required
                  maxLength={12}
                  className="w-full pl-14 pr-6 py-4 bg-slate-50 border-2 border-slate-50 rounded-2xl focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 outline-none transition-all font-bold text-slate-800 placeholder:text-slate-300"
                />
              </div>
              <p className="text-xs text-slate-400 mt-1 ml-1">Contoh: 812xxxxxxxx (tanpa 0 di depan)</p>
            </div>
          </div>

          {/* Transaction Section */}
          <div className="pt-6 border-t border-slate-100">
            <div className="flex justify-between items-end mb-4 px-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                Transaction Amount
              </label>
              <button
                type="button"
                onClick={handleScanNominal}
                disabled={isScanningNominal}
                className="flex items-center gap-2 text-[10px] font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 px-4 py-2 rounded-full hover:bg-emerald-100 transition-colors active:scale-95 disabled:opacity-50"
              >
                {isScanningNominal ? (
                  <div className="h-3 w-3 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                  </svg>
                )}
                Scan Receipt
              </button>
            </div>

            <div className="relative mb-6">
              <div className="absolute inset-y-0 left-6 flex items-center pointer-events-none">
                <span className="text-xl font-black text-slate-300">Rp</span>
              </div>
              <input
                type="number"
                value={transactionAmount}
                onChange={(e) => setTransactionAmount(e.target.value)}
                placeholder="0"
                className="w-full pl-16 pr-6 py-6 bg-slate-900 text-white rounded-3xl text-4xl font-black focus:ring-8 focus:ring-emerald-500/20 outline-none transition-all placeholder:text-slate-700 font-mono"
              />
            </div>

            {/* Points Indicator Card */}
            <div className="relative overflow-hidden bg-gradient-to-br from-emerald-600 to-teal-700 rounded-[2rem] p-8 text-white shadow-xl shadow-emerald-200">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
              <div className="flex justify-between items-center relative z-10">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80 mb-1">
                    Points Earned
                  </p>
                  <p className="text-sm font-medium opacity-60">
                    {calculatedPoints > 0 ? `+${calculatedPoints} Loyalty Points` : 'Masukkan nominal...'}
                  </p>
                </div>
                <div className="text-6xl font-black tracking-tighter animate-in zoom-in duration-300">
                  {calculatedPoints}
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={!name || !whatsapp || calculatedPoints === 0}
            className="w-full bg-slate-900 text-white font-black py-6 rounded-3xl shadow-xl shadow-slate-200 hover:bg-slate-800 transition-all active:scale-[0.98] disabled:bg-slate-200 disabled:shadow-none disabled:text-slate-400 text-lg flex items-center justify-center gap-3"
          >
            Register & Send Notification
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}
