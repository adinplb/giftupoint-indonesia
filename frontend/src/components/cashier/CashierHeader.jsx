import { HelpCircle, ChevronDown, LogOut, Store, Tag } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

// Store category labels
const CATEGORY_LABELS = {
  coffee_bakery: 'Coffee & Bakery Shops',
  general_retail: 'General Retail',
  salon_barbershop: 'Salon & Barbershop',
  laundry_garment: 'Laundry & Garment Care',
  bookstore: 'Bookstore',
  beauty_personal: 'Beauty & Personal Care',
  meat_grocery: 'Meat & Grocery Shops',
  restaurant: 'Restaurant',
  other: 'Other',
};

export default function CashierHeader({ businessName, storeCategory, cashierName, onOpenSupport, onLogout }) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-20 border-b border-slate-100">
      <div className="container mx-auto px-6 sm:px-8">
        <div className="flex justify-between items-center py-4">
          <div className="flex items-center gap-3">
            {/* Store icon */}
            <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-teal-100 to-teal-200 flex items-center justify-center">
              <Store className="h-5 w-5 text-teal-600" />
            </div>
            <div>
              <h1 className="text-lg font-black text-slate-800 leading-none">{businessName}</h1>
              <div className="flex items-center gap-2 mt-1">
                {storeCategory && CATEGORY_LABELS[storeCategory] && (
                  <span className="text-[10px] font-semibold text-teal-600 bg-teal-50 px-2 py-0.5 rounded-full">
                    {CATEGORY_LABELS[storeCategory]}
                  </span>
                )}
                <span className="text-[10px] font-black text-brand-purple uppercase tracking-widest">
                  Cashier Active
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center px-4 py-2 bg-slate-50 rounded-full border border-slate-100">
              <span className="w-2 h-2 bg-brand-teal rounded-full animate-pulse mr-2"></span>
              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                System Online
              </span>
            </div>

            {/* Support Button */}
            <button
              onClick={onOpenSupport}
              className="hidden md:flex p-2 text-slate-400 hover:text-slate-700 transition-colors"
              title="Support Center"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
            
            {/* Account Dropdown - Desktop Only */}
            <div className="hidden md:block relative ml-2" ref={dropdownRef}>
              <button 
                onClick={() => setIsProfileOpen(!isProfileOpen)} 
                className="flex items-center gap-2 px-3 py-2 rounded-full border-2 border-slate-200 bg-white hover:border-brand-purple transition-all"
              >
                <div className="w-8 h-8 rounded-full bg-brand-purple flex items-center justify-center text-white font-bold text-sm">
                  {cashierName?.charAt(0) || 'C'}
                </div>
                <span className="text-sm font-bold text-slate-900 hidden lg:inline">My Account</span>
                <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`} />
              </button>
              
              {isProfileOpen && (
                <div className="absolute top-full right-0 mt-3 w-56 bg-white border border-slate-100 rounded-2xl shadow-lg z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="p-4 border-b border-slate-100">
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Logged in as Cashier</p>
                    <p className="text-sm font-semibold text-slate-800 truncate">{cashierName || 'Cashier'}</p>
                  </div>
                  <div className="border-t border-slate-100 p-2">
                    <button 
                      onClick={() => {
                        setIsProfileOpen(false);
                        onLogout?.();
                      }} 
                      className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <LogOut className="w-5 h-5 text-red-400" /> 
                      Log Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
