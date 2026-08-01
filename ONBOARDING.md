# GiftuPoint — Engineering Onboarding

Dokumen ini untuk engineer baru (Digital Solutions Engineer) yang baru bergabung ke tim GiftuPoint. Tujuannya: setelah membaca ini, kamu paham *bagaimana* sistem ini bekerja dan *kenapa* dibangun seperti sekarang — bukan sekadar daftar file.

Asumsi pembaca: sudah terbiasa dengan web development pada umumnya (REST API, React, Docker, Git) tapi baru pertama kali masuk ke stack/codebase spesifik ini.

Untuk quick-start deploy dan referensi environment variable, lihat [README.md](README.md) — dokumen ini melengkapi, bukan menggantikan README.

---

## 1. Apa itu GiftuPoint?

Platform loyalty **multi-tenant** berbasis WhatsApp untuk UMKM Indonesia (kafe, retail, salon, laundry, dll). Ide intinya: pelanggan tidak perlu install aplikasi apapun — semua interaksi (cek poin, lihat katalog reward, tukar poin) terjadi lewat WhatsApp yang sudah mereka pakai sehari-hari.

**Alur bisnis inti:**
1. Pemilik toko (**owner**) daftar dan pilih paket kuota token (Pemikat/Penglaris/Primadona/Enterprise).
2. Owner top-up kuota token — 1 token = 1 siklus transaksi/notifikasi WhatsApp.
3. Kasir di toko mencatat transaksi atau mendaftarkan pelanggan baru lewat dashboard kasir.
4. Sistem otomatis mengirim notifikasi WhatsApp ke pelanggan (poin didapat, sisa poin, katalog reward) via **Twilio WhatsApp Business API**.
5. Pelanggan bisa cek poin dan tukar reward langsung dari WhatsApp, atau kasir bantu proses manual.
6. Owner memantau semuanya dari dashboard: transaksi, pelanggan, reward, sisa kuota token.

**Tiga peran (role) pengguna:**
- **Owner** — pemilik bisnis, akses penuh ke dashboard owner (analytics, kelola reward, kelola kasir, billing).
- **Cashier** — staf toko, akses terbatas ke dashboard kasir (catat transaksi, daftarkan member, redeem reward). Login pakai *access code* toko, bukan email/password — di-generate/reset oleh owner.
- **Admin** — tim internal GiftuPoint, akses dashboard admin (verifikasi pembayaran, kelola merchant, lihat data survey pra-registrasi).

**Model bisnis: kuota/token, bukan biaya langganan flat.** Setiap paket (Pemikat/Penglaris/Primadona) punya jumlah token dan masa aktif tertentu. 1 token terpakai setiap kali sistem mengirim notifikasi WhatsApp (transaksi baru, redemption). Kalau token habis ATAU masa aktif berakhir — mana saja duluan — merchant diblokir dari fitur yang butuh notifikasi (lihat §5 soal *quota gating*). Enterprise adalah tier custom-quote (harga & kuota by konsultasi, bukan self-service).

---

## 2. Tech Stack Singkat

| Layer | Teknologi |
|---|---|
| Backend | FastAPI (Python 3.11) + MongoDB (driver **Motor**, async — **tidak ada ORM**) |
| Frontend | React 18 + Vite + TypeScript (campuran `.tsx`/`.jsx`, lihat §7) + TailwindCSS |
| State (frontend) | Zustand (auth) + TanStack React Query (server-state cache) |
| WhatsApp | Twilio WhatsApp Business API — **Content Templates**, bukan API generik |
| Auth | JWT (python-jose), password hash bcrypt |
| Deploy | Docker Compose (dev) → Docker Swarm + Traefik (production), lewat GitLab CI/CD |
| Testing | pytest (backend), Vitest (frontend, logic-only — lihat §9) |

---

## 3. Struktur Direktori

