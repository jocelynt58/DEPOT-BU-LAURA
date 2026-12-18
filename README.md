# Depot Bu Laura — Katalog Offline-First (`@segobuntelsurabaya`)

Paket bahan siap upload ke **GitHub Pages** untuk katalog menu & pemesanan **Depot Bu Laura**:
- **Alamat:** Dharmahusada Indah Utara 6 U/302, Surabaya
- **Jam Buka:** Senin – Sabtu, 07.00 – 18.00 WIB
- **Kontak Pemesanan:** `0878-1723-6688` & `0878-5313-6028`
- **Konsep:** Jasa Antar Makanan • SERBA 15 RB

---

## Isi Paket ZIP
| File / Folder | Fungsi |
| :--- | :--- |
| `index.html` | Katalog lengkap + keranjang WhatsApp + Panel Pemilik (tanpa CDN luar, ringan & offline-first) |
| `sw.js` | Service Worker agar katalog otomatis tersimpan di HP/PC pelanggan setelah kunjungan pertama |
| `manifest.json` | Pengaturan Web App / ikon layar utama (opsional dipasang tanpa Play Store) |
| `assets/` | Logo (`logo.png`), ikon PWA (`icon-192.png`, `icon-512.png`, `apple-touch-icon.png`), dan `favicon.png` |
| `firestore.rules` | Aturan keamanan server Firebase (mengunci akses edit hanya untuk email pemilik) |
| `.nojekyll` | Memastikan GitHub Pages langsung menyajikan file tanpa proses Jekyll |

> **Catatan Logo:** `assets/logo.png` diekstrak dari screenshot profil Instagram. Untuk hasil paling tajam dan tidak terpotong tepi lingkaran, timpa file `assets/logo.png` dengan file logo asli milikmu (ukuran disarankan `512x512` PNG/WebP), atau unggah langsung lewat **Panel Pemilik**.

---

## Cara 1: Tayangkan ke GitHub Pages (Wajib)
1. Buat repository baru di GitHub (contoh: `depot-bu-laura`) dengan visibilitas **Public**.
2. Ekstrak file ZIP ini, lalu upload **semua isi di dalamnya** (`index.html`, `sw.js`, `manifest.json`, `.nojekyll`, `firestore.rules`, `README.md`, dan folder `assets/`) ke folder utama (*root*) repository.
   - *Tips:* Lewat browser PC, drag semua file & folder `assets` langsung ke halaman **Upload files** GitHub lalu klik **Commit changes**.
3. Buka **Settings → Pages** di repository GitHub kamu.
4. Pada **Build and deployment**, pilih:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` → folder `/ (root)` → klik **Save**.
5. Tunggu 1–2 menit lalu refresh halaman Pages. Link katalogmu siap dibagikan:
   `https://<username-github>.github.io/<nama-repository>/`

---

## Cara 2: Edit Isi Katalog (Pilih Salah Satu)

### Opsi A — Tanpa Firebase (Paling Cepat & 100% Gratis)
1. Buka link katalog GitHub Pages-mu, gulir ke footer, lalu klik **Panel Pemilik**.
2. Klik **Buka Editor Lokal** (perubahan hanya tersimpan di browser perangkatmu dulu, aman tidak mengubah tampilan pengunjung).
3. Edit nama, kontak, jam buka, tambah/hapus menu, dan unggah foto menu.
4. Buka tab **Keamanan, Offline & Export** → klik **Unduh `index.html` Terbaru**.
5. Upload/timpa `index.html` di repository GitHub milikmu → **Commit changes**. Karena hanya kamu pemilik repo GitHub, otomatis **hanya kamu** yang bisa mengubah isi katalog!

### Opsi B — Dengan Firebase (Edit Langsung dari HP Secara Real-Time)
1. Buat project gratis di **Firebase Console** (firebase.google.com).
2. Aktifkan **Authentication → Sign-in method → Email/Password**, lalu tambahkan akun email pemilik milikmu.
   - Buka **Authentication → Settings → Authorized domains** → tambahkan `<username-github>.github.io`.
3. Aktifkan **Cloud Firestore** (mode *Production*).
4. Buka tab **Rules** di Firestore, salin isi file `firestore.rules`, **ganti email** `GANTI_DENGAN_EMAIL_PEMILIK@gmail.com` menjadi email akunmu, lalu klik **Publish**.
5. Daftarkan **Web App** di **Project Settings** Firebase, salin objek `firebaseConfig`.
6. Buka `index.html`, cari bagian `CUSTOM_FIREBASE_CONFIG` dan `OWNER_EMAIL_ALLOWLIST`, isi nilainya, lalu simpan/upload ulang ke GitHub.
7. Login di **Panel Pemilik** pada website → kirim & klik link verifikasi email bila diminta → semua perubahan langsung tayang *real-time* untuk pelanggan!

---

## Cara Kerja Mode Offline Pelanggan
- **Pertama kali buka:** pelanggan tetap butuh internet sekali untuk membuka link katalog.
- **Kunjungan berikutnya:** `sw.js` dan cache browser otomatis menyimpan tampilan & data katalog di HP/PC pelanggan tanpa perlu download aplikasi atau file apa pun.
- Saat tidak ada sinyal, pelanggan tetap bisa membuka katalog, memilih menu ke keranjang, lalu memakai tombol **Salin Format Pesanan** atau **Telepon Langsung**.
