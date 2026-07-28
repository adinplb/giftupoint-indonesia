import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X, Check, Building, Receipt, ArrowRight, ArrowLeft, Landmark, Copy, Eye, EyeOff, Upload, Mail, MessageCircle
} from 'lucide-react';
import api, { surveyAPI, registrationAPI } from '../services/api';
import useAuthStore from '../stores/authStore';

interface RegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialPlanId?: string;
}

const STORE_CATEGORIES = [
  { value: 'coffee_bakery', label: 'Cafe / Kopi & Bakeri' },
  { value: 'general_retail', label: 'Retail Umum' },
  { value: 'salon_barbershop', label: 'Salon / Barbershop' },
  { value: 'laundry_garment', label: 'Laundry / Pakaian' },
  { value: 'bookstore', label: 'Toko Buku' },
  { value: 'beauty_personal', label: 'Kecantikan & Perawatan' },
  { value: 'meat_grocery', label: 'Sembako / Daging' },
  { value: 'restaurant', label: 'Restoran / Warung Makan' },
  { value: 'other', label: 'Lainnya' },
];

const GOALS_OPTIONS = [
  { id: 'visit', label: 'Tingkatkan kunjungan balik' },
  { id: 'data', label: 'Kelola data pelanggan' },
  { id: 'promo', label: 'Promo via WhatsApp' },
  { id: 'churn', label: 'Kurangi pelanggan hilang' },
  { id: 'revenue', label: 'Naikan omzet' },
];

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white py-2 px-3 text-sm text-slate-950 placeholder-slate-400 focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none';
const labelClass = 'block text-xs font-bold text-slate-700 mb-1';

function FieldError({ msg }: { msg?: string }) {
  if (!msg) return null;
  return <p className="mt-1 text-xs text-red-500 font-medium">{msg}</p>;
}

interface SelectWithOtherProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  otherValue: string;
  onOtherChange: (value: string) => void;
  error?: string;
}

function SelectWithOther({ label, placeholder, value, onChange, options, otherValue, onOtherChange, error }: SelectWithOtherProps) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={inputClass}>
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {value === 'Lainnya' && (
        <input
          type="text"
          value={otherValue}
          onChange={(e) => onOtherChange(e.target.value)}
          placeholder="Tulis jawaban Anda..."
          className={`${inputClass} mt-2`}
        />
      )}
      <FieldError msg={error} />
    </div>
  );
}

