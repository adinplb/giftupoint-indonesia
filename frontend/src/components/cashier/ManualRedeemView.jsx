import { useState, useMemo, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Plus, Check, MoreVertical, Edit3, Bell, Trash2, Search, Users } from 'lucide-react';

const ITEMS_PER_PAGE = 10;

const getTierBadge = (tier) => {
  switch (tier) {
    case 'GOLD':
      return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">🏆 Gold</span>;
    case 'SILVER':
      return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-800 border border-slate-200">⭐ Silver</span>;
    default:
      return <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-100 text-orange-800 border border-orange-200">🥉 Bronze</span>;
  }
};

// Dropdown Menu Component
function ActionDropdown({ customer, onEdit, onNotification, onDeactivate, openUpward = false }) {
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
        className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-all"
        title="More Actions"
      >
        <MoreVertical className="w-4 h-4" />
      </button>
      
      {isOpen && (
        <div className={`absolute right-0 w-44 bg-white rounded-xl shadow-xl border-2 border-slate-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-200 ${openUpward ? 'bottom-full mb-2' : 'mt-2'}`}>
          <button
            onClick={() => { onEdit(customer); setIsOpen(false); }}
            className="w-full px-4 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
          >
            <Edit3 className="w-4 h-4 text-slate-500" />
            Edit Customer
          </button>
          <button
            onClick={() => { onNotification(customer); setIsOpen(false); }}
            className="w-full px-4 py-2.5 text-left text-sm font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-3 transition-colors"
          >
            <Bell className="w-4 h-4 text-brand-purple" />
            Send Promo
          </button>
          <div className="border-t border-slate-100 my-1"></div>
          <button
            onClick={() => { onDeactivate(customer); setIsOpen(false); }}
            className="w-full px-4 py-2.5 text-left text-sm font-semibold text-red-600 hover:bg-red-50 flex items-center gap-3 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Delete Member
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
  onOpenNotificationModal,
  onOpenDeactivateModal,
  onOpenEditModal
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  const filteredCustomers = useMemo(() => {
    return customers.filter(customer =>
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.whatsapp.includes(searchTerm)
    );
  }, [customers, searchTerm]);

  // Reset to page 1 when search term changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const totalPages = Math.ceil(filteredCustomers.length / ITEMS_PER_PAGE);
  const paginatedCustomers = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredCustomers.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredCustomers, currentPage]);

  return (
    <div className="max-w-7xl mx-auto animate-in fade-in duration-500">
      {/* Search Header */}
      <div className="mb-6">
        <div className="bg-white p-5 rounded-2xl shadow-lg border-2 border-slate-100 flex flex-col md:flex-row gap-4 items-center">
          <div className="relative flex-1 w-full">
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search by name or WhatsApp number..."
              className="w-full pl-12 pr-6 py-3 bg-slate-50 rounded-xl border-2 border-transparent focus:bg-white focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 outline-none transition-all font-semibold text-slate-800 placeholder:text-slate-400"
            />
            <div className="absolute left-4 top-1/2 -translate-y-1/2">
              <Search className="w-5 h-5 text-slate-400" />
            </div>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-brand-purple/10 rounded-xl border border-brand-purple/20">
            <Users className="w-5 h-5 text-brand-purple" />
            <span className="text-sm font-black text-brand-purple">{filteredCustomers.length} Member</span>
          </div>
        </div>
      </div>

      {/* Table */}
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
                  {getTierBadge(customer.tier)}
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
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onOpenInputModal(customer)}
                    className="flex-1 flex items-center justify-center gap-2 py-3 bg-slate-900 text-white rounded-xl hover:bg-slate-800 transition-all shadow-sm font-semibold"
                  >
                    <Plus className="w-4 h-4" />
                    Add Points
                  </button>
                  <button
                    onClick={() => onOpenRedeemModal(customer)}
                    className="flex-1 flex items-center justify-center gap-2 py-3 bg-brand-purple text-white rounded-xl hover:bg-brand-purple/90 transition-all shadow-sm font-semibold"
                  >
                    <Check className="w-4 h-4" />
                    Redeem
                  </button>
                  <ActionDropdown
                    customer={customer}
                    onEdit={onOpenEditModal}
                    onNotification={onOpenNotificationModal}
                    onDeactivate={onOpenDeactivateModal}
                    openUpward={openUpward}
                  />
                </div>
              </div>
            );})}
          </div>

          {/* Desktop Table View */}
          <div className="hidden md:block bg-white rounded-2xl shadow-lg border-2 border-slate-100 min-h-[400px]" style={{ overflow: 'visible' }}>
          <div style={{ overflowX: 'auto', overflowY: 'visible' }}>
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-5 text-left text-xs font-black text-slate-500 uppercase tracking-wider">
                    Member
                  </th>
                  <th className="px-6 py-5 text-left text-xs font-black text-slate-500 uppercase tracking-wider">
                    Tier
                  </th>
                  <th className="px-6 py-5 text-center text-xs font-black text-slate-500 uppercase tracking-wider">
                    Points
                  </th>
                  <th className="px-6 py-5 text-center text-xs font-black text-slate-500 uppercase tracking-wider">
                    Visits
                  </th>
                  <th className="px-6 py-5 text-left text-xs font-black text-slate-500 uppercase tracking-wider">
                    Last Visit
                  </th>
                  <th className="px-6 py-5 text-center text-xs font-black text-slate-500 uppercase tracking-wider">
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
                      {getTierBadge(customer.tier)}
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
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => onOpenInputModal(customer)}
                          className="p-2.5 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-all shadow-sm"
                          title="Add Points"
                        >
                          <Plus className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => onOpenRedeemModal(customer)}
                          className="p-2.5 bg-brand-purple text-white rounded-lg hover:bg-brand-purple/90 transition-all shadow-sm"
                          title="Redeem Reward"
                        >
                          <Check className="w-5 h-5" />
                        </button>
                        <ActionDropdown
                          customer={customer}
                          onEdit={onOpenEditModal}
                          onNotification={onOpenNotificationModal}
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
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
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
                  className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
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
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-bold text-slate-700 px-2">
                    {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center">
          <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-slate-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <h3 className="text-xl font-black text-slate-400">No Members Found</h3>
          <p className="text-slate-400 text-sm mt-2">
            {searchTerm
              ? `Tidak ada hasil untuk "${searchTerm}"`
              : 'Belum ada member yang terdaftar. Tambahkan member baru di menu "New Member"'}
          </p>
        </div>
      )}
    </div>
  );
}
