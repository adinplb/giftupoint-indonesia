import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Clipboard, Target, CheckCircle, Zap, ChevronRight, ChevronLeft, Eye, EyeOff, Key } from 'lucide-react';
import { surveyAPI } from '../services/api';
import useAuthStore from '../stores/authStore';

const STEP_XP = { 0: 0, 1: 25, 2: 50, 3: 75, 4: 100 };

const GOALS_OPTIONS = [
  'Tingkatkan kunjungan balik',
  'Kelola data pelanggan',
  'Promo via WhatsApp',
  'Kurangi pelanggan hilang',
  'Naikan omzet',
];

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

const INITIAL_ANSWERS = {
  businessName: '',
  businessCategory: '',
  businessCategoryOther: '',
  businessAge: '',
  monthlyRevenue: '',
  avgTransactionValue: '',
  peakHours: '',
  customerSegment: '',
  previousLoyalty: '',
  posSystem: '',
  posSystemOther: '',
  promotionActivity: '',
  goals: [],
  loyaltyTarget: '',
  revenueExpectation: '',
  referralSource: '',
  referralSourceOther: '',
  additionalNotes: '',
};

const STEP1_REQUIRED = ['businessName', 'businessCategory', 'businessAge', 'monthlyRevenue', 'avgTransactionValue'];
const STEP2_REQUIRED = ['peakHours', 'customerSegment', 'previousLoyalty', 'posSystem', 'promotionActivity'];
const STEP3_REQUIRED = ['goals', 'loyaltyTarget', 'revenueExpectation', 'referralSource'];

