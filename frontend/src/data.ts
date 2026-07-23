import { SectorDetail, FAQItem } from './types';

export const SECTORS: SectorDetail[] = [
  {
    id: 'coffee',
    name: 'Coffee & Bakery',
    emoji: '☕',
    title: 'Kopi & Roti',
    description: 'Kirim poin loyalty otomatis setiap pembelian kopi, roti, atau cake favorit pelanggan Anda.',
    placeholderName: 'Adin Santoso',
    placeholderValue: '45000',
    valueLabel: 'Nominal Transaksi',
    valueSuffix: 'Rp',
    pointsFormula: (val) => Math.floor(val / 10000),
    messageTemplate: (customerName, value, pointsEarned, totalPoints) => {
      return `*[GiftuPoint - Kopi & Roti]*\n\nHai Kak *${customerName}*! Terima kasih sudah menikmati menu favorit Anda senilai *Rp ${new Intl.NumberFormat('id-ID').format(value)}*.\n\nSelamat! Anda mendapatkan *+${pointsEarned} Poin*!\nTotal Poin Anda sekarang: *${totalPoints} Poin*.\n\nKumpulkan terus poinnya untuk ditukarkan dengan Kopi GRATIS!`;
    }
  },
  {
    id: 'retail',
    name: 'General Retail',
    emoji: '🛍️',
    title: 'Minimarket & Ritel',
    description: 'Mudahkan pelanggan ritel Anda mengumpulkan poin belanja harian mereka tanpa perlu kartu member fisik.',
    placeholderName: 'Siti Rahma',
    placeholderValue: '125000',
    valueLabel: 'Nominal Transaksi',
    valueSuffix: 'Rp',
    pointsFormula: (val) => Math.floor(val / 20000),
    messageTemplate: (customerName, value, pointsEarned, totalPoints) => {
      return `*[GiftuPoint - Toko Ritel]*\n\nHai Kak *${customerName}*! Terima kasih telah berbelanja di toko kami senilai *Rp ${new Intl.NumberFormat('id-ID').format(value)}*.\n\nPoin belanja harian Anda bertambah *+${pointsEarned} Poin*!\nTotal Poin Anda sekarang: *${totalPoints} Poin*.\n\nCek reward spesial khusus member dengan membalas pesan ini.`;
    }
  },
  {
    id: 'salon',
    name: 'Salon & Barbershop',
    emoji: '💈',
    title: 'Grooming & Barbershop',
    description: 'Kirim poin setelah potong rambut atau perawatan rambut agar mereka selalu kembali ke barbershop/salon Anda.',
    placeholderName: 'Andi Wijaya',
    placeholderValue: '75000',
    valueLabel: 'Nominal Transaksi',
    valueSuffix: 'Rp',
    pointsFormula: (val) => Math.floor(val / 15000),
    messageTemplate: (customerName, value, pointsEarned, totalPoints) => {
      return `*[GiftuPoint - Barber & Salon]*\n\nHai Kak *${customerName}*! Terima kasih telah melakukan perawatan rambut hari ini senilai *Rp ${new Intl.NumberFormat('id-ID').format(value)}*.\n\nAnda berhak mendapatkan *+${pointsEarned} Poin*!\nTotal Poin Anda sekarang: *${totalPoints} Poin*.\n\nNikmati diskon khusus pada kunjungan perawatan berikutnya!`;
    }
  },
  {
    id: 'laundry',
    name: 'Laundry & Garment',
    emoji: '🧺',
    title: 'Laundry Bersih',
    description: 'Kalkulasi poin laundry kiloan/satuan dan infokan kesiapan cucian langsung ke nomor WhatsApp pelanggan.',
    placeholderName: 'Dewi Lestari',
    placeholderValue: '35000',
    valueLabel: 'Nominal Transaksi',
    valueSuffix: 'Rp',
    pointsFormula: (val) => Math.floor(val / 5000),
    messageTemplate: (customerName, value, pointsEarned, totalPoints) => {
      return `*[GiftuPoint - Laundry Bersih]*\n\nHai Kak *${customerName}*! Laundry Anda senilai *Rp ${new Intl.NumberFormat('id-ID').format(value)}* telah kami proses.\n\nAnda mendapatkan tambahan *+${pointsEarned} Poin*!\nTotal Poin Anda sekarang: *${totalPoints} Poin*.\n\nKumpulkan poin Anda untuk ditukarkan dengan Free Cuci Kiloan!`;
    }
  },
  {
    id: 'bookstore',
    name: 'Book Store',
    emoji: '📚',
    title: 'Toko Buku Pintar',
    description: 'Manjakan para pembaca setia dengan poin loyalty setiap pembelian buku, komik, atau alat tulis.',
    placeholderName: 'Rina Herawati',
    placeholderValue: '150000',
    valueLabel: 'Nominal Transaksi',
    valueSuffix: 'Rp',
    pointsFormula: (val) => Math.floor(val / 25000),
    messageTemplate: (customerName, value, pointsEarned, totalPoints) => {
      return `*[GiftuPoint - Toko Buku]*\n\nHai Kak *${customerName}*! Pembelian buku Anda senilai *Rp ${new Intl.NumberFormat('id-ID').format(value)}* telah berhasil.\n\nSelamat! Anda mendapatkan *+${pointsEarned} Poin*!\nTotal Poin Anda sekarang: *${totalPoints} Poin*.\n\nTeruslah membaca dan nikmati potongan harga khusus buku best-seller!`;
    }
  },
  {
    id: 'beauty',
    name: 'Beauty & Personal Care',
    emoji: '💄',
    title: 'Klinik Kecantikan & Skincare',
    description: 'Tingkatkan retensi klinik kecantikan/skincare Anda dengan membagikan poin untuk setiap perawatan kecantikan.',
    placeholderName: 'Fani Aprilia',
    placeholderValue: '250000',
    valueLabel: 'Nominal Transaksi',
    valueSuffix: 'Rp',
    pointsFormula: (val) => Math.floor(val / 30000),
    messageTemplate: (customerName, value, pointsEarned, totalPoints) => {
      return `*[GiftuPoint - Beauty Clinic]*\n\nHai Kak *${customerName}*! Terima kasih atas kunjungan perawatan kecantikan Anda hari ini senilai *Rp ${new Intl.NumberFormat('id-ID').format(value)}*.\n\nAnda mendapatkan tambahan *+${pointsEarned} Poin*!\nTotal Poin Anda sekarang: *${totalPoints} Poin*.\n\nSemoga hari Anda semakin bercahaya! Sampai jumpa di treatment berikutnya.`;
    }
  },
  {
    id: 'grocery',
    name: 'Meat & Grocery',
    emoji: '🥩',
    title: 'Toko Daging & Sembako',
    description: 'Kirim poin untuk transaksi sembako atau daging segar agar dapur pelanggan selalu dipasok dari toko Anda.',
    placeholderName: 'Hendra Wijaya',
    placeholderValue: '85000',
    valueLabel: 'Nominal Transaksi',
    valueSuffix: 'Rp',
    pointsFormula: (val) => Math.floor(val / 10000),
    messageTemplate: (customerName, value, pointsEarned, totalPoints) => {
      return `*[GiftuPoint - Sembako & Fresh]*\n\nHai Kak *${customerName}*! Belanja bahan segar harian Anda senilai *Rp ${new Intl.NumberFormat('id-ID').format(value)}* telah tercatat.\n\nSelamat! Anda mendapatkan *+${pointsEarned} Poin*!\nTotal Poin Anda sekarang: *${totalPoints} Poin*.\n\nKlaim diskon sembako murah pada pembelanjaan berikutnya!`;
    }
  },
  {
    id: 'restaurant',
    name: 'Restaurant',
    emoji: '🍽️',
    title: 'Resto Rasa Nusantara',
    description: 'Buat petualangan rasa pelanggan semakin seru dengan poin loyalty untuk setiap hidangan lezat yang mereka santap.',
    placeholderName: 'Budi Santoso',
    placeholderValue: '180000',
    valueLabel: 'Nominal Transaksi',
    valueSuffix: 'Rp',
    pointsFormula: (val) => Math.floor(val / 15000),
    messageTemplate: (customerName, value, pointsEarned, totalPoints) => {
      return `*[GiftuPoint - Resto Nusantara]*\n\nHai Kak *${customerName}*! Santap lezat Anda hari ini bersama keluarga senilai *Rp ${new Intl.NumberFormat('id-ID').format(value)}* telah selesai.\n\nAnda mendapatkan tambahan *+${pointsEarned} Poin*!\nTotal Poin Anda sekarang: *${totalPoints} Poin*.\n\nTerima kasih atas kebersamaannya, kami tunggu kunjungan makan siang berikutnya!`;
    }
  }
];

