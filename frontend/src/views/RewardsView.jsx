import { useState, useEffect, useMemo } from 'react';
import { Gift, TrendingUp, Calendar, Trash2, Pencil, X, ToggleLeft, ToggleRight, ChevronLeft, ChevronRight } from 'lucide-react';

const ITEMS_PER_PAGE = 5;
import { rewardsAPI, whatsappAPI, pointRulesAPI } from '../services/api';
import { useMutation } from '@tanstack/react-query';
import useAuthStore from '../stores/authStore';
import { useToast } from '../components/Toast';

const getStatus = (startDate, endDate) => {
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
      return { text: 'Active', color: 'bg-brand-teal/20 text-brand-teal border-brand-teal/30' };
    }
    if (now < start) {
      return { text: 'Scheduled', color: 'bg-blue-100 text-blue-700 border-blue-200' };
    }
  }

  // If only start date, check if it has started
  if (start && !end) {
    if (now >= start) {
      return { text: 'Active', color: 'bg-brand-teal/20 text-brand-teal border-brand-teal/30' };
    }
    return { text: 'Scheduled', color: 'bg-blue-100 text-blue-700 border-blue-200' };
  }

  // If only end date, check if expired
  if (!start && end) {
    if (now > end) {
      return { text: 'Expired', color: 'bg-red-100 text-red-700 border-red-200' };
    }
    return { text: 'Active', color: 'bg-brand-teal/20 text-brand-teal border-brand-teal/30' };
  }

  return { text: 'Active', color: 'bg-brand-teal/20 text-brand-teal border-brand-teal/30' };
};

