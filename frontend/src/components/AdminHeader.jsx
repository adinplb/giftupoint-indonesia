import { Menu, LogOut, User, ChevronDown } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';

export default function AdminHeader({ onLogout }) {
  const [showMobileMenu, setShowMobileMenu] = useState(false);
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
    <>
      {/* Desktop Header */}
      <header className="hidden md:flex h-16 bg-white border-b border-slate-200 items-center justify-between px-6 sticky top-0 z-20">
        <div>
          <h1 className="text-lg font-bold text-slate-800">Admin Dashboard</h1>
          <p className="text-xs text-slate-500">Manage merchants and verify payments</p>
        </div>

        <div className="flex items-center gap-4">
          {/* Account Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button 
              onClick={() => setIsProfileOpen(!isProfileOpen)} 
              className="flex items-center gap-2 px-3 py-2 rounded-full border-2 border-slate-200 bg-white hover:border-indigo-500 transition-all"
            >
              <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                A
              </div>
              <span className="text-sm font-bold text-slate-900 hidden lg:inline">My Account</span>
              <ChevronDown className={`w-4 h-4 text-slate-500 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`} />
            </button>
            
            {isProfileOpen && (
              <div className="absolute top-full right-0 mt-3 w-56 bg-white border border-slate-100 rounded-2xl shadow-lg z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                <div className="p-4 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Logged in as Admin</p>
                  <p className="text-sm font-semibold text-slate-800 truncate">admin@giftupoint.com</p>
                </div>
                <div className="p-2">
                  <div className="px-3 py-2 text-sm text-slate-500">
                    <User className="w-4 h-4 inline mr-2 text-slate-400" />
                    Super Admin
                  </div>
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
      </header>

      {/* Mobile Header */}
      <header className="md:hidden flex h-16 bg-[#0F172A] items-center justify-between px-4 sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <img 
            src="/img/logo-full-dark.png" 
            alt="GiftuPoint" 
            className="h-8 w-auto"
          />
        </div>
        
        <button
          onClick={() => setShowMobileMenu(!showMobileMenu)}
          className="p-2 rounded-lg hover:bg-slate-700/50"
        >
          <Menu className="w-6 h-6 text-white" />
        </button>
      </header>

      {/* Mobile Menu Dropdown */}
      {showMobileMenu && (
        <div className="md:hidden absolute top-16 left-0 right-0 bg-[#0F172A] border-b border-white/5 z-50 p-4">
          <button
            onClick={() => {
              onLogout();
              setShowMobileMenu(false);
            }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-bold text-red-400 hover:bg-red-500/10"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      )}
    </>
  );
}
