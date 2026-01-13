import { HelpCircle, User, ChevronDown, Key, LogOut } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

export default function OwnerHeader({ businessName, onOpenProfile, onOpenCashierManagement, onOpenSupport, onLogout }) {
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
    <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-sm">
      <div className="px-4 md:px-8 py-4 flex items-center justify-between">
        {/* Business Name (Mobile) */}
        <div className="md:hidden">
          <h1 className="text-lg font-bold text-slate-900">{businessName}</h1>
        </div>

        {/* Page Title - Desktop */}
        <div className="hidden md:block">
          <h1 className="text-2xl font-black text-slate-900">Dashboard</h1>
          <p className="text-sm font-bold text-slate-500">Welcome back, analyze your business growth today.</p>
        </div>

        {/* Action Buttons - Desktop Only */}
        <div className="hidden md:flex items-center gap-4">
          {/* Support Button */}
          <button
            onClick={onOpenSupport}
            className="p-2 text-slate-400 hover:text-slate-700 transition-colors"
            title="Support Center"
          >
            <HelpCircle className="w-5 h-5" />
          </button>

          {/* Account Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button 
              onClick={() => setIsProfileOpen(!isProfileOpen)} 
              className="flex items-center gap-2 px-3 py-2 rounded-full border-2 border-slate-200 bg-white hover:border-brand-purple transition-all"
            >
              <div className="w-8 h-8 rounded-full bg-brand-purple flex items-center justify-center text-white font-bold text-sm">
                OA
              </div>
              <span className="text-sm font-bold text-slate-900 hidden lg:inline">My Account</span>
              <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`} />
            </button>
            
            {isProfileOpen && (
              <div className="absolute top-full right-0 mt-3 w-56 bg-white border border-slate-100 rounded-2xl shadow-lg z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="p-4 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Logged in as Owner</p>
                  <p className="text-sm font-semibold text-slate-800 truncate">{businessName}</p>
                </div>
                <div className="p-2">
                  <button 
                    onClick={() => {
                      setIsProfileOpen(false);
                      onOpenProfile?.();
                    }} 
                    className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
                  >
                    <User className="w-5 h-5 text-slate-400" /> 
                    Edit Profile
                  </button>
                  <button 
                    onClick={() => {
                      setIsProfileOpen(false);
                      onOpenCashierManagement?.();
                    }} 
                    className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
                  >
                    <Key className="w-5 h-5 text-slate-400" /> 
                    Cashier Management
                  </button>
                  <button 
                    onClick={() => {
                      setIsProfileOpen(false);
                      onOpenSupport?.();
                    }} 
                    className="w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-lg"
                  >
                    <HelpCircle className="w-5 h-5 text-slate-400" /> 
                    Support Center
                  </button>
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
    </header>
  );
}