export const FAQS: FAQItem[] = [
  {
    question: 'Bagaimana sistem Kuota/Token ini bekerja?',
    answer: 'GiftuPoint menggunakan sistem kuota prabayar (top-up) dengan masa aktif tertentu. 1 Kuota digunakan untuk 1 siklus transaksi sukses (misalnya: ketika kasir input nomor HP, sistem mengirimkan notifikasi poin masuk ke WhatsApp pelanggan, dan ketika pelanggan mengklaim/redeem hadiah). Kuota Anda akan berkurang sesuai transaksi yang berhasil di toko Anda.'
  },
  {
    question: 'Apakah kuota ini memiliki masa aktif (kadaluarsa)?',
    answer: 'Ya, setiap paket memiliki durasi masa aktif yang bervariasi untuk menyesuaikan siklus bisnis Anda (28 hari untuk Pemikat, 30 hari untuk Penglaris, dan 180 hari untuk Primadona). Anda bisa memilih durasi yang paling cocok dengan ritme transaksi toko Anda.'
  },
  {
    question: 'Apakah saya membutuhkan handphone atau nomor WhatsApp khusus?',
    answer: 'Tidak perlu! GiftuPoint menyediakan nomor WhatsApp gateway server resmi yang sudah siap pakai langsung setelah pendaftaran. Namun, jika Anda ingin menggunakan nomor WhatsApp toko Anda sendiri (custom sender) agar lebih tepercaya, Anda bisa mengupgradenya dengan sangat mudah melalui dashboard.'
  },
  {
    question: 'Bagaimana cara kasir saya menginput data pelanggan?',
    answer: 'Sangat mudah! Anda akan mendapatkan akses ke Dashboard Merchant & Kasir web-based yang super ringan dan dioptimalkan untuk HP/Tablet/Laptop kasir. Kasir cukup memasukkan Nomor WhatsApp Pelanggan, Nama (opsional untuk transaksi pertama), dan Nominal Belanja/Berat Sampah. Dalam 1 detik, pesan WhatsApp otomatis langsung dikirimkan ke pelanggan.'
  },
  {
    question: 'Apakah bisa dihubungkan dengan mesin kasir (POS) yang sudah saya pakai?',
    answer: 'Bisa banget! Untuk Paket Juragan, Anda mendapatkan API Integrasi yang lengkap. Tim teknis Anda bisa menghubungkan POS Anda sehingga setiap transaksi selesai, poin akan otomatis dikirimkan tanpa kasir perlu input manual lagi.'
  },
  {
    question: 'Apakah aman untuk data pelanggan toko kami?',
    answer: 'Kami mengutamakan keamanan data. Seluruh data pelanggan, nomor WhatsApp, dan riwayat transaksi dienkripsi dengan standar industri tinggi dan tidak akan pernah dibagikan kepada pihak ketiga manapun. Data pelanggan Anda adalah aset berharga milik bisnis Anda sepenuhnya.'
  }
];
