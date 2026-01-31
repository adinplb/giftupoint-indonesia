import { useState, useEffect } from "react";
import { FileText } from "lucide-react";

// Format phone number to 62XXXXXXXXXX format
const formatPhoneNumber = (input) => {
  // Remove all non-digits
  let digits = input.replace(/\D/g, "");

  // If starts with 0, replace with 62
  if (digits.startsWith("0")) {
    digits = "62" + digits.slice(1);
  }
  // If doesn't start with 62, add it
  else if (!digits.startsWith("62")) {
    digits = "62" + digits;
  }

  return digits;
};

export default function MainHub({ onAddCustomer, pointRules }) {
  const [name, setName] = useState("");
  const [whatsapp, setWhatsapp] = useState(""); // Store WITHOUT 62 prefix
  const [transactionAmount, setTransactionAmount] = useState("");
  const [calculatedPoints, setCalculatedPoints] = useState(0);

  useEffect(() => {
    const amount = Number(transactionAmount) || 0;
    // Simple: 1 point per 10K Rupiah (e.g., 24K = 2pts, 45K = 4pts)
    const totalPoints = Math.floor(amount / 10000);
    setCalculatedPoints(totalPoints);
  }, [transactionAmount]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !whatsapp.trim()) return;

    // Format phone number to 62XXXXXXXXXX
    const formattedPhone = formatPhoneNumber(whatsapp);

    onAddCustomer({
      name,
      whatsapp: formattedPhone,
      points: calculatedPoints,
      transactionAmount: Number(transactionAmount) || 0,
    });
    setName("");
    setWhatsapp("");
    setTransactionAmount("");
  };

  return (
    <div className="max-w-xl mx-auto w-full pb-10">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-xl sm:rounded-[2rem] border-4 border-slate-900 shadow-[8px_8px_0_#5EEAD4] sm:shadow-[12px_12px_0_#5EEAD4] bg-gradient-to-r from-brand-teal via-teal-400 to-emerald-400 p-3 sm:p-5 mb-3 sm:mb-6">
        <div className="absolute -right-6 -top-6 h-40 w-40 rounded-full bg-white/20 blur-xl"></div>
        <div className="absolute -bottom-6 -left-6 h-32 w-32 rounded-full bg-emerald-600/20 blur-xl"></div>
        <div className="relative">
          <h1 className="text-xl sm:text-3xl font-black tracking-tight text-slate-900 uppercase">
            Daftarkan Member Baru
          </h1>
          <p className="mt-1 sm:mt-2 text-slate-800 font-bold text-sm sm:text-base">
            Scan atau input data pelanggan untuk mendaftarkan member
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-[2rem] border-4 border-slate-900 shadow-[8px_8px_0_#1e1e1e] sm:shadow-[12px_12px_0_#1e1e1e] space-y-3 sm:space-y-4"
      >
        {/* Customer Name */}
        <div>
          <label className="font-black text-xs text-slate-400 uppercase tracking-widest">
            Nama Pelanggan *
          </label>
          <input
            type="text"
            placeholder="Masukkan nama lengkap"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full px-3 py-2 border-2 border-slate-200 rounded-xl focus:border-slate-900 outline-none transition-all font-medium"
          />
        </div>

        {/* WhatsApp Number */}
        <div>
          <label className="font-black text-xs text-slate-400 uppercase tracking-widest">
            Nomor WhatsApp *
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 flex items-center pl-2 pointer-events-none">
              <span className="text-slate-900 font-black">+62</span>
            </div>
            <input
              type="tel"
              placeholder="812xxxxxxxx"
              value={whatsapp}
              onChange={(e) => {
                const val = e.target.value.replace(/\D/g, "").slice(0, 12);
                setWhatsapp(val);
              }}
              required
              minLength={9}
              maxLength={12}
              className={`w-full pl-14 px-3 py-2 border-2 rounded-xl focus:border-slate-900 outline-none transition-all font-medium ${
                whatsapp && whatsapp.length < 9
                  ? "border-red-300"
                  : "border-slate-200"
              }`}
            />
          </div>
          <p
            className={`text-xs mt-1.5 font-bold ${whatsapp && whatsapp.length < 9 ? "text-red-500" : "text-slate-500"}`}
          >
            {whatsapp && whatsapp.length < 9
              ? `Nomor terlalu pendek (minimal 9 digit, sekarang ${whatsapp.length} digit)`
              : "Contoh: 812xxxxxxxx (tanpa 0 di depan, minimal 9 digit)"}
          </p>
        </div>

        {/* Transaction Amount */}
        <div>
          <label className="font-black text-xs text-slate-400 uppercase tracking-widest mb-2 block">
            Total Belanja (Rp) *
          </label>
          <input
            type="text"
            value={
              transactionAmount
                ? new Intl.NumberFormat("id-ID").format(
                    Number(transactionAmount),
                  )
                : ""
            }
            onChange={(e) => {
              const rawValue = e.target.value.replace(/\D/g, "");
              setTransactionAmount(rawValue);
            }}
            placeholder="0"
            className="w-full px-3 py-2 border-2 border-slate-200 rounded-xl focus:border-slate-900 outline-none transition-all font-medium"
          />
        </div>

        {/* Points Earned Display */}
        <div>
          <label className="font-black text-xs text-slate-400 uppercase tracking-widest">
            Poin Yang Didapat
          </label>

          <div className="relative w-full h-[70px]">
            <div className="absolute inset-0 bg-slate-900 rounded-2xl translate-x-1 translate-y-1 sm:translate-x-[6px] sm:translate-y-[6px]"></div>

            <div className="absolute inset-0 bg-gradient-to-r from-brand-purple to-violet-600 border-4 border-slate-900 rounded-2xl flex items-center px-4">
              <span className="text-2xl sm:text-3xl font-black text-white">
                {calculatedPoints}
              </span>
              <span className="text-purple-200 font-black ml-2 uppercase tracking-wide text-xs sm:text-sm pt-1">
                poin
              </span>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={
              !name ||
              !whatsapp ||
              whatsapp.length < 9 ||
              calculatedPoints === 0
            }
            className="w-full bg-slate-900 text-white font-black py-3 sm:py-4 rounded-xl text-base sm:text-lg flex items-center justify-center gap-2 sm:gap-3 border-4 border-slate-900 shadow-[6px_6px_0_#5EEAD4] hover:shadow-[4px_4px_0_#5EEAD4] hover:translate-x-[2px] hover:translate-y-[2px] transition-all uppercase tracking-wider disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed disabled:shadow-none disabled:border-slate-200"
          >
            <FileText className="w-5 h-5" />
            DAFTARKAN MEMBER
          </button>
        </div>
      </form>
    </div>
  );
}
