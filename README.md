# BertemuJodoh.my.id

Platform taaruf islami dan **Undangan Digital Builder**: React 19, Vite, Tailwind 4, Supabase (Auth, Postgres, Storage, Edge Functions), di-hosting di Cloudflare Pages.

## Fitur undangan digital

- 23 tema: Estetik, Wedding Dream, Gen Z, Seoul Romance (Korea), Anime, Negeri Dongeng, Bioskop, Streaming Night, Pantai, Gunung, Forest, Flora, Sakura, Water, Jawa, Mekah, Madinah, Masjid, Palestina, Sport, Kutu Buku, Kampus, Royal Emerald.
- Cover foto layar penuh dengan nama tamu personal (`?to=Nama`) dan tombol **Buka Undangan**. Di desktop, foto tampil di panel kiri.
- Desain sendiri: warna aksen, font judul, gelap-terang overlay, dan 12 fitur yang bisa dinyalakan atau dimatikan.
- AI penulis kisah (Edge Function `generate-story`, Claude). Kalau AI tidak tersedia, dipakai template.
- RSVP dan ucapan tamu (real-time di database), amplop digital, musik latar, live streaming, galeri dengan lightbox, countdown, dan tombol Google Calendar.
- Bagikan: salin link, WhatsApp, Web Share, dan link + pesan WA personal per tamu.
- Download versi video teaser 9:16 (direkam di browser, MP4 atau WebM).
- Terbit lewat persetujuan admin: transfer bank atau QRIS, bukti transfer opsional, pilihan link standar / subdomain / domain sendiri. Hasilnya dikirim ke email dalam 24 jam.
- Demo gratis tanpa akun di `/undangan-builder`: pilih tema dan isi data, tersimpan di browser, otomatis pindah ke akun setelah daftar.
- Harga: undangan sendiri Rp 45.000 sekali bayar (bisa diedit & dipakai ulang). Subdomain +Rp 50.000, domain sendiri +Rp 250.000.
- Paket Reseller Rp 99.000 sekali bayar: 3 undangan pertama gratis (link standar), berikutnya Rp 35.000 per undangan, brand sendiri di footer.
- Dashboard customer `/undangan-saya`: daftar undangan, status, RSVP & ucapan, riwayat pesanan, kirim undangan ke nomor WA tamu.
- Daftar akun tanpa verifikasi email (migration 005 + matikan "Confirm email" di Supabase Auth).
- Harga, rekening, QRIS, dan kontak admin diatur dari **Admin → Pesanan Undangan**.

## Menjalankan lokal

```bash
cp .env.example .env   # isi URL & publishable key Supabase
npm install
npm run dev
```

## Setup Supabase (sekali)

Proyek: `webjodoh` (`ngxsbpywcaxuexdunwvi`, region Singapura).

1. **Database**: buka Supabase → SQL Editor, lalu jalankan berurutan:
   - `supabase/migrations/001_base_schema.sql`
   - `supabase/migrations/002_invitations.sql`
   - `supabase/migrations/003_google_oauth.sql`, `004_admin_console.sql`, `005_pricing_reseller_quota.sql`
2. **Auth**: Authentication → Sign In / Providers → Email: matikan **Confirm email**. Lalu Authentication → URL Configuration. Isi Site URL `https://bertemujodoh.my.id` dan tambahkan Redirect URL yang sama.
3. **Admin pertama**: daftar akun lewat situs, lalu jalankan di SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where email = 'EMAIL_ANDA';
   ```
4. **AI kisah** (opsional):
   ```bash
   supabase functions deploy generate-story --project-ref ngxsbpywcaxuexdunwvi
   supabase secrets set ANTHROPIC_API_KEY=... --project-ref ngxsbpywcaxuexdunwvi
   ```
5. Masuk sebagai admin → **Admin → Pesanan Undangan**. Isi rekening, unggah QRIS, isi WhatsApp/email admin, dan atur harga.

## Deploy ke Cloudflare Pages

- Build command: `npm run build`, deploy command: `npx wrangler deploy` (`wrangler.jsonc` sudah mengatur routing SPA).
- Environment variables (Production): `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_MAIN_HOSTS=bertemujodoh.my.id,www.bertemujodoh.my.id`, `VITE_SITE_URL=https://bertemujodoh.my.id`.
- Custom domains: tambahkan `bertemujodoh.my.id` dan `www.bertemujodoh.my.id`.

Atau lewat CLI:

```bash
npm run build
npx wrangler pages deploy dist --project-name webjodoh
```

## Alur persetujuan & domain (admin)

1. Pelanggan menekan **Terbitkan**. Pesanan masuk ke **Admin → Pesanan Undangan** dan undangan berstatus *Menunggu*.
2. Cek pembayaran (bukti transfer atau mutasi rekening).
3. Subdomain (`nama.bertemujodoh.my.id`) atau domain sendiri: tambahkan host tersebut sebagai **Custom domain** di proyek Cloudflare Pages yang sama (dan DNS-nya). Aplikasi otomatis mengenali host itu dan menampilkan undangan yang `custom_domain`-nya cocok.
4. Klik **Setujui & Terbitkan** (URL hasil dan host domain sudah terisi otomatis), lalu **Email hasil ke pelanggan**.

Status undangan tidak bisa diubah sendiri oleh member. Hanya fungsi `admin_review_order` yang bisa menerbitkannya (dijaga trigger di database).

## Catatan

Fitur taaruf, CV, planner, surat cinta, belajar, dan statistik admin lama masih menyimpan data di `localStorage` browser (lihat `src/services/*Service.ts`). Undangan, pesanan, reseller, dan auth sudah memakai Supabase.
