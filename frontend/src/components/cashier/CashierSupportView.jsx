import { MessageCircle, Mail, Phone, ExternalLink } from 'lucide-react';

export default function CashierSupportView() {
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
            href="https://wa.me/6281255411444"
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
            href="mailto:nexaops.app@gmail.com"
            className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5 bg-blue-500 rounded-xl sm:rounded-2xl border-4 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[6px_6px_0_#1e1e1e] hover:shadow-[2px_2px_0_#1e1e1e] sm:hover:shadow-[4px_4px_0_#1e1e1e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all group"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white/20 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
              <Mail className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <div className="flex-1">
              <p className="font-black text-white uppercase text-sm sm:text-base">Email Support</p>
              <p className="text-xs sm:text-sm text-blue-100 font-bold">nexaops.app@gmail.com</p>
            </div>
            <ExternalLink className="w-4 h-4 sm:w-5 sm:h-5 text-white/70 group-hover:text-white transition-colors" />
          </a>

          {/* Phone Support */}
          <a
            href="tel:+6281255411444"
            className="flex items-center gap-3 sm:gap-4 p-4 sm:p-5 bg-brand-purple rounded-xl sm:rounded-2xl border-4 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[6px_6px_0_#1e1e1e] hover:shadow-[2px_2px_0_#1e1e1e] sm:hover:shadow-[4px_4px_0_#1e1e1e] hover:translate-x-[2px] hover:translate-y-[2px] transition-all group"
          >
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white/20 rounded-lg sm:rounded-xl flex items-center justify-center flex-shrink-0">
              <Phone className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <div className="flex-1">
              <p className="font-black text-white uppercase text-sm sm:text-base">Call Support</p>
              <p className="text-xs sm:text-sm text-purple-100 font-bold">+62 812-5541-1444</p>
            </div>
            <ExternalLink className="w-4 h-4 sm:w-5 sm:h-5 text-white/70 group-hover:text-white transition-colors" />
          </a>
        </div>

        {/* FAQ Link */}
        <div className="p-4 sm:p-6 bg-slate-50 border-t-4 border-slate-200">
          <div className="text-center">
            <p className="text-xs sm:text-sm text-slate-500 font-bold mb-2">Punya pertanyaan umum?</p>
            <button className="text-brand-purple font-black text-xs sm:text-sm uppercase tracking-wide hover:text-brand-purple/80 transition-colors">
              Lihat FAQ →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
