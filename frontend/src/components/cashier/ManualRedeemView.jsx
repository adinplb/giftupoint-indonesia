import { useState, useMemo, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Plus, Check, MoreVertical, Edit3, Trash2, Search, Users, Crown, Award, Medal, Filter, Gem, Trophy } from 'lucide-react';
import MetricTooltip from '../MetricTooltip';

const ITEMS_PER_PAGE = 10;

const TIER_TOOLTIPS = {
  bronze: 'Pelanggan dengan kurang dari 120 poin. Biasanya pelanggan baru atau yang baru beberapa kali bertransaksi. Poin dihitung otomatis dari setiap transaksi dan tier akan naik sendiri saat poin bertambah.',
  silver: 'Pelanggan dengan 120 hingga 719 poin. Level tengah — pelanggan reguler yang sudah beberapa kali bertransaksi.',
  gold: 'Pelanggan dengan 720 hingga 999 poin. Sudah cukup sering bertransaksi, hampir naik ke level Platinum.',
  platinum: 'Pelanggan dengan 1000 poin atau lebih. Ini pelanggan paling loyal Anda — cocok diberi perlakuan atau reward paling istimewa.',
};

const getTierBadge = (tier) => {
  switch (tier?.toUpperCase()) {
    case 'PLATINUM':
      return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-violet-100 text-violet-800 border border-violet-200"><Gem className="w-3 h-3" /> Platinum</span>;
    case 'GOLD':
      return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200"><Trophy className="w-3 h-3" /> Gold</span>;
    case 'SILVER':
      return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200"><Medal className="w-3 h-3" /> Silver</span>;
    default:
      return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-100 text-orange-800 border border-orange-200"><Award className="w-3 h-3" /> Bronze</span>;
  }
};

// Dropdown Menu Component — single hamburger icon exposing all per-member actions,
// replacing the previous mix of 2 standalone icon buttons (Plus/Check, which cashiers
// found confusing) plus a separate dropdown for the remaining actions.
function ActionDropdown({ customer, onInputPoints, onRedeem, onEdit, onDeactivate, openUpward = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-3 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-all"
        title="Actions"
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      {isOpen && (
        <div className={`absolute right-0 w-48 bg-white rounded-xl shadow-xl border-2 border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-200 ${openUpward ? 'bottom-full mb-2' : 'mt-2'}`}>
          <button
            onClick={() => { onInputPoints(customer); setIsOpen(false); }}
            className="w-full px-4 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
          >
            <Plus className="w-4 h-4 text-slate-500" />
            Input Transaksi
          </button>
          <button
            onClick={() => { onRedeem(customer); setIsOpen(false); }}
            className="w-full px-4 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
          >
            <Check className="w-4 h-4 text-brand-purple" />
            Redeem Reward
          </button>
          <button
            onClick={() => { onEdit(customer); setIsOpen(false); }}
            className="w-full px-4 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
          >
            <Edit3 className="w-4 h-4 text-slate-500" />
            Edit Customer
          </button>
          <div className="border-t border-slate-100 my-1"></div>
          <button
            onClick={() => { onDeactivate(customer); setIsOpen(false); }}
            className="w-full px-4 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50 flex items-center gap-3 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Deactivate
          </button>
        </div>
      )}
    </div>
  );
}

