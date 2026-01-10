export default function CashierHeader({ businessName }) {
  return (
    <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-20 border-b border-slate-100">
      <div className="container mx-auto px-6 sm:px-8">
        <div className="flex justify-between items-center py-5">
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 p-2 rounded-xl text-white shadow-lg shadow-emerald-200">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 11c0 3.517-1.009 6.789-2.731 9.563M21 12c0 3.517-1.009 6.789-2.731 9.563M16.036 12c.445 2.121.684 4.325.684 6.563M3 12c0 3.517 1.009 6.789 2.731 9.563m1.036-6.563A15.083 15.083 0 0112 21.563a15.083 15.083 0 015.233-6.563m-6.266-2.5A15.083 15.083 0 0112 2.437a15.083 15.083 0 015.233 6.563" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-black text-slate-800 leading-none">{businessName}</h1>
              <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mt-1">
                Cashier Terminal Active
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center px-4 py-2 bg-slate-50 rounded-full border border-slate-100">
              <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse mr-2"></span>
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                System Online
              </span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