export default function RewardsView({ ownerId, stores = [] }) {
  const { user } = useAuthStore();
  const toast = useToast();
  
  // Get store_id from user (for cashiers) or from first store (for owners)
  const storeId = user?.store_id || stores?.[0]?.id || stores?.[0]?.store_id;
  const storeName = user?.store_name || stores?.[0]?.name || 'GiftuPoint';
  
  const [activeTab, setActiveTab] = useState('rewards'); // 'rewards' or 'rules'
  const [editingRewardId, setEditingRewardId] = useState(null);
  const [editingRuleId, setEditingRuleId] = useState(null);
  
  // Pagination state
  const [rewardsPage, setRewardsPage] = useState(1);
  const [rulesPage, setRulesPage] = useState(1);
  
  // Local state for rewards (ONLY source of truth - same pattern as point rules)
  const [rewardsList, setRewardsList] = useState([]);
  const [isLoadingRewards, setIsLoadingRewards] = useState(true);
  
  // Fetch rewards on mount (same pattern as point rules)
  useEffect(() => {
    const fetchRewards = async () => {
      try {
        setIsLoadingRewards(true);
        const response = await rewardsAPI.getAll();
        setRewardsList(response.data || []);
      } catch (error) {
        console.error('Error fetching rewards:', error);
        setRewardsList([]);
      } finally {
        setIsLoadingRewards(false);
      }
    };
    fetchRewards();
  }, []);
  
  const [rewardForm, setRewardForm] = useState({
    name: '',
    points_required: '',
    description: '',
    start_date: '',
    end_date: '',
  });

  const [pointRuleForm, setPointRuleForm] = useState({
    description: '',
    multiplier: '1',
    startDate: '',
    endDate: '',
  });

  const [pointRules, setPointRules] = useState([]);
  const [isLoadingRules, setIsLoadingRules] = useState(true);

  const [baseRule, setBaseRule] = useState(null);

  // Fetch point rules from API on mount
  useEffect(() => {
    const fetchPointRules = async () => {
      try {
        setIsLoadingRules(true);
        // Fetch all point rules (not just active) to support toggle
        const params = {};
        if (storeId) {
          params.store_id = storeId;
        }
        const response = await pointRulesAPI.getAll(params);
        const rules = response.data || [];
        // Separate base rule from bonus rules
        const base = rules.find(rule => rule.is_base_rule);
        const bonusRules = rules.filter(rule => !rule.is_base_rule);
        
        if (base) {
          setBaseRule({
            id: base.id,
            minAmount: base.min_transaction_amount || 10000,
            pointsAwarded: base.points_awarded || 1,
          });
        }
        
        // Transform API response to match component format (only bonus rules)
        const transformedRules = bonusRules.map(rule => ({
          id: rule.id,
          description: rule.name, // API uses 'name', component uses 'description'
          multiplier: rule.points_awarded || 1,
          startDate: rule.valid_from,
          endDate: rule.valid_until,
          createdAt: rule.created_at,
          isActive: rule.is_active !== false,
        }));
        setPointRules(transformedRules);
      } catch (error) {
        console.error('Error fetching point rules:', error);
        setPointRules([]);
      } finally {
        setIsLoadingRules(false);
      }
    };
    
    // Fetch for any user (owner or cashier)
    fetchPointRules();
  }, [storeId]);

  // Helper to refetch rewards and update local state
  const refetchRewards = async () => {
    try {
      const response = await rewardsAPI.getAll();
      setRewardsList(response.data || []);
    } catch (error) {
      console.error('Error refetching rewards:', error);
    }
  };

  const createMutation = useMutation({
    mutationFn: (data) => rewardsAPI.create(data),
    onSuccess: async (response) => {
      // Add new reward to local state
      const newReward = response.data;
      setRewardsList(prev => [...prev, newReward]);
      setRewardForm({
        name: '',
        points_required: '',
        description: '',
        start_date: '',
        end_date: '',
      });
      toast.success('Reward berhasil ditambahkan!');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => rewardsAPI.delete(id),
    onSuccess: (_, deletedId) => {
      // Remove from local state immediately
      setRewardsList(prev => prev.filter(r => r.id !== deletedId));
      toast.success('Reward berhasil dihapus!');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => rewardsAPI.update(id, data),
    onSuccess: async (response) => {
      // Update in local state
      const updatedReward = response.data;
      setRewardsList(prev => prev.map(r => 
        r.id === updatedReward.id ? updatedReward : r
      ));
      setEditingRewardId(null);
      setRewardForm({
        name: '',
        points_required: '',
        description: '',
        start_date: '',
        end_date: '',
      });
      toast.success('Reward berhasil diperbarui!');
    },
    onError: (error) => {
      toast.error(error.response?.data?.detail || 'Gagal memperbarui reward');
    },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rewardForm.name || !rewardForm.points_required) {
      toast.warning('Nama dan Poin Dibutuhkan harus diisi.');
      return;
    }

    const data = {
      name: rewardForm.name,
      points_required: Number(rewardForm.points_required),
      description: rewardForm.description || '',
      is_active: true,
    };

    // Edit mode
    if (editingRewardId) {
      updateMutation.mutate({ id: editingRewardId, data });
      return;
    }

    // Create mode
    createMutation.mutate(data);

    // Trigger WhatsApp broadcast to all customers about new reward
    if (storeId) {
      try {
        await whatsappAPI.broadcastRewards({
          store_id: storeId,
          business_name: storeName,
        });
      } catch (error) {
        console.error('❌ Failed to send WhatsApp broadcast:', error);
        // Don't block reward creation if WhatsApp fails
      }
    }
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
      start_date: reward.start_date || '',
      end_date: reward.end_date || '',
    });
  };

  const handleCancelEditReward = () => {
    setEditingRewardId(null);
    setRewardForm({
      name: '',
      points_required: '',
      description: '',
      start_date: '',
      end_date: '',
    });
  };

  const handleAddPointRule = async (e) => {
    e.preventDefault();
    if (!pointRuleForm.description || !pointRuleForm.multiplier) {
      toast.warning('Deskripsi dan Multiplier harus diisi.');
      return;
    }

    try {
      // Edit mode
      if (editingRuleId) {
        const ruleData = {
          name: pointRuleForm.description,
          rule_type: 'fixed',
          min_transaction_amount: 0,
          points_awarded: Number(pointRuleForm.multiplier),
          is_active: true,
          priority: 1,
          valid_from: pointRuleForm.startDate ? new Date(pointRuleForm.startDate).toISOString() : null,
          valid_until: pointRuleForm.endDate ? new Date(pointRuleForm.endDate).toISOString() : null,
          store_id: storeId,
        };
        
        const response = await pointRulesAPI.update(editingRuleId, ruleData);
        const updatedRule = response.data;
        
        // Update local state
        setPointRules(prev => prev.map(r => 
          r.id === editingRuleId ? {
            id: updatedRule.id,
            description: updatedRule.name,
            multiplier: updatedRule.points_awarded,
            startDate: updatedRule.valid_from,
            endDate: updatedRule.valid_until,
            createdAt: updatedRule.created_at,
          } : r
        ));
        
        setEditingRuleId(null);
        setPointRuleForm({
          description: '',
          multiplier: '1',
          startDate: '',
          endDate: '',
        });
        toast.success('Aturan poin berhasil diperbarui!');
        return;
      }

      // Create mode - Create point rule via API
      const ruleData = {
        name: pointRuleForm.description, // API uses 'name'
        rule_type: 'fixed', // Valid enum: fixed, percentage, tiered
        min_transaction_amount: 0,
        points_awarded: Number(pointRuleForm.multiplier),
        is_active: true,
        priority: 1,
        valid_from: pointRuleForm.startDate ? new Date(pointRuleForm.startDate).toISOString() : null,
        valid_until: pointRuleForm.endDate ? new Date(pointRuleForm.endDate).toISOString() : null,
        store_id: storeId,
      };
      
      const response = await pointRulesAPI.create(ruleData);
      const newRule = response.data;
      
      // Add to local state with transformed format
      const transformedRule = {
        id: newRule.id,
        description: newRule.name,
        multiplier: newRule.points_awarded,
        startDate: newRule.valid_from,
        endDate: newRule.valid_until,
        createdAt: newRule.created_at,
      };
      
      setPointRules(prev => [...prev, transformedRule]);
      toast.success('Aturan poin baru berhasil ditambahkan!');

      // Trigger WhatsApp broadcast to all customers about new point rule
      if (storeId) {
        try {
          await whatsappAPI.broadcastPointRule({
            store_id: storeId,
            business_name: storeName,
            rule_description: pointRuleForm.description,
            multiplier: Number(pointRuleForm.multiplier),
            start_date: pointRuleForm.startDate || new Date().toISOString().split('T')[0],
            end_date: pointRuleForm.endDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          });
          toast.success('Notifikasi WhatsApp terkirim ke pelanggan!');
        } catch (error) {
          console.error('❌ Failed to send WhatsApp broadcast:', error);
          // Don't block rule creation if WhatsApp fails
        }
      }

      setPointRuleForm({
        description: '',
        multiplier: '1',
        startDate: '',
        endDate: '',
      });
    } catch (error) {
      console.error('Failed to create point rule:', error);
      toast.error(error.response?.data?.detail || 'Gagal menambahkan aturan poin');
    }
  };

  const handleDeletePointRule = async (ruleId) => {
    if (confirm('Yakin ingin menghapus aturan poin ini?')) {
      try {
        await pointRulesAPI.delete(ruleId);
        setPointRules(prev => prev.filter(r => r.id !== ruleId));
        toast.success('Aturan poin berhasil dihapus');
      } catch (error) {
        console.error('Failed to delete point rule:', error);
        toast.error(error.response?.data?.detail || 'Gagal menghapus aturan poin');
      }
    }
  };

  const handleEditPointRule = (rule) => {
    setEditingRuleId(rule.id);
    setPointRuleForm({
      description: rule.description,
      multiplier: String(rule.multiplier),
      startDate: rule.startDate ? rule.startDate.split('T')[0] : '',
      endDate: rule.endDate ? rule.endDate.split('T')[0] : '',
    });
  };

  const handleCancelEditRule = () => {
    setEditingRuleId(null);
    setPointRuleForm({
      description: '',
      multiplier: '1',
      startDate: '',
      endDate: '',
    });
  };

  const handleToggleReward = async (rewardId, isActive) => {
    try {
      await rewardsAPI.update(rewardId, { is_active: isActive });
      // Update local state immediately (same pattern as point rules)
      setRewardsList(prev => prev.map(r => 
        r.id === rewardId ? { ...r, is_active: isActive } : r
      ));
      toast.success(isActive ? 'Reward diaktifkan' : 'Reward dinonaktifkan');
    } catch (error) {
      console.error('Failed to toggle reward:', error);
      toast.error(error.response?.data?.detail || 'Gagal mengubah status reward');
    }
  };

  const handleTogglePointRule = async (ruleId, isActive) => {
    try {
      await pointRulesAPI.update(ruleId, { is_active: isActive });
      setPointRules(prev => prev.map(r => 
        r.id === ruleId ? { ...r, isActive } : r
      ));
      toast.success(isActive ? 'Aturan poin diaktifkan' : 'Aturan poin dinonaktifkan');
    } catch (error) {
      console.error('Failed to toggle point rule:', error);
      toast.error(error.response?.data?.detail || 'Gagal mengubah status aturan poin');
    }
  };

  // Show all rewards (not filtering by is_active anymore to support toggle)
  const activeRewards = rewardsList;
  
  // Pagination for rewards
  const totalRewardsPages = Math.ceil(activeRewards.length / ITEMS_PER_PAGE);
  const paginatedRewards = useMemo(() => {
    const startIndex = (rewardsPage - 1) * ITEMS_PER_PAGE;
    return activeRewards.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [activeRewards, rewardsPage]);
  
  // Reset rewards page when data changes
  useEffect(() => {
    if (rewardsPage > totalRewardsPages && totalRewardsPages > 0) {
      setRewardsPage(1);
    }
  }, [activeRewards.length, totalRewardsPages, rewardsPage]);
  
  // Pagination for point rules
  const totalRulesPages = Math.ceil(pointRules.length / ITEMS_PER_PAGE);
  const paginatedRules = useMemo(() => {
    const startIndex = (rulesPage - 1) * ITEMS_PER_PAGE;
    return pointRules.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [pointRules, rulesPage]);
  
  // Reset rules page when data changes
  useEffect(() => {
    if (rulesPage > totalRulesPages && totalRulesPages > 0) {
      setRulesPage(1);
    }
  }, [pointRules.length, totalRulesPages, rulesPage]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-800">Reward & Loyalty</h2>
          <p className="text-slate-500 mt-1">
            Kelola katalog hadiah dan program loyalitas pelanggan Anda
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-2xl shadow-lg border-2 border-slate-100 p-2 flex gap-2">
        <button
          onClick={() => setActiveTab('rewards')}
          className={`flex-1 px-6 py-3 rounded-xl font-bold text-sm transition-all ${
            activeTab === 'rewards'
              ? 'bg-brand-purple text-white shadow-lg'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          🎁 Reward Catalog
        </button>
        <button
          onClick={() => setActiveTab('rules')}
          className={`flex-1 px-6 py-3 rounded-xl font-bold text-sm transition-all ${
            activeTab === 'rules'
              ? 'bg-brand-purple text-white shadow-lg'
              : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          ⚙️ Point Rules
        </button>
      </div>

      {/* Rewards Tab Content */}
      {activeTab === 'rewards' && (
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Add/Edit Reward Form */}
        <div className="bg-white rounded-3xl shadow-xl border-2 border-slate-100 overflow-hidden">
          <div className={`p-6 text-white ${editingRewardId ? 'bg-amber-600' : 'bg-brand-purple'}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold flex items-center gap-2">
                  {editingRewardId ? <Pencil className="w-6 h-6" /> : <Gift className="w-6 h-6" />}
                  {editingRewardId ? 'Edit Reward' : 'Tambah Reward Baru'}
                </h3>
                <p className={`text-sm mt-1 ${editingRewardId ? 'text-amber-100' : 'text-purple-100'}`}>
                  {editingRewardId ? 'Perbarui detail reward yang ada' : 'Buat hadiah menarik untuk pelanggan setia Anda'}
                </p>
              </div>
              {editingRewardId && (
                <button
                  type="button"
                  onClick={handleCancelEditReward}
                  className="p-2 hover:bg-white/20 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-6">
            <div className={`space-y-4 mb-6 p-5 rounded-2xl border-2 ${editingRewardId ? 'bg-amber-50 border-amber-100' : 'bg-brand-purple/5 border-brand-purple/10'}`}>
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase mb-2">
                  Nama Hadiah <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={rewardForm.name}
                  onChange={(e) => setRewardForm({ ...rewardForm, name: e.target.value })}
                  placeholder="Contoh: Kopi Gratis, Diskon 20%"
                  className="w-full p-3 rounded-xl border-2 border-slate-200 text-sm focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-black text-slate-400 uppercase mb-2">
                  Poin Dibutuhkan <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={rewardForm.points_required}
                    onChange={(e) =>
                      setRewardForm({ ...rewardForm, points_required: e.target.value })
                    }
                    placeholder="100"
                    min="1"
                    className="w-full p-3 pr-16 rounded-xl border-2 border-slate-200 text-sm focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none"
                    required
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400">
                    POIN
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-400 uppercase mb-2">
                  Deskripsi (Opsional)
                </label>
                <textarea
                  value={rewardForm.description}
                  onChange={(e) => setRewardForm({ ...rewardForm, description: e.target.value })}
                  placeholder="Jelaskan detail reward..."
                  className="w-full p-3 rounded-xl border-2 border-slate-200 text-sm focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none resize-none"
                  rows={3}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={createMutation.isPending || updateMutation.isPending}
              className={`w-full py-3 text-white font-bold rounded-xl transition-all shadow-lg disabled:opacity-50 disabled:cursor-not-allowed ${
                editingRewardId 
                  ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-200' 
                  : 'bg-brand-purple hover:bg-brand-purple/90 shadow-brand-purple/30'
              }`}
            >
              {createMutation.isPending || updateMutation.isPending 
                ? 'Menyimpan...' 
                : editingRewardId ? 'Simpan Perubahan' : 'Tambah ke Katalog'}
            </button>
          </form>
        </div>

        {/* Reward Catalog */}
        <div className="bg-white rounded-3xl shadow-xl border-2 border-slate-100 overflow-hidden">
          <div className="bg-[#0F172A] p-6 text-white">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <TrendingUp className="w-6 h-6" />
              Katalog Reward
            </h3>
            <p className="text-sm text-slate-300 mt-1">
              Daftar hadiah yang dapat ditukar pelanggan
            </p>
          </div>

          <div className="p-6">
            {isLoadingRewards ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-brand-purple/10 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                  <Gift className="w-8 h-8 text-brand-purple" />
                </div>
                <p className="text-slate-500 font-semibold">Memuat rewards...</p>
              </div>
            ) : activeRewards.length > 0 ? (
              <div className="space-y-4">
                {paginatedRewards.map((reward) => {
                  const status = getStatus(reward.start_date, reward.end_date);
                  const isActive = reward.is_active !== false;
                  return (
                    <div
                      key={reward.id}
                      className={`p-5 border-2 rounded-2xl transition-all hover:shadow-md ${
                        isActive 
                          ? 'border-slate-200 bg-slate-50/30 hover:bg-white' 
                          : 'border-slate-100 bg-slate-50 opacity-60'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-4">
                        <div className="flex-1 min-w-0">
                          <p className={`font-bold text-lg truncate ${isActive ? 'text-slate-800' : 'text-slate-400'}`}>
                            {reward.name}
                          </p>
                          {reward.description && (
                            <p className={`text-sm mt-1 line-clamp-2 ${isActive ? 'text-slate-600' : 'text-slate-400'}`}>
                              {reward.description}
                            </p>
                          )}
                          <div className="mt-2 flex items-center gap-2">
                            {!isActive && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-bold border bg-slate-100 text-slate-400 border-slate-200">
                                Nonaktif
                              </span>
                            )}
                            {isActive && (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${status.color}`}
                              >
                                {status.text}
                              </span>
                            )}
                            {reward.start_date && reward.end_date && (
                              <span className="text-[9px] text-slate-400 flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {new Date(reward.start_date).toLocaleDateString('id-ID', {
                                  day: '2-digit',
                                  month: 'short',
                                })}
                                {' - '}
                                {new Date(reward.end_date).toLocaleDateString('id-ID', {
                                  day: '2-digit',
                                  month: 'short',
                                })}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="text-right flex flex-col items-end gap-2 ml-4">
                          <div className={`px-4 py-2 rounded-xl border-2 text-center shadow-sm ${
                            reward.is_active !== false 
                              ? 'bg-white border-brand-purple/20' 
                              : 'bg-slate-100 border-slate-200'
                          }`}>
                            <span className={`block text-2xl font-black leading-none ${
                              reward.is_active !== false ? 'text-brand-purple' : 'text-slate-400'
                            }`}>
                              {reward.points_required}
                            </span>
                            <span className={`text-[8px] font-bold uppercase tracking-wider ${
                              reward.is_active !== false ? 'text-brand-purple/60' : 'text-slate-400'
                            }`}>
                              Poin
                            </span>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              onClick={() => handleToggleReward(reward.id, reward.is_active === false)}
                              className={`text-[10px] font-bold uppercase tracking-widest flex items-center gap-1 transition-colors ${
                                reward.is_active !== false ? 'text-emerald-500 hover:text-slate-400' : 'text-slate-300 hover:text-emerald-500'
                              }`}
                            >
                              {reward.is_active !== false ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                              {reward.is_active !== false ? 'Aktif' : 'Nonaktif'}
                            </button>
                            <button
                              onClick={() => handleEditReward(reward)}
                              className="text-[10px] font-bold text-slate-300 hover:text-amber-500 uppercase tracking-widest flex items-center gap-1 transition-colors"
                            >
                              <Pencil className="w-3 h-3" />
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(reward.id)}
                              disabled={deleteMutation.isPending}
                              className="text-[10px] font-bold text-slate-300 hover:text-red-500 uppercase tracking-widest flex items-center gap-1 transition-colors disabled:opacity-50"
                            >
                              <Trash2 className="w-3 h-3" />
                              Hapus
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                
                {/* Pagination Controls for Rewards */}
                {totalRewardsPages > 1 && (
                  <div className="flex items-center justify-between pt-4 border-t border-slate-100 mt-4">
                    <p className="text-sm text-slate-500">
                      Menampilkan {((rewardsPage - 1) * ITEMS_PER_PAGE) + 1}-{Math.min(rewardsPage * ITEMS_PER_PAGE, activeRewards.length)} dari {activeRewards.length}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setRewardsPage(p => Math.max(1, p - 1))}
                        disabled={rewardsPage === 1}
                        className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-sm font-bold text-slate-700 px-3">
                        {rewardsPage} / {totalRewardsPages}
                      </span>
                      <button
                        onClick={() => setRewardsPage(p => Math.min(totalRewardsPages, p + 1))}
                        disabled={rewardsPage === totalRewardsPages}
                        className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Gift className="w-8 h-8 text-slate-400" />
                </div>
                <p className="text-slate-500 font-semibold">Belum ada reward</p>
                <p className="text-sm text-slate-400 mt-2">
                  Tambahkan reward pertama untuk memulai program loyalitas
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Info Cards - Only for Rewards Tab */}
      {activeTab === 'rewards' && (
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl p-6 text-white shadow-xl">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h4 className="text-lg font-bold">Loyalty Program Tips</h4>
              <p className="text-sm text-indigo-100 mt-1">
                Buat program yang menarik dan mudah dipahami
              </p>
            </div>
            <div className="bg-white/20 p-2 rounded-xl">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <ul className="space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-indigo-200">•</span>
              <span>Berikan reward yang beragam dengan poin berbeda</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-indigo-200">•</span>
              <span>Update katalog secara berkala untuk menjaga minat pelanggan</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-indigo-200">•</span>
              <span>Pastikan reward mudah ditukar dan bernilai untuk pelanggan</span>
            </li>
          </ul>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h4 className="text-lg font-bold text-slate-800">Reward Statistics</h4>
              <p className="text-sm text-slate-500 mt-1">Ringkasan program loyalitas Anda</p>
            </div>
            <div className="bg-emerald-50 p-2 rounded-xl">
              <Gift className="w-5 h-5 text-emerald-600" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-2xl">
              <p className="text-[10px] font-black text-slate-400 uppercase">Total Reward</p>
              <p className="text-2xl font-black text-slate-800 mt-1">{activeRewards.length}</p>
            </div>
            <div className="bg-emerald-50 p-4 rounded-2xl">
              <p className="text-[10px] font-black text-emerald-400 uppercase">Active Status</p>
              <p className="text-2xl font-black text-emerald-600 mt-1">
                {
                  activeRewards.filter((r) => r.is_active !== false && getStatus(r.start_date, r.end_date).text === 'Active')
                    .length
                }
              </p>
            </div>
          </div>
        </div>
      </div>
      )}

      {/* Point Rules Tab Content */}
      {activeTab === 'rules' && (
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Add/Edit Point Rule Form */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
          <div className={`p-6 text-white ${editingRuleId ? 'bg-amber-600' : 'bg-indigo-600'}`}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-bold flex items-center gap-2">
                  {editingRuleId ? <Pencil className="w-6 h-6" /> : <TrendingUp className="w-6 h-6" />}
                  {editingRuleId ? 'Edit Point Rule' : 'Create New Point Rule'}
                </h3>
                <p className={`text-sm mt-1 ${editingRuleId ? 'text-amber-100' : 'text-indigo-100'}`}>
                  {editingRuleId ? 'Perbarui detail aturan poin' : 'Tentukan cara pelanggan mendapat poin dari transaksi'}
                </p>
              </div>
              {editingRuleId && (
                <button
                  type="button"
                  onClick={handleCancelEditRule}
                  className="p-2 hover:bg-white/20 rounded-xl transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleAddPointRule} className="p-6">
            <div className={`space-y-4 mb-6 p-5 rounded-2xl border ${editingRuleId ? 'bg-amber-50 border-amber-100' : 'bg-indigo-50 border-indigo-100'}`}>
              <div>
                <label className="block text-xs font-black text-slate-400 uppercase mb-2">
                  Deskripsi Aturan <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={pointRuleForm.description}
                  onChange={(e) => setPointRuleForm({ ...pointRuleForm, description: e.target.value })}
                  placeholder="Contoh: Bonus 2x Point untuk transaksi di atas Rp 50.000"
                  className="w-full p-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  required
                />
                <p className="text-xs text-slate-500 mt-2">
                  * Jelaskan kondisi dan bonus yang diberikan
                </p>
              </div>

              <div>
                <label className="block text-xs font-black text-slate-400 uppercase mb-2">
                  Multiplier Poin <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={pointRuleForm.multiplier}
                    onChange={(e) => setPointRuleForm({ ...pointRuleForm, multiplier: e.target.value })}
                    placeholder="1"
                    min="1"
                    step="0.1"
                    className="w-full p-3 pr-16 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    required
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-slate-400">
                    TIMES
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  * 1 = normal, 2 = 2x poin, 3 = 3x poin, dst.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase mb-2">
                    Start Date
                  </label>
                  <input
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={pointRuleForm.startDate}
                    onChange={(e) => setPointRuleForm({ ...pointRuleForm, startDate: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-slate-400 uppercase mb-2">
                    End Date
                  </label>
                  <input
                    type="date"
                    min={pointRuleForm.startDate || new Date().toISOString().split('T')[0]}
                    value={pointRuleForm.endDate}
                    onChange={(e) => setPointRuleForm({ ...pointRuleForm, endDate: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className={`w-full py-3 text-white font-bold rounded-xl transition-all shadow-lg ${
                editingRuleId 
                  ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-200' 
                  : 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200'
              }`}
            >
              {editingRuleId ? 'Simpan Perubahan' : 'Tambah Aturan Poin'}
            </button>
          </form>
        </div>

        {/* Point Rules List (includes Base Rate + Bonus Multipliers) */}
        <div className="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
          <div className="bg-slate-800 p-6 text-white">
            <h3 className="text-xl font-bold flex items-center gap-2">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              Point Rules
            </h3>
            <p className="text-sm text-slate-300 mt-1">
              Aturan dasar dan bonus poin untuk transaksi pelanggan
            </p>
          </div>

          <div className="p-6 space-y-4">
            {/* Base Rate - Always Active, Not Editable */}
            <div className="p-5 border-2 border-emerald-200 rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50">
              <div className="flex justify-between items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                    <p className="font-bold text-emerald-800 text-sm">Default Rule</p>
                  </div>
                  <p className="text-xs text-emerald-600">
                    Setiap transaksi Rp {((baseRule?.minAmount || 10000) / 1000).toLocaleString('id-ID')}K = {baseRule?.pointsAwarded || 1} Poin
                  </p>
                  <div className="mt-2">
                    <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-700 border border-emerald-200">
                      Selalu Aktif
                    </span>
                  </div>
                </div>
                <div className="bg-emerald-500 text-white px-4 py-2 rounded-xl text-center shadow-sm">
                  <span className="block text-lg font-black leading-none">
                    {baseRule?.pointsAwarded || 1} Poin
                  </span>
                  <span className="text-[9px] font-bold text-emerald-100 uppercase">
                    / {((baseRule?.minAmount || 10000) / 1000)}K
                  </span>
                </div>
              </div>
            </div>

            {/* Bonus Multipliers */}
            {pointRules.length > 0 ? (
              <>
                {paginatedRules.map((rule) => (
                  <div
                    key={rule.id}
                    className={`p-5 border rounded-2xl transition-all hover:shadow-md ${
                      rule.isActive !== false 
                        ? 'border-slate-200 bg-slate-50/30 hover:bg-white' 
                        : 'border-slate-100 bg-slate-50 opacity-60'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1 min-w-0">
                        <p className={`font-bold text-sm ${rule.isActive !== false ? 'text-slate-800' : 'text-slate-400'}`}>
                          {rule.description}
                        </p>
                        <div className="mt-2 flex items-center gap-2 flex-wrap">
                          <span className={`px-3 py-1 rounded-full text-xs font-black border ${
                            rule.isActive !== false 
                              ? 'bg-indigo-100 text-indigo-700 border-indigo-200' 
                              : 'bg-slate-100 text-slate-400 border-slate-200'
                          }`}>
                            {rule.multiplier}x Multiplier
                          </span>
                          {rule.startDate && rule.endDate && (
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                              <Calendar className="w-3 h-3" />
                              {new Date(rule.startDate).toLocaleDateString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                              })}
                              {' - '}
                              {new Date(rule.endDate).toLocaleDateString('id-ID', {
                                day: '2-digit',
                                month: 'short',
                              })}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleTogglePointRule(rule.id, !rule.isActive)}
                          className={`text-[10px] font-bold uppercase tracking-widest flex items-center gap-1 transition-colors ${
                            rule.isActive !== false ? 'text-emerald-500 hover:text-slate-400' : 'text-slate-300 hover:text-emerald-500'
                          }`}
                        >
                          {rule.isActive !== false ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                          {rule.isActive !== false ? 'Aktif' : 'Nonaktif'}
                        </button>
                        <button
                          onClick={() => handleEditPointRule(rule)}
                          className="text-[10px] font-bold text-slate-300 hover:text-amber-500 uppercase tracking-widest flex items-center gap-1 transition-colors"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          onClick={() => handleDeletePointRule(rule.id)}
                          className="text-[10px] font-bold text-slate-300 hover:text-red-500 uppercase tracking-widest flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                          Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
                
                {/* Pagination Controls for Point Rules */}
                {totalRulesPages > 1 && (
                  <div className="flex items-center justify-between pt-4 border-t border-slate-100 mt-4">
                    <p className="text-sm text-slate-500">
                      Menampilkan {((rulesPage - 1) * ITEMS_PER_PAGE) + 1}-{Math.min(rulesPage * ITEMS_PER_PAGE, pointRules.length)} dari {pointRules.length}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setRulesPage(p => Math.max(1, p - 1))}
                        disabled={rulesPage === 1}
                        className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-sm font-bold text-slate-700 px-3">
                        {rulesPage} / {totalRulesPages}
                      </span>
                      <button
                        onClick={() => setRulesPage(p => Math.min(totalRulesPages, p + 1))}
                        disabled={rulesPage === totalRulesPages}
                        className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-8 border-t border-slate-100 mt-4">
                <p className="text-slate-400 text-sm">Belum ada bonus multiplier tambahan</p>
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {/* Info Cards - Only for Rules Tab */}
      {activeTab === 'rules' && (
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-indigo-500 to-violet-600 rounded-3xl p-6 text-white shadow-xl">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h4 className="text-lg font-bold">Tips Point Rules</h4>
              <p className="text-sm text-indigo-100 mt-1">
                Strategi untuk meningkatkan engagement pelanggan
              </p>
            </div>
            <div className="bg-white/20 p-2 rounded-xl">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <ul className="space-y-2 text-sm">
            <li className="flex items-start gap-2">
              <span className="text-indigo-200">•</span>
              <span>Gunakan multiplier 2x-3x untuk promo spesial di hari tertentu</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-indigo-200">•</span>
              <span>Buat aturan bonus untuk transaksi di atas nominal tertentu</span>
            </li>
            <li className="flex items-start gap-2">
              <span className="text-indigo-200">•</span>
              <span>Atur periode terbatas untuk menciptakan urgency pelanggan</span>
            </li>
          </ul>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xl">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h4 className="text-lg font-bold text-slate-800">Point Rules Statistics</h4>
              <p className="text-sm text-slate-500 mt-1">Ringkasan aturan poin Anda</p>
            </div>
            <div className="bg-indigo-50 p-2 rounded-xl">
              <TrendingUp className="w-5 h-5 text-indigo-600" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-50 p-4 rounded-2xl">
              <p className="text-[10px] font-black text-slate-400 uppercase">Bonus Aktif</p>
              <p className="text-2xl font-black text-slate-800 mt-1">{pointRules.filter(r => r.is_active).length}</p>
            </div>
            <div className="bg-indigo-50 p-4 rounded-2xl">
              <p className="text-[10px] font-black text-indigo-400 uppercase">Avg Multiplier</p>
              <p className="text-2xl font-black text-indigo-600 mt-1">
                {pointRules.filter(r => r.is_active).length > 0 
                  ? (pointRules.filter(r => r.is_active).reduce((sum, r) => sum + (r.multiplier || 1), 0) / pointRules.filter(r => r.is_active).length).toFixed(1)
                  : '1.0'
                }x
              </p>
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
