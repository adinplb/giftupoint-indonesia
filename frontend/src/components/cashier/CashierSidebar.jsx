const NavItem = ({ icon, label, isActive, onClick }) => {
  const baseStyle = "w-full flex items-center px-6 py-4 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-2xl transition-all duration-200 group";
  const activeStyle = "bg-slate-900 text-white font-black shadow-xl shadow-slate-200 hover:bg-slate-800";

  return (
    <button
      onClick={onClick}
      className={`${baseStyle} ${isActive ? activeStyle : ''}`}
    >
      {icon}
      <span className="text-sm uppercase tracking-widest font-black ml-4">{label}</span>
    </button>
  );
};

export default function CashierSidebar({ currentView, setView, onLogout }) {
  const navItems = [
    {
      id: 'new',
      label: 'New Member',
      icon: (
        <svg className={`h-6 w-6 transition-colors ${currentView === 'new' ? 'text-emerald-400' : 'text-slate-300 group-hover:text-slate-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
        </svg>
      )
    },
    {
      id: 'registered',
      label: 'Member List',
      icon: (
        <svg className={`h-6 w-6 transition-colors ${currentView === 'registered' ? 'text-emerald-400' : 'text-slate-300 group-hover:text-slate-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283-.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      )
    },
    {
      id: 'rules',
      label: 'Point Rules',
      icon: (
        <svg className={`h-6 w-6 transition-colors ${currentView === 'rules' ? 'text-emerald-400' : 'text-slate-300 group-hover:text-slate-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
        </svg>
      )
    },
    {
      id: 'support',
      label: 'Support',
      icon: (
        <svg className={`h-6 w-6 transition-colors ${currentView === 'support' ? 'text-emerald-400' : 'text-slate-300 group-hover:text-slate-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      )
    },
    {
      id: 'account',
      label: 'Account',
      icon: (
        <svg className={`h-6 w-6 transition-colors ${currentView === 'account' ? 'text-emerald-400' : 'text-slate-300 group-hover:text-slate-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      )
    }
  ];

  return (
    <div className="hidden md:flex flex-col w-72 bg-white border-r border-slate-100 p-6 space-y-8">
      <div className="flex items-center justify-center py-4">
        <div className="flex items-center gap-2">
          <div className="h-8 w-8 bg-emerald-600 rounded-lg"></div>
          <h1 className="text-xl font-black text-slate-800 tracking-tighter">GiftuPoint</h1>
        </div>
      </div>

      <div className="flex flex-col flex-1 space-y-2">
        <nav className="flex-1 space-y-1">
          {navItems.map(item => (
            <NavItem
              key={item.id}
              icon={item.icon}
              label={item.label}
              isActive={currentView === item.id}
              onClick={() => setView(item.id)}
            />
          ))}
        </nav>

        <div className="pt-6 border-t border-slate-100">
          <button
            onClick={onLogout}
            className="w-full flex items-center px-6 py-4 text-red-400 hover:bg-red-50 rounded-2xl transition-all font-black text-xs uppercase tracking-widest"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 mr-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
