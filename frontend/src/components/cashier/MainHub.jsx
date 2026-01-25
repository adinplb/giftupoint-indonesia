import { useState, useEffect } from 'react';
import { FileText, Camera } from 'lucide-react';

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

    // Base points: 1 point per 10K (floor first, like backend)
    const basePoints = Math.floor(amount / 10000);

    // New customers are BRONZE tier (1.0x multiplier)
    const tierMult = 1.0;

    // Get rule multiplier (highest active rule)
    let ruleMult = 1.0;
    pointRules.forEach(rule => {
      if (rule.multiplier) {
        ruleMult = Math.max(ruleMult, Number(rule.multiplier));
      }
    });

    // Apply all multipliers together, then floor once (matches backend)
    let totalPoints = Math.floor(basePoints * tierMult * ruleMult);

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
    
    onAddCustomer({ name, whatsapp: formattedPhone, points: calculatedPoints });
    setName('');
    setWhatsapp('');
    setTransactionAmount('');
  };

  return (
    <div className="max-w-2xl mx-auto">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-[2rem] border-4 border-slate-900 shadow-[12px_12px_0_#5EEAD4] bg-gradient-to-r from-brand-teal via-teal-400 to-emerald-400 p-8 mb-8">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/20 blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-emerald-600/20 blur-2xl"></div>
        <div className="relative">
          <h1 className="text-3xl font-black tracking-tight text-slate-900 uppercase">Daftarkan Member Baru</h1>
          <p className="mt-2 text-slate-800 font-bold">Scan atau input data pelanggan untuk mendaftarkan member</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-[2rem] border-4 border-slate-900 shadow-[12px_12px_0_#1e1e1e] space-y-6">
        {/* Customer Name */}
        <div>
          <label className="font-black text-xs text-slate-400 uppercase tracking-widest">Nama Pelanggan *</label>
          <input
            type="text"
            placeholder="Masukkan nama lengkap"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full mt-2 px-4 py-3 border-4 border-slate-200 rounded-2xl focus:border-slate-900 outline-none transition-all font-medium"
          />
        </div>

        {/* WhatsApp Number */}
        <div>
          <label className="font-black text-xs text-slate-400 uppercase tracking-widest">Nomor WhatsApp *</label>
          <div className="relative mt-2">
            <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
              <span className="text-slate-900 font-black">+62</span>
            </div>
            <input
              type="tel"
              placeholder="812xxxxxxxx"
              value={whatsapp}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 12);
                setWhatsapp(val);
              }}
              required
              maxLength={12}
              className="w-full pl-14 px-4 py-3 border-4 border-slate-200 rounded-2xl focus:border-slate-900 outline-none transition-all font-medium"
            />
          </div>
          <p className="text-xs text-slate-500 mt-1.5 font-bold">Contoh: 812xxxxxxxx (tanpa 0 di depan)</p>
        </div>

        {/* Transaction Amount */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="font-black text-xs text-slate-400 uppercase tracking-widest">Total Belanja (Rp) *</label>
            <button
              type="button"
              onClick={handleScanNominal}
              disabled={isScanningNominal}
              className="flex items-center gap-2 text-xs font-black text-slate-900 bg-brand-teal px-4 py-2 rounded-xl border-2 border-slate-900 shadow-[4px_4px_0_#1e1e1e] hover:shadow-[2px_2px_0_#1e1e1e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all disabled:opacity-50"
            >
              {isScanningNominal ? (
                <div className="h-3 w-3 border-2 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <Camera className="w-3 h-3" />
              )}
              Scan Receipt
            </button>
          </div>
          <input
            type="text"
            value={transactionAmount ? new Intl.NumberFormat('id-ID').format(Number(transactionAmount)) : ''}
            onChange={(e) => {
              const rawValue = e.target.value.replace(/\D/g, '');
              setTransactionAmount(rawValue);
            }}
            placeholder="0"
            className="w-full px-4 py-3 border-4 border-slate-200 rounded-2xl focus:border-slate-900 outline-none transition-all font-medium"
          />
        </div>

        {/* Points Earned Display */}
        <div>
          <label className="font-black text-xs text-slate-400 uppercase tracking-widest">Poin Yang Didapat</label>
          <div className="mt-2 p-5 bg-gradient-to-r from-brand-purple to-violet-600 border-4 border-slate-900 rounded-2xl shadow-[4px_4px_0_#1e1e1e]">
            <span className="text-3xl font-black text-white">{calculatedPoints}</span>
            <span className="text-purple-100 font-black ml-2 uppercase tracking-wide">poin</span>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={!name || !whatsapp || calculatedPoints === 0}
          className="w-full bg-slate-900 text-white font-black py-5 rounded-2xl text-lg flex items-center justify-center gap-3 border-4 border-slate-900 shadow-[6px_6px_0_#5EEAD4] hover:shadow-[4px_4px_0_#5EEAD4] hover:translate-x-[2px] hover:translate-y-[2px] transition-all uppercase tracking-wider disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed disabled:shadow-none disabled:border-slate-200"
        >
          <FileText className="w-5 h-5" />
          DAFTARKAN MEMBER
        </button>
      </form>
    </div>
  );
}
