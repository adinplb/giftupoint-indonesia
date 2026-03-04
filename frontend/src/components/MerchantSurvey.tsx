import React, { useState } from "react";
import { 
  Search, 
  Info, 
  MessageSquare, 
  Monitor, 
  Users, 
  Zap, 
  Check, 
  ChevronRight, 
  Send
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface MerchantSurveyProps {
  onBackToDashboard: () => void;
}

const MerchantSurvey: React.FC<MerchantSurveyProps> = ({ onBackToDashboard }) => {
  const [screen, setScreen] = useState<"intro" | "survey" | "done">("intro");
  const [currentSection, setCurrentSection] = useState(0);
  const [currentXP, setCurrentXP] = useState(0);
  const [toast, setToast] = useState<{ show: boolean; title: string; xp: number } | null>(null);
  
  const [answers, setAnswers] = useState<any>({
    a1: "",
    a2: [] as string[],
    a3: "Tidak",
    a4: [] as string[],
    b1: [] as string[],
    b2: [] as string[],
    b3: 5,
    b4: "",
    c1: [] as string[],
    c2: [] as string[],
    c3: "",
    c4: [] as string[],
    c5: "",
    d1: "Tidak",
    d2: [] as string[],
    d3: "Tidak",
    d4: [] as string[],
    d5: [] as string[],
    e1: 7,
    e2: [] as string[],
    e3: "",
    t1: [] as string[],
    t2: "",
    t3: ""
  });

  const XP_PER_SECTION = 100;

  const showXPToast = (sectionTitle: string, xp: number) => {
    setToast({ show: true, title: sectionTitle, xp });
    setTimeout(() => {
      setToast(prev => prev ? { ...prev, show: false } : null);
    }, 2800);
  };

  const startSurvey = () => {
    setScreen("survey");
    setCurrentSection(0);
    setCurrentXP(0);
  };

  const goNext = () => {
    const titles = [
      "Awareness & Buying Trigger",
      "Value & Marketing Channel",
      "Retention, Advocacy & Tambahan"
    ];
    
    const newXP = currentXP + XP_PER_SECTION;
    setCurrentXP(newXP);
    showXPToast(titles[currentSection], XP_PER_SECTION);
    
    if (currentSection < 2) {
      setCurrentSection(prev => prev + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setScreen("done");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const goPrev = () => {
    if (currentSection > 0) {
      setCurrentXP(prev => Math.max(0, prev - XP_PER_SECTION));
      setCurrentSection(prev => prev - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleToggle = (key: string, value: string) => {
    setAnswers((prev: any) => ({ ...prev, [key]: value }));
  };

  const handleChip = (key: string, value: string) => {
    setAnswers((prev: any) => {
      const current = prev[key] || [];
      if (current.includes(value)) {
        return { ...prev, [key]: current.filter((v: string) => v !== value) };
      } else {
        return { ...prev, [key]: [...current, value] };
      }
    });
  };

  const handleCheckbox = (key: string, value: string) => {
    setAnswers((prev: any) => {
      const current = prev[key] || [];
      if (current.includes(value)) {
        return { ...prev, [key]: current.filter((v: string) => v !== value) };
      } else {
        return { ...prev, [key]: [...current, value] };
      }
    });
  };

  const handleRadio = (key: string, value: any) => {
    setAnswers((prev: any) => ({ ...prev, [key]: value }));
  };

  // UI Components
  const RadioItem: React.FC<{ selected: boolean; onClick: () => void; label: string }> = ({ selected, onClick, label }) => (
    <div 
      onClick={onClick}
      className={`flex items-center gap-3 p-3 px-4 rounded-lg border-1.5 cursor-pointer transition-all duration-150 ${
        selected 
          ? "border-[#6c3ce1] bg-[#f0ebff] text-[#3b1fa8]" 
          : "border-[#e8e8ef] bg-white hover:border-[#a78bfa] hover:bg-[#faf8ff]"
      }`}
    >
      <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${selected ? "bg-[#6c3ce1] border-[#6c3ce1]" : "bg-white border-[#e8e8ef]"}`}>
        {selected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
      </div>
      <span className="text-sm font-medium">{label}</span>
    </div>
  );

  const CheckboxItem: React.FC<{ selected: boolean; onClick: () => void; label: string }> = ({ selected, onClick, label }) => (
    <div 
      onClick={onClick}
      className={`flex items-center gap-3 p-3 px-4 rounded-lg border-1.5 cursor-pointer transition-all duration-150 ${
        selected 
          ? "border-[#6c3ce1] bg-[#f0ebff] text-[#3b1fa8]" 
          : "border-[#e8e8ef] bg-white hover:border-[#a78bfa] hover:bg-[#faf8ff]"
      }`}
    >
      <div className={`w-4 h-4 rounded-sm border flex items-center justify-center transition-colors ${selected ? "bg-[#6c3ce1] border-[#6c3ce1]" : "bg-white border-[#e8e8ef]"}`}>
        {selected && <Check className="w-3 h-3 text-white stroke-[3]" />}
      </div>
      <span className="text-sm font-medium">{label}</span>
    </div>
  );

  const ChipItem: React.FC<{ selected: boolean; onClick: () => void; label: string }> = ({ selected, onClick, label }) => (
    <div 
      onClick={onClick}
      className={`inline-flex items-center px-4 py-2 rounded-full border cursor-pointer transition-all duration-150 text-xs font-medium ${
        selected 
          ? "bg-[#6c3ce1] border-[#6c3ce1] text-white" 
          : "bg-white border-[#e8e8ef] text-[#444] hover:border-[#a78bfa] hover:bg-[#faf8ff]"
      }`}
    >
      {label}
    </div>
  );

  const ToggleItem = ({ value, options, onChange }: { value: string; options: string[]; onChange: (v: string) => void }) => (
    <div className="inline-flex bg-[#f4f5f7] p-1 rounded-xl">
      {options.map(opt => (
        <div 
          key={opt}
          onClick={() => onChange(opt)}
          className={`px-6 py-2 rounded-lg text-sm font-bold cursor-pointer transition-all ${
            value === opt 
              ? "bg-white text-[#6c3ce1] shadow-sm" 
              : "text-[#8888a0] hover:text-[#444]"
          }`}
        >
          {opt}
        </div>
      ))}
    </div>
  );

  const SliderItem = ({ value, min, max, leftLabel, rightLabel, onChange }: { value: number; min: number; max: number; leftLabel: string; rightLabel: string; onChange: (v: number) => void }) => {
    const percentage = ((value - min) / (max - min)) * 100;
    return (
      <div className="space-y-4">
        <div className="flex justify-center">
          <div className="bg-[#f0ebff] text-[#6c3ce1] font-bold px-4 py-1 rounded-full border border-[#d4c5fb] text-sm">
            {value} / {max}
          </div>
        </div>
        <div className="relative h-6 flex items-center">
          <input 
            type="range" 
            min={min} 
            max={max} 
            value={value} 
            onChange={(e) => onChange(parseInt(e.target.value))}
            className="w-full h-1 bg-[#e8e8ef] rounded-full appearance-none cursor-pointer outline-none"
            style={{ 
              backgroundImage: `linear-gradient(to right, #6c3ce1 ${percentage}%, #e8e8ef ${percentage}%)`,
              backgroundSize: '100% 100%',
              backgroundRepeat: 'no-repeat'
            }}
          />
          <style dangerouslySetInnerHTML={{ __html: `
            input[type=range]::-webkit-slider-thumb {
              -webkit-appearance: none;
              height: 20px;
              width: 20px;
              border-radius: 50%;
              background: #6c3ce1;
              border: 3px solid white;
              box-shadow: 0 0 0 4px rgba(196, 181, 253, 0.4);
              cursor: pointer;
            }
          `}} />
        </div>
        <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          <span>{leftLabel}</span>
          <span>{rightLabel}</span>
        </div>
      </div>
    );
  };

  const QuestionBlock = ({ num, title, description, children, note }: { num: string; title: string; description?: string; children: React.ReactNode; note?: string }) => (
    <div className="bg-white border border-[#e8e8ef] rounded-xl p-6 mb-4">
      <div className="flex items-start gap-2 mb-4">
        <span className="bg-[#f0ebff] text-[#6c3ce1] text-[10px] font-bold tracking-wider px-2 py-0.5 rounded uppercase shrink-0 mt-1">
          {num}
        </span>
        <div>
          <h4 className="text-sm font-bold text-slate-800 leading-tight">{title}</h4>
          {description && <p className="text-xs text-slate-500 mt-1">{description}</p>}
          {note && <p className="text-[10px] italic text-slate-400 mt-1">({note})</p>}
        </div>
      </div>
      <div className="space-y-2">
        {children}
      </div>
    </div>
  );

  const SectionHeader = ({ icon: Icon, color, label, title, description, xp }: { icon: any; color: string; label: string; title: string; description: string; xp: string }) => (
    <div className="flex justify-between items-start mb-6">
      <div className="flex gap-4">
        <div className="p-3 rounded-xl shrink-0" style={{ backgroundColor: `${color}15` }}>
          <Icon className="w-6 h-6" style={{ color: color }} />
        </div>
        <div>
          <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: color }}>{label}</span>
          <h3 className="text-lg font-bold text-slate-900 leading-tight mt-0.5">{title}</h3>
          <p className="text-xs text-slate-500 mt-1">{description}</p>
        </div>
      </div>
      <div className="bg-[#fef9ec] border border-[#fde68a] text-[#92400e] text-[10px] font-bold px-3 py-1 rounded-full shrink-0">
        {xp}
      </div>
    </div>
  );

  const Divider = ({ label }: { label: string }) => (
    <div className="flex items-center gap-3 my-8">
      <div className="w-1 h-3 bg-[#6c3ce1] rounded-sm" />
      <span className="text-[11px] font-bold uppercase tracking-widest text-[#6c3ce1]">{label}</span>
      <div className="flex-grow h-px bg-slate-100" />
    </div>
  );

  if (screen === "intro") {
    return (
      <div className="max-w-2xl mx-auto animate-in fade-in duration-500">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100">
          <div className="relative bg-gradient-to-br from-[#6c3ce1] to-[#4f28b8] p-10 pb-9 overflow-hidden">
            <div className="absolute -top-10 -left-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-2xl" />
            <div className="relative z-10">
              <span className="inline-block bg-white/15 border border-white/25 text-white text-[11px] font-bold uppercase tracking-widest px-3 py-1 rounded-full mb-6">
                Marketing Strategy Survey
              </span>
              <h2 className="text-2xl font-bold text-white leading-tight mb-4">
                Bantu kami memahami perjalanan Anda bersama GiftuPoint
              </h2>
              <p className="text-sm text-white/80 leading-relaxed">
                Jawaban Anda bersifat rahasia dan digunakan semata-mata untuk meningkatkan kualitas layanan GiftuPoint agar bisa membantu bisnis Anda lebih baik lagi ke depannya.
              </p>
            </div>
          </div>
          <div className="p-10 pt-8">
            <div className="grid grid-cols-3 gap-4 mb-8">
              {[
                { label: "Menit pengisian", value: "±5" },
                { label: "Tahap / section", value: "3" },
                { label: "Total XP reward", value: "300" }
              ].map(item => (
                <div key={item.label} className="bg-[#f8f7ff] border border-[#ede9ff] rounded-xl p-4 text-center">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{item.label}</p>
                  <p className="text-xl font-bold text-[#6c3ce1]">{item.value}</p>
                </div>
              ))}
            </div>
            <div className="mb-8">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4">Yang akan dibahas dalam survey ini</p>
              <div className="space-y-3">
                {[
                  { color: "#4f46e5", label: "Section 1 — Awareness & Buying Trigger" },
                  { color: "#16a34a", label: "Section 2 — Value Perception & Marketing Channel" },
                  { color: "#9333ea", label: "Section 3 — Retention, Advocacy & Tambahan" }
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-3">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-xs font-bold text-slate-600">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-[#fef9ec] border border-[#fde68a] rounded-xl p-4 mb-8">
              <p className="text-xs text-[#92400e] leading-relaxed">
                📋 Survey ini khusus untuk merchant yang telah menggunakan GiftuPoint selama 14–30 hari. Tidak ada jawaban benar atau salah — jawab sesuai pengalaman nyata Anda.
              </p>
            </div>
            <button 
              onClick={startSurvey}
              className="w-full bg-[#6c3ce1] hover:bg-[#3b1fa8] text-white font-bold py-4 rounded-xl shadow-[0_4px_16px_rgba(108,60,225,0.3)] transition-all flex items-center justify-center gap-2 text-[15px]"
            >
              Mulai Isi Survey <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screen === "survey") {
    const sectionTitles = [
      "Section 1 — Awareness & Buying Trigger",
      "Section 2 — Value Perception & Marketing Channel",
      "Section 3 — Retention, Advocacy & Tambahan"
    ];

    return (
      <div className="max-w-2xl mx-auto pb-20 animate-in fade-in duration-500">
        <div className="bg-white border border-[#e8e8ef] rounded-2xl p-5 px-6 mb-8 shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-sm font-bold text-slate-800">{sectionTitles[currentSection]}</h3>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5 bg-[#fef9ec] text-[#92400e] px-3 py-1 rounded-full text-[10px] font-bold border border-[#fde68a]">
                <Zap className="w-3 h-3 fill-[#92400e]" /> {currentXP} XP
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Bagian {currentSection + 1} dari 3</span>
            </div>
          </div>
          <div className="relative flex justify-between items-center mb-8 px-2">
            <div className="absolute top-4 left-0 w-full h-[2px] bg-[#e8e8ef] -z-10" />
            <div 
              className="absolute top-4 left-0 h-[2px] bg-[#6c3ce1] transition-all duration-500 -z-10" 
              style={{ width: `${currentSection * 50}%` }}
            />
            {["Awareness & Buying Trigger", "Value & Marketing Channel", "Retention, Advocacy & Tambahan"].map((label, i) => (
              <div key={label} className="flex flex-col items-center gap-2">
                <div className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-bold transition-all duration-350 ${
                  i < currentSection 
                    ? "bg-[#6c3ce1] border-[#6c3ce1] text-white" 
                    : i === currentSection 
                      ? "bg-[#f0ebff] border-[#6c3ce1] text-[#6c3ce1] shadow-[0_0_0_4px_rgba(108,60,225,0.1)]" 
                      : "bg-white border-[#e8e8ef] text-[#bbb]"
                }`}>
                  {i < currentSection ? <Check className="w-4 h-4 stroke-[3]" /> : i + 1}
                </div>
                <span className={`text-[9px] font-bold max-w-[80px] text-center uppercase tracking-tighter ${i <= currentSection ? "text-[#6c3ce1]" : "text-slate-400"}`}>
                  {label}
                </span>
              </div>
            ))}
          </div>
          <div className="h-1.5 w-full bg-[#e8e8ef] rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-[#6c3ce1] to-[#8b5cf6] transition-all duration-500" 
              style={{ width: `${(currentSection + 1) * 33.33}%` }}
            />
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div 
            key={currentSection}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35 }}
          >
            {currentSection === 0 && (
              <div className="space-y-4">
                <SectionHeader icon={Search} color="#4f46e5" label="A. Awareness & Discovery" title="Bagaimana Anda menemukan GiftuPoint?" description="Kami ingin memahami perjalanan awal Anda mengenal platform ini." xp="+50 XP" />
                <QuestionBlock num="A1" title="Dari mana Anda pertama kali mengetahui GiftuPoint?">
                  {["Instagram", "Word of mouth", "Teman sesama owner", "Event / offline visit", "WhatsApp broadcast", "Lainnya"].map(opt => (
                    <RadioItem key={opt} label={opt} selected={answers.a1 === opt} onClick={() => handleRadio("a1", opt)} />
                  ))}
                </QuestionBlock>
                <QuestionBlock num="A2" title="Konten atau pesan apa yang paling menarik perhatian Anda saat pertama kali melihat GiftuPoint?">
                  <div className="flex flex-wrap gap-2">
                    {["Manfaat untuk bisnis saya", "Kemudahan penggunaan", "Sistem via WhatsApp", "Harga yang terjangkau", "Program loyalitas pelanggan", "Testimoni pengguna lain", "Demo fitur / visual produk", "Branding / tampilan menarik"].map(opt => (
                      <ChipItem key={opt} label={opt} selected={answers.a2.includes(opt)} onClick={() => handleChip("a2", opt)} />
                    ))}
                  </div>
                </QuestionBlock>
                <QuestionBlock num="A3" title="Sebelum mengenal GiftuPoint, apakah Anda sudah pernah menggunakan sistem loyalty sebelumnya?">
                  <ToggleItem value={answers.a3} options={["Ya", "Tidak"]} onChange={(v) => handleToggle("a3", v)} />
                </QuestionBlock>
                {answers.a3 === "Ya" && (
                  <QuestionBlock num="A4" title="Jika ya, apa alasan Anda mencari alternatif hingga akhirnya menemukan GiftuPoint?" note="jika menjawab Ya">
                    {["Sistem lama terlalu rumit", "Biaya terlalu mahal", "Tidak ada integrasi WhatsApp", "Fitur tidak sesuai kebutuhan", "Dukungan pelanggan kurang baik", "Ingin solusi yang lebih simpel"].map(opt => (
                      <CheckboxItem key={opt} label={opt} selected={answers.a4.includes(opt)} onClick={() => handleCheckbox("a4", opt)} />
                    ))}
                  </QuestionBlock>
                )}
                <Divider label="B. Problem & Buying Trigger" />
                <SectionHeader icon={Info} color="#dc2626" label="B. Problem & Buying Trigger" title="Apa yang mendorong Anda memilih GiftuPoint?" description="Tantangan bisnis dan alasan utama keputusan Anda." xp="+50 XP" />
                <QuestionBlock num="B1" title="Apa tantangan terbesar bisnis Anda dalam mempertahankan pelanggan?" note="bisa lebih dari satu">
                  {["Repeat order rendah", "Tidak punya data customer", "Promo tidak efektif", "Kompetitor lebih menarik", "Sulit follow up pelanggan", "Lainnya"].map(opt => (
                    <CheckboxItem key={opt} label={opt} selected={answers.b1.includes(opt)} onClick={() => handleCheckbox("b1", opt)} />
                  ))}
                </QuestionBlock>
                <QuestionBlock num="B2" title="Apa yang membuat Anda akhirnya memutuskan mencoba GiftuPoint?">
                  <div className="flex flex-wrap gap-2">
                    {["Rekomendasi orang lain", "Konten media sosial", "Ada paket gratis / trial", "Sistem WhatsApp yang unik", "Tampak mudah digunakan", "Butuh solusi mendesak", "Harga terjangkau", "Fitur yang lengkap"].map(opt => (
                      <ChipItem key={opt} label={opt} selected={answers.b2.includes(opt)} onClick={() => handleChip("b2", opt)} />
                    ))}
                  </div>
                </QuestionBlock>
                <QuestionBlock num="B3" title="Seberapa mendesak kebutuhan Anda saat memutuskan menggunakan GiftuPoint?">
                  <SliderItem value={answers.b3} min={1} max={10} leftLabel="1 — Tidak mendesak" rightLabel="10 — Sangat mendesak" onChange={(v) => handleRadio("b3", v)} />
                </QuestionBlock>
                <QuestionBlock num="B4" title="Jika tidak menggunakan GiftuPoint, solusi apa yang kemungkinan Anda gunakan?">
                  {["Kartu stempel fisik manual", "Aplikasi loyalty lain", "Spreadsheet / Excel", "Broadcast WhatsApp biasa (tanpa sistem)", "Tidak menggunakan solusi apapun"].map(opt => (
                    <RadioItem key={opt} label={opt} selected={answers.b4 === opt} onClick={() => handleRadio("b4", opt)} />
                  ))}
                </QuestionBlock>
                <button onClick={goNext} className="w-full bg-[#6c3ce1] hover:bg-[#3b1fa8] text-white font-bold py-4 rounded-xl shadow-[0_2px_12px_rgba(108,60,225,0.25)] transition-all flex items-center justify-center gap-2 text-sm">
                  Lanjutkan ke Section 2 <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            )}

            {currentSection === 1 && (
              <div className="space-y-4">
                <SectionHeader icon={MessageSquare} color="#16a34a" label="C. Messaging & Value Perception" title="Bagaimana Anda melihat nilai GiftuPoint?" description="Persepsi harga, manfaat, dan kejelasan komunikasi kami." xp="+50 XP" />
                <QuestionBlock num="C1" title="Menurut Anda, GiftuPoint membantu bisnis Anda dalam hal apa?" note="bisa lebih dari satu">
                  {["Meningkatkan repeat order pelanggan", "Memudahkan follow-up ke pelanggan", "Memberikan data / insight pelanggan", "Menghemat waktu operasional", "Meningkatkan loyalitas pelanggan", "Membuat bisnis terlihat lebih profesional"].map(opt => (
                    <CheckboxItem key={opt} label={opt} selected={answers.c1.includes(opt)} onClick={() => handleCheckbox("c1", opt)} />
                  ))}
                </QuestionBlock>
                <QuestionBlock num="C2" title="Fitur apa yang menurut Anda paling valuable?" note="bisa lebih dari satu">
                  {["WhatsApp loyalty system", "Dashboard customer insights", "Otomatisasi poin & reward", "Kemudahan penggunaan", "Lainnya"].map(opt => (
                    <CheckboxItem key={opt} label={opt} selected={answers.c2.includes(opt)} onClick={() => handleCheckbox("c2", opt)} />
                  ))}
                </QuestionBlock>
                <QuestionBlock num="C3" title="Apakah menurut Anda GiftuPoint:">
                  {["Terlalu mahal", "Worth it", "Sangat terjangkau", "Perlu lebih jelas value-nya"].map(opt => (
                    <RadioItem key={opt} label={opt} selected={answers.c3 === opt} onClick={() => handleRadio("c3", opt)} />
                  ))}
                </QuestionBlock>
                <QuestionBlock num="C4" title="Bisa jelaskan sedikit alasan dari jawaban Anda di atas?">
                  <div className="flex flex-wrap gap-2">
                    {["Harga sesuai manfaat yang saya dapat", "Lebih murah dari kompetitor", "Manfaatnya belum terasa maksimal", "Ini investasi, bukan biaya", "Masih bingung fitur mana gratis/berbayar", "Cukup mahal untuk bisnis kecil"].map(opt => (
                      <ChipItem key={opt} label={opt} selected={answers.c4.includes(opt)} onClick={() => handleChip("c4", opt)} />
                    ))}
                  </div>
                </QuestionBlock>
                <QuestionBlock num="C5" title="Sebelum menggunakan GiftuPoint, apakah penjelasan marketing kami sudah cukup jelas?">
                  {["Sangat jelas", "Cukup jelas", "Kurang jelas", "Membingungkan"].map(opt => (
                    <RadioItem key={opt} label={opt} selected={answers.c5 === opt} onClick={() => handleRadio("c5", opt)} />
                  ))}
                </QuestionBlock>
                <Divider label="D. Content & Marketing Channel Evaluation" />
                <SectionHeader icon={Monitor} color="#ea580c" label="D. Content & Marketing Channel Evaluation" title="Konten dan saluran apa yang paling efektif?" description="Evaluasi efektivitas komunikasi dan konten pemasaran kami." xp="+50 XP" />
                <QuestionBlock num="D1" title="Apakah Anda mengikuti Instagram GiftuPoint?">
                  <ToggleItem value={answers.d1} options={["Ya", "Tidak"]} onChange={(v) => handleToggle("d1", v)} />
                </QuestionBlock>
                <QuestionBlock num="D2" title="Konten seperti apa yang paling membantu Anda memahami GiftuPoint?" note="bisa lebih dari satu">
                  {["Edukasi bisnis", "Studi kasus", "Documenter merchants", "Testimoni", "Demo fitur / user guide", "Behind the scene", "Promo"].map(opt => (
                    <CheckboxItem key={opt} label={opt} selected={answers.d2.includes(opt)} onClick={() => handleCheckbox("d2", opt)} />
                  ))}
                </QuestionBlock>
                <QuestionBlock num="D3" title="Apakah Anda pernah merekomendasikan GiftuPoint ke owner lain?">
                  <ToggleItem value={answers.d3} options={["Ya", "Tidak"]} onChange={(v) => handleToggle("d3", v)} />
                </QuestionBlock>
                {answers.d3 === "Ya" && (
                  <QuestionBlock num="D4" title="Jika ya, apa yang Anda ceritakan tentang GiftuPoint?" note="jika menjawab Ya">
                    <div className="flex flex-wrap gap-2">
                      {["Mudah digunakan", "Sistem loyalty via WhatsApp", "Bantu repeat order", "Ada data pelanggan", "Harga terjangkau", "Sudah merasakan hasilnya", "Bikin bisnis lebih profesional"].map(opt => (
                        <ChipItem key={opt} label={opt} selected={answers.d4.includes(opt)} onClick={() => handleChip("d4", opt)} />
                      ))}
                    </div>
                  </QuestionBlock>
                )}
                <QuestionBlock num="D5" title="Apa yang bisa kami perbaiki dari komunikasi marketing kami?" note="bisa lebih dari satu">
                  {["Penjelasan fitur lebih detail", "Lebih banyak studi kasus nyata", "Konten lebih konsisten / rutin", "Bahasa lebih mudah dipahami", "Info harga lebih transparan", "Lebih aktif di WhatsApp", "Lebih banyak video tutorial"].map(opt => (
                    <CheckboxItem key={opt} label={opt} selected={answers.d5.includes(opt)} onClick={() => handleCheckbox("d5", opt)} />
                  ))}
                </QuestionBlock>
                <div className="flex gap-4">
                  <button onClick={goPrev} className="px-8 py-3 rounded-xl border-1.5 border-[#e8e8ef] text-[#8888a0] font-bold hover:border-[#a78bfa] hover:text-[#444] transition-all text-sm">← Kembali</button>
                  <button onClick={goNext} className="flex-grow bg-[#6c3ce1] hover:bg-[#3b1fa8] text-white font-bold py-3 rounded-xl shadow-[0_2px_12px_rgba(108,60,225,0.25)] transition-all flex items-center justify-center gap-2 text-sm">Lanjutkan ke Section 3 <ChevronRight className="w-5 h-5" /></button>
                </div>
              </div>
            )}

            {currentSection === 2 && (
              <div className="space-y-4">
                <SectionHeader icon={Users} color="#9333ea" label="E. Retention & Advocacy (Growth Lever)" title="Seberapa jauh Anda mendukung GiftuPoint?" description="Loyalitas, rekomendasi, dan potensi pertumbuhan jangka panjang." xp="+50 XP" />
                <QuestionBlock num="E1" title="Seberapa besar kemungkinan Anda merekomendasikan GiftuPoint ke sesama pebisnis?">
                  <SliderItem value={answers.e1} min={0} max={10} leftLabel="0 — Sangat tidak mungkin" rightLabel="10 — Sangat mungkin" onChange={(v) => handleRadio("e1", v)} />
                </QuestionBlock>
                <QuestionBlock num="E2" title="Apa yang akan membuat Anda lebih yakin untuk terus menggunakan GiftuPoint dalam 6 bulan ke depan?" note="bisa lebih dari satu">
                  {["Melihat data peningkatan repeat order", "Fitur baru yang relevan dengan bisnis saya", "Dukungan tim yang responsif", "Komunitas sesama merchant", "Harga yang lebih kompetitif", "Integrasi dengan platform lain (Tokopedia, Shopee, dll)"].map(opt => (
                    <CheckboxItem key={opt} label={opt} selected={answers.e2.includes(opt)} onClick={() => handleCheckbox("e2", opt)} />
                  ))}
                </QuestionBlock>
                <QuestionBlock num="E3" title="Jika GiftuPoint tidak lagi tersedia, apa dampaknya bagi bisnis Anda?">
                  {["Sangat berdampak — saya akan kehilangan sistem utama saya", "Cukup berdampak — perlu cari alternatif", "Sedikit berdampak — bisa kembali ke cara manual", "Tidak terlalu berdampak"].map(opt => (
                    <RadioItem key={opt} label={opt} selected={answers.e3 === opt} onClick={() => handleRadio("e3", opt)} />
                  ))}
                </QuestionBlock>
                <Divider label="Tambahan" />
                <SectionHeader icon={Zap} color="#d97706" label="Tambahan" title="Hampir selesai — beberapa pertanyaan penutup" description="Persepsi awal dan gambaran ideal pengguna GiftuPoint." xp="+50 XP" />
                <QuestionBlock num="T1" title="Menurut Anda, GiftuPoint lebih cocok untuk bisnis seperti apa?" note="bisa lebih dari satu">
                  {["Bisnis F&B (kafe, restoran, UMKM kuliner)", "Fashion & aksesori", "Kecantikan & perawatan", "Retail / toko serba ada", "Bisnis jasa / layanan", "Semua jenis bisnis yang punya pelanggan tetap"].map(opt => (
                    <CheckboxItem key={opt} label={opt} selected={answers.t1.includes(opt)} onClick={() => handleCheckbox("t1", opt)} />
                  ))}
                </QuestionBlock>
                <QuestionBlock num="T2" title='Saat pertama kali mendengar "loyalty system via WhatsApp", apa yang Anda pikirkan?'>
                  {["Menarik — ini solusi yang saya cari", "Penasaran — ingin tahu lebih lanjut", "Skeptis — tidak yakin bisa bekerja", "Biasa saja — belum terlalu tertarik", "Bingung — tidak paham maksudnya"].map(opt => (
                    <RadioItem key={opt} label={opt} selected={answers.t2 === opt} onClick={() => handleRadio("t2", opt)} />
                  ))}
                </QuestionBlock>
                <QuestionBlock num="T3" title="Satu kata untuk menggambarkan GiftuPoint:">
                  <input type="text" maxLength={30} value={answers.t3} onChange={(e) => handleRadio("t3", e.target.value)} placeholder="Ketik satu kata..." className="w-full max-w-[280px] p-3 border border-[#e8e8ef] rounded-lg focus:outline-none focus:border-[#6c3ce1] text-sm font-medium" />
                  <p className="text-[10px] text-slate-400 mt-2">Contoh: Praktis, Inovatif, Membantu, Simple...</p>
                </QuestionBlock>
                <div className="flex gap-4">
                  <button onClick={goPrev} className="px-8 py-3 rounded-xl border-1.5 border-[#e8e8ef] text-[#8888a0] font-bold hover:border-[#a78bfa] hover:text-[#444] transition-all text-sm">← Kembali</button>
                  <button onClick={goNext} className="flex-grow bg-[#16a34a] hover:bg-[#15803d] text-white font-bold py-3 rounded-xl shadow-[0_2px_12px_rgba(22,163,74,0.28)] transition-all flex items-center justify-center gap-2 text-sm">Kirim Survey <Send className="w-4 h-4" /></button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <AnimatePresence>
          {toast?.show && (
            <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={{ type: "spring", damping: 15, stiffness: 100 }} className="fixed bottom-7 right-7 bg-[#1a1a2e] rounded-xl p-4 px-5 shadow-2xl z-[100] min-w-[240px] flex items-center gap-4">
              <div className="w-8 h-8 rounded-full bg-yellow-400 flex items-center justify-center shrink-0"><Zap className="w-4 h-4 text-[#1a1a2e] fill-[#1a1a2e]" /></div>
              <div>
                <h4 className="text-[13px] font-bold text-white leading-tight">{toast.title} selesai!</h4>
                <p className="text-[11px] text-white/55 mt-0.5">+{toast.xp} XP · Total {currentXP} XP terkumpul</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  if (screen === "done") {
    return (
      <div className="max-w-2xl mx-auto animate-in fade-in duration-500">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-slate-100">
          <div className="relative bg-gradient-to-br from-[#16a34a] to-[#15803d] p-10 text-center overflow-hidden">
            <div className="absolute top-0 right-0 w-40 h-40 bg-white/5 rounded-full blur-2xl" />
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", damping: 12, stiffness: 100, delay: 0.1 }} className="w-16 h-16 bg-white/15 border border-white/30 rounded-full flex items-center justify-center mx-auto mb-6">
              <Check className="w-8 h-8 text-white stroke-[3]" />
            </motion.div>
            <h2 className="text-2xl font-bold text-white mb-3">Survey Telah Dikirim!</h2>
            <p className="text-[13px] text-white/85 leading-relaxed max-w-md mx-auto">Terima kasih atas waktu dan kejujuran Anda. Setiap jawaban yang Anda berikan akan digunakan untuk meningkatkan kualitas GiftuPoint agar bisa membantu bisnis Anda lebih baik lagi ke depannya.</p>
          </div>
          <div className="p-10">
            <div className="bg-[#f0fdf4] border border-[#bbf7d0] rounded-xl p-5 mb-8">
              <h4 className="text-sm font-bold text-[#166534] mb-2">Apa yang kami lakukan dengan jawaban Anda?</h4>
              <p className="text-[13px] text-[#166534]/80 leading-relaxed">Respons Anda akan dianalisis oleh tim GiftuPoint untuk memahami kebutuhan merchant secara lebih mendalam — mulai dari penyempurnaan fitur, peningkatan komunikasi pemasaran, hingga pengembangan program loyalitas yang lebih relevan untuk bisnis Anda. Masukan Anda adalah bagian dari perjalanan kami tumbuh bersama.</p>
            </div>
            <div className="bg-gradient-to-br from-[#fef9ec] to-[#fffbf0] border border-[#fde68a] rounded-xl p-8 text-center mb-8">
              <p className="text-4xl font-bold text-[#92400e] mb-2">300 XP</p>
              <p className="text-xs font-bold text-[#b45309]">Total XP yang Anda kumpulkan dari survey ini</p>
            </div>
            <div className="grid grid-cols-3 gap-4 mb-10">
              {[{ value: "3", label: "Section selesai" }, { value: "20+", label: "Pertanyaan dijawab" }, { value: "100%", label: "Kelengkapan data" }].map(item => (
                <div key={item.label} className="bg-[#f8f7ff] border border-[#ede9ff] rounded-xl p-4 text-center">
                  <p className="text-lg font-bold text-[#6c3ce1] mb-0.5">{item.value}</p>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-tight">{item.label}</p>
                </div>
              ))}
            </div>
            <button onClick={onBackToDashboard} className="w-full bg-[#6c3ce1] hover:bg-[#3b1fa8] text-white font-bold py-4 rounded-xl transition-all text-[15px] flex items-center justify-center gap-2">Kembali ke Dashboard <ChevronRight className="w-5 h-5" /></button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

export default MerchantSurvey;
