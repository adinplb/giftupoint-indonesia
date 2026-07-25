import { useState } from 'react';
import { FAQS } from '../data';
import { ChevronDown, HelpCircle, MessageSquare } from 'lucide-react';

export default function FAQAccordion() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section className="py-20 bg-white border-t border-slate-100" id="faq">
      <div className="mx-auto max-w-[1000px] px-[clamp(16px,5vw,96px)]">

        {/* Section Header */}
        <div className="text-center max-w-4xl mx-auto mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-brand-primary bg-brand-primary/10 px-3 py-1 rounded-full">
            Tanya Jawab Umum
          </span>
          <h2 className="font-poppins mt-4 text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-tight">
            Masih Ragu? Cek Pertanyaan yang Sering Diajukan
          </h2>
          <p className="mt-4 text-base text-slate-500 max-w-[70ch] mx-auto leading-relaxed">
            Temukan jawaban lengkap tentang integrasi WhatsApp, sistem token, keamanan data, dan setup bagi kasir Anda di bawah ini.
          </p>
        </div>

        {/* Accordion List */}
        <div className="space-y-4" id="faq-accordion-list">
          {FAQS.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={index}
                className="rounded-2xl border border-slate-100 bg-slate-50/50 overflow-hidden transition-all duration-200"
              >
                <button
                  onClick={() => toggleFAQ(index)}
                  className="w-full flex justify-between items-center px-6 py-5 text-left font-bold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
                  id={`faq-btn-${index}`}
                >
                  <div className="flex items-start space-x-3 pr-4">
                    <HelpCircle className="h-5 w-5 text-brand-primary shrink-0 mt-0.5" />
                    <span className="text-sm md:text-base leading-snug">{faq.question}</span>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 text-slate-400 shrink-0 transition-transform duration-300 ${
                      isOpen ? 'transform rotate-180 text-brand-primary' : ''
                    }`}
                  />
                </button>

                {/* Answer block with smooth height-reveal simulation */}
                <div
                  className={`transition-all duration-300 ease-in-out overflow-hidden ${
                    isOpen ? 'max-h-[500px] border-t border-slate-100' : 'max-h-0'
                  }`}
                >
                  <div className="px-6 py-5 text-xs md:text-sm text-slate-600 leading-relaxed text-left">
                    {faq.answer}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live WA Support Box */}
        <div className="mt-12 rounded-2xl border border-brand-primary/10 bg-brand-primary/[0.03] p-6 flex flex-col sm:flex-row justify-between items-center text-center sm:text-left gap-4">
          <div className="flex items-center space-x-3 text-left">
            <MessageSquare className="h-6 w-6 text-brand-primary shrink-0" />
            <div>
              <h4 className="font-poppins font-bold text-slate-800 text-sm md:text-base">Butuh Bantuan Lain atau Demo Khusus POS Anda?</h4>
              <p className="text-xs text-slate-500 mt-0.5">Hubungi customer service kami via WhatsApp, siap melayani konsultasi gratis 24/7.</p>
            </div>
          </div>
          <a
            href="https://wa.me/6285123342224"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center space-x-2 rounded-xl bg-brand-primary hover:bg-brand-primary-hover text-white px-5 py-2.5 text-xs font-bold shadow-md shadow-brand-primary/15 shrink-0 transition-colors"
          >
            <MessageSquare className="h-4 w-4" />
            <span>Chat CS via WhatsApp</span>
          </a>
        </div>

      </div>
    </section>
  );
}
