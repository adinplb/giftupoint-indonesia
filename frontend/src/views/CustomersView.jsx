import { useState, useMemo, useEffect } from "react";
import { Users, Search, Plus, ChevronLeft, ChevronRight } from "lucide-react";
import { customersAPI } from "../services/api";

const ITEMS_PER_PAGE = 10;
// Helper to get the currently active reward (first found)
const getActiveReward = (rewards) => {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return rewards.find((r) => {
    if (r.is_active === false) return false;
    const start = r.valid_from ? new Date(r.valid_from) : null;
    const end = r.valid_until ? new Date(r.valid_until) : null;
    if (start && now < start) return false;
    if (end && now > end) return false;
    return true;
  });
};
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "../components/Toast";

// Helper function to format phone number to Indonesian format (62 + digits)
const formatPhoneNumber = (phone) => {
  // Remove any non-digit characters
  let cleaned = phone.replace(/\D/g, "");

  // Remove leading 0 if present
  if (cleaned.startsWith("0")) {
    cleaned = cleaned.substring(1);
  }

  // Remove leading 62 if user entered it (we'll add it back)
  if (cleaned.startsWith("62")) {
    cleaned = cleaned.substring(2);
  }

  // Limit to 12 digits (after 62)
  cleaned = cleaned.substring(0, 12);

  // Always prepend 62
  return "62" + cleaned;
};

const getTierColor = (tier) => {
  switch (tier?.toUpperCase()) {
    case "PLATINUM":
      return "bg-violet-100 text-violet-700 border-violet-200";
    case "GOLD":
      return "bg-amber-100 text-amber-700 border-amber-200";
    case "SILVER":
      return "bg-slate-100 text-slate-700 border-slate-200";
    default:
      return "bg-orange-100 text-orange-700 border-orange-200";
  }
};