```
giftupoint-loyalty/
├── backend/
│   ├── app/
│   │   ├── api/            # 1 router per domain (customers.py, rewards.py, quota.py, dst)
│   │   ├── core/            # config.py (Settings + PRICING_PLANS), security.py (JWT + gating)
│   │   ├── models/
│   │   │   └── schemas.py   # SEMUA Pydantic model — ini contract data layer, baca ini duluan
│   │   ├── services/
│   │   │   ├── mongodb.py         # satu-satunya lapisan akses database (lihat §6)
│   │   │   ├── whatsapp_service.py # kirim pesan Twilio (lihat §8)
│   │   │   ├── scheduler.py       # background job LEGACY, sudah tidak jalan (lihat §6)
│   │   │   ├── email_service.py
│   │   │   ├── ai_generator.py
│   │   │   └── business_summary_export.py
│   │   ├── utils/qrcode_generator.py
│   │   └── main.py          # entrypoint FastAPI: CORS, router registration, lifecycle
│   ├── tests/                # 1 file test per domain, lihat §9
│   └── requirements.txt / requirements-test.txt
├── frontend/
│   ├── src/
│   │   ├── pages/            # halaman top-level yang di-routing (lihat App.jsx)
│   │   │   └── subpages/     # halaman marketing turunan landing page
│   │   ├── views/             # tab konten dashboard OWNER
│   │   ├── components/
│   │   │   └── cashier/       # tab konten dashboard KASIR
│   │   ├── stores/authStore.js # Zustand — satu-satunya global state
│   │   ├── services/api.js    # SATU axios instance + semua modul API
│   │   └── test/              # Vitest, logic-only
│   ├── App.jsx                # routing react-router-dom v6
│   └── vite.config.js
├── docker-compose.yml          # dev environment
├── docker-stack.yml             # production (Docker Swarm)
├── docker-stack.dev.yml         # staging/dev server (Docker Swarm)
├── .gitlab-ci.yml               # pipeline: test → build → deploy
├── env.example                  # env var CANONICAL (pakai ini, bukan backend/.env.example — lihat §10)
└── docs/
    ├── DEPLOYMENT.md
    ├── TWILIO.md
    └── GITLAB_CICD_VARIABLES.md
```

---

## 4. Model Data (baca `backend/app/models/schemas.py`)

Semua kontrak data (request/response API) didefinisikan sebagai Pydantic model di **satu file** ini (~1000 baris). Tidak ada model ORM terpisah — MongoDB diakses langsung sebagai dict via `mongodb.py` (lihat §6), dan Pydantic model ini yang jadi "bentuk" datanya di level API.

**Entitas utama dan hubungannya:**

- **User** (`role`: owner/cashier/admin) — cashier punya `owner_id`/`store_id` yang merujuk ke owner & toko yang menaunginya (kasir tidak punya akun mandiri, selalu "milik" satu toko).
- **Store** — milik satu owner (`owner_id`), punya `access_code` yang dipakai kasir untuk login/registrasi diri.
- **Customer** — **desain penting**: satu nomor WhatsApp = satu identitas customer **global**, tapi bisa punya banyak `memberships` (satu per toko yang dia ikuti). Tiap membership independen: poin, tier, riwayat transaksi terpisah per toko. Jadi satu pelanggan bisa jadi member di toko A dan toko B sekaligus, dengan poin yang tidak tercampur.
- **Transaction** — pencatatan transaksi (earn poin), merujuk ke Customer + Store + User (siapa yang input, biasanya kasir).
- **PointRule** — aturan konversi poin (misal "1 poin per Rp10.000"), platform-controlled, read-only dari sisi frontend.
- **Reward** — katalog hadiah milik owner, bisa scoped ke satu toko (`store_id`) atau global (`store_id=null`).
- **Redemption** — proses penukaran poin jadi reward, punya status (pending/approved/rejected/completed/expired) dan kode 6-digit + QR code untuk validasi di kasir.
- **Quota/Billing** (model AKTIF, lihat §5): `quota_balances` (saldo token per owner), `quota_ledger` (log audit append-only setiap perubahan saldo), `quota_topups` (permintaan top-up dan status verifikasinya).
- **SurveyResponse** — data profil bisnis dari form pra-registrasi, di-link ke `owner_id`/`store_id` setelah registrasi selesai.

**⚠️ Penting — ada 2 sistem billing di codebase, cuma 1 yang aktif:**
- `backend/app/api/billing.py` + `invoices.py` + field `BillingStatus`/`MonthlyInvoice` di schemas.py adalah **model LEGACY** (trial 14 hari + biaya 5% per transaksi). Route-nya masih terdaftar (supaya tidak 404 kalau ada pemanggil lama) tapi **tidak lagi ditegakkan** — jangan bangun fitur baru di atas ini.
- `backend/app/api/quota.py` + `mongodb.py`'s quota methods adalah model **AKTIF** — sistem kuota/token yang sedang dipakai sekarang. Ini yang perlu kamu pahami.

---

