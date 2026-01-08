import { HelpCircle, Settings, User } from 'lucide-react';
import useAuthStore from '../stores/authStore';

export default function OwnerHeader({ businessName, onOpenSupport, onOpenAccount }) {
  const user = useAuthStore((state) => state.user);

  return (
    <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-md border-b border-slate-100 shadow-sm">
      <div className="px-4 md:px-6 py-4 flex items-center justify-between">
        {/* Business Name (Mobile) */}
        <div className="md:hidden">
          <h1 className="text-lg font-bold text-slate-900">{businessName}</h1>
        </div>

        {/* Spacer for desktop */}
        <div className="hidden md:block flex-1" />

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {/* Support Button */}
          <button
            onClick={onOpenSupport}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-emerald-600 transition-colors"
            title="Support Center"
          >
            <HelpCircle className="w-5 h-5" />
          </button>

          {/* Account Button */}
          <button
            onClick={onOpenAccount}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-emerald-600 transition-colors"
            title="Account & Staff"
          >
            <Settings className="w-5 h-5" />
          </button>

          {/* Divider */}
          <div className="h-6 w-px bg-slate-200 mx-1" />

          {/* Owner Profile */}
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-100">
            <div className="w-7 h-7 rounded-full bg-emerald-600 flex items-center justify-center">
              <User className="w-4 h-4 text-white" />
            </div>
            <div className="hidden sm:block">
              <p className="text-xs font-bold text-slate-900">{user?.full_name || 'Owner'}</p>
              <p className="text-[10px] text-slate-500">Owner</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