export default function ManualRedeemView({
  customers,
  onOpenInputModal,
  onOpenRedeemModal,
  onOpenDeactivateModal,
  onOpenEditModal,
  tieringUnlocked = true
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [tierFilter, setTierFilter] = useState('all'); // 'all' | 'bronze' | 'gold' | 'platinum'
  const [tableCanScrollRight, setTableCanScrollRight] = useState(false);
  const tableScrollRef = useRef(null);

  const filteredCustomers = useMemo(() => {
    return customers.filter(customer => {
      // Search filter
      const matchesSearch = customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customer.whatsapp.includes(searchTerm);
      
      // Tier filter
      if (tierFilter === 'all') return matchesSearch;
      const customerTier = customer.tier?.toUpperCase() || 'BRONZE';
      return matchesSearch && customerTier === tierFilter.toUpperCase();
    });
  }, [customers, searchTerm, tierFilter]);

  // Reset to page 1 when search term or filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, tierFilter]);

  const totalPages = Math.ceil(filteredCustomers.length / ITEMS_PER_PAGE);
  const paginatedCustomers = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredCustomers.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredCustomers, currentPage]);

  // Table only scrolls horizontally on narrower desktop widths (e.g. tablet, md breakpoint);
  // surface a fading edge hint so the Actions column being off-screen doesn't look broken.
  useEffect(() => {
    const el = tableScrollRef.current;
    if (!el) return;
    const updateScrollHint = () => {
      setTableCanScrollRight(el.scrollWidth - el.clientWidth - el.scrollLeft > 4);
    };
    updateScrollHint();
    el.addEventListener('scroll', updateScrollHint);
    window.addEventListener('resize', updateScrollHint);
    return () => {
      el.removeEventListener('scroll', updateScrollHint);
      window.removeEventListener('resize', updateScrollHint);
    };
  }, [paginatedCustomers]);

  // Calculate tier statistics
  const tierStats = useMemo(() => {
    const stats = {
      total: customers.length,
      bronze: 0,
      silver: 0,
      gold: 0,
      platinum: 0,
    };
    customers.forEach(c => {
      const tier = c.tier?.toUpperCase();
      if (tier === 'PLATINUM') stats.platinum++;
      else if (tier === 'GOLD') stats.gold++;
      else if (tier === 'SILVER') stats.silver++;
      else stats.bronze++;
    });
    return stats;
  }, [customers]);

  return (
    <div className="max-w-7xl mx-auto animate-in fade-in duration-500">
      {/* Header */}
      <div className="mb-4 sm:mb-8">
        <h2 className="text-xl sm:text-3xl font-black text-slate-900 uppercase tracking-tight">Member List</h2>
        <p className="text-slate-500 text-xs sm:text-sm mt-1 font-bold">Kelola dan lihat semua member terdaftar</p>
      </div>

      {/* Summary Boxes */}
      <div className={`grid grid-cols-3 gap-2 sm:gap-4 mb-4 sm:mb-8 ${tieringUnlocked ? 'sm:grid-cols-5' : 'sm:grid-cols-2'}`}>
        {/* Total Customers */}
        <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-5 text-slate-900 border-2 sm:border-4 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[8px_8px_0_#1e1e1e]">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-[8px] sm:text-[10px] font-black uppercase tracking-widest">Total</p>
              <p className="text-xl sm:text-3xl font-black mt-0.5 sm:mt-1">{tierStats.total}</p>
            </div>
            <div className="bg-slate-100 p-2 sm:p-3 rounded-lg sm:rounded-xl hidden sm:block">
              <Users className="w-4 h-4 sm:w-6 sm:h-6 text-slate-500" />
            </div>
          </div>
        </div>

        {tieringUnlocked ? (
          <>
            {/* Bronze */}
            <div className="bg-gradient-to-br from-orange-400 to-orange-500 rounded-xl sm:rounded-2xl p-3 sm:p-5 text-white border-2 sm:border-4 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[8px_8px_0_#1e1e1e]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-orange-100 text-[8px] sm:text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1">
                    Bronze
                    <MetricTooltip text={TIER_TOOLTIPS.bronze} variant="modal" className="text-orange-200 hover:text-white" />
                  </p>
                  <p className="text-xl sm:text-3xl font-black mt-0.5 sm:mt-1">{tierStats.bronze}</p>
                </div>
                <div className="bg-white/20 p-2 sm:p-3 rounded-lg sm:rounded-xl hidden sm:block">
                  <Medal className="w-4 h-4 sm:w-6 sm:h-6" />
                </div>
              </div>
            </div>

            {/* Silver - Hidden on very small screens */}
            <div className="hidden sm:block bg-gradient-to-br from-slate-400 to-slate-500 rounded-xl sm:rounded-2xl p-3 sm:p-5 text-white border-2 sm:border-4 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[8px_8px_0_#1e1e1e]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-slate-100 text-[8px] sm:text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1">
                    Silver
                    <MetricTooltip text={TIER_TOOLTIPS.silver} variant="modal" className="text-slate-200 hover:text-white" />
                  </p>
                  <p className="text-xl sm:text-3xl font-black mt-0.5 sm:mt-1">{tierStats.silver}</p>
                </div>
                <div className="bg-white/20 p-2 sm:p-3 rounded-lg sm:rounded-xl hidden sm:block">
                  <Medal className="w-4 h-4 sm:w-6 sm:h-6" />
                </div>
              </div>
            </div>

            {/* Gold */}
            <div className="bg-gradient-to-br from-amber-400 to-amber-500 rounded-xl sm:rounded-2xl p-3 sm:p-5 text-white border-2 sm:border-4 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[8px_8px_0_#1e1e1e]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-amber-100 text-[8px] sm:text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1">
                    Gold
                    <MetricTooltip text={TIER_TOOLTIPS.gold} variant="modal" className="text-amber-200 hover:text-white" />
                  </p>
                  <p className="text-xl sm:text-3xl font-black mt-0.5 sm:mt-1">{tierStats.gold}</p>
                </div>
                <div className="bg-white/20 p-2 sm:p-3 rounded-lg sm:rounded-xl hidden sm:block">
                  <Award className="w-4 h-4 sm:w-6 sm:h-6" />
                </div>
              </div>
            </div>

            {/* Platinum - Hidden on very small screens */}
            <div className="hidden sm:block bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl sm:rounded-2xl p-3 sm:p-5 text-white border-2 sm:border-4 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[8px_8px_0_#1e1e1e]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-violet-100 text-[8px] sm:text-[10px] font-black uppercase tracking-widest inline-flex items-center gap-1">
                    Platinum
                    <MetricTooltip text={TIER_TOOLTIPS.platinum} variant="modal" className="text-purple-200 hover:text-white" />
                  </p>
                  <p className="text-xl sm:text-3xl font-black mt-0.5 sm:mt-1">{tierStats.platinum}</p>
                </div>
                <div className="bg-white/20 p-2 sm:p-3 rounded-lg sm:rounded-xl hidden sm:block">
                  <Crown className="w-4 h-4 sm:w-6 sm:h-6" />
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="col-span-2 flex items-center justify-center rounded-xl sm:rounded-2xl p-3 sm:p-5 bg-slate-50 border-2 border-dashed border-slate-200 text-center">
            <p className="text-[10px] sm:text-xs font-bold text-slate-400">
              Upgrade ke Paket Penglaris untuk buka Tiering Bronze/Silver/Gold/Platinum
            </p>
          </div>
        )}
      </div>

      {/* Member List Table */}
      {/* Mobile Search & Filter - Always Show */}
      <div className="md:hidden mb-4 flex flex-col gap-3">
        <div className="relative">
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            placeholder="Search member..."
            className="w-full pl-10 pr-4 py-2.5 bg-white rounded-xl border border-slate-200 focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 outline-none transition-all text-sm font-medium text-slate-800 placeholder:text-slate-400"
          />
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <div className="flex gap-2 flex-1">
            {(tieringUnlocked ? ['all', 'bronze', 'silver', 'gold', 'platinum'] : ['all']).map((tier) => (
              <button
                key={tier}
                onClick={() => setTierFilter(tier)}
                className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold capitalize transition-all ${
                  tierFilter === tier
                    ? 'bg-brand-purple text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tier === 'all' ? 'All' : tier}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Desktop Table Container - Always Show with Search/Filter */}
      <div className="hidden md:block table-brutalist-wrapper min-h-[400px]" style={{ overflow: 'visible' }}>
        {/* Search & Filter Bar inside table - Always Show */}
        <div className="section-brutalist-header flex items-center justify-between gap-4">
          {/* Search - Left */}
          <div className="relative w-64">
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search member..."
              className="w-full pl-9 pr-4 py-2 bg-white/10 rounded-xl border-2 border-white/20 focus:bg-white/20 focus:border-brand-teal outline-none transition-all text-sm font-bold text-white placeholder:text-slate-400"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          </div>
          
          {/* Filter - Right */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Filter:</span>
            <div className="flex gap-1 bg-white/10 p-1 rounded-xl">
              {(tieringUnlocked ? ['all', 'bronze', 'silver', 'gold', 'platinum'] : ['all']).map((tier) => (
                <button
                  key={tier}
                  onClick={() => setTierFilter(tier)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black capitalize transition-all ${
                    tierFilter === tier
                      ? 'bg-brand-teal text-slate-900 shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tier === 'all' ? 'All' : tier}
                </button>
              ))}
            </div>
            <span className="ml-2 text-xs font-bold text-slate-300">
              {filteredCustomers.length} member{filteredCustomers.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {filteredCustomers.length > 0 ? (
          <>
            <div className="relative">
              <div ref={tableScrollRef} style={{ overflowX: 'auto', overflowY: 'visible' }}>
              <table className="w-full table-brutalist">
                <thead>
                  <tr>
                    <th className="text-left">
                      Member
                    </th>
                    <th className="text-left">
                      Tier
                    </th>
                    <th className="text-center">
                      Points
                    </th>
                    <th className="text-center">
                      Visits
                    </th>
                    <th className="text-left">
                      Last Visit
                    </th>
                    <th className="text-center">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {paginatedCustomers.map((customer, index) => {
                    // Open upward only for the last 2 rows when there are more than 3 items
                    const isLastRow = index === paginatedCustomers.length - 1;
                    const isSecondLastRow = paginatedCustomers.length > 2 && index === paginatedCustomers.length - 2;
                    const openUpward = paginatedCustomers.length > 3 && (isLastRow || isSecondLastRow);
                    return (
                    <tr key={customer.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex items-center gap-4">
                          <div className="h-12 w-12 bg-[#0F172A] rounded-xl flex items-center justify-center font-black text-white text-lg shadow-md">
                            {customer.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">{customer.name}</p>
                            <p className="text-sm text-slate-500">{customer.whatsapp}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        {tieringUnlocked && getTierBadge(customer.tier)}
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap text-center">
                        <span className="inline-flex items-center px-4 py-2 rounded-full text-sm font-black bg-brand-purple/10 text-brand-purple border border-brand-purple/20">
                          {customer.totalPoints}
                        </span>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap text-center">
                        <span className="text-sm font-bold text-slate-700">{customer.totalVisits}x</span>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        <span className="text-sm font-medium text-slate-600">{customer.lastVisit.split(' ')[0]}</span>
                      </td>
                      <td className="px-6 py-5 whitespace-nowrap">
                        <div className="flex items-center justify-center">
                          <ActionDropdown
                            customer={customer}
                            onInputPoints={onOpenInputModal}
                            onRedeem={onOpenRedeemModal}
                            onEdit={onOpenEditModal}
                            onDeactivate={onOpenDeactivateModal}
                            openUpward={openUpward}
                          />
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
              {/* Spacer for dropdown when few items */}
              {paginatedCustomers.length <= 3 && (
                <div className="h-32"></div>
              )}
              </div>
              {/* Fading edge hint: on narrower desktop widths (e.g. tablet) the table
                  scrolls horizontally to reach the Actions column; without this the
                  cut-off column looks broken rather than scrollable. */}
              {tableCanScrollRight && (
                <div className="pointer-events-none absolute top-0 right-0 bottom-0 w-10 bg-gradient-to-l from-white to-transparent" />
              )}
            </div>

            {/* Desktop Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100">
                <p className="text-sm text-slate-600 font-medium">
                  Showing {((currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredCustomers.length)} of {filteredCustomers.length} members
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-3 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        onClick={() => setCurrentPage(page)}
                        className={`w-8 h-8 rounded-lg text-sm font-bold transition-all ${
                          page === currentPage
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-3 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          /* Empty state inside table */
          <div className="p-12 text-center">
            <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-black text-slate-400">No Members Found</h3>
            <p className="text-slate-400 text-sm mt-2">
              {searchTerm || tierFilter !== 'all'
                ? `Tidak ada hasil untuk ${searchTerm ? `"${searchTerm}"` : ''}${searchTerm && tierFilter !== 'all' ? ' dengan ' : ''}${tierFilter !== 'all' ? `filter ${tierFilter}` : ''}`
                : 'Belum ada member yang terdaftar. Tambahkan member baru di menu "New Member"'}
            </p>
            {(searchTerm || tierFilter !== 'all') && (
              <button
                onClick={() => { setSearchTerm(''); setTierFilter('all'); }}
                className="mt-4 px-4 py-2 text-sm font-bold text-brand-purple hover:bg-brand-purple/10 rounded-lg transition-all"
              >
                Reset Filter
              </button>
            )}
          </div>
        )}
      </div>

      {/* Mobile View */}
      {filteredCustomers.length > 0 ? (
        <>
          {/* Mobile Card View */}
          <div className="md:hidden space-y-4">
            {paginatedCustomers.map((customer, index) => {
              // Open downward - each card has enough space below for the dropdown
              const openUpward = false;
              return (
              <div key={customer.id} className="bg-white rounded-2xl shadow-lg border border-slate-100 p-5">
                {/* Header: Avatar + Name + Tier */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 bg-slate-900 rounded-xl flex items-center justify-center font-black text-white text-lg shadow-md flex-shrink-0">
                      {customer.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">{customer.name}</p>
                      <p className="text-sm text-slate-500">{customer.whatsapp}</p>
                    </div>
                  </div>
                  {tieringUnlocked && getTierBadge(customer.tier)}
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="bg-brand-purple/10 rounded-xl p-3 text-center">
                    <p className="text-xs font-semibold text-brand-purple mb-1">Points</p>
                    <p className="text-xl font-black text-brand-purple">{customer.totalPoints}</p>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-3 text-center">
                    <p className="text-xs font-semibold text-slate-500 mb-1">Visits</p>
                    <p className="text-xl font-black text-slate-700">{customer.totalVisits}x</p>
                  </div>
                  <div className="bg-brand-teal/10 rounded-xl p-3 text-center">
                    <p className="text-xs font-semibold text-brand-teal mb-1">Last Visit</p>
                    <p className="text-sm font-bold text-slate-700">{customer.lastVisit.split(' ')[0]}</p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-end">
                  <ActionDropdown
                    customer={customer}
                    onInputPoints={onOpenInputModal}
                    onRedeem={onOpenRedeemModal}
                    onEdit={onOpenEditModal}
                    onDeactivate={onOpenDeactivateModal}
                    openUpward={openUpward}
                  />
                </div>
              </div>
            );})}
          </div>

          {/* Mobile Pagination */}
          {totalPages > 1 && (
            <div className="md:hidden mt-4 bg-white rounded-2xl shadow-lg border border-slate-100 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500 font-medium">
                  {((currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, filteredCustomers.length)} of {filteredCustomers.length}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-3 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-bold text-slate-700 px-2">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-3 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        /* Mobile Empty State */
        <div className="md:hidden bg-white rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center">
          <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <h3 className="text-xl font-black text-slate-400">No Members Found</h3>
          <p className="text-slate-400 text-sm mt-2">
            {searchTerm || tierFilter !== 'all'
              ? `Tidak ada hasil untuk ${searchTerm ? `"${searchTerm}"` : ''}${searchTerm && tierFilter !== 'all' ? ' dengan ' : ''}${tierFilter !== 'all' ? `filter ${tierFilter}` : ''}`
              : 'Belum ada member yang terdaftar. Tambahkan member baru di menu "New Member"'}
          </p>
          {(searchTerm || tierFilter !== 'all') && (
            <button
              onClick={() => { setSearchTerm(''); setTierFilter('all'); }}
              className="mt-4 px-4 py-2 text-sm font-bold text-brand-purple hover:bg-brand-purple/10 rounded-lg transition-all"
            >
              Reset Filter
            </button>
          )}
        </div>
      )}
    </div>
  );
}