// Quick Add Customer Form Component
function QuickAddCustomer({ onClose, onSuccess, storeId }) {
  const [formData, setFormData] = useState({
    name: "",
    whatsapp: "",
    initial_points: 0,
  });
  const toast = useToast();

  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: (data) => customersAPI.create(data),
    onSuccess: (response) => {
      queryClient.invalidateQueries(["customers"]);
      onSuccess?.(response.data);

      // Welcome message is sent automatically via Twilio by the backend
      toast.success(
        "Pelanggan berhasil ditambahkan! Pesan WhatsApp terkirim via Twilio.",
      );

      onClose();
    },
    onError: (error) => {
      // Handle Pydantic validation errors (array of objects) or simple string errors
      let message = "Gagal menambahkan pelanggan";
      const detail = error.response?.data?.detail;
      if (typeof detail === "string") {
        message = detail;
      } else if (Array.isArray(detail) && detail.length > 0) {
        // Pydantic validation error - extract message from first error
        const firstError = detail[0];
        if (firstError.msg) {
          const field = firstError.loc?.slice(-1)[0] || "Data";
          message = `${field}: ${firstError.msg}`;
        }
      }
      toast.error(message);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.whatsapp.trim()) {
      toast.warning("Nama dan Nomor WhatsApp harus diisi.");
      return;
    }

    // Validate phone number length (9-12 digits)
    if (formData.whatsapp.length < 9) {
      toast.warning(
        `Nomor WhatsApp terlalu pendek (minimal 9 digit, sekarang ${formData.whatsapp.length} digit)`,
      );
      return;
    }

    if (!storeId) {
      toast.error("Store ID tidak ditemukan. Hubungi admin.");
      return;
    }

    // Format phone number and prepare data for API
    const customerData = {
      full_name: formData.name,
      whatsapp_number: formatPhoneNumber(formData.whatsapp),
      store_id: storeId,
      initial_points: formData.initial_points || 0,
    };

    createMutation.mutate(customerData);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in duration-300">
        <div className="flex justify-between items-center p-6 bg-brand-purple/10 border-b border-brand-purple/20">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-brand-purple text-white rounded-full flex items-center justify-center">
              <Plus className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-black text-slate-800">Pelanggan Baru</h3>
              <p className="text-xs text-slate-500">
                Daftarkan pelanggan pertama kali berkunjung
              </p>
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
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              required
              className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-black text-slate-400 uppercase mb-2">
              Nomor WhatsApp Aktif
            </label>
            <div className="flex">
              <span className="inline-flex items-center px-4 py-3 bg-slate-100 border-2 border-r-0 border-slate-200 rounded-l-2xl text-sm font-bold text-slate-600">
                +62
              </span>
              <input
                type="tel"
                placeholder="81234567890"
                value={formData.whatsapp}
                onChange={(e) => {
                  // Only allow digits, max 12 characters
                  const value = e.target.value
                    .replace(/\D/g, "")
                    .substring(0, 12);
                  setFormData({ ...formData, whatsapp: value });
                }}
                minLength={9}
                maxLength={12}
                required
                className={`flex-1 px-4 py-3 bg-slate-50 border-2 rounded-r-2xl text-sm focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none ${
                  formData.whatsapp && formData.whatsapp.length < 9
                    ? "border-red-300"
                    : "border-slate-200"
                }`}
              />
            </div>
            <p
              className={`text-xs mt-1 ${formData.whatsapp && formData.whatsapp.length < 9 ? "text-red-500" : "text-slate-400"}`}
            >
              {formData.whatsapp && formData.whatsapp.length < 9
                ? `Nomor terlalu pendek (minimal 9 digit, sekarang ${formData.whatsapp.length} digit)`
                : "Masukkan 9-12 digit setelah +62"}
            </p>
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
                setFormData({
                  ...formData,
                  initial_points: Number(e.target.value) || 0,
                })
              }
              min="0"
              className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl text-sm focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none"
            />
          </div>

          <div className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-100">
            Tanggal & Waktu kunjungan akan ditambahkan secara otomatis.
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 text-sm font-bold text-slate-500 hover:bg-slate-50 rounded-2xl transition-all border-2 border-slate-200"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="flex-1 px-6 py-3 bg-brand-purple text-white rounded-2xl font-bold text-sm shadow-lg shadow-brand-purple/30 hover:bg-brand-purple/90 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {createMutation.isPending
                ? "Menyimpan..."
                : "Simpan & Kirim Notifikasi"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CustomersView({
  customers = [],
  ownerId,
  businessName,
  stores = [],
  isOwner = true,
}) {
  const toast = useToast();
  const [rewards, setRewards] = useState([]);
  const [loadingRewards, setLoadingRewards] = useState(true);

  // Fetch rewards on mount
  useEffect(() => {
    const fetchRewards = async () => {
      try {
        setLoadingRewards(true);
        const response = await rewardsAPI.getAll({
          store_id: stores?.[0]?.id || stores?.[0]?.store_id,
        });
        setRewards(response.data || []);
      } catch (error) {
        setRewards([]);
      } finally {
        setLoadingRewards(false);
      }
    };
    fetchRewards();
  }, [stores]);

  // Mutation for sending promo
  const sendPromoMutation = useMutation({
    mutationFn: async ({ customer, reward }) => {
      // Call WhatsApp API to send promo
      return whatsappAPI.broadcastRewards({
        customer_id: customer.id,
        reward_id: reward.id,
        store_id: stores?.[0]?.id || stores?.[0]?.store_id,
      });
    },
    onSuccess: () => {
      toast.success("Promo berhasil dikirim ke pelanggan!");
    },
    onError: (error) => {
      toast.error(error.response?.data?.detail || "Gagal mengirim promo");
    },
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [tierFilter, setTierFilter] = useState("ALL");
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Get first store's ID for creating customers
  const storeId = stores?.[0]?.id || stores?.[0]?.store_id || null;
  const storeIds = stores?.map((s) => s.id || s.store_id) || [];

  // Transform customers to extract membership data for THIS store only
  const transformedCustomers = useMemo(() => {
    return customers.map((c) => {
      // Find the membership that belongs to one of the owner's stores (this merchant)
      const membership =
        c.memberships?.find((m) => storeIds.includes(m.store_id)) || {};

      // Use only THIS store's membership data, NOT aggregated across all stores
      const storePoints = membership.total_points || 0;
      const storeVisits = membership.total_transactions || 0;
      const storeTier = (membership.tier || "BRONZE").toUpperCase();
      const storeName = membership.full_name || c.full_name || "";

      // Calculate visits - at least 1 if customer exists in this store
      const visits = storeVisits || 0;

      return {
        ...c,
        // Use THIS store's membership data only
        full_name: storeName,
        total_points: storePoints,
        total_visits: visits > 0 ? visits : 1, // At least 1 visit if customer exists
        tier: storeTier,
        last_visit: membership.last_visit || c.updated_at || c.last_visit,
      };
    });
  }, [customers, storeIds]);

  // Filter customers - use correct API field names
  const filteredCustomers = useMemo(() => {
    return transformedCustomers.filter((c) => {
      // Get name from either field name (API uses full_name)
      const customerName = c.full_name || c.name || "";
      const customerPhone = c.whatsapp_number || c.whatsapp || c.phone || "";

      const matchesSearch =
        !searchTerm ||
        customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        customerPhone.includes(searchTerm);
      const matchesTier =
        tierFilter === "ALL" || c.tier?.toUpperCase() === tierFilter;
      return matchesSearch && matchesTier;
    });
  }, [transformedCustomers, searchTerm, tierFilter]);

  // Reset to page 1 when search or filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, tierFilter]);

  // Pagination
  const totalPages = Math.ceil(filteredCustomers.length / ITEMS_PER_PAGE);
  const paginatedCustomers = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredCustomers.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredCustomers, currentPage]);

  // Calculate stats from transformed customers
  const stats = useMemo(() => {
    return {
      total: transformedCustomers.length,
      platinum: transformedCustomers.filter(
        (c) => c.tier?.toUpperCase() === "PLATINUM",
      ).length,
      gold: transformedCustomers.filter((c) => c.tier?.toUpperCase() === "GOLD")
        .length,
      silver: transformedCustomers.filter(
        (c) => c.tier?.toUpperCase() === "SILVER",
      ).length,
      bronze: transformedCustomers.filter(
        (c) => c.tier?.toUpperCase() === "BRONZE",
      ).length,
      totalPoints: transformedCustomers.reduce(
        (sum, c) => sum + (c.total_points || 0),
        0,
      ),
    };
  }, [transformedCustomers]);

  return (
    <div className="space-y-4 sm:space-y-6 md:space-y-8">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-xl sm:rounded-2xl bg-gradient-to-r from-violet-600 via-purple-600 to-fuchsia-600 p-4 sm:p-6 text-white shadow-xl">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10 blur-2xl"></div>
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-purple-400/20 blur-2xl"></div>
        <div className="relative flex justify-between items-center">
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              Customer Management
            </h1>
            <p className="mt-1 text-purple-100 text-sm sm:text-base">
              Track and manage your loyal customers
            </p>
          </div>
          <Users className="w-10 h-10 sm:w-12 sm:h-12 text-white/30" />
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-3 md:grid-cols-6 gap-2 sm:gap-3 md:gap-4">
        <div className="stat-card" style={{ "--stat-color": "#64748B" }}>
          <p className="text-[9px] md:text-xs font-bold text-slate-400 uppercase tracking-wider">
            Total
          </p>
          <p className="text-xl md:text-2xl font-black text-slate-800 mt-1">
            {stats.total}
          </p>
        </div>
        <div className="relative overflow-hidden bg-gradient-to-br from-violet-500 to-purple-600 p-3 md:p-4 rounded-2xl shadow-lg shadow-purple-500/20 text-white">
          <div className="absolute -right-4 -top-4 w-12 h-12 bg-white/10 rounded-full blur-xl"></div>
          <p className="text-[9px] md:text-xs font-bold text-purple-100 uppercase tracking-wider">
            Platinum
          </p>
          <p className="text-xl md:text-2xl font-black mt-1">
            {stats.platinum}
          </p>
        </div>
        <div className="relative overflow-hidden bg-gradient-to-br from-amber-400 to-amber-500 p-3 md:p-4 rounded-2xl shadow-lg shadow-amber-500/20 text-white">
          <div className="absolute -right-4 -top-4 w-12 h-12 bg-white/10 rounded-full blur-xl"></div>
          <p className="text-[9px] md:text-xs font-bold text-amber-100 uppercase tracking-wider">
            Gold
          </p>
          <p className="text-xl md:text-2xl font-black mt-1">{stats.gold}</p>
        </div>
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-400 to-slate-500 p-3 md:p-4 rounded-2xl shadow-lg text-white">
          <div className="absolute -right-4 -top-4 w-12 h-12 bg-white/10 rounded-full blur-xl"></div>
          <p className="text-[9px] md:text-xs font-bold text-slate-100 uppercase tracking-wider">
            Silver
          </p>
          <p className="text-xl md:text-2xl font-black mt-1">{stats.silver}</p>
        </div>
        <div className="relative overflow-hidden bg-gradient-to-br from-orange-400 to-orange-500 p-3 md:p-4 rounded-2xl shadow-lg shadow-orange-500/20 text-white">
          <div className="absolute -right-4 -top-4 w-12 h-12 bg-white/10 rounded-full blur-xl"></div>
          <p className="text-[9px] md:text-xs font-bold text-orange-100 uppercase tracking-wider">
            Bronze
          </p>
          <p className="text-xl md:text-2xl font-black mt-1">{stats.bronze}</p>
        </div>
        <div className="relative overflow-hidden bg-gradient-to-br from-brand-teal to-teal-600 p-3 md:p-4 rounded-2xl shadow-lg shadow-teal-500/20 text-white">
          <div className="absolute -right-4 -top-4 w-12 h-12 bg-white/10 rounded-full blur-xl"></div>
          <p className="text-[9px] md:text-xs font-bold text-teal-100 uppercase tracking-wider">
            Points
          </p>
          <p className="text-xl md:text-2xl font-black mt-1">
            {stats.totalPoints.toLocaleString("id-ID")}
          </p>
        </div>
      </div>

      {/* Customer List */}
      <div className="table-brutalist-wrapper">
        {/* Search & Filter Bar */}
        <div className="p-4 sm:p-6 border-b-4 border-slate-200 flex flex-col md:flex-row justify-between gap-3 sm:gap-4 bg-gradient-to-r from-slate-50 to-white">
          <div className="relative flex-1">
            <input
              type="text"
              placeholder="Cari nama atau nomor WhatsApp..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full !pl-11 pr-4 py-3 input-modern"
            />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 pointer-events-none" />
          </div>

          <div className="flex flex-wrap gap-2">
            {["ALL", "PLATINUM", "GOLD", "SILVER", "BRONZE"].map((tier) => (
              <button
                key={tier}
                onClick={() => setTierFilter(tier)}
                className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  tierFilter === tier
                    ? tier === "PLATINUM"
                      ? "bg-gradient-to-r from-violet-600 to-purple-700 text-white shadow-lg"
                      : "bg-gradient-to-r from-slate-800 to-slate-900 text-white shadow-lg"
                    : "bg-white text-slate-500 hover:bg-slate-100 border-2 border-slate-200"
                }`}
              >
                {tier}
              </button>
            ))}
            {/* Only show Add button for non-owners (cashiers) */}
            {!isOwner && (
              <button
                onClick={() => setShowAddCustomer(true)}
                className="btn-modern px-4 py-2.5 bg-gradient-to-r from-brand-purple to-violet-600 text-white rounded-xl text-xs font-bold hover:shadow-lg transition-all shadow-md shadow-purple-500/20 flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Tambah Pelanggan
              </button>
            )}
          </div>
        </div>

        {/* Customer Table */}
        <div className="overflow-x-auto">
          {filteredCustomers.length > 0 ? (
            <>
              {/* Mobile Card View */}
              <div className="md:hidden divide-y divide-slate-100">
                {paginatedCustomers.map((customer) => {
                  const customerName =
                    customer.full_name || customer.name || "Unknown";
                  const customerPhone =
                    customer.whatsapp_number ||
                    customer.whatsapp ||
                    customer.phone ||
                    "-";
                  return (
                    <div key={customer.id} className="p-4">
                      {/* Header: Avatar + Name + Tier */}
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 bg-gradient-to-br from-slate-200 to-slate-100 rounded-full flex items-center justify-center font-black text-slate-500 text-lg flex-shrink-0">
                            {customerName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">
                              {customerName}
                            </p>
                            <p className="text-sm text-slate-400">
                              {customerPhone}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-black border ${getTierColor(customer.tier)}`}
                        >
                          {customer.tier?.toUpperCase() || "BRONZE"}
                        </span>
                      </div>

                      {/* Stats Row */}
                      <div className="flex items-center gap-4">
                        <div className="flex-1 bg-brand-purple/10 rounded-xl p-3 text-center">
                          <p className="text-xs font-semibold text-brand-purple mb-1">
                            Points
                          </p>
                          <p className="text-lg font-black text-brand-purple">
                            {customer.total_points || 0}
                          </p>
                        </div>
                        <div className="flex-1 bg-slate-50 rounded-xl p-3 text-center">
                          <p className="text-xs font-semibold text-slate-500 mb-1">
                            Visits
                          </p>
                          <p className="text-lg font-black text-slate-700">
                            {customer.total_visits}
                          </p>
                        </div>
                        <div className="flex-1 bg-brand-teal/10 rounded-xl p-3 text-center">
                          <p className="text-xs font-semibold text-brand-teal mb-1">
                            Last Visit
                          </p>
                          <p className="text-xs font-bold text-slate-700">
                            {customer.last_visit
                              ? new Date(
                                  customer.last_visit,
                                ).toLocaleDateString("id-ID")
                              : "Belum ada"}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table View */}
              <table className="w-full hidden md:table table-brutalist">
                <thead>
                  <tr className="text-left">
                    <th className="px-6 py-4 text-[11px] font-black uppercase tracking-wider">
                      Profil Pelanggan
                    </th>
                    <th className="px-6 py-4 text-[11px] font-black uppercase tracking-wider">
                      Tier & Poin
                    </th>
                    <th className="px-6 py-4 text-[11px] font-black uppercase tracking-wider">
                      Kunjungan
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {paginatedCustomers.map((customer) => {
                    const customerName =
                      customer.full_name || customer.name || "Unknown";
                    const customerPhone =
                      customer.whatsapp_number ||
                      customer.whatsapp ||
                      customer.phone ||
                      "-";
                    return (
                      <tr
                        key={customer.id}
                        className="group hover:bg-slate-50/80 transition-all"
                      >
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="h-10 w-10 bg-gradient-to-br from-slate-200 to-slate-100 rounded-full flex items-center justify-center font-black text-slate-500">
                              {customerName.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-bold text-slate-800 text-sm">
                                {customerName}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {customerPhone}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-3 py-1 rounded-full text-[10px] font-black border ${getTierColor(
                                customer.tier,
                              )}`}
                            >
                              {customer.tier?.toUpperCase() || "BRONZE"}
                            </span>
                            <span className="text-xs font-bold text-slate-600">
                              {customer.total_points || 0} Poin
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-5">
                          <p className="text-xs text-slate-500">
                            {customer.last_visit
                              ? new Date(
                                  customer.last_visit,
                                ).toLocaleDateString("id-ID")
                              : "Belum ada"}
                          </p>
                          <p className="text-[10px] text-slate-400 mt-0.5">
                            {customer.total_visits} Kunjungan
                          </p>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between p-4 md:p-6 border-t border-slate-100 bg-slate-50/30">
                  <p className="text-sm text-slate-500">
                    Menampilkan {(currentPage - 1) * ITEMS_PER_PAGE + 1}-
                    {Math.min(
                      currentPage * ITEMS_PER_PAGE,
                      filteredCustomers.length,
                    )}{" "}
                    dari {filteredCustomers.length}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-sm font-bold text-slate-700 px-3">
                      {currentPage} / {totalPages}
                    </span>
                    <button
                      onClick={() =>
                        setCurrentPage((p) => Math.min(totalPages, p + 1))
                      }
                      disabled={currentPage === totalPages}
                      className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="p-12 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-slate-500 font-semibold">
                {searchTerm || tierFilter !== "ALL"
                  ? "Tidak ada pelanggan yang sesuai"
                  : "Belum ada pelanggan"}
              </p>
              <p className="text-sm text-slate-400 mt-2">
                {isOwner
                  ? "Kasir dapat menambahkan pelanggan baru saat transaksi"
                  : "Tambahkan pelanggan pertama Anda untuk memulai program loyalitas"}
              </p>
              {!isOwner && (
                <button
                  onClick={() => setShowAddCustomer(true)}
                  className="mt-6 px-6 py-3 bg-emerald-600 text-white rounded-2xl font-bold text-sm shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all inline-flex items-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  Tambah Pelanggan Pertama
                </button>
              )}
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
          storeId={storeId}
        />
      )}
    </div>
  );
}