## 5. Sistem Kuota/Token & Quota Gating

Ini logic bisnis paling sering disentuh, jadi perlu dipahami detail.

**Konsep:**
- Setiap owner punya 1 dokumen `quota_balances`: `quota_balance` (sisa token), `quota_plan`, `quota_expires_at` (kapan masa aktif berakhir).
- Status kesehatan kuota (`status`: `aman`/`kritis`, `status_reason`: `aman`/`token_low`/`expiry_soon`/`both`/`exhausted`) **selalu dihitung ulang saat dibaca** (bukan disimpan sebagai cache) — logic ada di `MongoDB.get_quota_status_reason()` di `backend/app/services/mongodb.py`. **"Kritis" muncul kalau token ≤10 ATAU sisa masa aktif ≤7 hari** (bukan AND — masing-masing kondisi independen bisa memicu kritis sendiri-sendiri; kalau keduanya rendah sekaligus, reason-nya `"both"`).
- Threshold-nya dikonfigurasi di `backend/app/core/config.py`: `QUOTA_STATUS_LOW_THRESHOLD = 10`, `QUOTA_STATUS_LOW_DAYS = 7`.

**Quota gating (penegakan di level API), semua di `backend/app/core/security.py`:**
- `require_quota_available(allowed_roles)` — dependency FastAPI yang dipasang di endpoint yang butuh kuota aktif (contoh: `POST /customers`, `POST /transactions`, `POST /rewards/redemptions`). Mem-blok dengan HTTP 402 kalau `quota_balance <= 0` ATAU `quota_expires_at` sudah lewat. **Tidak melakukan deduct sendiri** — endpoint pemanggil harus panggil `db.deduct_quota(...)` setelah dependency ini lolos.
- `deduct_quota()` di `mongodb.py` — deduct atomik pakai MongoDB `find_one_and_update` dengan guard `$gte`/`$gt` langsung di level query, supaya tidak ada race condition antara "cek kuota" dan "kurangi kuota" (dua request bersamaan tidak bisa saling menyalip).
- `require_plan_tier(min_plan, allowed_roles)` — gating fitur berdasarkan tier paket (misal Business Health Score cuma untuk Primadona ke atas). Owner dengan kuota habis dianggap "tidak punya plan aktif" meski dulu pernah beli paket tinggi.

**Kalau kamu diminta ubah logic threshold/status kuota**, mulai dari `get_quota_status_reason()` di `mongodb.py` dan `PRICING_PLANS`/konstanta threshold di `config.py`. Frontend membaca field `status`/`status_reason` ini apa adanya dari response API — jangan hitung ulang logic serupa di frontend.

---

## 6. Lapisan Database — `backend/app/services/mongodb.py`

**Tidak ada ORM.** Semua akses MongoDB lewat satu class `MongoDB` (singleton bernama `db`), yang membungkus driver **Motor** (async, dipakai runtime) dan **PyMongo** (sync, cuma dipakai saat startup/seeding).

Pola generik CRUD yang dipakai di hampir semua endpoint:
```python
await db.create(collection, data)       # auto-generate ID + created_at/updated_at
await db.get(collection, doc_id)        # get by ID field collection tsb
await db.update(collection, doc_id, {...})  # $set update
await db.delete(collection, doc_id)
await db.query(collection, filters=[...], order_by=..., limit=..., skip=...)
```
Tiap collection punya nama field ID sendiri (bukan selalu `_id`/`id`) — dipetakan di `_get_id_field()`, misal `users`→`user_id`, `stores`→`store_id`, `customers`→`customer_id`. Kalau kamu bikin collection baru, daftarkan juga di `_get_id_field()` dan `_get_prefix()`.

Di luar generic CRUD, ada banyak method domain-spesifik langsung di class ini (quota, transaksi, WhatsApp logging, dll) — file ini besar (~2500 baris), cari lewat nama method, bukan dibaca dari atas ke bawah.

**Background job (FYI, jangan bingung):** ada `backend/app/services/scheduler.py` (`BillingScheduler`) yang dulu jalan tiap jam mengecek trial expired — ini bagian dari sistem billing **legacy**, dan **sudah tidak di-start** di `main.py` (ada komentar eksplisit soal ini). Kalau kamu lihat referensinya di test (`test_scheduler.py`), itu cuma unit test terisolasi, bukan tanda fitur ini aktif di production.

---

## 7. Frontend — Struktur & Alur

