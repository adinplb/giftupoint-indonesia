# Panduan Screenshot

Folder ini berisi screenshot untuk halaman Panduan Pengguna.

## Struktur File Screenshot

Daftar di bawah mengikuti file yang benar-benar ada di `frontend/public/img/guide/`. Untuk urutan/label pasti per langkah, rujuk komponen `Step` di `src/pages/UserGuide.tsx` — beberapa alur (mis. pendaftaran, reset password) punya lebih dari satu screenshot berurutan (`-1`, `-2`, dst).

### Pendaftaran Owner
- `register-1.png` s/d `register-9.png` - Alur RegistrationModal (profil bisnis, pilih paket, situasi saat ini, tujuan & harapan, bukti pembayaran, verifikasi email)

### Login
- `login-owner.png` - Tab login pemilik bisnis
- `login-cashier.png` - Tab login kasir
- `owner-reset-password-1.png` s/d `owner-reset-password-5.png` - Alur reset password

### Dashboard Owner
- `owner-performance-1.png`, `owner-performance-2.png` - Menu Performance/Performa
- `owner-member-list.png` - Menu Customers/Pelanggan
- `owner-rewards-list.png`, `owner-rewards-add.png` - Menu Reward & Promo
- `owner-billing.png` - Menu Kuota & Billing

### Dashboard Kasir
- `cashier-member-new.png` - Menu New Member
- `cashier-member-list.png` - Menu Member List
- `cashier-rewards.png` - Menu Reward & Promo
- `cashier-rules.png` - Menu Rules

## Cara Menambahkan Screenshot

1. Ambil screenshot dari browser
2. Simpan dengan nama sesuai daftar di atas
3. Ukuran yang disarankan: width minimal 800px
4. Format: PNG atau JPG

## Cara Mengaktifkan Screenshot di Panduan

`src/pages/UserGuide.tsx` saat ini tidak lagi mereferensikan folder `img/guide/` sama sekali — file gambar di sini sudah ada tapi belum disambungkan ke komponen manapun. Sebelum menambah screenshot baru, cek dulu struktur `UserGuide.tsx` terkini untuk tahu cara pemasangan gambar yang berlaku sekarang (kemungkinan sudah berubah dari pola `screenshot=` lama).
