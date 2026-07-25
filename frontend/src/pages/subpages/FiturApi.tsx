import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Cpu, Check } from 'lucide-react';
import SubpageLayout from './SubpageLayout';

export default function FiturApi() {
  const navigate = useNavigate();
  const onBackToHome = () => { navigate('/'); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const onOpenCheckout = () => navigate('/?openRegistration=1');

  return (
    <SubpageLayout>
      <div className="pt-28 pb-20 bg-brand-bg min-h-screen text-slate-900">
        <div className="mx-auto max-w-[1440px] px-[clamp(16px,5vw,96px)]">

          <button
            onClick={onBackToHome}
            className="inline-flex items-center space-x-2 text-sm font-bold text-slate-500 hover:text-brand-primary mb-8 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Kembali ke Beranda</span>
          </button>

          <div className="max-w-4xl text-left space-y-4 mb-16">
            <span className="inline-flex items-center space-x-1.5 rounded-full bg-purple-500/10 px-3.5 py-1 text-xs font-bold text-purple-600">
              <Cpu className="h-3.5 w-3.5 text-purple-500" />
              <span>Developer-First Platform</span>
            </span>
            <h1 className="font-poppins text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-tight">
              Seamless POS Integration (API Terbuka)
            </h1>
            <p className="text-base md:text-lg text-slate-600 max-w-[80ch] leading-relaxed">
              Tidak perlu mengganti mesin kasir Anda. Bisnis Anda bisa langsung terhubung tanpa kendala teknis.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-16 items-stretch">

            <div className="lg:col-span-6 space-y-6 flex flex-col justify-between">
              <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="h-10 w-10 rounded-xl bg-purple-50 flex items-center justify-center mb-4">
                  <Check className="h-5 w-5 text-purple-600" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 mb-2">Sinkronisasi Otomatis</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Tiap data transaksi POS yang berhasil terbayar akan diteruskan ke server Giftupoint untuk diubah menjadi pesan notifikasi WA dalam hitungan milidetik secara instan.
                </p>
              </div>

              <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="h-10 w-10 rounded-xl bg-purple-50 flex items-center justify-center mb-4">
                  <Check className="h-5 w-5 text-purple-600" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 mb-2">RESTful API</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Arsitektur API terbuka yang fleksibel berbasis JSON untuk mempermudah developer internal maupun pihak ketiga menyambungkan software POS pilihan Anda tanpa kendala.
                </p>
              </div>

              <div className="bg-white rounded-3xl p-8 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
                <div className="h-10 w-10 rounded-xl bg-purple-50 flex items-center justify-center mb-4">
                  <Check className="h-5 w-5 text-purple-600" />
                </div>
                <h3 className="font-bold text-lg text-slate-900 mb-2">Webhooks Real-time</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Terima callback status instan mengenai interaksi penukaran hadiah pelanggan Anda di WhatsApp untuk langsung terekam dan mengurangi stok inventaris hadiah fisik Anda secara otomatis.
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 bg-slate-950 rounded-3xl p-6 md:p-8 border border-slate-800 text-left font-mono text-[11px] leading-relaxed text-slate-300 flex flex-col justify-between shadow-xl">
              <div>
                <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                  <div className="flex items-center space-x-2">
                    <div className="h-3 w-3 rounded-full bg-red-500" />
                    <div className="h-3 w-3 rounded-full bg-yellow-500" />
                    <div className="h-3 w-3 rounded-full bg-green-500" />
                  </div>
                  <span className="text-[10px] text-slate-500">POST /api/v1/transactions</span>
                </div>
                <pre className="text-emerald-400 overflow-x-auto">
{`curl -X POST "https://api.giftupoint.com/v1/transactions" \\
  -H "Authorization: Bearer YOUR_API_TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{
    "merchant_id": "merchant_9872",
    "customer_whatsapp": "6281234567890",
    "transaction_amount": 150000,
    "invoice_number": "INV-20260721-01",
    "items": [
      { "name": "Kopi Susu Gula Aren", "qty": 2, "price": 35000 },
      { "name": "Almond Croissant", "qty": 1, "price": 40000 }
    ]
  }'`}
                </pre>
              </div>
              <div className="mt-6 border-t border-slate-800 pt-4 text-slate-500 text-[10px]">
                *Gunakan request di atas untuk mengirim data transaksi riil dari POS Anda dan saksikan pesan WhatsApp berdering di gawai pelanggan secara otomatis.
              </div>
            </div>

          </div>

          <div className="bg-purple-950 rounded-[2.5rem] p-8 md:p-12 text-white relative overflow-hidden text-center max-w-4xl mx-auto">
            <div className="absolute inset-0 bg-purple-500/10 blur-[100px] pointer-events-none" />
            <h2 className="font-poppins text-2xl md:text-3xl font-black mb-4">Mudah Diintegrasikan oleh Developer</h2>
            <p className="text-sm md:text-base text-purple-100 mb-8 max-w-2xl mx-auto leading-relaxed">
              Dapatkan dokumentasi API, SDK, serta panduan sandbox yang lengkap untuk menghubungkan mesin kasir POS apa pun ke Giftupoint dalam hitungan jam.
            </p>
            <button
              onClick={onOpenCheckout}
              className="px-8 py-4 bg-brand-primary text-white font-bold rounded-2xl hover:bg-brand-primary-hover shadow-xl shadow-brand-primary/20 transition-all cursor-pointer"
            >
              Dapatkan API Key Sekarang
            </button>
          </div>

        </div>
      </div>
    </SubpageLayout>
  );
}