### Routing (`frontend/src/App.jsx`, react-router-dom v6)
- Route publik: landing page (`/`), halaman marketing (`/fitur/*`, `/tentang/*`), auth (`/login`), dan `/panduan`.
- Route terproteksi: `/dashboard` (dipakai **bareng** oleh owner & cashier — `Dashboard.jsx` cek `user.role`, kalau `cashier` langsung render `CashierDashboard` sebagai gantinya) dan `/admin` (`allowedRoles={['admin']}`).
- **Tab dashboard bukan route terpisah** — dikontrol lewat query param `?view=...` (`useSearchParams`), bukan nested route. Jadi kalau kamu cari "halaman Customers dashboard owner", itu bukan file route, tapi `frontend/src/views/CustomersView.jsx` yang dirender dari dalam `Dashboard.jsx` berdasarkan `?view=customers`.

### Tiga Dashboard
| Dashboard | Shell Component | Isi tab (`views/` atau `components/cashier/`) |
|---|---|---|
| Owner | `pages/Dashboard.jsx` | Performance, Customers, Rewards, Billing, PointRules, Support, Account |
| Kasir | `components/CashierDashboard.jsx` | MainHub (tambah pelanggan), ManualRedeemView (member list), PointRules, Rewards, Support, Account |
| Admin | `pages/AdminDashboard.jsx` | Dashboard summary, Merchants, Survey Results, Pending Registrations, Settings |

### State management
- **Zustand** (`frontend/src/stores/authStore.js`) — satu-satunya global state, isinya auth (`user`, `token`, `isAuthenticated`). Pola penyimpanan **hybrid**: `sessionStorage` untuk sesi aktif per-tab (jadi kamu bisa login sebagai owner di satu tab, admin di tab lain), `localStorage` untuk "remember me" 7 hari per role.
- **TanStack React Query** — dipakai untuk server-state/cache di beberapa tempat, tapi tidak konsisten di semua view (banyak juga yang masih pakai `useState`+`useEffect` manual untuk fetch).
- **Toast** (`components/Toast.jsx`) — notifikasi via React Context, `useToast()` hook (`.success()/.error()/.warning()/.info()`).

### API client (`frontend/src/services/api.js`)
Satu instance axios. Interceptor request nyisipkan `Authorization: Bearer <token>` dari `sessionStorage`. Interceptor response auto-logout+redirect ke `/login` kalau dapat 401 (kecuali sedang di halaman login, supaya tidak infinite redirect loop). Endpoint dikelompokkan per domain sebagai modul: `authAPI`, `customersAPI`, `rewardsAPI`, `transactionsAPI`, `quotaAPI`, `storesAPI`, dst — kalau nambah endpoint backend baru, tambahkan juga method-nya di modul yang sesuai di sini, jangan panggil `api.get(...)` mentah kecuali memang belum ada modul-nya (ada beberapa tempat lama yang masih begitu, misal beberapa aksi admin — bukan pola yang harus ditiru).

### Landing Page (`frontend/src/pages/LandingPage.tsx`)
Susunan: Navbar → Hero (isinya `ChatSimulator`, mockup chat WhatsApp interaktif) → metrics banner → InteractiveDemo (kalkulator ROI) → Pricing → Testimonials → FAQ → CTA akhir → footer → `RegistrationModal` (dibuka via `?openRegistration=1`).

### Komponen reusable penting
- **`MetricTooltip.jsx`** — ikon info kecil untuk penjelasan metrik. Ada 2 varian: `inline` (popup hover, jangan dipakai di dalam container `overflow:hidden`) dan `modal` (dialog tengah, aman di mana saja).
- **`ConfirmationModal.jsx`** — dialog konfirmasi generik (`type`: warning/danger/info). **Pakai ini** untuk aksi destruktif baru — jangan bikin modal konfirmasi custom lagi (meski ada beberapa tempat lama, misal modal suspend/delete merchant di AdminDashboard, yang belum migrasi ke komponen ini).
- **`PricingTokenCards.tsx`** — card paket kuota versi dashboard (beda dari `Pricing.tsx` yang dipakai landing page publik).

