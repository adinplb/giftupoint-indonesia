# Panduan Screenshot

Folder ini berisi screenshot untuk halaman Panduan Pengguna.

## Struktur File Screenshot

### Pendaftaran Owner
- `register-1.png` - Halaman Get Started
- `register-2.png` - Form pendaftaran
- `register-3.png` - Access Code setelah pendaftaran

### Login
- `login-owner.png` - Tab login pemilik bisnis
- `login-cashier.png` - Tab login kasir

### Dashboard Owner
- `owner-performance.png` - Menu Performance/Performa
- `owner-customers.png` - Menu Customers/Pelanggan
- `owner-rewards.png` - Menu Reward & Promo
- `owner-billing.png` - Menu Billing & Invoice

### Dashboard Kasir
- `cashier-member-new.png` - Menu New Member
- `cashier-member-list.png` - Menu Member List
- `cashier-rewards-list.png` - Menu Reward & Promo
- `cashier-rules.png` - Menu Rules

## Cara Menambahkan Screenshot

1. Ambil screenshot dari browser
2. Simpan dengan nama sesuai daftar di atas
3. Ukuran yang disarankan: width minimal 800px
4. Format: PNG atau JPG

## Cara Mengaktifkan Screenshot di Panduan

Buka file `src/pages/UserGuide.tsx` dan uncomment baris `screenshot` pada komponen `Step`:

```tsx
<Step number={1} title="Buka Halaman Pendaftaran">
  Klik tombol ...
  screenshot="/img/guide/register-1.png"  // <- uncomment baris ini
</Step>
```
