# 🔓 Login Bebas - GiftuPoint Dashboard

## Mode Login Tanpa Validasi

Dashboard ini menggunakan **bypass authentication** untuk kemudahan development dan testing.

---

## 🚀 Cara Login

### Owner Login
1. Buka http://localhost:5173/login
2. Tab "Owner" (default)
3. **Isi apapun atau kosongkan** field Email dan Password
4. Klik "Masuk Sekarang"
5. ✅ Langsung masuk ke Dashboard sebagai Owner

### Kasir Login
1. Buka http://localhost:5173/login
2. Klik tab "Kasir"
3. **Isi apapun atau kosongkan** field Token
4. Klik "Masuk Sekarang"
5. ✅ Langsung masuk ke Dashboard sebagai Kasir

---

## 📋 Fake User Data yang Di-generate

### Saat Login Owner:
```javascript
{
  user_id: 'owner-123',
  email: '[yang Anda isi atau owner@demo.com]',
  full_name: 'Demo Owner',
  role: 'owner',
  store_name: 'Kopi Kenangan Demo',
  access_code: 'DEMO-88'
}
```

### Saat Login Kasir:
```javascript
{
  user_id: 'cashier-123',
  email: 'kasir@demo.com',
  full_name: 'Demo Kasir',
  role: 'cashier',
  store_name: 'Kopi Kenangan Demo',
  access_code: '[yang Anda isi atau DEMO-88]'
}
```

---

## ✨ Fitur

- ✅ **Tidak ada validasi** - Isi apapun langsung masuk
- ✅ **Field opsional** - Boleh kosong semua
- ✅ **Toggle Owner/Kasir** - Switch role dengan mudah
- ✅ **Fake JWT Token** - Otomatis di-generate
- ✅ **Persist di localStorage** - Login tetap tersimpan
- ✅ **Access Code** muncul di Dashboard (DEMO-88)

---

## 🎯 Testing Checklist

### Test Owner:
- [ ] Login tanpa isi apapun
- [ ] Login dengan email random
- [ ] Dashboard muncul dengan role="owner"
- [ ] Access Code "DEMO-88" muncul di dashboard
- [ ] Bisa navigate ke semua view (Performance, Customers, Rewards)
- [ ] Bisa buka modal Support dan Account

### Test Kasir:
- [ ] Login tanpa isi token
- [ ] Login dengan token random
- [ ] Dashboard muncul dengan role="cashier"
- [ ] Full name = "Demo Kasir"
- [ ] Bisa akses semua fitur yang sama dengan owner

---

## 🔧 Technical Details

**Login Flow:**
1. User submit form (Owner atau Kasir)
2. **TIDAK ADA** request ke backend
3. Langsung buat fake user object
4. Simpan ke localStorage (token, user, accessCode)
5. Update Zustand store
6. Navigate ke `/dashboard`

**File yang Dimodifikasi:**
- `frontend/src/pages/Login.jsx` - Bypass authentication logic
- Field email, password, token → **TIDAK required**

**File yang Dihapus:**
- ❌ `DUMMY_CREDENTIALS.md`
- ❌ `SETUP_LOGIN.md`
- ❌ `backend/seed_dummy_data.py`
- ❌ Backend endpoint `/registration/login-cashier`

---

## ⚠️ PENTING

**Mode ini HANYA untuk development!**

Untuk production:
1. Re-enable backend authentication
2. Implement proper JWT validation
3. Add password hashing
4. Enable HTTPS
5. Add rate limiting
6. Remove bypass logic

---

## 🐛 Troubleshooting

### Dashboard tidak muncul setelah login
- Clear localStorage: `localStorage.clear()`
- Refresh browser
- Check console untuk errors

### Logout tidak berfungsi
- Logout akan clear localStorage
- Redirect ke `/login`
- Login ulang dengan cara yang sama

---

Dibuat: 2026-01-07
Mode: **BYPASS AUTHENTICATION**
Status: ✅ Development Only