### ⚠️ Kode legacy yang perlu diketahui (supaya tidak salah edit)
- `frontend/src/components/Layout.jsx` dan `frontend/src/pages/{Customers,Broadcasts,Rewards,Stores,Transactions}.jsx` — **tidak dipakai** (tidak di-import `App.jsx` atau file manapun). Kemungkinan sisa skema routing lama. Jangan habiskan waktu edit di sini kecuali memang diminta membersihkan dead code.
- `frontend/src/pages/SurveyPage.jsx` — ada tapi **tidak terdaftar** di routing `App.jsx`, jadi saat ini tidak bisa diakses lewat URL manapun.
- `AdminDashboard.jsx` punya `view=invoices` yang terdaftar valid tapi **tidak ada case render-nya** — kalau dipilih, fallback ke view default.
- `recharts` dipakai di `InteractiveDemo.tsx` tapi **tidak ada** di `package.json` dependencies — kalau `npm install` bersih dan error soal `recharts`, itu sebabnya (perlu ditambahkan manual atau sudah ter-resolve transitif dari paket lain, cek dulu).

---

## 8. Integrasi WhatsApp (Twilio)

**Konsep penting**: WhatsApp Business API **tidak bisa** kirim pesan bebas ke nomor yang belum pernah chat kamu duluan (di luar window 24 jam sejak pesan terakhir user) — harus pakai **Content Template** yang sudah di-approve Twilio/Meta sebelumnya. Jadi semua pesan proaktif dari sistem (notifikasi transaksi, welcome carousel member baru) memakai template dengan **Content SID** (`HX...`) dan variabel `{{1}}`, `{{2}}`, dst yang diisi dari kode.

Semua logic ada di `backend/app/services/whatsapp_service.py`. Ringkasan template yang dipakai ada di docstring paling atas file itu. Yang paling sering relevan:
- `send_notification()` — notifikasi setelah transaksi (poin didapat).
- `send_welcome_carousel()` — dipanggil dari `backend/app/api/customers.py` **persis saat kasir submit form "Tambah Pelanggan"** — carousel 8 kategori merchant untuk member baru.

Content SID template disimpan sebagai environment variable (`TWILIO_TEMPLATE_*`, lihat `env.example`) — **isi visual template-nya sendiri (layout, tombol, carousel) diatur di Twilio Console**, bukan di codebase ini. Kode cuma mengoper SID + variabel isian.

Pesan masuk (klik tombol/list-picker dari pelanggan) ditangani lewat webhook `POST /whatsapp/webhook` (`backend/app/api/whatsapp.py`) — endpoint publik tapi diverifikasi pakai `X-Twilio-Signature` (lihat `validate_webhook_signature` di `whatsapp_service.py`).

Detail lebih lengkap: `docs/TWILIO.md`.

---

## 9. Testing

### Backend (`backend/tests/`, pytest)
- Satu file test per domain (`test_customers.py`, `test_quota.py`, dst), mengikuti nama file di `backend/app/api/`.
- **Pola mocking penting** (`backend/tests/conftest.py`): `app.services.mongodb` di-replace jadi `MagicMock()` di `sys.modules` **sebelum** app di-import — jadi hampir semua test tidak menyentuh MongoDB asli. Beberapa file test spesifik (`test_quota.py`, `test_analytics.py`, dll) sengaja bypass mock ini untuk menguji logic murni (misal `get_quota_status_reason()`), lihat helper `_load_real_mongodb_module()` di file-file tersebut sebagai contoh polanya.
- Jalankan: `docker exec giftupoint-backend python -m pytest tests/` (atau install `requirements-test.txt` dulu kalau image belum punya pytest).

### Frontend (`frontend/src/test/`, Vitest)
- **Catatan penting**: ini murni test logic (validasi nomor telepon, format currency, kalkulasi poin/tier, format data API) — **tidak ada test render komponen** meski `@testing-library/react` ter-install. Kalau kamu nambah komponen baru, saat ini tidak ada ekspektasi otomatis untuk nulis test render-nya (belum ada pola yang mapan), tapi test logic murni (util function, validasi) sebaiknya tetap ditulis mengikuti pola di `frontend/src/test/validation.test.js`/`utils.test.js`.
- Jalankan: `npm run test` (watch mode) atau `npm run test:run` (sekali jalan, dipakai CI).

---

## 10. Environment Variables — hati-hati, ada file yang basi

