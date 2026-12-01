/* ===== KONFIGURASI AKUN — EDIT DI SINI =====
   Tambah / ubah / hapus pengguna pada daftar di bawah.
   Catatan: hanya untuk prototipe front-end. Password di file JS dapat dibaca siapa pun,
   jangan dipakai untuk produksi (nanti diganti login lewat backend). */
const APP_CONFIG = {
  appName: "Hospital Voice Monitor",
  hospitalName: "RS Contoh",
  sessionMinutes: 30,      // sesi berakhir bila tidak aktif
  showDemoHint: true,      // tampilkan tombol isi-cepat akun di halaman login (matikan di produksi)
  liveFeedSeconds: 25,     // simulasi tiket baru masuk tiap N detik (0 = mati)
  users: [
    { username: "admin",      password: "admin123",     name: "Rina Pramesti",     role: "Admin Pengaduan" },
    { username: "manajemen",  password: "manajemen123", name: "dr. Hendra Wijaya", role: "Manajemen" },
    { username: "superadmin", password: "super123",     name: "Agus Setiawan",     role: "Super Admin" }
  ]
};
