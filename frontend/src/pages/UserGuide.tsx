import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ChevronDown, 
  ChevronRight,
  ArrowLeft,
  User,
  Users,
  Store,
  Gift,
  CreditCard,
  BarChart3,
  FileText,
  BookOpen,
  LogIn,
  UserPlus,
  Key,
  Settings,
  HelpCircle,
  MessageCircle,
  Mail,
  QrCode,
  Smartphone,
  CheckCircle,
  AlertCircle,
  Send,
  Instagram,
  Linkedin,
  Twitter,
  Youtube
} from 'lucide-react';

// Accordion Component
const Accordion = ({ title, icon: Icon, children, defaultOpen = false }: { 
  title: string; 
  icon: React.ElementType; 
  children: React.ReactNode;
  defaultOpen?: boolean;
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  
  return (
    <div className="border-4 border-slate-200 rounded-xl sm:rounded-2xl overflow-hidden mb-4">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-3 sm:p-5 bg-slate-50 hover:bg-slate-100 transition-colors"
      >
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-brand-purple/10 flex items-center justify-center flex-shrink-0">
            <Icon className="w-4 h-4 sm:w-5 sm:h-5 text-brand-purple" />
          </div>
          <span className="font-black text-slate-900 text-left text-sm sm:text-base">{title}</span>
        </div>
        {isOpen ? (
          <ChevronDown className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500 flex-shrink-0" />
        ) : (
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-slate-500 flex-shrink-0" />
        )}
      </button>
      {isOpen && (
        <div className="p-4 sm:p-6 bg-white border-t-4 border-slate-200">
          {children}
        </div>
      )}
    </div>
  );
};

// Step Component
const Step = ({ number, title, children, screenshot }: { 
  number: number; 
  title: string; 
  children: React.ReactNode;
  screenshot?: string;
}) => (
  <div className="flex gap-3 sm:gap-4 mb-6">
    <div className="flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-brand-purple text-white font-black text-xs sm:text-sm flex items-center justify-center">
      {number}
    </div>
    <div className="flex-1 min-w-0">
      <h4 className="font-black text-slate-900 mb-2 text-sm sm:text-base">{title}</h4>
      <div className="text-slate-600 text-xs sm:text-sm leading-relaxed">{children}</div>
      {screenshot && (
        <div className="mt-4 flex justify-center">
          <div className="border-4 border-slate-200 rounded-xl overflow-hidden shadow-lg max-w-[280px] sm:max-w-sm md:max-w-md">
            <img src={screenshot} alt={title} className="w-full h-auto" />
          </div>
        </div>
      )}
    </div>
  </div>
);

// Info Box Component
const InfoBox = ({ type = 'info', children }: { type?: 'info' | 'warning' | 'success'; children: React.ReactNode }) => {
  const styles = {
    info: 'bg-blue-50 border-blue-200 text-blue-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800'
  };
  
  const icons = {
    info: HelpCircle,
    warning: AlertCircle,
    success: CheckCircle
  };
  
  const Icon = icons[type];
  
  return (
    <div className={`flex gap-3 p-4 rounded-xl border-2 ${styles[type]} mb-4`}>
      <Icon className="w-5 h-5 flex-shrink-0 mt-0.5" />
      <div className="text-sm font-medium">{children}</div>
    </div>
  );
};

// Section Divider
const SectionDivider = ({ title }: { title: string }) => (
  <div className="flex items-center gap-4 my-8">
    <div className="h-1 flex-1 bg-gradient-to-r from-brand-purple to-brand-teal rounded-full"></div>
    <h2 className="text-xl font-black text-slate-900 uppercase tracking-wide">{title}</h2>
    <div className="h-1 flex-1 bg-gradient-to-l from-brand-purple to-brand-teal rounded-full"></div>
  </div>
);

export default function UserGuide() {
  const [activeTab, setActiveTab] = useState<'owner' | 'cashier'>('owner');
  
  // Scroll to top when page loads
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50/30 to-slate-100">
      {/* Header */}
      <header className="bg-white border-b-4 border-slate-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 sm:gap-3 text-slate-600 hover:text-slate-900 transition-colors">
            <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="font-bold text-sm sm:text-base">Kembali</span>
          </Link>
          <img src="/img/logo-full-light.png" alt="GiftuPoint" className="h-8 sm:h-10" />
        </div>
      </header>

      {/* Hero Section */}
      <div className="bg-gradient-to-r from-brand-purple via-violet-600 to-brand-purple py-10 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center">
          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white uppercase tracking-tight mb-3 sm:mb-4">
            User Guide
          </h1>
          <p className="text-purple-100 text-sm sm:text-lg font-medium max-w-2xl mx-auto">
            Complete guide to using GiftuPoint for business owners and cashiers
          </p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 -mt-6">
        <div className="flex gap-2 sm:gap-4 justify-center">
          <button
            onClick={() => setActiveTab('owner')}
            className={`px-4 sm:px-8 py-3 sm:py-4 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider transition-all border-4 ${
              activeTab === 'owner'
                ? 'bg-brand-purple text-white border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[6px_6px_0_#1e1e1e]'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
            }`}
          >
            <User className="w-4 h-4 sm:w-5 sm:h-5 inline-block mr-1 sm:mr-2" />
            <span className="hidden sm:inline">Pemilik Bisnis</span>
            <span className="sm:hidden">Owner</span>
          </button>
          <button
            onClick={() => setActiveTab('cashier')}
            className={`px-4 sm:px-8 py-3 sm:py-4 rounded-xl sm:rounded-2xl font-black text-xs sm:text-sm uppercase tracking-wider transition-all border-4 ${
              activeTab === 'cashier'
                ? 'bg-brand-teal text-slate-900 border-slate-900 shadow-[4px_4px_0_#1e1e1e] sm:shadow-[6px_6px_0_#1e1e1e]'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
            }`}
          >
            <Users className="w-4 h-4 sm:w-5 sm:h-5 inline-block mr-1 sm:mr-2" />
            Kasir
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        
        {/* ==================== OWNER GUIDE ==================== */}
        {activeTab === 'owner' && (
          <div>
            {/* Getting Started Section */}
            <SectionDivider title="Memulai" />
            
            <Accordion title="Cara Mendaftar Akun Baru" icon={UserPlus} defaultOpen>
              <p className="text-slate-600 mb-6">
                Pendaftaran GiftuPoint dimulai dengan survey singkat untuk membantu kami memahami bisnis Anda. Ikuti 8 langkah berikut:
              </p>

              <Step number={1} title="Buka Halaman Survey" screenshot="/img/guide/register-1.png">
                Klik salah satu tombol di halaman utama: <strong>"Get Started"</strong>, <strong>"Start Free Now"</strong>, atau <strong>"Start 14-Day Free Trial"</strong>. Anda akan otomatis masuk ke halaman <strong>/survey</strong>.
              </Step>

              <Step number={2} title="Mulai Survey Pre-Registrasi" screenshot="/img/guide/register-2.png">
                Di layar intro, klik tombol <strong>"Mulai Survey"</strong>. Survey terdiri dari 3 bagian singkat (~3 menit). Perhatikan <strong>XP Progress Bar</strong> di atas — ini menunjukkan kemajuan Anda menuju 100 XP.
              </Step>

              <Step number={3} title="Step 1 Survey — Profil Bisnis" screenshot="/img/guide/register-3.png">
                Isi informasi dasar bisnis Anda:
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li><strong>Nama Bisnis</strong> — Nama toko/kedai Anda</li>
                  <li><strong>Kategori Bisnis</strong> — Cafe, Restoran, Retail, dll.</li>
                  <li><strong>Lama Bisnis Berjalan</strong></li>
                  <li><strong>Rata-rata Omzet Bulanan</strong></li>
                  <li><strong>Nilai Transaksi per Pelanggan</strong></li>
                </ul>
                Klik <strong>"Lanjut"</strong> untuk melanjutkan.
              </Step>

              <Step number={4} title="Step 2 Survey — Situasi Saat Ini" screenshot="/img/guide/register-4.png">
                Isi kondisi operasional bisnis saat ini:
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li><strong>Jam / Periode Ramai</strong> — Pagi, Siang, Sore, dll.</li>
                  <li><strong>Segmen Pelanggan Utama</strong></li>
                  <li><strong>Program Loyalitas Sebelumnya</strong> — Stamp, POS, atau belum ada</li>
                  <li><strong>Sistem Kasir / POS</strong> yang digunakan</li>
                  <li><strong>Kegiatan Promosi</strong> saat ini</li>
                </ul>
                Klik <strong>"Lanjut"</strong> untuk melanjutkan.
              </Step>

              <Step number={5} title="Step 3 Survey — Tujuan & Harapan" screenshot="/img/guide/register-5.png">
                Pilih tujuan dan ekspektasi bisnis Anda:
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li><strong>Yang Ingin Dicapai</strong> — Pilih satu atau lebih tujuan</li>
                  <li><strong>Target Kenaikan Pelanggan Setia</strong></li>
                  <li><strong>Ekspektasi Kenaikan Omzet</strong> dalam 3 bulan</li>
                  <li><strong>Dari Mana Tahu GiftuPoint</strong></li>
                </ul>
                Klik <strong>"Selesai & Daftar"</strong> untuk lanjut ke form registrasi.
              </Step>

              <Step number={6} title="Isi Form Registrasi" screenshot="/img/guide/register-6.png">
                Setelah survey selesai, form registrasi muncul otomatis di halaman yang sama. Lengkapi data berikut:
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li><strong>Nama Toko / Bisnis</strong></li>
                  <li><strong>Kategori Bisnis</strong></li>
                  <li><strong>Nama Pemilik</strong> — Nama lengkap Anda</li>
                  <li><strong>Nomor WhatsApp</strong> — Format: 8xxxxxxxxxx (tanpa angka 0 di depan)</li>
                  <li><strong>Email</strong> — Untuk login dan verifikasi</li>
                  <li><strong>Password</strong> — Minimal 6 karakter</li>
                  <li><strong>Konfirmasi Password</strong></li>
                </ul>
                Klik <strong>"Daftar Sekarang"</strong>.
              </Step>

              <Step number={7} title="Simpan Kode Akses Kasir" screenshot="/img/guide/register-7.png">
                Setelah berhasil mendaftar, <strong>Kode Akses Kasir</strong> ditampilkan di layar. Simpan kode ini dengan baik karena dibutuhkan untuk:
                <ul className="list-disc list-inside mt-2 space-y-1">
                  <li>Login kasir ke sistem</li>
                  <li>Menghubungkan kasir dengan toko Anda</li>
                </ul>
                Klik <strong>"Masuk ke Dashboard"</strong> untuk lanjut ke halaman login.
              </Step>

              <Step number={8} title="Verifikasi Email (Wajib)" screenshot="/img/guide/register-8.png">
                Cek inbox email Anda dan klik link verifikasi untuk mengaktifkan akun sepenuhnya.
                <strong className="text-red-600"> Email harus diverifikasi sebelum dapat login.</strong>
                <div className="mt-4 flex justify-center">
                  <div className="border-4 border-slate-200 rounded-xl overflow-hidden shadow-lg max-w-xs sm:max-w-sm md:max-w-md">
                    <img src="/img/guide/register-9.png" alt="Email Verified" className="w-full h-auto" />
                  </div>
                </div>
                <p className="mt-3 text-sm text-slate-600">Setelah verifikasi berhasil, Anda dapat login menggunakan email dan password yang telah didaftarkan.</p>
              </Step>

              <InfoBox type="success">
                <strong>Selamat!</strong> Akun Anda sudah aktif dan siap digunakan. Login dengan email dan password yang telah didaftarkan.
              </InfoBox>
            </Accordion>

            <Accordion title="Cara Login" icon={LogIn}>
              <p className="text-slate-600 mb-6">
                Login sebagai pemilik bisnis untuk mengakses dashboard.
              </p>
              
              <div className="mb-6">
                <div className="flex justify-center">
                  <div className="border-4 border-slate-200 rounded-xl overflow-hidden shadow-lg max-w-xs sm:max-w-sm md:max-w-md">
                    <img src="/img/guide/login-owner.png" alt="Owner Login" className="w-full h-auto" />
                  </div>
                </div>
              </div>
              
              <h4 className="font-black text-slate-900 mb-3">Langkah-langkah:</h4>
              <ul className="list-disc list-inside space-y-2 text-slate-600">
                <li>Akses halaman login di <strong>/login</strong> atau klik tombol <strong>"Masuk"</strong></li>
                <li>Pastikan tab <strong>"Pemilik Bisnis"</strong> aktif (bukan Kasir)</li>
                <li>Masukkan <strong>Email</strong> dan <strong>Password</strong> yang terdaftar</li>
                <li>Klik tombol <strong>"Masuk"</strong> untuk ke dashboard</li>
              </ul>
              
              <InfoBox type="info">
                <strong>Login Kasir:</strong> Kasir menggunakan tab "Kasir" dengan <strong>Kode Akses</strong> dari pemilik bisnis, bukan email.
              </InfoBox>
            </Accordion>

            <Accordion title="Lupa Password" icon={Key}>
              <Step number={1} title="Klik Lupa Password" screenshot="/img/guide/owner-reset-password-1.png">
                Di halaman login, klik link <strong>"Lupa Password?"</strong>
              </Step>
              
              <Step number={2} title="Masukkan Email" screenshot="/img/guide/owner-reset-password-2.png">
                Masukkan email yang terdaftar di akun Anda.
              </Step>
              
              <Step number={3} title="Cek Email" screenshot="/img/guide/owner-reset-password-3.png">
                Buka inbox email Anda dan cari email dari GiftuPoint dengan subjek <strong>"Reset Password"</strong>.
              </Step>
              
              <Step number={4} title="Klik Link Reset" screenshot="/img/guide/owner-reset-password-4.png">
                Klik link di dalam email untuk membuat password baru.
              </Step>
              
              <Step number={5} title="Buat Password Baru" screenshot="/img/guide/owner-reset-password-5.png">
                Masukkan password baru (minimal 6 karakter) dan konfirmasi.
              </Step>
              
              <InfoBox type="info">
                Link reset password hanya berlaku selama <strong>1 jam</strong>. Jika expired, silakan request ulang.
              </InfoBox>
            </Accordion>

            {/* Dashboard Section */}
            <SectionDivider title="Menu Dashboard" />

            <Accordion title="Performance (Performa)" icon={BarChart3}>
              <p className="text-slate-600 mb-6">
                Menu Performance menampilkan ringkasan performa bisnis Anda secara keseluruhan.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div className="flex justify-center">
                  <div className="border-4 border-slate-200 rounded-xl overflow-hidden shadow-lg">
                    <img src="/img/guide/owner-performance-1.png" alt="Performance Overview" className="w-full h-auto" />
                  </div>
                </div>
                <div className="flex justify-center">
                  <div className="border-4 border-slate-200 rounded-xl overflow-hidden shadow-lg">
                    <img src="/img/guide/owner-performance-2.png" alt="Performance Details" className="w-full h-auto" />
                  </div>
                </div>
              </div>
              
              <h4 className="font-black text-slate-900 mb-3">Statistik yang Ditampilkan:</h4>
              <ul className="space-y-3 mb-6">
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-brand-purple mt-2"></div>
                  <div>
                    <strong>Total Revenue</strong> - Total pendapatan dari semua transaksi
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-brand-purple mt-2"></div>
                  <div>
                    <strong>Total Customers</strong> - Jumlah pelanggan yang terdaftar
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-brand-purple mt-2"></div>
                  <div>
                    <strong>Total Points</strong> - Total poin yang sudah diberikan
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <div className="w-2 h-2 rounded-full bg-brand-purple mt-2"></div>
                  <div>
                    <strong>Active Rewards</strong> - Jumlah reward yang sedang aktif
                  </div>
                </li>
              </ul>
              
              <h4 className="font-black text-slate-900 mb-3">Grafik Transaksi:</h4>
              <p className="text-slate-600 mb-4">
                Pilih periode <strong>7 Hari</strong>, <strong>14 Hari</strong>, atau <strong>30 Hari</strong> untuk melihat tren transaksi.
              </p>
              
              <h4 className="font-black text-slate-900 mb-3">Riwayat Transaksi:</h4>
              <p className="text-slate-600 mb-4">
                Tabel menampilkan daftar transaksi terbaru dengan informasi:
              </p>
              <ul className="list-disc list-inside space-y-1 text-slate-600">
                <li>Nama pelanggan</li>
                <li>Jumlah transaksi (Rupiah)</li>
                <li>Poin yang didapat</li>
                <li>Tanggal dan waktu</li>
              </ul>
              
              <h4 className="font-black text-slate-900 mb-3 mt-6">Riwayat Penukaran Reward:</h4>
              <p className="text-slate-600">
                Menampilkan daftar penukaran reward oleh pelanggan dengan status:
              </p>
              <ul className="list-disc list-inside space-y-1 text-slate-600 mt-2">
                <li><span className="text-emerald-600 font-bold">Selesai</span> - Reward sudah diberikan</li>
                <li><span className="text-amber-600 font-bold">Menunggu</span> - Menunggu konfirmasi kasir</li>
                <li><span className="text-red-600 font-bold">Ditolak</span> - Penukaran dibatalkan</li>
                <li><span className="text-slate-500 font-bold">Kadaluarsa</span> - Melewati batas waktu</li>
              </ul>
            </Accordion>

            <Accordion title="Customers (Pelanggan)" icon={Users}>
              <p className="text-slate-600 mb-6">
                Menu Customers untuk mengelola data pelanggan yang terdaftar di program loyalitas Anda.
              </p>
              
              <div className="mb-6">
                <div className="flex justify-center">
                  <div className="border-4 border-slate-200 rounded-xl overflow-hidden shadow-lg max-w-xs sm:max-w-sm md:max-w-md">
                    <img src="/img/guide/owner-member-list.png" alt="Customer List" className="w-full h-auto" />
                  </div>
                </div>
              </div>
              
              <h4 className="font-black text-slate-900 mb-3">Fitur yang Tersedia:</h4>
              
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h5 className="font-bold text-slate-900 mb-2">📋 Daftar Pelanggan</h5>
                  <p className="text-sm text-slate-600">
                    Lihat semua pelanggan dengan informasi: nama, nomor WhatsApp, total poin, tier membership, dan tanggal bergabung.
                  </p>
                </div>
                
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h5 className="font-bold text-slate-900 mb-2">🔍 Pencarian</h5>
                  <p className="text-sm text-slate-600">
                    Gunakan kotak pencarian untuk mencari pelanggan berdasarkan nama atau nomor telepon.
                  </p>
                </div>
                
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h5 className="font-bold text-slate-900 mb-2">➕ Tambah Pelanggan Baru</h5>
                  <p className="text-sm text-slate-600">
                    Klik tombol <strong>"Tambah Pelanggan"</strong> untuk mendaftarkan pelanggan baru secara manual.
                  </p>
                </div>
                
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h5 className="font-bold text-slate-900 mb-2">📱 Kirim Promo WhatsApp</h5>
                  <p className="text-sm text-slate-600">
                    Kirim informasi reward dan promo ke pelanggan via WhatsApp dengan satu klik.
                  </p>
                </div>
              </div>
              
              <h4 className="font-black text-slate-900 mb-3 mt-6">Tier Membership:</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-3 bg-orange-100 border-2 border-orange-200 rounded-xl text-center">
                  <span className="font-black text-orange-700">BRONZE</span>
                  <p className="text-xs text-orange-600 mt-1">0 - 99 poin</p>
                </div>
                <div className="p-3 bg-slate-100 border-2 border-slate-200 rounded-xl text-center">
                  <span className="font-black text-slate-700">SILVER</span>
                  <p className="text-xs text-slate-600 mt-1">100 - 499 poin</p>
                </div>
                <div className="p-3 bg-amber-100 border-2 border-amber-200 rounded-xl text-center">
                  <span className="font-black text-amber-700">GOLD</span>
                  <p className="text-xs text-amber-600 mt-1">500 - 999 poin</p>
                </div>
                <div className="p-3 bg-violet-100 border-2 border-violet-200 rounded-xl text-center">
                  <span className="font-black text-violet-700">PLATINUM</span>
                  <p className="text-xs text-violet-600 mt-1">1000+ poin</p>
                </div>
              </div>
            </Accordion>

            <Accordion title="Reward & Promo" icon={Gift}>
              <p className="text-slate-600 mb-6">
                Menu Reward & Promo untuk membuat dan mengelola hadiah yang bisa ditukarkan pelanggan.
              </p>
              
              <h4 className="font-black text-slate-900 mb-3">Daftar Reward:</h4>
              <div className="mb-6">
                <div className="flex justify-center">
                  <div className="border-4 border-slate-200 rounded-xl overflow-hidden shadow-lg max-w-xs sm:max-w-sm md:max-w-md">
                    <img src="/img/guide/owner-rewards-list.png" alt="Rewards List" className="w-full h-auto" />
                  </div>
                </div>
                <p className="text-sm text-slate-500 text-center mt-2">Tampilan daftar reward yang tersedia</p>
              </div>
              
              <h4 className="font-black text-slate-900 mb-3">Membuat Reward Baru:</h4>
              <div className="mb-6">
                <div className="flex justify-center">
                  <div className="border-4 border-slate-200 rounded-xl overflow-hidden shadow-lg max-w-xs sm:max-w-sm md:max-w-md">
                    <img src="/img/guide/owner-rewards-add.png" alt="Add Reward" className="w-full h-auto" />
                  </div>
                </div>
                <p className="text-sm text-slate-500 text-center mt-2">Form menambah reward baru</p>
              </div>
              <ul className="list-disc list-inside space-y-2 text-slate-600 mb-6">
                <li>Klik tombol <strong>"+ Tambah Reward"</strong> di bagian atas halaman</li>
                <li>Isi detail reward:
                  <ul className="list-disc list-inside ml-4 mt-1 space-y-1">
                    <li><strong>Nama Reward</strong> - Nama hadiah (contoh: Americano Gratis)</li>
                    <li><strong>Poin Dibutuhkan</strong> - Jumlah poin untuk menukar</li>
                    <li><strong>Deskripsi</strong> - Keterangan tambahan (opsional)</li>
                    <li><strong>Tanggal Mulai</strong> - Kapan reward mulai berlaku</li>
                    <li><strong>Tanggal Berakhir</strong> - Kapan reward expired</li>
                  </ul>
                </li>
                <li>Klik <strong>"Simpan"</strong> untuk membuat reward baru</li>
              </ul>
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">Active</span>
                  <span className="text-sm text-slate-600">Reward sedang berlaku dan bisa ditukarkan</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700 border border-blue-200">Scheduled</span>
                  <span className="text-sm text-slate-600">Reward dijadwalkan untuk tanggal mendatang</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 border border-red-200">Expired</span>
                  <span className="text-sm text-slate-600">Reward sudah melewati tanggal berakhir</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-500 border border-slate-200">Nonaktif</span>
                  <span className="text-sm text-slate-600">Reward dinonaktifkan secara manual</span>
                </div>
              </div>
              
              <h4 className="font-black text-slate-900 mb-3 mt-6">Mengelola Reward:</h4>
              <ul className="list-disc list-inside space-y-1 text-slate-600">
                <li><strong>Edit</strong> - Ubah detail reward yang sudah dibuat</li>
                <li><strong>Aktifkan/Nonaktifkan</strong> - Toggle status aktif reward</li>
                <li><strong>Hapus</strong> - Hapus reward secara permanen</li>
              </ul>
              
              <InfoBox type="warning">
                Reward yang sudah ditukarkan pelanggan tidak bisa dihapus. Anda hanya bisa menonaktifkannya.
              </InfoBox>
            </Accordion>

            <Accordion title="Billing & Invoice" icon={CreditCard}>
              <p className="text-slate-600 mb-6">
                Menu Billing & Invoice untuk melihat tagihan dan riwayat transaksi biaya layanan.
              </p>
              
              <div className="mb-6">
                <div className="flex justify-center">
                  <div className="border-4 border-slate-200 rounded-xl overflow-hidden shadow-lg max-w-xs sm:max-w-sm md:max-w-md">
                    <img src="/img/guide/owner-billing.png" alt="Billing & Invoice" className="w-full h-auto" />
                  </div>
                </div>
              </div>
              
              <h4 className="font-black text-slate-900 mb-3">Informasi yang Ditampilkan:</h4>
              
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h5 className="font-bold text-slate-900 mb-2">📊 Ringkasan Bulanan</h5>
                  <p className="text-sm text-slate-600">
                    Total transaksi dan biaya layanan untuk bulan yang dipilih.
                  </p>
                </div>
                
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h5 className="font-bold text-slate-900 mb-2">💰 Biaya Layanan</h5>
                  <p className="text-sm text-slate-600">
                    GiftuPoint mengenakan biaya <strong>5% per transaksi</strong>. Biaya ini dihitung otomatis dari setiap transaksi yang tercatat.
                  </p>
                </div>
                
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h5 className="font-bold text-slate-900 mb-2">📋 Riwayat Transaksi</h5>
                  <p className="text-sm text-slate-600">
                    Daftar lengkap transaksi dengan detail biaya layanan masing-masing.
                  </p>
                </div>
                
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h5 className="font-bold text-slate-900 mb-2">📤 Upload Bukti Pembayaran</h5>
                  <p className="text-sm text-slate-600">
                    Jika ada tagihan yang belum dibayar, upload bukti transfer untuk konfirmasi.
                  </p>
                </div>
              </div>
              
              <h4 className="font-black text-slate-900 mb-3 mt-6">Cara Melihat Invoice:</h4>
              <Step number={1} title="Pilih Bulan dan Tahun">
                Gunakan dropdown untuk memilih periode yang ingin dilihat.
              </Step>
              <Step number={2} title="Lihat Detail Tagihan">
                Invoice akan menampilkan total transaksi, biaya layanan, dan status pembayaran.
              </Step>
            </Accordion>

            {/* WhatsApp Integration */}
            <SectionDivider title="Integrasi WhatsApp" />
            
            <Accordion title="Notifikasi WhatsApp Otomatis" icon={MessageCircle}>
              <p className="text-slate-600 mb-6">
                GiftuPoint mengirimkan notifikasi WhatsApp otomatis ke pelanggan dalam beberapa kondisi:
              </p>
              
              <div className="space-y-4">
                <div className="p-4 bg-emerald-50 border-2 border-emerald-200 rounded-xl">
                  <h5 className="font-bold text-emerald-900 mb-2">✅ Pendaftaran Member Baru</h5>
                  <p className="text-sm text-emerald-700">
                    Pelanggan menerima pesan selamat datang dengan informasi poin awal.
                  </p>
                </div>
                
                <div className="p-4 bg-blue-50 border-2 border-blue-200 rounded-xl">
                  <h5 className="font-bold text-blue-900 mb-2">🧾 Setiap Transaksi</h5>
                  <p className="text-sm text-blue-700">
                    Pelanggan menerima notifikasi poin yang didapat beserta tombol interaktif untuk cek poin dan lihat reward.
                  </p>
                </div>
                
                <div className="p-4 bg-purple-50 border-2 border-purple-200 rounded-xl">
                  <h5 className="font-bold text-purple-900 mb-2">🎁 Penukaran Reward</h5>
                  <p className="text-sm text-purple-700">
                    Pelanggan menerima kode penukaran yang harus ditunjukkan ke kasir.
                  </p>
                </div>
              </div>
              
              <InfoBox type="info">
                Notifikasi WhatsApp dikirim melalui Twilio. Pastikan nomor WhatsApp pelanggan valid dan aktif.
              </InfoBox>
            </Accordion>
          </div>
        )}

        {/* ==================== CASHIER GUIDE ==================== */}
        {activeTab === 'cashier' && (
          <div>
            {/* Getting Started Section */}
            <SectionDivider title="Memulai" />
            
            <Accordion title="Cara Login sebagai Kasir" icon={LogIn} defaultOpen>
              <p className="text-slate-600 mb-6">
                Kasir login menggunakan <strong>Kode Akses</strong> yang diberikan oleh pemilik bisnis.
              </p>
              
              <div className="mb-6">
                <div className="flex justify-center">
                  <div className="border-4 border-slate-200 rounded-xl overflow-hidden shadow-lg max-w-xs sm:max-w-sm md:max-w-md">
                    <img src="/img/guide/login-cashier.png" alt="Cashier Login" className="w-full h-auto" />
                  </div>
                </div>
              </div>
              
              <h4 className="font-black text-slate-900 mb-3">Langkah-langkah:</h4>
              <ul className="list-disc list-inside space-y-2 text-slate-600">
                <li>Akses halaman login di <strong>/login</strong></li>
                <li>Klik tab <strong>"Kasir"</strong> (bukan Pemilik Bisnis)</li>
                <li>Masukkan kredensial:
                  <ul className="list-disc list-inside ml-4 mt-1 space-y-1">
                    <li><strong>Email</strong> - Email akun kasir Anda</li>
                    <li><strong>Password</strong> - Password akun kasir</li>
                    <li><strong>Kode Akses</strong> - Kode dari pemilik bisnis (contoh: ABC-12)</li>
                  </ul>
                </li>
                <li>Klik tombol <strong>"Masuk"</strong> untuk ke dashboard kasir</li>
              </ul>
              
              <InfoBox type="warning">
                Jika Anda belum memiliki akun kasir, minta pemilik bisnis untuk mendaftarkan Anda terlebih dahulu.
              </InfoBox>
            </Accordion>

            {/* Menu Section */}
            <SectionDivider title="Menu Kasir" />

            <Accordion title="New Member (Daftarkan Member Baru)" icon={FileText}>
              <p className="text-slate-600 mb-6">
                Menu ini digunakan untuk mendaftarkan pelanggan baru ke program loyalitas.
              </p>
              
              <Step number={1} title="Isi Data Pelanggan" screenshot="/img/guide/cashier-member-new.png">
                <ul className="list-disc list-inside space-y-1">
                  <li><strong>Nama Pelanggan</strong> - Nama lengkap pelanggan</li>
                  <li><strong>Nomor WhatsApp</strong> - Format: 812xxxxxxxx (tanpa 0 di depan)</li>
                  <li><strong>Total Belanja</strong> - Jumlah transaksi dalam Rupiah</li>
                </ul>
              </Step>
              
              <Step number={2} title="Cek Poin yang Didapat">
                Sistem akan otomatis menghitung poin berdasarkan total belanja:
                <div className="mt-2 p-3 bg-brand-purple/10 rounded-xl">
                  <span className="font-black text-brand-purple">Setiap Rp 10.000 = 1 Poin</span>
                </div>
              </Step>
              
              <Step number={3} title="Klik Daftarkan Member">
                Tekan tombol <strong>"DAFTARKAN MEMBER"</strong> untuk menyimpan data.
              </Step>
              
              <InfoBox type="success">
                Pelanggan akan otomatis menerima pesan WhatsApp selamat datang dengan informasi poin!
              </InfoBox>
            </Accordion>

            <Accordion title="Member List (Daftar Member)" icon={Users}>
              <p className="text-slate-600 mb-6">
                Menu ini menampilkan daftar semua pelanggan yang terdaftar di toko.
              </p>
              
              <div className="mb-6">
                <div className="flex justify-center">
                  <div className="border-4 border-slate-200 rounded-xl overflow-hidden shadow-lg max-w-xs sm:max-w-sm md:max-w-md">
                    <img src="/img/guide/cashier-member-list.png" alt="Member List" className="w-full h-auto" />
                  </div>
                </div>
              </div>
              
              <h4 className="font-black text-slate-900 mb-3">Fitur yang Tersedia:</h4>
              
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h5 className="font-bold text-slate-900 mb-2">🔍 Cari Pelanggan</h5>
                  <p className="text-sm text-slate-600">
                    Ketik nama atau nomor telepon untuk mencari pelanggan dengan cepat.
                  </p>
                </div>
                
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h5 className="font-bold text-slate-900 mb-2">➕ Tambah Transaksi</h5>
                  <p className="text-sm text-slate-600">
                    Klik pada pelanggan untuk menambahkan transaksi baru dan memberikan poin.
                  </p>
                </div>
                
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h5 className="font-bold text-slate-900 mb-2">📱 Kirim Promo</h5>
                  <p className="text-sm text-slate-600">
                    Kirim informasi reward ke pelanggan via WhatsApp dengan tombol <strong>"Kirim Promo"</strong>.
                  </p>
                </div>
                
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h5 className="font-bold text-slate-900 mb-2">💰 Lihat Poin</h5>
                  <p className="text-sm text-slate-600">
                    Lihat jumlah poin dan tier membership pelanggan.
                  </p>
                </div>
              </div>
            </Accordion>

            <Accordion title="Reward & Promo" icon={Gift}>
              <p className="text-slate-600 mb-6">
                Menu ini untuk melihat reward yang tersedia dan memproses penukaran reward pelanggan.
              </p>
              
              <div className="mb-6">
                <div className="flex justify-center">
                  <div className="border-4 border-slate-200 rounded-xl overflow-hidden shadow-lg max-w-xs sm:max-w-sm md:max-w-md">
                    <img src="/img/guide/cashier-rewards.png" alt="Rewards List" className="w-full h-auto" />
                  </div>
                </div>
              </div>
              
              <h4 className="font-black text-slate-900 mb-3">Melihat Reward Aktif:</h4>
              <p className="text-slate-600 mb-4">
                Daftar reward yang sedang aktif akan ditampilkan dengan informasi poin yang dibutuhkan.
              </p>
              
              <h4 className="font-black text-slate-900 mb-3">Memproses Penukaran Reward:</h4>
              
              <Step number={1} title="Pilih Pelanggan">
                Cari dan pilih pelanggan yang ingin menukarkan reward.
              </Step>
              
              <Step number={2} title="Pilih Reward">
                Pilih reward yang ingin ditukarkan. Pastikan poin pelanggan mencukupi.
              </Step>
              
              <Step number={3} title="Konfirmasi Penukaran">
                Sistem akan mengirimkan kode penukaran ke WhatsApp pelanggan.
              </Step>
              
              <Step number={4} title="Validasi Kode">
                Minta pelanggan menunjukkan kode penukaran yang diterima via WhatsApp.
              </Step>
              
              <Step number={5} title="Berikan Reward">
                Setelah validasi berhasil, berikan reward kepada pelanggan dan tandai sebagai selesai.
              </Step>
              
              <InfoBox type="warning">
                Poin pelanggan akan otomatis terpotong setelah penukaran dikonfirmasi.
              </InfoBox>
            </Accordion>

            <Accordion title="Rules (Aturan Poin)" icon={BookOpen}>
              <p className="text-slate-600 mb-6">
                Menu ini menampilkan aturan perhitungan poin yang berlaku di toko.
              </p>
              
              <div className="mb-6">
                <div className="flex justify-center">
                  <div className="border-4 border-slate-200 rounded-xl overflow-hidden shadow-lg max-w-xs sm:max-w-sm md:max-w-md">
                    <img src="/img/guide/cashier-rules.png" alt="Point Rules" className="w-full h-auto" />
                  </div>
                </div>
              </div>
              
              <h4 className="font-black text-slate-900 mb-3">Informasi yang Ditampilkan:</h4>
              
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h5 className="font-bold text-slate-900 mb-2">📊 Aturan Dasar</h5>
                  <p className="text-sm text-slate-600">
                    Aturan standar perhitungan poin (contoh: Rp 10.000 = 1 poin)
                  </p>
                </div>
                
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h5 className="font-bold text-slate-900 mb-2">🎉 Promo Aktif</h5>
                  <p className="text-sm text-slate-600">
                    Promo poin berlipat yang sedang berjalan (contoh: 2x poin di hari Jumat)
                  </p>
                </div>
                
                <div className="p-4 bg-slate-50 rounded-xl">
                  <h5 className="font-bold text-slate-900 mb-2">📅 Periode Promo</h5>
                  <p className="text-sm text-slate-600">
                    Tanggal mulai dan berakhir promo yang sedang berjalan
                  </p>
                </div>
              </div>
              
              <InfoBox type="info">
                Aturan poin diatur oleh pemilik bisnis. Kasir hanya bisa melihat, tidak bisa mengubah.
              </InfoBox>
            </Accordion>

            {/* Tips Section */}
            <SectionDivider title="Tips & Trik" />
            
            <Accordion title="Tips untuk Kasir" icon={HelpCircle}>
              <div className="space-y-4">
                <div className="p-4 bg-emerald-50 border-2 border-emerald-200 rounded-xl">
                  <h5 className="font-bold text-emerald-900 mb-2">💡 Selalu Tanyakan Nomor Member</h5>
                  <p className="text-sm text-emerald-700">
                    Tanyakan apakah pelanggan sudah menjadi member sebelum memproses transaksi. Cari dengan nomor WhatsApp untuk akurasi.
                  </p>
                </div>
                
                <div className="p-4 bg-blue-50 border-2 border-blue-200 rounded-xl">
                  <h5 className="font-bold text-blue-900 mb-2">📱 Pastikan Nomor WhatsApp Benar</h5>
                  <p className="text-sm text-blue-700">
                    Verifikasi nomor WhatsApp pelanggan sebelum mendaftarkan. Notifikasi poin akan dikirim ke nomor ini.
                  </p>
                </div>
                
                <div className="p-4 bg-purple-50 border-2 border-purple-200 rounded-xl">
                  <h5 className="font-bold text-purple-900 mb-2">🎁 Informasikan Reward yang Tersedia</h5>
                  <p className="text-sm text-purple-700">
                    Beritahu pelanggan reward apa saja yang bisa mereka tukarkan dan berapa poin yang dibutuhkan.
                  </p>
                </div>
                
                <div className="p-4 bg-amber-50 border-2 border-amber-200 rounded-xl">
                  <h5 className="font-bold text-amber-900 mb-2">✅ Validasi Kode Penukaran</h5>
                  <p className="text-sm text-amber-700">
                    Selalu minta pelanggan menunjukkan kode penukaran dari WhatsApp sebelum memberikan reward.
                  </p>
                </div>
              </div>
            </Accordion>
          </div>
        )}

        {/* Footer */}
        <div className="mt-16 text-center">
          <div className="p-8 bg-gradient-to-r from-brand-purple/10 to-brand-teal/10 rounded-3xl border-4 border-slate-200">
            <h3 className="font-black text-xl text-slate-900 mb-3">Butuh Bantuan Lebih Lanjut?</h3>
            <p className="text-slate-600 mb-6">
              Tim support kami siap membantu Anda
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="https://wa.me/6281255411444"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-emerald-500 text-white font-bold rounded-xl hover:bg-emerald-600 transition-colors"
              >
                <MessageCircle className="w-5 h-5" />
                Hubungi via WhatsApp
              </a>
              <a
                href="mailto:support@giftupoint.com"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors"
              >
                <Mail className="w-5 h-5" />
                Email Support
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Footer - Matching Landing Page */}
      <Footer />
    </div>
  );
};