export default function RegistrationModal({ isOpen, onClose, initialPlanId }: RegistrationModalProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [plans, setPlans] = useState<any[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState(initialPlanId || '');

  // Step 1: Profil Bisnis + akun
  const [businessName, setBusinessName] = useState('');
  const [businessCategory, setBusinessCategory] = useState('');
  const [businessAge, setBusinessAge] = useState('');
  const [monthlyRevenue, setMonthlyRevenue] = useState('');
  const [avgTransactionValue, setAvgTransactionValue] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Step 2: Situasi Saat Ini
  const [peakHours, setPeakHours] = useState('');
  const [customerSegment, setCustomerSegment] = useState('');
  const [previousLoyalty, setPreviousLoyalty] = useState('');
  const [posSystem, setPosSystem] = useState('');
  const [promotionActivity, setPromotionActivity] = useState('');

  // Step 3: Tujuan & Harapan + pembayaran
  const [goals, setGoals] = useState<string[]>([]);
  const [loyaltyTarget, setLoyaltyTarget] = useState('');
  const [revenueExpectation, setRevenueExpectation] = useState('');
  const [referralSource, setReferralSource] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofFileName, setProofFileName] = useState('');
  const [copied, setCopied] = useState(false);

  const [otherValues, setOtherValues] = useState<Record<string, string>>({});
  const setOtherValue = (field: string, value: string) => setOtherValues((prev) => ({ ...prev, [field]: value }));

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [paymentRequired, setPaymentRequired] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);

  useEffect(() => {
    if (isOpen) {
      api.get('/quota/plans').then((res: any) => setPlans(res.data || []));
      if (initialPlanId) setSelectedPlanId(initialPlanId);
    }
  }, [isOpen, initialPlanId]);

  useEffect(() => {
    if (!isOpen) {
      setStep(1);
      setBusinessName(''); setBusinessCategory(''); setBusinessAge(''); setMonthlyRevenue(''); setAvgTransactionValue('');
      setOwnerName(''); setWhatsappNumber(''); setEmail(''); setPassword('');
      setPeakHours(''); setCustomerSegment(''); setPreviousLoyalty(''); setPosSystem(''); setPromotionActivity('');
      setGoals([]); setLoyaltyTarget(''); setRevenueExpectation(''); setReferralSource(''); setAdditionalNotes('');
      setProofFile(null); setProofFileName('');
      setOtherValues({});
      setErrors({}); setSubmitError(''); setIsSubmitting(false); setPaymentRequired(false); setShowConsentModal(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const selectedPlan = plans.find((p) => p.id === selectedPlanId);
  const toggleGoal = (id: string) => {
    setGoals((prev) => (prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]));
  };

  const copyAccountNumber = () => {
    navigator.clipboard?.writeText('1884353429');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Resolves the actual value for a "Lainnya"-capable field: the manual input if "Lainnya" was chosen, otherwise the select value.
  const resolveValue = (field: string, value: string) => (value === 'Lainnya' ? (otherValues[field] || '') : value);

  const checkOtherField = (field: string, value: string, e: Record<string, string>) => {
    if (value === 'Lainnya' && !otherValues[field]?.trim()) {
      e[field] = 'Isi jawaban manual Anda';
      return true;
    }
    return false;
  };

  const validateStep1 = () => {
    const e: Record<string, string> = {};
    if (!selectedPlanId) e.plan = 'Pilih salah satu paket kuota';
    if (!businessName.trim()) e.businessName = 'Wajib diisi';
    if (!businessCategory) e.businessCategory = 'Wajib diisi';
    else if (businessCategory === 'other' && !otherValues.businessCategory?.trim()) e.businessCategory = 'Isi jawaban manual Anda';
    if (!businessAge) e.businessAge = 'Wajib diisi';
    else checkOtherField('businessAge', businessAge, e);
    if (!monthlyRevenue) e.monthlyRevenue = 'Wajib diisi';
    else checkOtherField('monthlyRevenue', monthlyRevenue, e);
    if (!avgTransactionValue) e.avgTransactionValue = 'Wajib diisi';
    else checkOtherField('avgTransactionValue', avgTransactionValue, e);
    if (!ownerName.trim()) e.ownerName = 'Wajib diisi';
    const digits = whatsappNumber.replace(/\D/g, '');
    if (!digits || digits.length < 9) e.whatsappNumber = 'Minimal 9 digit';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Format email tidak valid';
    if (password.length < 6) e.password = 'Minimal 6 karakter';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep2 = () => {
    const e: Record<string, string> = {};
    if (!peakHours) e.peakHours = 'Wajib diisi';
    else checkOtherField('peakHours', peakHours, e);
    if (!customerSegment) e.customerSegment = 'Wajib diisi';
    else checkOtherField('customerSegment', customerSegment, e);
    if (!previousLoyalty) e.previousLoyalty = 'Wajib diisi';
    else checkOtherField('previousLoyalty', previousLoyalty, e);
    if (!posSystem) e.posSystem = 'Wajib diisi';
    else checkOtherField('posSystem', posSystem, e);
    if (!promotionActivity) e.promotionActivity = 'Wajib diisi';
    else checkOtherField('promotionActivity', promotionActivity, e);
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const validateStep3 = () => {
    const e: Record<string, string> = {};
    if (goals.length === 0) e.goals = 'Pilih minimal satu tujuan';
    if (!loyaltyTarget) e.loyaltyTarget = 'Wajib diisi';
    else checkOtherField('loyaltyTarget', loyaltyTarget, e);
    if (!revenueExpectation) e.revenueExpectation = 'Wajib diisi';
    else checkOtherField('revenueExpectation', revenueExpectation, e);
    if (!referralSource) e.referralSource = 'Wajib diisi';
    else checkOtherField('referralSource', referralSource, e);
    if (!proofFile) e.proof = 'Unggah bukti transfer terlebih dahulu';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext1 = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (validateStep1()) setStep(2);
  };
  const handleNext2 = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (validateStep2()) setStep(3);
  };

  const formatPhone = (p: string) => {
    const c = p.replace(/\D/g, '');
    if (c.startsWith('0')) return '62' + c.slice(1);
    if (c.startsWith('62')) return c;
    return '62' + c;
  };

  const handleSubmitClick = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (validateStep3()) setShowConsentModal(true);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    setSubmitError('');
    try {
      let surveyResponseId: string | undefined;
      try {
        const surveyRes = await surveyAPI.submit({
          whatsapp_number: formatPhone(whatsappNumber),
          email,
          business_name: businessName,
          business_category: businessCategory === 'other' ? (otherValues.businessCategory || '') : businessCategory,
          business_age: resolveValue('businessAge', businessAge),
          monthly_revenue: resolveValue('monthlyRevenue', monthlyRevenue),
          avg_transaction_value: resolveValue('avgTransactionValue', avgTransactionValue),
          peak_hours: resolveValue('peakHours', peakHours),
          customer_segment: resolveValue('customerSegment', customerSegment),
          previous_loyalty: resolveValue('previousLoyalty', previousLoyalty),
          pos_system: resolveValue('posSystem', posSystem),
          promotion_activity: resolveValue('promotionActivity', promotionActivity),
          goals,
          loyalty_target: resolveValue('loyaltyTarget', loyaltyTarget),
          revenue_expectation: resolveValue('revenueExpectation', revenueExpectation),
          referral_source: resolveValue('referralSource', referralSource),
          additional_notes: additionalNotes || '',
          submitted_at: new Date().toISOString(),
        });
        surveyResponseId = surveyRes?.data?.id;
      } catch {
        // Survey submission failing should not block registration itself.
      }

      const registerOwner = useAuthStore.getState().registerOwner;
      const result = await registerOwner({
        full_name: ownerName,
        coffee_shop_name: businessName,
        store_category: businessCategory,
        whatsapp_number: formatPhone(whatsappNumber),
        email,
        password,
        survey_response_id: surveyResponseId,
        selected_plan_id: selectedPlanId,
      });

      if (!result.success) {
        setSubmitError(result.error || 'Pendaftaran gagal, coba lagi.');
        setIsSubmitting(false);
        return;
      }

      if (result.paymentVerificationRequired && proofFile) {
        const fileDataUrl: string = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(proofFile);
        });
        await registrationAPI.uploadPaymentProof(result.userId, {
          file_name: proofFile.name,
          file_url: fileDataUrl,
        });
        setPaymentRequired(true);
      }

      setStep(4);
    } catch (err: any) {
      setSubmitError(err?.response?.data?.detail || 'Terjadi kesalahan. Coba lagi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepMeta: Record<number, { title: string; subtitle: string }> = {
    1: { title: 'Step 1 : Profil Bisnis', subtitle: 'Masukkan data identitas bisnis Anda' },
    2: { title: 'Step 2 : Situasi Saat Ini', subtitle: 'Ketahui kondisi operasional bisnis Anda' },
    3: { title: 'Step 3 : Tujuan & Harapan', subtitle: 'Harapan Anda & bukti pembayaran' },
    4: { title: 'Pendaftaran Terkirim', subtitle: 'Satu langkah lagi menuju dashboard Anda' },
  };

  return (
    <>
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
        />

        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 20 }}
          transition={{ type: 'spring', duration: 0.5 }}
          className="relative z-10 w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center space-x-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                <Receipt className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-poppins text-base font-black text-slate-900">{stepMeta[step].title}</h3>
                <p className="text-[11px] text-slate-500">{stepMeta[step].subtitle}</p>
              </div>
            </div>
            <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Progress Bar */}
          {step < 4 && (
            <div className="bg-slate-50 border-b border-slate-100 px-6 py-3">
              <div className="flex justify-between items-center text-[10px] font-bold text-slate-400 mb-1.5">
                <span>ALUR PENDAFTARAN & PEMBELIAN</span>
                <span className="text-brand-primary">Langkah {step} dari 3</span>
              </div>
              <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-purple-500 to-brand-primary"
                  initial={{ width: '0%' }}
                  animate={{ width: `${(step / 3) * 100}%` }}
                  transition={{ duration: 0.3 }}
                />
              </div>
            </div>
          )}

          {/* Content */}
          <div className="p-6 max-h-[65vh] overflow-y-auto">

            {/* STEP 1 */}
            {step === 1 && (
              <form onSubmit={handleNext1} className="space-y-4">
                <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-4 space-y-2">
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-brand-primary">
                    PILIHAN PAKET LAYANAN
                  </label>
                  <select
                    value={selectedPlanId}
                    onChange={(e) => setSelectedPlanId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 px-3 text-sm text-slate-950 font-bold focus:border-brand-primary focus:ring-1 focus:ring-brand-primary outline-none cursor-pointer"
                  >
                    <option value="">Pilih paket...</option>
                    {plans.filter((p) => p.id !== 'enterprise').map((p) => (
                      <option key={p.id} value={p.id}>
                        Paket {p.name} - Rp {new Intl.NumberFormat('id-ID').format(p.price)} ({p.quota} Token)
                      </option>
                    ))}
                  </select>
                  {selectedPlan && (
                    <div className="flex justify-between items-center pt-2 border-t border-slate-200/50 text-[11px] text-slate-500">
                      <span>Kuota {selectedPlan.quota} Token &middot; Masa Aktif {selectedPlan.active_days} Hari</span>
                      <span className="text-sm font-black text-brand-primary">Rp {new Intl.NumberFormat('id-ID').format(selectedPlan.price)}</span>
                    </div>
                  )}
                  <FieldError msg={errors.plan} />
                </div>

                <div>
                  <label className={labelClass}>Nama Bisnis</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"><Building className="h-4 w-4" /></span>
                    <input type="text" value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Contoh: Kopi Nusantara" className={`${inputClass} pl-9`} />
                  </div>
                  <FieldError msg={errors.businessName} />
                </div>

                <div>
                  <label className={labelClass}>Kategori Bisnis</label>
                  <select value={businessCategory} onChange={(e) => setBusinessCategory(e.target.value)} className={inputClass}>
                    <option value="">Pilih kategori...</option>
                    {STORE_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                  {businessCategory === 'other' && (
                    <input
                      type="text"
                      value={otherValues.businessCategory || ''}
                      onChange={(e) => setOtherValue('businessCategory', e.target.value)}
                      placeholder="Tulis jawaban Anda..."
                      className={`${inputClass} mt-2`}
                    />
                  )}
                  <FieldError msg={errors.businessCategory} />
                </div>

                <SelectWithOther
                  label="Lama Bisnis Berjalan"
                  placeholder="Pilih durasi..."
                  value={businessAge}
                  onChange={setBusinessAge}
                  options={['<1 tahun', '1–2 tahun', '3–5 tahun', '>5 tahun', 'Lainnya'].map((o) => ({ value: o, label: o }))}
                  otherValue={otherValues.businessAge || ''}
                  onOtherChange={(v) => setOtherValue('businessAge', v)}
                  error={errors.businessAge}
                />

                <SelectWithOther
                  label="Rata-rata Omzet Bulanan"
                  placeholder="Pilih kisaran omzet..."
                  value={monthlyRevenue}
                  onChange={setMonthlyRevenue}
                  options={['<5jt', '5–20jt', '20–50jt', '50–100jt', '>100jt', 'Lainnya'].map((o) => ({ value: o, label: o }))}
                  otherValue={otherValues.monthlyRevenue || ''}
                  onOtherChange={(v) => setOtherValue('monthlyRevenue', v)}
                  error={errors.monthlyRevenue}
                />

                <SelectWithOther
                  label="Nilai Transaksi per Pelanggan"
                  placeholder="Pilih kisaran nilai..."
                  value={avgTransactionValue}
                  onChange={setAvgTransactionValue}
                  options={['<20rb', '20–50rb', '50–100rb', '>100rb', 'Lainnya'].map((o) => ({ value: o, label: o }))}
                  otherValue={otherValues.avgTransactionValue || ''}
                  onOtherChange={(v) => setOtherValue('avgTransactionValue', v)}
                  error={errors.avgTransactionValue}
                />

                <div className="pt-2 border-t border-slate-100 space-y-4">
                  <div>
                    <label className={labelClass}>Nama Pemilik Bisnis</label>
                    <input type="text" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Nama lengkap Anda" className={inputClass} />
                    <FieldError msg={errors.ownerName} />
                  </div>

                  <div>
                    <label className={labelClass}>Nomor WhatsApp Yang Bisa Dihubungi</label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">62</span>
                      <input
                        type="tel"
                        value={whatsappNumber}
                        onChange={(e) => setWhatsappNumber(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder="8123456789"
                        className={`${inputClass} pl-9`}
                      />
                    </div>
                    <FieldError msg={errors.whatsappNumber} />
                  </div>

                  <div>
                    <label className={labelClass}>Email Aktif</label>
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@bisnis.com" className={inputClass} />
                    <FieldError msg={errors.email} />
                  </div>

                  <div>
                    <label className={labelClass}>Password</label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Minimal 6 karakter"
                        className={inputClass}
                      />
                      <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-primary">
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <FieldError msg={errors.password} />
                  </div>
                </div>

                <div className="pt-4 flex justify-end">
                  <button type="submit" className="w-full sm:w-auto flex items-center justify-center rounded-xl bg-brand-primary px-6 py-3 text-xs font-bold text-white shadow-lg shadow-brand-primary/10 hover:bg-brand-primary-hover transition-colors">
                    Lanjut <ArrowRight className="ml-1.5 h-4 w-4" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 2 */}
            {step === 2 && (
              <form onSubmit={handleNext2} className="space-y-4">
                <SelectWithOther
                  label="Jam / Periode Ramai"
                  placeholder="Pilih periode..."
                  value={peakHours}
                  onChange={setPeakHours}
                  options={['Pagi', 'Siang', 'Sore', 'Malam', 'Weekend', 'Lainnya'].map((o) => ({ value: o, label: o }))}
                  otherValue={otherValues.peakHours || ''}
                  onOtherChange={(v) => setOtherValue('peakHours', v)}
                  error={errors.peakHours}
                />

                <SelectWithOther
                  label="Segmen Pelanggan Utama"
                  placeholder="Pilih segmen..."
                  value={customerSegment}
                  onChange={setCustomerSegment}
                  options={['Mahasiswa', 'Pekerja Kantoran', 'Ibu Rumah Tangga', 'Campuran', 'Lainnya'].map((o) => ({ value: o, label: o }))}
                  otherValue={otherValues.customerSegment || ''}
                  onOtherChange={(v) => setOtherValue('customerSegment', v)}
                  error={errors.customerSegment}
                />

                <SelectWithOther
                  label="Program Loyalitas Sebelumnya"
                  placeholder="Pilih opsi..."
                  value={previousLoyalty}
                  onChange={setPreviousLoyalty}
                  options={['Manual (stamp/kartu)', 'Via POS', 'Belum ada', 'Lainnya'].map((o) => ({ value: o, label: o }))}
                  otherValue={otherValues.previousLoyalty || ''}
                  onOtherChange={(v) => setOtherValue('previousLoyalty', v)}
                  error={errors.previousLoyalty}
                />

                <SelectWithOther
                  label="Sistem Kasir / POS"
                  placeholder="Pilih sistem kasir..."
                  value={posSystem}
                  onChange={setPosSystem}
                  options={['Moka', 'Majoo', 'Kasir Pintar', 'Manual', 'Lainnya'].map((o) => ({ value: o, label: o }))}
                  otherValue={otherValues.posSystem || ''}
                  onOtherChange={(v) => setOtherValue('posSystem', v)}
                  error={errors.posSystem}
                />

                <SelectWithOther
                  label="Kegiatan Promosi"
                  placeholder="Pilih opsi..."
                  value={promotionActivity}
                  onChange={setPromotionActivity}
                  options={['Rutin', 'Tidak konsisten', 'Belum ada', 'Lainnya'].map((o) => ({ value: o, label: o }))}
                  otherValue={otherValues.promotionActivity || ''}
                  onOtherChange={(v) => setOtherValue('promotionActivity', v)}
                  error={errors.promotionActivity}
                />

                <div className="pt-4 flex justify-between space-x-3">
                  <button type="button" onClick={() => setStep(1)} className="flex-1 py-2.5 text-xs font-bold border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition-colors">
                    Kembali
                  </button>
                  <button type="submit" className="flex-1 flex items-center justify-center py-2.5 text-xs font-bold bg-brand-primary text-white rounded-xl hover:bg-brand-primary-hover transition-colors">
                    Lanjut <ArrowRight className="ml-1 h-3.5 w-3.5" />
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3 */}
            {step === 3 && (
              <form onSubmit={handleSubmitClick} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Yang Ingin Dicapai (pilih semua yang sesuai)
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {GOALS_OPTIONS.map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleGoal(g.id)}
                        className={`flex items-center space-x-2.5 p-2.5 rounded-xl border text-xs font-bold transition-all text-left ${
                          goals.includes(g.id) ? 'border-brand-primary bg-brand-primary/10 text-brand-primary' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className={`h-4 w-4 rounded flex items-center justify-center border ${goals.includes(g.id) ? 'border-brand-primary bg-brand-primary text-white' : 'border-slate-300'}`}>
                          {goals.includes(g.id) && <Check className="h-3 w-3" />}
                        </div>
                        <span>{g.label}</span>
                      </button>
                    ))}
                  </div>
                  <FieldError msg={errors.goals} />
                </div>

                <SelectWithOther
                  label="Target Kenaikan Pelanggan Setia"
                  placeholder="Pilih target..."
                  value={loyaltyTarget}
                  onChange={setLoyaltyTarget}
                  options={['Sedikit tapi konsisten', 'Cukup signifikan', 'Sebesar mungkin', 'Lainnya'].map((o) => ({ value: o, label: o }))}
                  otherValue={otherValues.loyaltyTarget || ''}
                  onOtherChange={(v) => setOtherValue('loyaltyTarget', v)}
                  error={errors.loyaltyTarget}
                />

                <SelectWithOther
                  label="Ekspektasi Kenaikan Omzet (3 bulan)"
                  placeholder="Pilih ekspektasi..."
                  value={revenueExpectation}
                  onChange={setRevenueExpectation}
                  options={['<10%', '10–25%', '25–50%', '>50%', 'Lainnya'].map((o) => ({ value: o, label: o }))}
                  otherValue={otherValues.revenueExpectation || ''}
                  onOtherChange={(v) => setOtherValue('revenueExpectation', v)}
                  error={errors.revenueExpectation}
                />

                <SelectWithOther
                  label="Dari Mana Tahu GiftuPoint"
                  placeholder="Pilih sumber..."
                  value={referralSource}
                  onChange={setReferralSource}
                  options={['Instagram/TikTok', 'Rekomendasi teman', 'Google Search', 'Event/Komunitas', 'Lainnya'].map((o) => ({ value: o, label: o }))}
                  otherValue={otherValues.referralSource || ''}
                  onOtherChange={(v) => setOtherValue('referralSource', v)}
                  error={errors.referralSource}
                />

                <div>
                  <label className={labelClass}>Harapan / Pertanyaan (opsional)</label>
                  <textarea
                    value={additionalNotes}
                    onChange={(e) => setAdditionalNotes(e.target.value)}
                    placeholder="Contoh: Apakah bisa diintegrasikan dengan printer struk bluetooth?"
                    className={`${inputClass} h-16 resize-none`}
                  />
                </div>

                {/* Metode Pembayaran */}
                <div className="border-t border-slate-100 pt-4">
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    Metode Pembayaran
                  </label>
                  <div className="rounded-xl border border-brand-primary bg-brand-primary/5 p-3.5 space-y-2">
                    <div className="flex items-center space-x-2.5">
                      <Landmark className="h-5 w-5 text-brand-primary shrink-0" />
                      <div>
                        <p className="text-xs font-bold text-slate-800">Transfer Bank BNI</p>
                        <p className="text-[10px] text-slate-500">Manual — diverifikasi tim GiftuPoint</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={copyAccountNumber}
                      className="w-full flex items-center justify-between rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2"
                    >
                      <span className="font-mono text-sm font-extrabold text-slate-900">1884353429</span>
                      <span className="flex items-center gap-1 text-[10px] font-bold text-brand-primary">
                        <Copy className="h-3 w-3" /> {copied ? 'Tersalin!' : 'Salin'}
                      </span>
                    </button>
                    <p className="text-[10px] text-slate-500">a.n Muhammad Adin Palimbani</p>
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Unggah Bukti Transfer</label>
                  <label className="flex items-center justify-center gap-2 w-full rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/50 py-4 text-xs font-semibold text-slate-500 cursor-pointer hover:border-brand-primary hover:text-brand-primary transition-colors">
                    <Upload className="h-4 w-4" />
                    {proofFileName || 'Klik untuk pilih file (JPG/PNG/PDF)'}
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0] || null;
                        setProofFile(f);
                        setProofFileName(f?.name || '');
                      }}
                    />
                  </label>
                  <FieldError msg={errors.proof} />
                </div>

                {submitError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-600 font-medium">
                    {submitError}
                  </div>
                )}

                <div className="pt-4 flex justify-between space-x-3">
                  <button type="button" onClick={() => setStep(2)} className="flex-1 py-2.5 text-xs font-bold border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition-colors">
                    Kembali
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 flex items-center justify-center py-2.5 text-xs font-bold bg-brand-primary text-white rounded-xl hover:bg-brand-primary-hover transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? 'Mengirim...' : <>Daftar & Kirim Bukti <ArrowRight className="ml-1 h-3.5 w-3.5" /></>}
                  </button>
                </div>
              </form>
            )}

            {/* STEP 4: Selesai */}
            {step === 4 && (
              <div className="flex flex-col items-center text-center space-y-5 py-4">
                <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <Check className="h-6 w-6" />
                </div>

                <div className="space-y-2">
                  <div className="inline-flex items-center space-x-1.5 bg-emerald-50 text-emerald-800 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border border-emerald-100">
                    <Mail className="h-3 w-3 text-emerald-600" />
                    <span>Pendaftaran Diterima</span>
                  </div>
                  <h3 className="font-poppins text-lg font-black text-slate-900">
                    Terima Kasih, {ownerName || 'Merchant'}!
                  </h3>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                    Silahkan Melakukan Verifikasi Email, Kemudian Login Merchant. Akun Anda akan aktif setelah tim GiftuPoint memverifikasi bukti pembayaran Anda.
                  </p>
                </div>

                <div className="w-full rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-left space-y-1.5 text-xs">
                  <div className="flex items-start space-x-2">
                    <span className="h-4 w-4 rounded-full bg-brand-primary text-white text-[9px] font-black flex items-center justify-center shrink-0 mt-0.5">1</span>
                    <span className="text-slate-600">Cek email Anda dan klik tautan verifikasi.</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <span className="h-4 w-4 rounded-full bg-brand-primary text-white text-[9px] font-black flex items-center justify-center shrink-0 mt-0.5">2</span>
                    <span className="text-slate-600">Tim GiftuPoint akan segera memverifikasi bukti transfer Anda.</span>
                  </div>
                  <div className="flex items-start space-x-2">
                    <span className="h-4 w-4 rounded-full bg-brand-primary text-white text-[9px] font-black flex items-center justify-center shrink-0 mt-0.5">3</span>
                    <span className="text-slate-600">Setelah disetujui, login ke Dashboard Merchant dengan email &amp; password Anda.</span>
                  </div>
                </div>

                <a
                  href={`https://wa.me/6281255411444?text=${encodeURIComponent(
                    `Halo tim GiftuPoint, saya ${businessName || 'merchant baru'} (${ownerName || ''}) baru saja mendaftar dan mengirim bukti pembayaran. Mohon bantu verifikasi & aktivasi akun saya.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3 text-xs font-bold text-white shadow-lg hover:bg-emerald-700 transition-colors"
                >
                  <MessageCircle className="h-4 w-4" /> Hubungi Customer Service Giftu Untuk Percepat Aktivasi Akun
                </a>
              </div>
            )}

          </div>
        </motion.div>
      </div>
    </AnimatePresence>

    {/* Modal Konfirmasi Persetujuan Data */}
    <AnimatePresence>
      {showConsentModal && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowConsentModal(false)}
            className="fixed inset-0 z-[60] bg-slate-950/70 backdrop-blur-sm"
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', duration: 0.4 }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          >
            <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl text-center">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-primary/10 text-brand-primary">
                <Receipt className="h-6 w-6" />
              </div>
              <h3 className="font-poppins text-base font-black text-slate-900 mb-2">
                Persetujuan Penggunaan Data
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed mb-6">
                Data yang Anda isi akan disimpan dan digunakan secara aman oleh tim GiftuPoint untuk memahami kondisi dan kebutuhan bisnis Anda, sehingga kami dapat membangun fitur yang benar-benar sesuai dengan kebutuhan Anda. Data ini tidak akan dibagikan ke pihak ketiga tanpa izin Anda.
              </p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowConsentModal(false)}
                  className="flex-1 py-2.5 text-xs font-bold border border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => { setShowConsentModal(false); handleSubmit(); }}
                  className="flex-1 py-2.5 text-xs font-bold bg-brand-primary text-white rounded-xl hover:bg-brand-primary-hover transition-colors"
                >
                  Iya, Saya Setuju
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
    </>
  );
}