Ada 3 file terkait env var, **jangan tertukar**:
- **`env.example`** (root) — **PAKAI INI**, paling lengkap dan sinkron dengan `backend/app/core/config.py` (nama field cocok, misal `MONGODB_URL`).
- **`backend/.env.example`** — **BASI/OUTDATED**, pakai nama variabel lama (`MONGODB_URI` bukan `MONGODB_URL`, nama template Twilio yang berbeda dari yang aktif dipakai sekarang). Jangan pakai file ini sebagai acuan.
- **`frontend/.env.example`** — cuma 1 baris (`VITE_API_URL`). Di praktiknya, nilai ini biasanya di-override lewat Docker build arg (`--build-arg VITE_API_URL=...`) saat build image, bukan file `.env` runtime — karena Vite "membakar" env var ke dalam bundle JS statis saat build, bukan dibaca saat runtime.

Kalau ragu field env var apa yang benar-benar dipakai backend, cek `backend/app/core/config.py`'s `Settings` class — itu source of truth-nya, bukan file `.env.example` manapun.

---

## 11. Deployment & CI/CD

**Model branch:**
```
feature/<nama>  →  MR ke development  →  auto-deploy dev.giftupoint.com
                                      ↓
                          MR development → master  →  build otomatis,
                                                        TAPI deploy production
                                                        harus di-klik manual
                                                        di GitLab CI/CD Pipelines
```

- Push/merge ke **`development`** → test → build image (`:dev` tag) → **auto-deploy** ke `dev.giftupoint.com` / `api-dev.giftupoint.com`, tanpa gerbang manual.
- Push/merge ke **`master`** → test → build image (`:latest` tag, otomatis kalau ada perubahan backend/frontend) → **deploy production `when: manual`** — harus ada orang yang klik tombol "Play" di GitLab UI. Ini gerbang keselamatan sebelum kode benar-benar live untuk customer asli.

Detail lengkap pipeline (`.gitlab-ci.yml`), setup server, dan cara rollback: `docs/DEPLOYMENT.md`. Daftar lengkap CI/CD variable yang perlu dikonfigurasi di GitLab: `docs/GITLAB_CICD_VARIABLES.md`.

**Dev lokal** cukup `docker compose up -d` (lihat README.md) — beda dengan Docker Swarm yang dipakai staging/production (`docker-stack.dev.yml`/`docker-stack.yml`), yang butuh `docker swarm init` + Traefik sebagai reverse proxy.

**Akses MongoDB dev**: `mongodb://localhost:27017`, atau lewat Mongo Express (web UI) di `http://localhost:8081` (login `admin`/`admin123`, kredensial dev-only, jangan dipakai di production).

---

## 12. Alur Kerja Praktis Sehari-hari

1. **Mulai kerja baru selalu dari `development`, bukan branch lama:**
   ```bash
   git checkout development
   git pull origin development
   git checkout -b feature/nama-fitur-kamu
   ```
2. Kerja di dev lokal via `docker compose up -d` — kode backend bind-mount jadi bisa live-edit tanpa rebuild image, tapi kalau ubah frontend, perlu `docker compose build frontend && docker compose up -d --force-recreate frontend` untuk lihat efeknya di Docker (atau jalankan Vite dev server langsung dengan `npm run dev` di folder `frontend/` untuk hot-reload).
3. Sebelum push, jalankan test relevan (`pytest tests/` di backend, `npm run test:run` di frontend).
4. Push branch, buka MR ke `development` (bukan langsung ke `master`).
5. Setelah MR ke `development` di-merge dan sudah stabil di `dev.giftupoint.com`, baru buka MR terpisah dari `development` ke `master`, lalu **trigger manual deploy production** di GitLab.

**Kalau kamu nemu 2 sistem yang kelihatannya melakukan hal serupa** (misal billing.py vs quota.py, atau CashierDashboard.jsx punya banyak modal inline vs komponen shared) — kemungkinan besar salah satunya legacy. Cek dulu apakah dipanggil dari route aktif (`App.jsx` untuk frontend, router registration di `main.py` untuk backend) sebelum asumsikan itu kode hidup.

---

## 13. Kontak & Referensi Lanjutan

- WhatsApp CS/nomor bot: lihat `env.example` (`TWILIO_WHATSAPP_NUMBER`) — jangan hardcode nomor baru di frontend, semua nomor CS sudah didefinisikan sebagai konstanta di komponen terkait (`SupportView.jsx`, `CashierSupportView.jsx`, dll).
- Dokumen deployment: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)
- Dokumen integrasi Twilio: [docs/TWILIO.md](docs/TWILIO.md)
- Dokumen CI/CD variables: [docs/GITLAB_CICD_VARIABLES.md](docs/GITLAB_CICD_VARIABLES.md)
- README (quick-start & overview): [README.md](README.md)
