const NavButton = ({ label, icon, isActive, onClick }) => {
  const baseClass = "flex flex-col items-center justify-center w-full pt-2 pb-1 transition-colors duration-200";
  const activeClass = "text-teal-600 font-semibold";
  const inactiveClass = "text-slate-500";

  return (
    <button onClick={onClick} className={`${baseClass} ${isActive ? activeClass : inactiveClass}`}>
      {icon}
      <span className="text-xs mt-1">{label}</span>
    </button>
  );
};

export default function CashierBottomNav({ currentView, setView, onLogout }) {
  const navItems = [
    {
      id: 'new',
      label: 'Baru',
      icon: (
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
        </svg>
      )
    },
    {
      id: 'registered',
      label: 'Terdaftar',
      icon: (
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283-.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      )
    },
    {
      id: 'rules',
      label: 'Aturan',
      icon: (
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
        </svg>
      )
    },
    {
      id: 'logout',
      label: 'Keluar',
      icon: (
        <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
      ),
      isLogout: true,
      isDestructive: true
    }
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 h-16 bg-white border-t border-slate-200 shadow-lg md:hidden z-30">
      <div className="flex justify-around items-center h-full">
        {navItems.map(item => (
          <NavButton
            key={item.id}
            label={item.label}
            icon={item.icon}
            isActive={!item.isLogout && currentView === item.id}
            onClick={() => item.isLogout ? onLogout() : setView(item.id)}
          />
        ))}
      </div>
    </div>
  );
}