// Footer Component matching Landing Page
const Footer = () => {
  const navigate = useNavigate();
  
  return (
    <footer id="footer" className="bg-[#0F172A] pt-32 pb-16 px-6 text-white border-t border-white/5 mt-16">
      <div className="max-w-7xl mx-auto">
        <div className="grid md:grid-cols-4 gap-12 md:gap-20 mb-24">
          <div className="col-span-1">
            <div className="flex items-center gap-3 mb-8">
              <img 
                src="/img/logo-full-dark.png" 
                alt="GiftuPoint" 
                className="h-10 w-auto"
              />
            </div>
            <p className="text-slate-500 font-bold leading-relaxed text-sm">Program loyalitas berbasis WhatsApp untuk bisnis F&B dan retail di Indonesia.</p>
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-[0.3em] text-slate-600 mb-8">Quick Links</h4>
            <ul className="space-y-4 text-slate-400 font-bold text-sm">
              <li><button onClick={() => navigate('/')} className="hover:text-brand-teal transition-colors">Home</button></li>
              <li><button onClick={() => navigate('/about?tab=about')} className="hover:text-brand-teal transition-colors">About Us</button></li>
              <li><span className="text-brand-teal">User Guide</span></li>
              <li><a href="/#pricing" className="hover:text-brand-teal transition-colors">Pricing</a></li>
              <li><button onClick={() => navigate('/about?tab=support')} className="hover:text-brand-teal transition-colors">Contact</button></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-[0.3em] text-slate-600 mb-8">Legal</h4>
            <ul className="space-y-4 text-slate-400 font-bold text-sm">
              <li><button onClick={() => navigate('/about?tab=terms')} className="hover:text-brand-teal transition-colors">Terms & Conditions</button></li>
              <li><button onClick={() => navigate('/about?tab=terms')} className="hover:text-brand-teal transition-colors">Privacy Policy</button></li>
              <li><button onClick={() => navigate('/about?tab=terms')} className="hover:text-brand-teal transition-colors">Cookie Policy</button></li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-black uppercase tracking-[0.3em] text-slate-600 mb-8">Newsletter</h4>
            <p className="text-slate-500 font-bold text-xs mb-6">Dapatkan tips loyalitas dan update produk terbaru.</p>
            <div className="flex gap-2 p-2 bg-slate-800 rounded-2xl border border-slate-700">
              <input type="email" placeholder="Email" className="bg-transparent border-none outline-none px-4 flex-grow text-sm font-bold placeholder:text-slate-600 text-white" />
              <button className="p-3 bg-brand-teal text-slate-900 rounded-xl hover:opacity-90 transition-colors"><Send className="w-4 h-4" /></button>
            </div>
          </div>
        </div>
        <div className="pt-16 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-8">
          <p className="text-slate-600 text-[10px] font-black uppercase tracking-[0.3em]">© 2026 GiftuPoint by PT. Nexaops Solusi Digital. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="https://instagram.com/giftupoint" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-pink-400 hover:bg-slate-700 transition-all"><Instagram className="w-5 h-5" /></a>
            <a href="https://linkedin.com/company/giftupoint" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-blue-400 hover:bg-slate-700 transition-all"><Linkedin className="w-5 h-5" /></a>
            <a href="https://twitter.com/giftupoint" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-sky-400 hover:bg-slate-700 transition-all"><Twitter className="w-5 h-5" /></a>
            <a href="https://youtube.com/@giftupoint" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 hover:text-red-400 hover:bg-slate-700 transition-all"><Youtube className="w-5 h-5" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
};
