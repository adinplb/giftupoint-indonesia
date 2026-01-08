import { useState, useMemo } from 'react';
import { Users, Search, Plus, Gift } from 'lucide-react';
import { customersAPI } from '../services/api';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '../components/Toast';

const getTierColor = (tier) => {
  switch (tier?.toUpperCase()) {
    case 'GOLD':
      return 'bg-amber-100 text-amber-700 border-amber-200';
    case 'SILVER':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    default:
      return 'bg-orange-100 text-orange-700 border-orange-200';
  }
};

// Quick Add Customer Form Component
function QuickAddCustomer({ onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    name: '',
    whatsapp: '',
    initial_points: 0,
  });
  const toast = useToast();

  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (data) => customersAPI.create(data),
    onSuccess: (response) => {
      queryClient.invalidateQueries(['customers']);
      onSuccess?.(response.data);

      // Open WhatsApp with welcome message
      const sanitizedNumber = formData.whatsapp.replace(/\D/g, '');
      let finalNumber = sanitizedNumber;
      if (finalNumber.startsWith('0')) {
        finalNumber = '62' + finalNumber.substring(1);
      }
      const message = `Selamat datang! Anda telah terdaftar sebagai pelanggan dan mendapatkan ${formData.initial_points} poin pertama. Terima kasih!`;
      const url = `https://wa.me/${finalNumber}?text=${encodeURIComponent(message)}`;
      window.open(url, '_blank');

      onClose();
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.whatsapp.trim()) {
      toast.warning('Nama dan Nomor WhatsApp harus diisi.');
      return;
    }
    createMutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in duration-300">
        <div className="flex justify-between items-center p-6 bg-emerald-50 border-b border-emerald-100">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-emerald-600 text-white rounded-full flex items-center justify-center">
              <Plus className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-black text-slate-800">Pelanggan Baru</h3>
              <p className="text-xs text-slate-500">Daftarkan pelanggan pertama kali berkunjung</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-2xl leading-none"
          >
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-black text-slate-400 uppercase mb-2">
              Nama Pelanggan
            </label>
            <input
              type="text"
              placeholder="John Doe"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-black text-slate-400 uppercase mb-2">
              Nomor WhatsApp Aktif
            </label>
            <input
              type="tel"
              placeholder="08123456789"
              value={formData.whatsapp}
              onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
              required
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-black text-slate-400 uppercase mb-2">
              Poin Awal (Opsional)
            </label>
            <input
              type="number"
              placeholder="0"
              value={formData.initial_points}
              onChange={(e) =>
                setFormData({ ...formData, initial_points: Number(e.target.value) || 0 })
              }
              min="0"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
            />
          </div>

          <div className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl">
            Tanggal & Waktu kunjungan akan ditambahkan secara otomatis.
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 text-sm font-bold text-slate-500 hover:bg-slate-50 rounded-2xl transition-all"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="flex-1 px-6 py-3 bg-emerald-600 text-white rounded-2xl font-bold text-sm shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {createMutation.isPending ? 'Menyimpan...' : 'Simpan & Kirim Notifikasi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CustomersView({ customers = [], ownerId, businessName }) {
  const [searchTerm, setSearchTerm] = useState('');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [showAddCustomer, setShowAddCustomer] = useState(false);

  // Filter customers
  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      const matchesSearch =
        c.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.whatsapp?.includes(searchTerm) ||
        c.phone?.includes(searchTerm);
      const matchesTier = tierFilter === 'ALL' || c.tier?.toUpperCase() === tierFilter;
      return matchesSearch && matchesTier;
    });
  }, [customers, searchTerm, tierFilter]);

  // Calculate stats
  const stats = useMemo(() => {
    return {
      total: customers.length,
      gold: customers.filter((c) => c.tier?.toUpperCase() === 'GOLD').length,
      silver: customers.filter((c) => c.tier?.toUpperCase() === 'SILVER').length,
      totalPoints: customers.reduce((sum, c) => sum + (c.total_points || 0), 0),
    };
  }, [customers]);

  return (
    <div className="space-y-8">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100">
          <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
            Total Pelanggan
          </p>
          <p className="text-3xl font-black text-slate-800 mt-2">{stats.total}</p>
        </div>
        <div className="bg-amber-500 p-6 rounded-3xl shadow-xl shadow-amber-200 text-white">
          <p className="text-xs font-black text-amber-100 uppercase tracking-widest">
            Member Gold
          </p>
          <p className="text-3xl font-black mt-2">{stats.gold}</p>
        </div>
        <div className="bg-slate-400 p-6 rounded-3xl shadow-xl text-white">
          <p className="text-xs font-black text-slate-100 uppercase tracking-widest">
            Member Silver
          </p>
          <p className="text-3xl font-black mt-2">{stats.silver}</p>
        </div>
        <div className="bg-emerald-600 p-6 rounded-3xl shadow-xl shadow-emerald-200 text-white">
          <p className="text-xs font-black text-emerald-100 uppercase tracking-widest">
            Total Poin Beredar
          </p>
          <p className="text-3xl font-black mt-2">{stats.totalPoints.toLocaleString('id-ID')}</p>
        </div>
      </div>

      {/* Customer List */}
      <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
        {/* Search & Filter Bar */}
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row justify-between gap-4 bg-slate-50/50">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Cari nama atau nomor WhatsApp..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
          </div>

          <div className="flex flex-wrap gap-2">
            {['ALL', 'GOLD', 'SILVER', 'BRONZE'].map((tier) => (
              <button
                key={tier}
                onClick={() => setTierFilter(tier)}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
                  tierFilter === tier
                    ? 'bg-slate-800 text-white shadow-lg'
                    : 'bg-white text-slate-500 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {tier}
              </button>
            ))}
            <button
              onClick={() => setShowAddCustomer(true)}
              className="px-4 py-2 bg-emerald-600 text-white rounded-xl text-xs font-black hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200 flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Tambah Pelanggan
            </button>
          </div>
        </div>

        {/* Customer Table */}
        <div className="overflow-x-auto">
          {filteredCustomers.length > 0 ? (
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50/50 text-left border-b border-slate-100">
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase">
                    Profil Pelanggan
                  </th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase">
                    Tier & Poin
                  </th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase">
                    Kunjungan
                  </th>
                  <th className="px-6 py-4 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="group hover:bg-slate-50/80 transition-all">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-gradient-to-br from-slate-200 to-slate-100 rounded-full flex items-center justify-center font-black text-slate-500">
                          {customer.name?.charAt(0).toUpperCase() || 'C'}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 text-sm">{customer.name}</p>
                          <p className="text-[11px] text-slate-400">
                            {customer.whatsapp || customer.phone || '-'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-black border ${getTierColor(
                            customer.tier
                          )}`}
                        >
                          {customer.tier?.toUpperCase() || 'BRONZE'}
                        </span>
                        <span className="text-xs font-bold text-slate-600">
                          {customer.total_points || 0} Poin
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <p className="text-xs text-slate-500">
                        {customer.last_visit
                          ? new Date(customer.last_visit).toLocaleDateString('id-ID')
                          : 'Belum ada'}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {customer.total_visits || 0} Kunjungan
                      </p>
                    </td>
                    <td className="px-6 py-5 text-right">
                      <button className="opacity-0 group-hover:opacity-100 transition-all px-4 py-2 bg-white border border-emerald-500 text-emerald-600 rounded-xl text-xs font-bold hover:bg-emerald-600 hover:text-white shadow-sm flex items-center gap-2">
                        <Gift className="w-4 h-4" />
                        Kirim Promo
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="p-12 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-slate-500 font-semibold">
                {searchTerm || tierFilter !== 'ALL'
                  ? 'Tidak ada pelanggan yang sesuai'
                  : 'Belum ada pelanggan'}
              </p>
              <p className="text-sm text-slate-400 mt-2">
                Tambahkan pelanggan pertama Anda untuk memulai program loyalitas
              </p>
              <button
                onClick={() => setShowAddCustomer(true)}
                className="mt-6 px-6 py-3 bg-emerald-600 text-white rounded-2xl font-bold text-sm shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all inline-flex items-center gap-2"
              >
                <Plus className="w-5 h-5" />
                Tambah Pelanggan Pertama
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Quick Add Customer Modal */}
      {showAddCustomer && (
        <QuickAddCustomer
          onClose={() => setShowAddCustomer(false)}
          onSuccess={() => {
            // Success handled in mutation
          }}
        />
      )}
    </div>
  );
}
