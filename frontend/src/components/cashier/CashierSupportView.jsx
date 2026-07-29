import { useState } from 'react';
import { MessageCircle, Mail, ExternalLink, ChevronDown } from 'lucide-react';

const FAQS = [
  {
    q: 'Bagaimana cara menambahkan member/pelanggan baru?',
    a: 'Buka menu "Tambah Member" di dashboard kasir, isi nomor WhatsApp dan nama pelanggan, lalu simpan. Pelanggan otomatis terdaftar dan siap bertransaksi.',
  },
  {
    q: 'Bagaimana cara customer mendapat poin?',
    a: 'Setiap kali Anda mencatat transaksi untuk pelanggan, poin otomatis dihitung dan dikirim ke WhatsApp pelanggan secara real-time — tidak perlu input manual tambahan.',
  },
  {
    q: 'Bagaimana cara customer redeem reward?',
    a: 'Pelanggan bisa memilih reward langsung dari chat WhatsApp mereka, atau Anda bisa bantu proseskan penukaran reward manual lewat menu "Member List" di dashboard kasir.',
  },
  {
    q: 'Kenapa reward yang dibuat owner tidak muncul di dashboard saya?',
    a: 'Daftar reward otomatis diperbarui setiap kali Anda membuka tab "Rewards". Jika masih belum muncul, coba pindah ke tab lain lalu kembali, atau refresh halaman.',
  },
  {
    q: 'Apa itu sistem Tiering (Bronze/Silver/Gold/Platinum)?',
    a: 'Tiering menunjukkan level loyalitas pelanggan berdasarkan akumulasi poin mereka. Fitur ini hanya tersedia untuk toko dengan paket Penglaris ke atas.',
  },
];

export default function CashierSupportView({ businessName = '' }) {
  const [openFaq, setOpenFaq] = useState(null);

  const waMessage = businessName
    ? `Halo tim GiftuPoint, saya kasir dari toko ${businessName}, ingin bertanya...`
    : 'Halo tim GiftuPoint, saya kasir dari salah satu merchant, ingin bertanya...';

  return (
    <div className="max-w-lg mx-auto animate-in fade-in duration-500">
      <div className="rounded-2xl sm:rounded-[2rem] border-4 border-slate-900 shadow-[6px_6px_0_#1e1e1e] sm:shadow-[12px_12px_0_#1e1e1e] bg-white overflow-hidden">
        {/* Header */}
        <div className="section-brutalist-header p-4 sm:p-8 text-center">
          <div className="w-12 h-12 sm:w-16 sm:h-16 bg-brand-teal rounded-xl sm:rounded-2xl flex items-center justify-center mx-auto mb-3 sm:mb-4 border-2 border-white/20">
            <MessageCircle className="w-6 h-6 sm:w-8 sm:h-8 text-slate-900" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white uppercase tracking-tight">Support Center</h2>
          <p className="text-slate-400 text-xs sm:text-sm mt-1 font-bold">Kami siap membantu Anda</p>
        </div>

        {/* Support Options */}
        <div className="p-4 sm:p-6 space-y-3 sm:space-y-4">
          {/* WhatsApp Support */}
          <a
            href={`https://wa.me/6281255411444?text=${encodeURIComponent(waMessage)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5 bg-green-500 rounded-xl sm:rounded-2xl border-4 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[6px_6px_0_#1e1e1e] hover:shadow-[2px_2px_0_#1e1e1e] sm:hover:shadow-[4px_4px_0_#1e1e1e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all group"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white/20 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 sm:w-6 sm:h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
            </div>
            <div className="flex-1">
              <p className="font-black text-white uppercase text-sm sm:text-base">WhatsApp Support</p>
              <p className="text-xs sm:text-sm text-green-100 font-bold">Respon cepat via chat</p>
            </div>
            <ExternalLink className="w-4 h-4 sm:w-5 sm:h-5 text-white/70 group-hover:text-white transition-colors" />
          </a>

          {/* Email Support */}
          <a
            href="mailto:giftupoint@gmail.com"
            className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5 bg-blue-500 rounded-xl sm:rounded-2xl border-4 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[6px_6px_0_#1e1e1e] hover:shadow-[2px_2px_0_#1e1e1e] sm:hover:shadow-[4px_4px_0_#1e1e1e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all group"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white/20 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
              <Mail className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <div className="flex-1">
              <p className="font-black text-white uppercase text-sm sm:text-base">Email Support</p>
              <p className="text-xs sm:text-sm text-blue-100 font-bold">giftupoint@gmail.com</p>
            </div>
            <ExternalLink className="w-4 h-4 sm:w-5 sm:h-5 text-white/70 group-hover:text-white transition-colors" />
          </a>
        </div>

        {/* FAQ Accordion */}
        <div className="p-4 sm:p-6 bg-slate-50 border-t-4 border-slate-200 space-y-2 sm:space-y-3">
          <p className="text-xs sm:text-sm text-slate-500 font-bold mb-1">Pertanyaan yang Sering Ditanyakan</p>
          {FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx} className="bg-white rounded-xl border-2 border-slate-200 overflow-hidden">
                <button
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full flex items-center justify-between gap-3 p-3 sm:p-4 text-left"
                >
                  <span className="text-xs sm:text-sm font-bold text-slate-700">{faq.q}</span>
                  <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <p className="px-3 sm:px-4 pb-3 sm:pb-4 text-xs sm:text-sm text-slate-500 leading-relaxed">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
