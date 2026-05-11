# Dokumentasi Bot Auto Order Premium

## 1. Setup Environment
1. Pastikan Anda telah menginstal Node.js versi 16 atau yang lebih baru.
2. Buka terminal di folder project `telebot2`.
3. Jalankan perintah: `npm install`
4. Buat file `.env` dan salin format dari `.env.example` (atau gunakan `.env` yang sudah digenerate). Isi sesuai dengan kunci yang Anda miliki.
5. Jalankan server dan bot menggunakan: `node index.js` atau `npm run start`

## 2. Cara Connect Supabase
1. Buka [Supabase Dashboard](https://supabase.com).
2. Buat proyek baru dan masuk ke **Settings -> API**.
3. Salin `Project URL` dan masukkan ke `SUPABASE_URL` di `.env`.
4. Salin `anon` `public` key dan masukkan ke `SUPABASE_ANON_KEY` di `.env`.
5. Buka menu **SQL Editor** di Supabase.
6. Copy seluruh isi dari file `schema.sql` yang ada di proyek ini.
7. Paste di SQL Editor dan klik **Run**. Semua tabel dan RPC (fungsi database) akan otomatis dibuat.

## 3. Cara Connect Telegram Bot
1. Buka aplikasi Telegram dan cari **@BotFather**.
2. Ketik `/newbot`, berikan nama dan username untuk bot Anda.
3. BotFather akan memberikan **Token HTTP API**.
4. Salin token tersebut dan masukkan ke `TELEGRAM_BOT_TOKEN` di `.env`.

## 4. Cara Generate Invoice Pakasir
1. Pastikan `PAKASIR_API_KEY` dan `PAKASIR_SLUG` telah diatur di `.env`.
2. Sistem secara otomatis memanggil endpoint Pakasir (`POST /invoices` atau yang setara sesuai spesifikasi Pakasir) melalui file `services/paymentService.js`.
3. Fungsi `generateInvoice` akan membuat payload berisi nama, harga, dan order ID (sebagai `external_id`).
4. Respon dari Pakasir akan mengembalikan `payment_url` yang kemudian dikirimkan ke user melalui bot Telegram.

## 5. Endpoint Webhook Lengkap
Endpoint webhook yang harus didaftarkan di dashboard Pakasir:
`POST https://<domain-anda>/webhook/pakasir`

**Cara kerja:**
1. Pakasir mengirim payload saat pembayaran sukses (`status: 'PAID'`).
2. Server Node.js (melalui `webhook/pakasirWebhook.js`) membaca `order_id`.
3. Server memverifikasi ke database, merubah status pesanan dan pembayaran.
4. Server memanggil fungsi pengambilan akun otomatis dan mengirimkannya ke chat ID user.

## 6. Query Ambil Akun Otomatis
Sistem ini menggunakan **Supabase RPC (Remote Procedure Call)** untuk menghindari *race condition* (2 orang mendapat akun yang sama di waktu bersamaan).

Query tersebut terdapat di file `schema.sql`:
```sql
CREATE OR REPLACE FUNCTION get_and_mark_account_used(p_product_id UUID)
...
    SELECT id INTO selected_account_id
    FROM public.accounts
    WHERE product_id = p_product_id AND status = 'AVAILABLE'
    LIMIT 1
    FOR UPDATE SKIP LOCKED;

    IF selected_account_id IS NOT NULL THEN
        UPDATE public.accounts SET status = 'USED' WHERE id = selected_account_id RETURNING id, email, password;
    END IF;
...
```
Fungsi ini dipanggil oleh Node.js menggunakan: `await supabase.rpc('get_and_mark_account_used', { p_product_id: productId })`.

## 7. Error Handling
- **Jika stok habis**: Fungsi RPC akan me-return *null*. Bot akan mengirim pesan "stok habis" ke user dan mengirim notifikasi darurat (URGENT) ke `ADMIN_CHAT_ID` (jika diatur di `.env`).
- **Jika pembayaran gagal**: Pesanan tetap berstatus `PENDING` atau `UNPAID` di database dan akun tidak akan dikirim. Pakasir juga otomatis meng-expired invoice jika melebihi batas waktu.
- **Jika webhook gagal**: Jika node.js sedang *down* atau terjadi error server (HTTP 500), Pakasir umumnya memiliki sistem mekanisme *retry* otomatis. Pastikan menggunakan try/catch (sudah diimplementasikan di kode) agar server tidak mati.

## 8. Cara Deploy ke Railway
1. Buat akun di [Railway.app](https://railway.app/).
2. Hubungkan akun GitHub Anda ke Railway.
3. Push kode project `telebot2` ini ke repository GitHub Anda (bisa mode private).
4. Di dashboard Railway, klik **New Project** -> **Deploy from GitHub repo** -> Pilih repository bot Anda.
5. Setelah repository terhubung, masuk ke **Variables** di Railway dan masukkan semua nilai dari file `.env`.
6. Railway akan secara otomatis menginstal dependensi (`npm install`) dan menjalankan aplikasi menggunakan script `start` atau `node index.js`.
7. Masuk ke tab **Settings** -> **Networking**, lalu klik **Generate Domain** untuk mendapatkan URL publik (contoh: `https://telebot-production.up.railway.app`).
8. Daftarkan URL tersebut beserta endpoint `/webhook/pakasir` ke webhook dashboard Pakasir Anda. (Contoh: `https://telebot-production.up.railway.app/webhook/pakasir`).
