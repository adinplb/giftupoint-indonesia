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
    
    onAddCustomer({ name, whatsapp: formattedPhone, points: calculatedPoints });
    setName('');
    setWhatsapp('');
    setTransactionAmount('');
  };

  return (
    <div className="max-w-2xl mx-auto">
      <header className="mb-8">
        <h1 className="text-2xl font-black text-slate-900">Daftarkan Member Baru</h1>
        <p className="text-slate-500">Scan atau input data pelanggan untuk mendaftarkan member.</p>
      </header>

      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-2xl shadow-md space-y-6">
        {/* Customer Name */}
        <div>
          <label className="font-bold text-sm text-slate-700">NAMA PELANGGAN *</label>
          <input
            type="text"
            placeholder="Masukkan nama lengkap"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full mt-1 p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all"
          />
        </div>

        {/* WhatsApp Number */}
        <div>
          <label className="font-bold text-sm text-slate-700">NOMOR WHATSAPP *</label>
          <div className="relative mt-1">
            <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
              <span className="text-slate-500 font-bold">+62</span>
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
              className="w-full pl-14 p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all"
            />
          </div>
          <p className="text-xs text-slate-400 mt-1">Contoh: 812xxxxxxxx (tanpa 0 di depan)</p>
        </div>

        {/* Transaction Amount */}
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="font-bold text-sm text-slate-700">TOTAL BELANJA (Rp) *</label>
            <button
              type="button"
              onClick={handleScanNominal}
              disabled={isScanningNominal}
              className="flex items-center gap-2 text-xs font-bold text-brand-purple bg-purple-50 px-3 py-1.5 rounded-full hover:bg-purple-100 transition-colors disabled:opacity-50"
            >
              {isScanningNominal ? (
                <div className="h-3 w-3 border-2 border-brand-purple border-t-transparent rounded-full animate-spin"></div>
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
            className="w-full mt-1 p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all"
          />
        </div>

        {/* Points Earned Display */}
        <div>
          <label className="font-bold text-sm text-slate-700">POIN YANG DIDAPAT</label>
          <div className="mt-1 p-3 border border-slate-200 bg-slate-50 rounded-lg text-slate-500 font-bold">
            {calculatedPoints} poin
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={!name || !whatsapp || calculatedPoints === 0}
          className="w-full bg-brand-teal text-slate-900 font-bold py-4 rounded-lg text-lg flex items-center justify-center gap-2 hover:bg-teal-400 transition-colors disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed"
        >
          <FileText className="w-5 h-5" />
          DAFTARKAN MEMBER
        </button>
      </form>
    </div>
  );
}
