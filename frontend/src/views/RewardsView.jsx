import { useState, useEffect, useMemo } from 'react';
import { Gift, TrendingUp, Calendar, Trash2, Pencil, X, ToggleLeft, ToggleRight, ChevronLeft, ChevronRight, Clock, CheckCircle, Users } from 'lucide-react';

const ITEMS_PER_PAGE = 8;
import { rewardsAPI } from '../services/api';
import { useMutation } from '@tanstack/react-query';
import useAuthStore from '../stores/authStore';
import { useToast } from '../components/Toast';

const getStatus = (startDate, endDate, isActive) => {
  if (!isActive) {
    return { text: 'Nonaktif', color: 'bg-slate-100 text-slate-500 border-slate-200' };
  }
  
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  const start = startDate ? new Date(startDate) : null;
  const end = endDate ? new Date(endDate) : null;

  if (start) {
    start.setHours(0, 0, 0, 0);
  }
  if (end) {
    end.setHours(0, 0, 0, 0);
  }

  if (start && end) {
    if (now > end) {
      return { text: 'Expired', color: 'bg-red-100 text-red-700 border-red-200' };
    }
    if (now >= start && now <= end) {
      return { text: 'Active', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' };
    }
    if (now < start) {
      return { text: 'Scheduled', color: 'bg-blue-100 text-blue-700 border-blue-200' };
    }
  }

  // If only start date, check if it has started
  if (start && !end) {
    if (now >= start) {
      return { text: 'Active', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' };
    }
    return { text: 'Scheduled', color: 'bg-blue-100 text-blue-700 border-blue-200' };
  }

  // If only end date, check if expired
  if (!start && end) {
    if (now > end) {
      return { text: 'Expired', color: 'bg-red-100 text-red-700 border-red-200' };
    }
    return { text: 'Active', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' };
  }

  return { text: 'Active', color: 'bg-emerald-100 text-emerald-700 border-emerald-200' };
};

export default function RewardsView({ ownerId, stores = [] }) {
  const { user } = useAuthStore();
  const toast = useToast();
  
  // Get store_id from user (for cashiers) or from first store (for owners)
  const storeId = user?.store_id || stores?.[0]?.id || stores?.[0]?.store_id;
  const storeName = user?.store_name || stores?.[0]?.name || 'GiftuPoint';
  
  const [editingRewardId, setEditingRewardId] = useState(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  
  // Local state for rewards
  const [rewardsList, setRewardsList] = useState([]);
  const [isLoadingRewards, setIsLoadingRewards] = useState(true);
  
  // Fetch rewards on mount
  useEffect(() => {
    const fetchRewards = async () => {
      try {
        setIsLoadingRewards(true);
        const response = await rewardsAPI.getAll();
        setRewardsList(response.data || []);
      } catch (error) {
        setRewardsList([]);
      } finally {
        setIsLoadingRewards(false);
      }
    };
    fetchRewards();
  }, []);
  
  // Get today's date in YYYY-MM-DD format for min date validation
  const today = new Date().toISOString().split('T')[0];
  
  const [rewardForm, setRewardForm] = useState({
    name: '',
    points_required: '',
    description: '',
    valid_from: today,
    valid_until: '',
  });

  const createMutation = useMutation({
    mutationFn: (data) => rewardsAPI.create(data),
    onSuccess: async (response) => {
      const newReward = response.data;
      setRewardsList(prev => [...prev, newReward]);
      setRewardForm({
        name: '',
        points_required: '',
        description: '',
        valid_from: today,
        valid_until: '',
      });
      toast.success('Reward berhasil ditambahkan!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => rewardsAPI.delete(id),
    onSuccess: (_, deletedId) => {
      setRewardsList(prev => prev.filter(r => r.id !== deletedId));
      toast.success('Reward berhasil dihapus!');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => rewardsAPI.update(id, data),
    onSuccess: async (response) => {
      const updatedReward = response.data;
      setRewardsList(prev => prev.map(r => 
        r.id === updatedReward.id ? updatedReward : r
      ));
      setEditingRewardId(null);
      setRewardForm({
        name: '',
        points_required: '',
        description: '',
        valid_from: today,
        valid_until: '',
      });
      toast.success('Reward berhasil diperbarui!');
    },
    onError: (error) => {
      toast.error(error.response?.data?.detail || 'Gagal memperbarui reward');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!rewardForm.name || !rewardForm.points_required) {
      toast.warning('Nama dan Poin Dibutuhkan harus diisi.');
      return;
    }
    
    // Validate dates
    if (rewardForm.valid_until && rewardForm.valid_from > rewardForm.valid_until) {
      toast.warning('Tanggal berakhir harus setelah tanggal mulai.');
      return;
    }

    const data = {
      name: rewardForm.name,
      points_required: Number(rewardForm.points_required),
      description: rewardForm.description || '',
      is_active: true,
      valid_from: rewardForm.valid_from ? new Date(rewardForm.valid_from).toISOString() : null,
      valid_until: rewardForm.valid_until ? new Date(rewardForm.valid_until).toISOString() : null,
    };

    // Edit mode
    if (editingRewardId) {
      updateMutation.mutate({ id: editingRewardId, data });
      return;
    }

    // Create mode
    createMutation.mutate(data);
  };

  const handleDelete = (rewardId) => {
    if (confirm('Yakin ingin menghapus reward ini?')) {
      deleteMutation.mutate(rewardId);
    }
  };

  const handleEditReward = (reward) => {
    setEditingRewardId(reward.id);
    setRewardForm({
      name: reward.name,
      points_required: String(reward.points_required),
      description: reward.description || '',
      valid_from: reward.valid_from ? reward.valid_from.split('T')[0] : today,
      valid_until: reward.valid_until ? reward.valid_until.split('T')[0] : '',
    });
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEditReward = () => {
    setEditingRewardId(null);
    setRewardForm({
      name: '',
      points_required: '',
      description: '',
      valid_from: today,
      valid_until: '',
    });
  };

  const handleToggleReward = async (rewardId, isActive) => {
    try {
      await rewardsAPI.update(rewardId, { is_active: isActive });
      setRewardsList(prev => prev.map(r => 
        r.id === rewardId ? { ...r, is_active: isActive } : r
      ));
      toast.success(isActive ? 'Reward diaktifkan' : 'Reward dinonaktifkan');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Gagal mengubah status reward');
    }
  };

  // Calculate summary stats
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  
  const activeRewardsCount = rewardsList.filter(r => {
    if (r.is_active === false) return false;
    const end = r.valid_until ? new Date(r.valid_until) : null;
    if (end) {
      end.setHours(0, 0, 0, 0);
      return now <= end;
    }
    return true;
  }).length;
  
  const expiredRewardsCount = rewardsList.filter(r => {
    const end = r.valid_until ? new Date(r.valid_until) : null;
    if (end) {
      end.setHours(0, 0, 0, 0);
      return now > end;
    }
    return false;
  }).length;
  
  // Pagination
  const totalPages = Math.ceil(rewardsList.length / ITEMS_PER_PAGE);
  const paginatedRewards = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return rewardsList.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [rewardsList, currentPage]);
  
  // Reset page when data changes
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(1);
    }
  }, [rewardsList.length, totalPages, currentPage]);

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 p-4 sm:p-6 text-white shadow-xl">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-teal-400/20 blur-2xl"></div>
        <div className="relative flex justify-between items-center">
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">Reward & Promo</h2>
            <p className="text-emerald-100 mt-1 text-sm sm:text-base">Kelola promo dan reward untuk pelanggan setia</p>
          </div>
          <Gift className="w-10 h-10 sm:w-12 sm:h-12 text-white/30" />
        </div>
      </div>

      {/* Summary Boxes */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        {/* Active Rewards */}
        <div className="relative overflow-hidden bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-4 sm:p-6 text-white shadow-lg shadow-emerald-500/20">
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-2xl"></div>
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-emerald-100 text-[10px] sm:text-xs font-bold uppercase tracking-wider">ACTIVE</p>
              <p className="text-2xl sm:text-4xl font-black mt-1">{activeRewardsCount}</p>
              <p className="text-emerald-100 text-[10px] sm:text-xs mt-1 sm:mt-2 font-medium">Dapat ditukar</p>
            </div>
            <div className="bg-white/20 p-2 sm:p-4 rounded-xl sm:rounded-2xl backdrop-blur-sm">
              <CheckCircle className="w-5 h-5 sm:w-8 sm:h-8" />
            </div>
          </div>
        </div>

        {/* Expired Rewards */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-500 to-slate-600 rounded-2xl p-4 sm:p-6 text-white shadow-lg">
          <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-2xl"></div>
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-slate-300 text-[10px] sm:text-xs font-bold uppercase tracking-wider">EXPIRED</p>
              <p className="text-2xl sm:text-4xl font-black mt-1">{expiredRewardsCount}</p>
              <p className="text-slate-300 text-[10px] sm:text-xs mt-1 sm:mt-2 font-medium">Tidak berlaku</p>
            </div>
            <div className="bg-white/20 p-2 sm:p-4 rounded-xl sm:rounded-2xl backdrop-blur-sm">
              <Clock className="w-5 h-5 sm:w-8 sm:h-8" />
            </div>
          </div>
        </div>
      </div>
            <div className="bg-white/20 p-4 rounded-2xl backdrop-blur-sm">
              <Clock className="w-8 h-8" />
            </div>
          </div>
        </div>
      </div>

      {/* Add/Edit Reward Form */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
        <div className={`p-4 sm:p-5 ${editingRewardId ? 'bg-gradient-to-r from-amber-500 to-orange-500' : 'bg-gradient-to-r from-brand-purple to-violet-600'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 sm:gap-3 text-white">
              {editingRewardId ? <Pencil className="w-4 h-4 sm:w-5 sm:h-5" /> : <Gift className="w-4 h-4 sm:w-5 sm:h-5" />}
              <div>
                <h3 className="font-bold text-sm sm:text-base">
                  {editingRewardId ? 'Edit' : 'Tambah Baru'}
                </h3>
                <p className="text-[10px] sm:text-xs opacity-80 hidden sm:block">
                  {editingRewardId ? 'Perbarui detail reward' : 'Buat reward untuk pelanggan setia'}
                </p>
              </div>
            </div>
            {editingRewardId && (
              <button
                type="button"
                onClick={handleCancelEditReward}
                className="p-2 hover:bg-white/20 rounded-xl transition-colors text-white"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
            {/* Reward Name */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                Nama <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={rewardForm.name}
                onChange={(e) => setRewardForm({ ...rewardForm, name: e.target.value })}
                placeholder="Contoh: Kopi Gratis"
                className="w-full p-3 rounded-xl border-2 border-slate-200 text-sm focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all"
                required
              />
            </div>

            {/* Points Required */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                Poin Minimum <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={rewardForm.points_required}
                  onChange={(e) => setRewardForm({ ...rewardForm, points_required: e.target.value })}
                  placeholder="100"
                  min="1"
                  className="w-full p-3 pr-16 rounded-xl border-2 border-slate-200 text-sm focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all"
                  required
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
                  POIN
                </span>
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                Deskripsi (Opsional)
              </label>
              <input
                type="text"
                value={rewardForm.description}
                onChange={(e) => setRewardForm({ ...rewardForm, description: e.target.value })}
                placeholder="Detail reward..."
                className="w-full p-3 rounded-xl border-2 border-slate-200 text-sm focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all"
              />
            </div>
          </div>

          {/* Date Range Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mt-3 sm:mt-4">
            {/* Valid From */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                Tanggal Mulai <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="date"
                  value={rewardForm.valid_from}
                  onChange={(e) => setRewardForm({ ...rewardForm, valid_from: e.target.value })}
                  min={today}
                  className="w-full p-3 pl-10 rounded-xl border-2 border-slate-200 text-sm focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all"
                  required
                />
              </div>
              <p className="text-xs text-slate-400 mt-1">Reward berlaku mulai tanggal ini</p>
            </div>

            {/* Valid Until */}
            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">
                Tanggal Berakhir (Opsional)
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="date"
                  value={rewardForm.valid_until}
                  onChange={(e) => setRewardForm({ ...rewardForm, valid_until: e.target.value })}
                  min={rewardForm.valid_from || today}
                  className="w-full p-3 pl-10 rounded-xl border-2 border-slate-200 text-sm focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none transition-all"
                />
              </div>
              <p className="text-xs text-slate-400 mt-1">Kosongkan jika berlaku selamanya</p>
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className={`w-full sm:w-auto px-6 sm:px-8 py-3 text-white font-bold rounded-xl transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed ${
                editingRewardId 
                  ? 'bg-amber-500 hover:bg-amber-600' 
                  : 'bg-brand-purple hover:bg-brand-purple/90'
              }`}
            >
              {createMutation.isPending || updateMutation.isPending 
                ? 'Menyimpan...' 
                : editingRewardId ? 'Simpan' : 'Tambahkan'}
            </button>
          </div>
        </form>
      </div>

      {/* Reward Performance Table */}
      <div className="table-brutalist-wrapper">
        <div className="section-brutalist-header">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-5 h-5" />
            <div>
              <h3 className="font-bold">Daftar</h3>
              <p className="text-xs text-slate-400">Semua reward & promo dan statistik penukaran</p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          {isLoadingRewards ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 bg-brand-purple/10 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                <Gift className="w-8 h-8 text-brand-purple" />
              </div>
              <p className="text-slate-500 font-semibold">Memuat rewards...</p>
            </div>
          ) : rewardsList.length > 0 ? (
            <>
              {/* Mobile Card View */}
              <div className="md:hidden divide-y divide-slate-100">
                {paginatedRewards.map((reward) => {
                  const status = getStatus(reward.valid_from, reward.valid_until, reward.is_active !== false);
                  const isExpired = status.text === 'Expired';
                  const formatDate = (dateStr) => {
                    if (!dateStr) return null;
                    return new Date(dateStr).toLocaleDateString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                    });
                  };
                  const validFrom = formatDate(reward.valid_from);
                  const validUntil = formatDate(reward.valid_until);
                  
                  return (
                    <div key={reward.id} className={`p-4 ${isExpired ? 'opacity-60' : ''}`}>
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-slate-800 truncate">{reward.name}</p>
                          {reward.description && (
                            <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{reward.description}</p>
                          )}
                        </div>
                        <span className={`ml-2 px-2 py-1 rounded-full text-[10px] font-bold border flex-shrink-0 ${status.color}`}>
                          {status.text}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1 px-2 py-1 bg-brand-purple/10 text-brand-purple rounded-lg font-bold text-xs">
                            <Gift className="w-3 h-3" />
                            {reward.points_required} pts
                          </span>
                          {(validFrom || validUntil) && (
                            <span className="text-[10px] text-slate-400">
                              {validFrom && validUntil ? `${validFrom} - ${validUntil}` : validFrom ? `From ${validFrom}` : ''}
                            </span>
                          )}
                        </div>
                        {!isExpired && (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleToggleReward(reward.id, reward.is_active === false)}
                              className={`p-1.5 rounded-lg transition-all ${reward.is_active !== false ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-400'}`}
                            >
                              {reward.is_active !== false ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                            </button>
                            <button
                              onClick={() => handleEditReward(reward)}
                              className="p-1.5 rounded-lg bg-amber-50 text-amber-600"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDelete(reward.id)}
                              className="p-1.5 rounded-lg bg-red-50 text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table View */}
              <table className="w-full table-brutalist hidden md:table">
                <thead>
                  <tr>
                    <th className="text-left">
                      Nama
                    </th>
                    <th className="text-center">
                      Poin Diperlukan
                    </th>
                    <th className="text-center">
                      Periode Berlaku
                    </th>
                    <th className="text-center">
                      Ditukar
                    </th>
                    <th className="text-center">
                      Status
                    </th>
                    <th className="text-center">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedRewards.map((reward) => {
                    const status = getStatus(reward.valid_from, reward.valid_until, reward.is_active !== false);
                    const redeemedCount = reward.redeemed_count || 0;
                    const isExpired = status.text === 'Expired';
                    
                    // Format validity period
                    const formatDate = (dateStr) => {
                      if (!dateStr) return null;
                      return new Date(dateStr).toLocaleDateString('id-ID', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      });
                    };
                    const validFrom = formatDate(reward.valid_from);
                    const validUntil = formatDate(reward.valid_until);
                    
                    return (
                      <tr key={reward.id} className={`border-b border-slate-50 hover:bg-slate-50/50 transition-colors ${isExpired ? 'opacity-60' : ''}`}>
                        {/* Reward Name */}
                        <td className="py-4 px-5">
                          <div>
                            <p className="font-bold text-slate-800">{reward.name}</p>
                            {reward.description && (
                              <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{reward.description}</p>
                            )}
                          </div>
                        </td>

                        {/* Points Required */}
                        <td className="py-4 px-5 text-center">
                          <span className="inline-flex items-center gap-1 px-3 py-1.5 bg-brand-purple/10 text-brand-purple rounded-lg font-bold text-sm">
                            <Gift className="w-3.5 h-3.5" />
                            {reward.points_required}
                          </span>
                        </td>

                        {/* Validity Period */}
                        <td className="py-4 px-5 text-center">
                          <div className="text-sm text-slate-600">
                            {validFrom && validUntil ? (
                              <div className="flex items-center justify-center gap-1">
                                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                <span>{validFrom}</span>
                                <span className="text-slate-400">-</span>
                                <span>{validUntil}</span>
                              </div>
                            ) : validFrom ? (
                              <div className="flex items-center justify-center gap-1">
                                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                <span>Mulai {validFrom}</span>
                              </div>
                            ) : (
                              <span className="text-slate-400">Selamanya</span>
                            )}
                          </div>
                        </td>

                        {/* Redeemed By */}
                        <td className="py-4 px-5 text-center">
                          <span className="inline-flex items-center gap-1.5 text-sm text-slate-600">
                            <Users className="w-3.5 h-3.5 text-slate-400" />
                            <span className="font-bold">{redeemedCount}</span>
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-4 px-5 text-center">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${status.color}`}>
                            {status.text}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-4 px-5">
                          <div className="flex items-center justify-center gap-2">
                            {isExpired ? (
                              /* Expired rewards are read-only */
                              <span className="text-xs text-slate-400 italic px-3 py-1.5 bg-slate-50 rounded-lg">
                                Read-only
                              </span>
                            ) : (
                              <>
                                {/* Toggle Active/Inactive */}
                                <button
                                  onClick={() => handleToggleReward(reward.id, reward.is_active === false)}
                                  className={`p-2 rounded-lg transition-all ${
                                    reward.is_active !== false 
                                      ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100' 
                                      : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                                  }`}
                                  title={reward.is_active !== false ? 'Nonaktifkan' : 'Aktifkan'}
                                >
                                  {reward.is_active !== false 
                                    ? <ToggleRight className="w-4 h-4" /> 
                                    : <ToggleLeft className="w-4 h-4" />
                                  }
                                </button>

                                {/* Edit */}
                                <button
                                  onClick={() => handleEditReward(reward)}
                                  className="p-2 rounded-lg bg-amber-50 text-amber-600 hover:bg-amber-100 transition-all"
                                  title="Edit"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>

                                {/* Delete */}
                                <button
                                  onClick={() => handleDelete(reward.id)}
                                  disabled={deleteMutation.isPending}
                                  className="p-2 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition-all disabled:opacity-50"
                                  title="Hapus"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between p-5 border-t border-slate-100">
                  <p className="text-sm text-slate-500">
                    Menampilkan {((currentPage - 1) * ITEMS_PER_PAGE) + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, rewardsList.length)} dari {rewardsList.length} reward
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-sm font-bold text-slate-700 px-3">
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-16">
              <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Gift className="w-10 h-10 text-slate-400" />
              </div>
              <p className="text-slate-600 font-bold text-lg">Belum ada reward</p>
              <p className="text-sm text-slate-400 mt-2 max-w-sm mx-auto">
                Tambahkan reward pertama menggunakan form di atas untuk memulai program loyalitas Anda
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
