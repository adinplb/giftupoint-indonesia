import { HelpCircle, User } from 'lucide-react';

export default function OwnerHeader({ businessName, onOpenSupport, onOpenAccount }) {
  return (
    <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-sm">
      <div className="px-4 md:px-6 py-4 flex items-center justify-between">
        {/* Business Name (Mobile) */}
        <div className="md:hidden">
          <h1 className="text-lg font-bold text-slate-900">{businessName}</h1>
        </div>

        {/* Spacer for desktop */}
        <div className="hidden md:block flex-1" />

        {/* Action Buttons - Desktop Only (Mobile uses Bottom Nav) */}
        <div className="hidden md:flex items-center gap-2">
          {/* Support Button */}
          <button
            onClick={onOpenSupport}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-teal-600 transition-colors"
            title="Support Center"
          >
            <HelpCircle className="w-5 h-5" />
          </button>

          {/* Account Button */}
          <button
            onClick={onOpenAccount}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-100 hover:bg-emerald-100 transition-colors"
            title="My Account"
          >
            <div className="w-7 h-7 rounded-full bg-emerald-600 flex items-center justify-center">
              <User className="w-4 h-4 text-white" />
            </div>
            <span className="text-xs font-bold text-slate-900">My Account</span>
          </button>
        </div>
      </div>
    </header>
  );
}
