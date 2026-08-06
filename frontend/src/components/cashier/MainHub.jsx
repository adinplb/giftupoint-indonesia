import { useState, useEffect, useRef } from 'react';
import { FileText } from 'lucide-react';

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

// Auto-scroll input into view when keyboard opens (for tablets)
const scrollInputIntoView = (e) => {
  // Small delay to wait for keyboard to appear
  setTimeout(() => {
    e.target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 300);
};

export default function MainHub({ onAddCustomer, pointRules }) {
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState(''); // Store WITHOUT 62 prefix
  const [transactionAmount, setTransactionAmount] = useState('');
  const [calculatedPoints, setCalculatedPoints] = useState(0);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const formRef = useRef(null);

  useEffect(() => {
    const amount = Number(transactionAmount) || 0;
    // Simple: 1 point per 10K Rupiah (e.g., 24K = 2pts, 45K = 4pts)
    const totalPoints = Math.floor(amount / 10000);
    setCalculatedPoints(totalPoints);
  }, [transactionAmount]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !whatsapp.trim()) return;
    setShowConfirmation(true);
  };

  const handleConfirm = () => {
    // Format phone number to 62XXXXXXXXXX
    const formattedPhone = formatPhoneNumber(whatsapp);

    onAddCustomer({
      name,
      whatsapp: formattedPhone,
      points: calculatedPoints,
      transactionAmount: Number(transactionAmount) || 0
    });
    setName('');
    setWhatsapp('');
    setTransactionAmount('');
    setShowConfirmation(false);
  };

  return (
    <>
    <div className="max-w-2xl mx-auto">
      {/* Hero Header - Smaller on tablets to save space */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-[2rem] border-4 border-slate-900 shadow-[6px_6px_0_#5EEAD4] sm:shadow-[12px_12px_0_#5EEAD4] bg-gradient-to-r from-brand-teal via-teal-400 to-emerald-400 p-3 sm:p-4 md:p-8 mb-3 sm:mb-4 md:mb-8">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/20 blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-emerald-600/20 blur-2xl"></div>
        <div className="relative">
          <h1 className="text-lg sm:text-xl md:text-3xl font-black tracking-tight text-slate-900 uppercase">Daftarkan Member Baru</h1>
          <p className="mt-0.5 sm:mt-1 md:mt-2 text-xs sm:text-sm md:text-base text-slate-800 font-bold">Scan atau input data pelanggan untuk mendaftarkan member</p>
        </div>
      </div>

      {/* Form - More compact on tablets for better keyboard experience */}
      <form 
        ref={formRef}
        onSubmit={handleSubmit} 
        className="bg-white p-3 sm:p-4 md:p-8 rounded-2xl sm:rounded-[2rem] border-4 border-slate-900 shadow-[6px_6px_0_#1e1e1e] sm:shadow-[12px_12px_0_#1e1e1e] space-y-3 sm:space-y-4 md:space-y-6"
      >
        {/* Customer Name */}
        <div>
          <label className="font-black text-[10px] sm:text-xs text-slate-400 uppercase tracking-widest">Nama Pelanggan *</label>
          <input
            type="text"
            placeholder="Masukkan nama lengkap"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onFocus={scrollInputIntoView}
            required
            className="w-full mt-1.5 sm:mt-2 px-3 sm:px-4 py-2.5 sm:py-3 border-4 border-slate-200 rounded-xl sm:rounded-2xl focus:border-slate-900 outline-none transition-all font-medium text-sm sm:text-base"
          />
        </div>

        {/* WhatsApp Number */}
        <div>
          <label className="font-black text-[10px] sm:text-xs text-slate-400 uppercase tracking-widest">Nomor WhatsApp *</label>
          <div className="relative mt-1.5 sm:mt-2">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 sm:pl-4 pointer-events-none">
              <span className="text-slate-900 font-black text-sm sm:text-base">+62</span>
            </div>
            <input
              type="tel"
              placeholder="812xxxxxxxx"
              value={whatsapp}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, '').slice(0, 12);
                setWhatsapp(val);
              }}
              onFocus={scrollInputIntoView}
              required
              minLength={9}
              maxLength={12}
              className={`w-full pl-12 sm:pl-14 px-3 sm:px-4 py-2.5 sm:py-3 border-4 rounded-xl sm:rounded-2xl focus:border-slate-900 outline-none transition-all font-medium text-sm sm:text-base ${
                whatsapp && whatsapp.length < 9 ? 'border-red-300' : 'border-slate-200'
              }`}
            />
          </div>
          <p className={`text-[10px] sm:text-xs mt-1 sm:mt-1.5 font-bold ${whatsapp && whatsapp.length < 9 ? 'text-red-500' : 'text-slate-500'}`}>
            {whatsapp && whatsapp.length < 9 
              ? `Nomor terlalu pendek (min 9, sekarang ${whatsapp.length})` 
              : 'Contoh: 812xxxxxxxx (tanpa 0, min 9 digit)'}
          </p>
        </div>

        {/* Transaction Amount */}
        <div>
          <label className="font-black text-[10px] sm:text-xs text-slate-400 uppercase tracking-widest mb-1.5 sm:mb-2 block">Total Belanja (Rp) *</label>
          <input
            type="text"
            inputMode="numeric"
            value={transactionAmount ? new Intl.NumberFormat('id-ID').format(Number(transactionAmount)) : ''}
            onChange={(e) => {
              const rawValue = e.target.value.replace(/\D/g, '');
              setTransactionAmount(rawValue);
            }}
            onFocus={scrollInputIntoView}
            placeholder="0"
            className="w-full px-3 sm:px-4 py-2.5 sm:py-3 border-4 border-slate-200 rounded-xl sm:rounded-2xl focus:border-slate-900 outline-none transition-all font-medium text-sm sm:text-base"
          />
        </div>

        {/* Points Earned Display - Compact on tablets */}
        <div>
          <label className="font-black text-[10px] sm:text-xs text-slate-400 uppercase tracking-widest">Poin Yang Didapat</label>
          <div className="mt-1.5 sm:mt-2 p-3 sm:p-4 md:p-5 bg-gradient-to-r from-brand-purple to-violet-600 border-4 border-slate-900 rounded-xl sm:rounded-2xl shadow-[4px_4px_0_#1e1e1e]">
            <span className="text-xl sm:text-2xl md:text-3xl font-black text-white">{calculatedPoints}</span>
            <span className="text-purple-100 font-black ml-2 uppercase tracking-wide text-xs sm:text-sm md:text-base">poin</span>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={!name || !whatsapp || whatsapp.length < 9 || calculatedPoints === 0}
          className="w-full bg-slate-900 text-white font-black py-3 sm:py-4 md:py-5 rounded-xl sm:rounded-2xl text-sm sm:text-base md:text-lg flex items-center justify-center gap-2 sm:gap-3 border-4 border-slate-900 shadow-[4px_4px_0_#5EEAD4] sm:shadow-[6px_6px_0_#5EEAD4] hover:shadow-[2px_2px_0_#5EEAD4] sm:hover:shadow-[4px_4px_0_#5EEAD4] hover:translate-x-[2px] hover:translate-y-[2px] transition-all uppercase tracking-wider disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed disabled:shadow-none disabled:border-slate-200"
        >
          <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
          DAFTARKAN MEMBER
        </button>
      </form>
    </div>

    {showConfirmation && (
      <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm flex items-end sm:items-center justify-center z-50 p-0 sm:p-4">
        <div className="bg-white rounded-t-[2.5rem] sm:rounded-[2.5rem] shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto animate-in zoom-in duration-300">
          <div className="p-8 border-b border-slate-100 bg-amber-50 flex justify-between items-center">
            <h2 className="text-xl font-black text-slate-800 tracking-tight">Konfirmasi Data Member</h2>
            <button onClick={() => setShowConfirmation(false)} className="text-slate-400 hover:text-slate-600 text-2xl leading-none">
              &times;
            </button>
          </div>
          <div className="p-8 space-y-6">
            <p className="text-center text-slate-600 font-medium">
              Pastikan data pelanggan sudah benar:
            </p>

            <div className="bg-slate-50 rounded-2xl p-6 space-y-4">
              <div className="flex justify-between items-center gap-4">
                <span className="text-sm text-slate-500">Nama</span>
                <span className="font-bold text-slate-800 text-right">{name}</span>
              </div>
              <div className="border-t border-slate-200"></div>
              <div className="flex justify-between items-center gap-4">
                <span className="text-sm text-slate-500">Nomor WhatsApp</span>
                <span className="font-bold text-slate-800">+62{whatsapp}</span>
              </div>
              <div className="border-t border-slate-200"></div>
              <div className="flex justify-between items-center gap-4">
                <span className="text-sm text-slate-500">Total Transaksi</span>
                <span className="font-bold text-slate-800 text-lg">Rp {new Intl.NumberFormat('id-ID').format(Number(transactionAmount) || 0)}</span>
              </div>
              <div className="border-t border-slate-200"></div>
              <div className="flex justify-between items-center gap-4">
                <span className="text-sm text-slate-500">Poin Yang Didapat</span>
                <span className="font-bold text-emerald-600 text-lg">+{calculatedPoints} poin</span>
              </div>
            </div>
          </div>
          <div className="p-8 pt-0 grid grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setShowConfirmation(false)}
              className="py-4 bg-slate-100 text-slate-500 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all"
            >
              Kembali
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="py-4 bg-emerald-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-emerald-700 active:scale-95 transition-all shadow-xl"
            >
              Ya, Daftarkan
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
