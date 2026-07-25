import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import SubpageLayout from './SubpageLayout';

export default function TentangTerms() {
  const navigate = useNavigate();
  const onBackToHome = () => { navigate('/'); window.scrollTo({ top: 0, behavior: 'smooth' }); };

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
            <span className="inline-flex items-center space-x-1.5 rounded-full bg-slate-500/15 px-3.5 py-1 text-xs font-bold text-slate-600">
              <ShieldCheck className="h-3.5 w-3.5 text-slate-600" />
              <span>Legalitas & Perjanjian Penggunaan</span>
            </span>
            <h1 className="font-poppins text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-slate-900 leading-tight">
              Terms & Conditions
            </h1>
            <p className="text-base md:text-lg text-slate-600 max-w-[80ch] leading-relaxed">
              Harap membaca syarat dan ketentuan penggunaan platform Giftupoint secara saksama demi kenyamanan, keselamatan, dan keadilan bersama dalam berbisnis.
            </p>
          </div>

          <div className="max-w-4xl mx-auto bg-white border border-slate-200/50 rounded-3xl p-6 sm:p-10 shadow-sm text-left space-y-8 font-sans text-sm text-slate-600 leading-relaxed">

            <div className="space-y-2">
              <h3 className="font-poppins font-black text-slate-900 text-lg">1. Definisi Layanan</h3>
              <p>
                Platform Giftupoint menyediakan layanan Loyalty-as-a-Service berbasis WhatsApp Bot dan Web App Kasir untuk membantu pemilik toko retail/merchant mencatat riwayat transaksi, mendistribusikan poin loyalitas, serta memfasilitasi penukaran hadiah secara digital.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-poppins font-black text-slate-900 text-lg">2. Penggunaan Token Transaksi</h3>
              <p>
                Setiap kali transaksi kasir berhasil dicatat dan notifikasi otomatis dikirimkan ke nomor WhatsApp pelanggan, sistem akan memotong tepat 1 (satu) token transaksi dari total kuota token yang dimiliki oleh merchant. Saldo token yang telah habis tidak akan mengganggu data historis pelanggan, namun pengiriman notifikasi otomatis akan tertunda hingga merchant melakukan isi ulang (top-up) token.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-poppins font-black text-slate-900 text-lg">3. Kebijakan Keamanan & Privasi Data</h3>
              <p>
                Giftupoint berkomitmen penuh untuk melindungi kerahasiaan database kontak WhatsApp pelanggan Anda. Kami tidak akan pernah menjual, menyewakan, membagikan, atau memanfaatkan data kontak pelanggan Anda kepada pihak ketiga untuk kepentingan iklan maupun keuntungan sepihak lainnya. Database kontak Anda sepenuhnya adalah milik digital merchant seutuhnya.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-poppins font-black text-slate-900 text-lg">4. Larangan Penyalahgunaan WhatsApp Gateway</h3>
              <p>
                Merchant dilarang keras memanfaatkan gateway pengiriman pesan kami untuk mendistribusikan pesan yang mengandung spam, ujaran kebencian, perjudian, pornografi, penipuan finansial, atau materi lain yang melanggar hukum positif Republik Indonesia. Pelanggaran terhadap poin ini akan berakibat pada pemblokiran akun merchant secara permanen tanpa kompensasi refund.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-poppins font-black text-slate-900 text-lg">5. Kebijakan Pengembalian Dana (Refund)</h3>
              <p>
                Seluruh transaksi pembelian paket kuota token di Giftupoint bersifat final dan tidak dapat dibatalkan atau di-refund dengan alasan apa pun. Sifat masa aktif kuota token bersifat fleksibel dari 28 hari hingga 180 hari sesuai jenis paket harga yang disepakati oleh merchant pada saat checkout.
              </p>
            </div>

          </div>

        </div>
      </div>
    </SubpageLayout>
  );
}