function XPBar({ xp }) {
  return (
    <div className="mb-6">
      <div className="flex justify-between items-center mb-1.5">
        <span className="text-xs font-bold text-slate-500 flex items-center gap-1">
          <Zap className="w-3 h-3 text-brand-purple" /> XP Progress
        </span>
        <span className="text-xs font-black text-brand-purple">{xp}/100</span>
      </div>
      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-brand-purple to-violet-400 rounded-full"
          initial={false}
          animate={{ width: `${xp}%` }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

function StepIndicator({ current }) {
  return (
    <div className="flex items-center justify-center gap-2 mb-6">
      {[1, 2, 3].map((step) => (
        <div key={step} className="flex items-center gap-2">
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black transition-all ${
              current > step
                ? 'bg-brand-purple text-white'
                : current === step
                ? 'bg-brand-purple text-white ring-4 ring-brand-purple/20'
                : 'bg-slate-100 text-slate-400'
            }`}
          >
            {current > step ? <CheckCircle className="w-4 h-4" /> : step}
          </div>
          {step < 3 && (
            <div className={`w-8 h-0.5 rounded-full ${current > step ? 'bg-brand-purple' : 'bg-slate-100'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

function RegisterStepIndicator() {
  return (
    <div className="flex items-center justify-center gap-2 mb-6">
      {[1, 2, 3].map((step) => (
        <div key={step} className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-black bg-brand-purple text-white">
            <CheckCircle className="w-4 h-4" />
          </div>
          <div className="w-8 h-0.5 rounded-full bg-brand-purple" />
        </div>
      ))}
      <span className="text-xs font-black text-brand-purple bg-brand-purple/10 px-3 py-1 rounded-full">
        Register
      </span>
    </div>
  );
}

function FieldError({ msg }) {
  if (!msg) return null;
  return <p className="mt-1 text-xs text-red-500 font-medium">{msg}</p>;
}

const inputClass =
  'w-full px-3 py-2.5 bg-slate-50 border-2 border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-purple focus:border-brand-purple outline-none text-sm text-slate-800 transition-all';
const errorInputClass =
  'w-full px-3 py-2.5 bg-red-50 border-2 border-red-300 rounded-xl focus:ring-2 focus:ring-red-400 focus:border-red-400 outline-none text-sm text-slate-800 transition-all';

function Field({ label, error, children }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-slate-700 mb-1.5">{label}</label>
      {children}
      <FieldError msg={error} />
    </div>
  );
}

// Dropdown + input manual jika pilih "Lainnya"
function SelectWithOther({ field, otherField, options, placeholder, answers, set, ic }) {
  const showOther = answers[field] === 'Lainnya';
  return (
    <div className="space-y-2">
      <select value={answers[field]} onChange={set(field)} className={ic(field)}>
        <option value="">{placeholder}</option>
        {options.map((o) => (
          <option key={o} value={o}>{o}</option>
        ))}
      </select>
      <AnimatePresence>
        {showOther && (
          <motion.input
            key="other-input"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            type="text"
            placeholder="Sebutkan..."
            value={answers[otherField]}
            onChange={set(otherField)}
            className={ic(otherField)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default function SurveyPage() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [xp, setXp] = useState(0);
  const [answers, setAnswers] = useState(INITIAL_ANSWERS);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Register form state
  const [regData, setRegData] = useState({
    coffeeShopName: '',
    storeCategory: 'coffee_bakery',
    ownerName: '',
    whatsappNumber: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [regErrors, setRegErrors] = useState({});
  const [isRegistering, setIsRegistering] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [ownerAccessCode, setOwnerAccessCode] = useState('');
  const [showAccessCodeModal, setShowAccessCodeModal] = useState(false);

  const set = (field) => (e) => setAnswers((prev) => ({ ...prev, [field]: e.target.value }));
  const setReg = (field) => (e) => setRegData((prev) => ({ ...prev, [field]: e.target.value }));

  const toggleGoal = (goal) => {
    setAnswers((prev) => {
      const goals = prev.goals.includes(goal)
        ? prev.goals.filter((g) => g !== goal)
        : [...prev.goals, goal];
      return { ...prev, goals };
    });
    setErrors((prev) => ({ ...prev, goals: '' }));
  };

  const validateStep = (step) => {
    const newErrors = {};
    const required = step === 1 ? STEP1_REQUIRED : step === 2 ? STEP2_REQUIRED : STEP3_REQUIRED;
    required.forEach((field) => {
      if (field === 'goals') {
        if (answers.goals.length === 0) newErrors.goals = 'Pilih minimal satu tujuan';
      } else if (!answers[field]) {
        newErrors[field] = 'Wajib diisi';
      }
    });
    if (step === 1 && answers.businessCategory === 'Lainnya' && !answers.businessCategoryOther.trim()) {
      newErrors.businessCategoryOther = 'Wajib diisi';
    }
    if (step === 2 && answers.posSystem === 'Lainnya' && !answers.posSystemOther.trim()) {
      newErrors.posSystemOther = 'Wajib diisi';
    }
    if (step === 3 && answers.referralSource === 'Lainnya' && !answers.referralSourceOther.trim()) {
      newErrors.referralSourceOther = 'Wajib diisi';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const buildFinalAnswers = () => {
    const final = { ...answers };
    if (final.businessCategory === 'Lainnya' && final.businessCategoryOther) {
      final.businessCategory = `Lainnya: ${final.businessCategoryOther}`;
    }
    if (final.posSystem === 'Lainnya' && final.posSystemOther) {
      final.posSystem = `Lainnya: ${final.posSystemOther}`;
    }
    if (final.referralSource === 'Lainnya' && final.referralSourceOther) {
      final.referralSource = `Lainnya: ${final.referralSourceOther}`;
    }
    return {
      business_name: final.businessName,
      business_category: final.businessCategory,
      business_age: final.businessAge,
      monthly_revenue: final.monthlyRevenue,
      avg_transaction_value: final.avgTransactionValue,
      peak_hours: final.peakHours,
      customer_segment: final.customerSegment,
      previous_loyalty: final.previousLoyalty,
      pos_system: final.posSystem,
      promotion_activity: final.promotionActivity,
      goals: final.goals,
      loyalty_target: final.loyaltyTarget,
      revenue_expectation: final.revenueExpectation,
      referral_source: final.referralSource,
      additional_notes: final.additionalNotes || '',
    };
  };

  const goNext = () => {
    if (!validateStep(currentStep)) return;
    const nextStep = currentStep + 1;
    setXp(STEP_XP[nextStep]);
    setCurrentStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = () => {
    const prevStep = currentStep - 1;
    setXp(STEP_XP[prevStep]);
    setCurrentStep(prevStep);
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async () => {
    if (!validateStep(3)) return;
    setIsSubmitting(true);
    try {
      await surveyAPI.submit({ ...buildFinalAnswers(), submitted_at: new Date().toISOString() });
    } catch {
      // Survey tidak memblok registrasi — lanjut meski gagal
    } finally {
      setIsSubmitting(false);
    }
    setXp(100);
    setCurrentStep(4);
    setTimeout(() => {
      setCurrentStep(5);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 2500);
  };

  const validateReg = () => {
    const e = {};
    if (!regData.coffeeShopName.trim()) e.coffeeShopName = 'Wajib diisi';
    if (!regData.ownerName.trim()) e.ownerName = 'Wajib diisi';
    const digits = regData.whatsappNumber.replace(/\D/g, '');
    if (!digits || digits.length < 9) e.whatsappNumber = 'Minimal 9 digit';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regData.email)) e.email = 'Format email tidak valid';
    if (regData.password.length < 6) e.password = 'Minimal 6 karakter';
    if (regData.password !== regData.confirmPassword) e.confirmPassword = 'Password tidak sama';
    setRegErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleRegister = async () => {
    if (!validateReg()) return;
    setIsRegistering(true);
    const formatPhone = (p) => {
      const c = p.replace(/\D/g, '');
      if (c.startsWith('0')) return '62' + c.slice(1);
      if (c.startsWith('62')) return c;
      return '62' + c;
    };
    try {
      const registerOwner = useAuthStore.getState().registerOwner;
      const result = await registerOwner({
        full_name: regData.ownerName,
        coffee_shop_name: regData.coffeeShopName,
        store_category: regData.storeCategory,
        whatsapp_number: formatPhone(regData.whatsappNumber),
        email: regData.email,
        password: regData.password,
      });
      if (result.success && result.accessCode) {
        setOwnerAccessCode(result.accessCode);
        setShowAccessCodeModal(true);
      } else {
        setRegErrors({ form: result.error || 'Pendaftaran gagal, coba lagi.' });
      }
    } catch {
      setRegErrors({ form: 'Terjadi kesalahan. Coba lagi.' });
    } finally {
      setIsRegistering(false);
    }
  };

  const ic = (field) => (errors[field] ? errorInputClass : inputClass);
  const icReg = (field) => (regErrors[field] ? errorInputClass : inputClass);

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-white to-purple-50 flex flex-col justify-center px-4 py-10">
      <div className="max-w-lg w-full mx-auto">
        {/* Logo */}
        <div className="flex justify-center mb-6">
          <img src="/img/logo-full-light.png" alt="GiftuPoint" className="h-10 w-auto" />
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-6 sm:p-8">
          {/* XP Bar */}
          {currentStep > 0 && currentStep < 4 && <XPBar xp={xp} />}
          {currentStep === 5 && <XPBar xp={100} />}

          {/* Step indicator */}
          {currentStep > 0 && currentStep < 4 && <StepIndicator current={currentStep} />}
          {currentStep === 5 && <RegisterStepIndicator />}

          <AnimatePresence mode="wait">
            {/* ── INTRO ── */}
            {currentStep === 0 && (
              <motion.div
                key="intro"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.25 }}
                className="text-center"
              >
                <div className="w-16 h-16 bg-brand-purple/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Clipboard className="w-8 h-8 text-brand-purple" />
                </div>
                <h1 className="text-2xl font-black text-slate-800 mb-2">Survey Profil Bisnis</h1>
                <p className="text-slate-500 text-sm mb-2">
                  Bantu kami memahami bisnis Anda agar program loyalitas yang kami rancang benar-benar sesuai kebutuhan.
                </p>
                <p className="text-xs text-slate-400 mb-8">
                  3 langkah singkat · ~3 menit · 100 XP menanti
                </p>
                <div className="flex flex-col gap-2 mb-6 text-left">
                  {[
                    { icon: Clipboard, text: 'Step 1 — Profil Bisnis' },
                    { icon: Target, text: 'Step 2 — Situasi Saat Ini' },
                    { icon: Zap, text: 'Step 3 — Tujuan & Harapan' },
                  ].map(({ icon: Icon, text }) => (
                    <div key={text} className="flex items-center gap-3 bg-slate-50 rounded-xl px-4 py-2.5">
                      <Icon className="w-4 h-4 text-brand-purple flex-shrink-0" />
                      <span className="text-sm font-semibold text-slate-700">{text}</span>
                    </div>
                  ))}
                </div>
                <button
                  onClick={() => { setCurrentStep(1); setXp(0); }}
                  className="w-full bg-brand-purple text-white font-black py-3.5 rounded-xl hover:bg-brand-purple/90 transition-all flex items-center justify-center gap-2 mb-3"
                >
                  Mulai Survey <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => navigate('/')}
                  className="w-full border-2 border-slate-200 text-slate-600 font-bold py-3 rounded-xl hover:border-slate-300 transition-all flex items-center justify-center gap-2 text-sm"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Kembali
                </button>
              </motion.div>
            )}

            {/* ── STEP 1: Profil Bisnis ── */}
            {currentStep === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <div className="flex items-center gap-2 mb-4">
                  <Clipboard className="w-5 h-5 text-brand-purple" />
                  <h2 className="text-lg font-black text-slate-800">Profil Bisnis</h2>
                </div>

                <Field label="Nama Bisnis" error={errors.businessName}>
                  <input
                    type="text"
                    placeholder="Contoh: Kopi Nusantara"
                    value={answers.businessName}
                    onChange={set('businessName')}
                    className={ic('businessName')}
                  />
                </Field>

                <Field label="Kategori Bisnis" error={errors.businessCategory || errors.businessCategoryOther}>
                  <SelectWithOther
                    field="businessCategory"
                    otherField="businessCategoryOther"
                    options={['Cafe', 'Restoran', 'Retail', 'Salon', 'Laundry', 'Lainnya']}
                    placeholder="Pilih kategori..."
                    answers={answers}
                    set={set}
                    ic={ic}
                  />
                </Field>

                <Field label="Lama Bisnis Berjalan" error={errors.businessAge}>
                  <select value={answers.businessAge} onChange={set('businessAge')} className={ic('businessAge')}>
                    <option value="">Pilih durasi...</option>
                    {['<1 tahun', '1–2 tahun', '3–5 tahun', '>5 tahun'].map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </Field>

                <Field label="Rata-rata Omzet Bulanan" error={errors.monthlyRevenue}>
                  <select value={answers.monthlyRevenue} onChange={set('monthlyRevenue')} className={ic('monthlyRevenue')}>
                    <option value="">Pilih kisaran omzet...</option>
                    {['<5jt', '5–20jt', '20–50jt', '50–100jt', '>100jt'].map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </Field>

                <Field label="Nilai Transaksi per Pelanggan" error={errors.avgTransactionValue}>
                  <select value={answers.avgTransactionValue} onChange={set('avgTransactionValue')} className={ic('avgTransactionValue')}>
                    <option value="">Pilih kisaran nilai...</option>
                    {['<20rb', '20–50rb', '50–100rb', '>100rb'].map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </Field>
              </motion.div>
            )}

            {/* ── STEP 2: Situasi Saat Ini ── */}
            {currentStep === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <div className="flex items-center gap-2 mb-4">
                  <Target className="w-5 h-5 text-brand-purple" />
                  <h2 className="text-lg font-black text-slate-800">Situasi Saat Ini</h2>
                </div>

                <Field label="Jam / Periode Ramai" error={errors.peakHours}>
                  <select value={answers.peakHours} onChange={set('peakHours')} className={ic('peakHours')}>
                    <option value="">Pilih periode...</option>
                    {['Pagi', 'Siang', 'Sore', 'Malam', 'Weekend'].map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </Field>

                <Field label="Segmen Pelanggan Utama" error={errors.customerSegment}>
                  <select value={answers.customerSegment} onChange={set('customerSegment')} className={ic('customerSegment')}>
                    <option value="">Pilih segmen...</option>
                    {['Mahasiswa', 'Pekerja Kantoran', 'Ibu Rumah Tangga', 'Campuran'].map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </Field>

                <Field label="Program Loyalitas Sebelumnya" error={errors.previousLoyalty}>
                  <select value={answers.previousLoyalty} onChange={set('previousLoyalty')} className={ic('previousLoyalty')}>
                    <option value="">Pilih opsi...</option>
                    {['Manual (stamp/kartu)', 'Via POS', 'Belum ada'].map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </Field>

                <Field label="Sistem Kasir / POS" error={errors.posSystem || errors.posSystemOther}>
                  <SelectWithOther
                    field="posSystem"
                    otherField="posSystemOther"
                    options={['Moka', 'Majoo', 'Kasir Pintar', 'Manual', 'Lainnya']}
                    placeholder="Pilih sistem kasir..."
                    answers={answers}
                    set={set}
                    ic={ic}
                  />
                </Field>

                <Field label="Kegiatan Promosi" error={errors.promotionActivity}>
                  <select value={answers.promotionActivity} onChange={set('promotionActivity')} className={ic('promotionActivity')}>
                    <option value="">Pilih opsi...</option>
                    {['Rutin', 'Tidak konsisten', 'Belum ada'].map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </Field>
              </motion.div>
            )}

            {/* ── STEP 3: Tujuan & Harapan ── */}
            {currentStep === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <div className="flex items-center gap-2 mb-4">
                  <Zap className="w-5 h-5 text-brand-purple" />
                  <h2 className="text-lg font-black text-slate-800">Tujuan & Harapan</h2>
                </div>

                <Field label="Yang Ingin Dicapai (pilih semua yang sesuai)" error={errors.goals}>
                  <div className="grid grid-cols-1 gap-2 mt-1">
                    {GOALS_OPTIONS.map((goal) => {
                      const selected = answers.goals.includes(goal);
                      return (
                        <button
                          key={goal}
                          type="button"
                          onClick={() => toggleGoal(goal)}
                          className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border-2 text-sm font-semibold text-left transition-all ${
                            selected
                              ? 'border-brand-purple bg-brand-purple/5 text-brand-purple'
                              : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-brand-purple/40'
                          }`}
                        >
                          <div
                            className={`w-4 h-4 rounded-full border-2 flex-shrink-0 flex items-center justify-center ${
                              selected ? 'border-brand-purple bg-brand-purple' : 'border-slate-300'
                            }`}
                          >
                            {selected && <div className="w-1.5 h-1.5 bg-white rounded-full" />}
                          </div>
                          {goal}
                        </button>
                      );
                    })}
                  </div>
                </Field>

                <Field label="Target Kenaikan Pelanggan Setia" error={errors.loyaltyTarget}>
                  <select value={answers.loyaltyTarget} onChange={set('loyaltyTarget')} className={ic('loyaltyTarget')}>
                    <option value="">Pilih target...</option>
                    {['Sedikit tapi konsisten', 'Cukup signifikan', 'Sebesar mungkin'].map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </Field>

                <Field label="Ekspektasi Kenaikan Omzet (3 bulan)" error={errors.revenueExpectation}>
                  <select value={answers.revenueExpectation} onChange={set('revenueExpectation')} className={ic('revenueExpectation')}>
                    <option value="">Pilih ekspektasi...</option>
                    {['<10%', '10–25%', '25–50%', '>50%'].map((o) => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </Field>

                <Field label="Dari Mana Tahu GiftuPoint" error={errors.referralSource || errors.referralSourceOther}>
                  <SelectWithOther
                    field="referralSource"
                    otherField="referralSourceOther"
                    options={['Instagram/TikTok', 'Rekomendasi teman', 'Google Search', 'Event/Komunitas', 'Lainnya']}
                    placeholder="Pilih sumber..."
                    answers={answers}
                    set={set}
                    ic={ic}
                  />
                </Field>

                <Field label="Harapan / Pertanyaan (opsional)" error="">
                  <textarea
                    placeholder="Tulis harapan atau pertanyaan Anda di sini..."
                    value={answers.additionalNotes}
                    onChange={set('additionalNotes')}
                    rows={3}
                    className={inputClass}
                  />
                </Field>
              </motion.div>
            )}

            {/* ── SUCCESS ── */}
            {currentStep === 4 && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.35 }}
                className="text-center py-4"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.1, type: 'spring', stiffness: 200 }}
                  className="w-20 h-20 bg-brand-purple/10 rounded-full flex items-center justify-center mx-auto mb-4"
                >
                  <CheckCircle className="w-10 h-10 text-brand-purple" />
                </motion.div>
                <h2 className="text-2xl font-black text-slate-800 mb-1">Survey Selesai!</h2>
                <div className="flex items-center justify-center gap-2 mb-3">
                  <Zap className="w-5 h-5 text-brand-purple" />
                  <span className="text-3xl font-black text-brand-purple">100</span>
                  <span className="text-slate-400 font-bold">/ 100 XP</span>
                </div>
                <XPBar xp={100} />
                <p className="text-slate-500 text-sm mt-2">Mengarahkan ke form pendaftaran...</p>
                <div className="flex justify-center mt-4">
                  <div className="flex gap-1.5">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        className="w-2 h-2 bg-brand-purple rounded-full"
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}

            {/* ── STEP 5: REGISTER FORM ── */}
            {currentStep === 5 && (
              <motion.div
                key="register"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.3 }}
                className="space-y-4"
              >
                <div className="text-center mb-6">
                  <h2 className="text-xl font-black text-slate-800 mb-1">Daftarkan Bisnis Anda</h2>
                  <p className="text-sm text-slate-500">Buat akun untuk mulai 14 hari gratis</p>
                </div>

                {regErrors.form && (
                  <div className="p-3 bg-red-50 border-2 border-red-200 rounded-xl text-sm text-red-600 font-medium">
                    {regErrors.form}
                  </div>
                )}

                <Field label="Nama Toko / Bisnis" error={regErrors.coffeeShopName}>
                  <input
                    type="text"
                    placeholder="Contoh: Kopi Nusantara"
                    value={regData.coffeeShopName}
                    onChange={setReg('coffeeShopName')}
                    className={icReg('coffeeShopName')}
                  />
                </Field>

                <Field label="Kategori Bisnis" error={regErrors.storeCategory}>
                  <select
                    value={regData.storeCategory}
                    onChange={setReg('storeCategory')}
                    className={icReg('storeCategory')}
                  >
                    {STORE_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>{c.label}</option>
                    ))}
                  </select>
                </Field>

                <Field label="Nama Pemilik" error={regErrors.ownerName}>
                  <input
                    type="text"
                    placeholder="Nama lengkap Anda"
                    value={regData.ownerName}
                    onChange={setReg('ownerName')}
                    className={icReg('ownerName')}
                  />
                </Field>

                <Field label="Nomor WhatsApp" error={regErrors.whatsappNumber}>
                  <div className="flex gap-2">
                    <span className="flex items-center px-3 py-2.5 bg-slate-100 border-2 border-slate-200 rounded-xl text-sm font-bold text-slate-600 whitespace-nowrap">
                      +62
                    </span>
                    <input
                      type="tel"
                      placeholder="8xxxxxxxxxx"
                      value={regData.whatsappNumber}
                      onChange={(e) => setRegData((prev) => ({ ...prev, whatsappNumber: e.target.value.replace(/\D/g, '') }))}
                      className={icReg('whatsappNumber')}
                    />
                  </div>
                </Field>

                <Field label="Email" error={regErrors.email}>
                  <input
                    type="email"
                    placeholder="email@bisnis.com"
                    value={regData.email}
                    onChange={setReg('email')}
                    className={icReg('email')}
                  />
                </Field>

                <Field label="Password" error={regErrors.password}>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Minimal 6 karakter"
                      value={regData.password}
                      onChange={setReg('password')}
                      className={icReg('password')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-purple transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </Field>

                <Field label="Konfirmasi Password" error={regErrors.confirmPassword}>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Ulangi password"
                      value={regData.confirmPassword}
                      onChange={setReg('confirmPassword')}
                      className={icReg('confirmPassword')}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-brand-purple transition-colors"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </Field>

                <button
                  onClick={handleRegister}
                  disabled={isRegistering}
                  className="w-full bg-brand-purple text-white font-bold py-3 rounded-xl hover:bg-brand-purple/90 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-60 disabled:cursor-not-allowed mt-2"
                >
                  {isRegistering ? 'Mendaftarkan...' : <><CheckCircle className="w-4 h-4" /> Daftar Sekarang</>}
                </button>

                <p className="text-center text-xs text-slate-400 mt-3">
                  Sudah Mendaftar Sebelumnya?{' '}
                  <button
                    type="button"
                    onClick={() => navigate('/')}
                    className="text-brand-purple font-semibold hover:underline"
                  >
                    Kembali
                  </button>
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation buttons — survey steps only */}
          {currentStep > 0 && currentStep < 4 && (
            <div className="flex gap-3 mt-6">
              <button
                onClick={goBack}
                className="flex items-center gap-1.5 px-4 py-2.5 border-2 border-slate-200 text-slate-600 font-bold text-sm rounded-xl hover:border-slate-300 transition-all"
              >
                <ChevronLeft className="w-4 h-4" /> Kembali
              </button>
              {currentStep < 3 ? (
                <button
                  onClick={goNext}
                  className="flex-1 bg-brand-purple text-white font-bold py-2.5 rounded-xl hover:bg-brand-purple/90 transition-all flex items-center justify-center gap-2 text-sm"
                >
                  Lanjut <ChevronRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="flex-1 bg-brand-purple text-white font-bold py-2.5 rounded-xl hover:bg-brand-purple/90 transition-all flex items-center justify-center gap-2 text-sm disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Mengirim...' : <><CheckCircle className="w-4 h-4" /> Selesai & Daftar</>}
                </button>
              )}
            </div>
          )}
        </div>

        <p className="text-center text-xs text-slate-400 mt-4">
          Data Anda aman dan hanya digunakan untuk keperluan onboarding GiftuPoint.
        </p>
      </div>

      {/* Access Code Modal */}
      {showAccessCodeModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-8 text-center"
          >
            <div className="w-16 h-16 bg-brand-purple/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Key className="w-8 h-8 text-brand-purple" />
            </div>
            <h3 className="text-xl font-black text-slate-800 mb-1">Akun Berhasil Dibuat!</h3>
            <p className="text-sm text-slate-500 mb-5">
              Simpan kode akses ini untuk kasir Anda
            </p>
            <div className="bg-brand-purple/5 border-2 border-brand-purple/20 rounded-xl px-6 py-4 mb-6">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">Kode Akses Kasir</p>
              <p className="text-3xl font-black text-brand-purple tracking-widest">{ownerAccessCode}</p>
            </div>
            <button
              onClick={() => navigate('/login')}
              className="w-full bg-brand-purple text-white font-bold py-3 rounded-xl hover:bg-brand-purple/90 transition-all flex items-center justify-center gap-2"
            >
              Masuk ke Dashboard <ChevronRight className="w-4 h-4" />
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
}
