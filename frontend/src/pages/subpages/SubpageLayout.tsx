import React from 'react';
import Navbar from '../../components/Navbar';

export default function SubpageLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-brand-bg text-slate-900 font-sans antialiased">
      <Navbar />
      {children}
    </div>
  );
}
