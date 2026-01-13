import { MessageCircle, Mail, Phone, ExternalLink } from 'lucide-react';

export default function CashierSupportView() {
  return (
    <div className="max-w-lg mx-auto animate-in fade-in duration-500">
      <div className="bg-white rounded-3xl shadow-xl border-2 border-slate-100 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-br from-brand-purple to-purple-700 p-6 text-center">
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <MessageCircle className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-xl font-black text-white">Support Center</h2>
          <p className="text-purple-100 text-sm mt-1">Kami siap membantu Anda</p>
        </div>

        {/* Support Options */}
        <div className="p-6 space-y-4">
          {/* WhatsApp Support */}
          <a
            href="https://wa.me/6281234567890"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 p-4 bg-green-50 rounded-2xl border-2 border-green-100 hover:bg-green-100 transition-all group"
          >
            <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center flex-shrink-0">
              <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
            </div>
            <div className="flex-1">
              <p className="font-bold text-slate-800">WhatsApp Support</p>
              <p className="text-sm text-slate-500">Respon cepat via chat</p>
            </div>
            <ExternalLink className="w-5 h-5 text-slate-400 group-hover:text-green-600 transition-colors" />
          </a>

          {/* Email Support */}
          <a
            href="mailto:support@giftupoint.com"
            className="flex items-center gap-4 p-4 bg-blue-50 rounded-2xl border-2 border-blue-100 hover:bg-blue-100 transition-all group"
          >
            <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center flex-shrink-0">
              <Mail className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-slate-800">Email Support</p>
              <p className="text-sm text-slate-500">support@giftupoint.com</p>
            </div>
            <ExternalLink className="w-5 h-5 text-slate-400 group-hover:text-blue-600 transition-colors" />
          </a>

          {/* Phone Support */}
          <a
            href="tel:+6281234567890"
            className="flex items-center gap-4 p-4 bg-brand-purple/10 rounded-2xl border-2 border-brand-purple/20 hover:bg-brand-purple/20 transition-all group"
          >
            <div className="w-12 h-12 bg-brand-purple rounded-xl flex items-center justify-center flex-shrink-0">
              <Phone className="w-6 h-6 text-white" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-slate-800">Call Support</p>
              <p className="text-sm text-slate-500">+62 812-3456-7890</p>
            </div>
            <ExternalLink className="w-5 h-5 text-slate-400 group-hover:text-brand-purple transition-colors" />
          </a>
        </div>

        {/* FAQ Link */}
        <div className="p-6 bg-slate-50 border-t border-slate-100">
          <div className="text-center">
            <p className="text-sm text-slate-500 mb-2">Punya pertanyaan umum?</p>
            <button className="text-brand-purple font-bold text-sm hover:text-brand-purple/80 transition-colors">
              Lihat FAQ →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
