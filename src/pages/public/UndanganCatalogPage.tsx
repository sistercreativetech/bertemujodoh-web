import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BadgeCheck,
  Calendar,
  ChevronDown,
  Download,
  Eye,
  Gift,
  Globe,
  Heart,
  Image as ImageIcon,
  MapPin,
  Music,
  Palette,
  Repeat,
  Send,
  Share2,
  Sparkles,
  Store,
  Wand2,
} from 'lucide-react';
import { THEMES, THEME_CATEGORIES } from '@/lib/themes';
import { SakuraPhoneMockup } from '@/components/invitation/SakuraPhoneMockup';
import { DEFAULT_PAYMENT_SETTINGS, formatRupiah, getPaymentSettings, SITE_HOST, type PaymentSettings } from '@/services/orderService';

const FEATURES = [
  { icon: Palette, title: `${THEMES.length} Tema Kekinian`, text: 'Estetik, Korea, Anime, Gen Z, Pantai, Gunung, Jawa, Mekah, Madinah, dan banyak lagi.' },
  { icon: ImageIcon, title: 'Cover Foto Layar Penuh', text: 'Gambar pembuka elegan dengan nama tamu personal & tombol “Buka Undangan”.' },
  { icon: Wand2, title: 'AI Penulis Kisah', text: 'Ceritakan singkat, AI merangkai kisah perjalanan cinta kalian.' },
  { icon: Sparkles, title: 'Desain Sesukamu', text: 'Atur warna, font, dan nyalakan/matikan fitur sesuai kebutuhan.' },
  { icon: Calendar, title: 'Countdown & Kalender', text: 'Hitung mundur hari H dan simpan jadwal ke Google Calendar.' },
  { icon: MapPin, title: 'Peta Lokasi', text: 'Tombol Google Maps untuk tiap acara: akad, resepsi, ngunduh mantu.' },
  { icon: Heart, title: 'RSVP & Ucapan', text: 'Konfirmasi kehadiran & doa tamu tersimpan rapi dan real-time.' },
  { icon: Gift, title: 'Amplop Digital', text: 'Rekening, e-wallet, dan alamat kirim kado dengan tombol salin.' },
  { icon: Music, title: 'Musik Latar', text: 'Unggah lagu favoritmu, diputar otomatis saat undangan dibuka.' },
  { icon: Share2, title: 'Bagikan per Tamu', text: 'Link personal & pesan WhatsApp otomatis untuk setiap nama tamu.' },
  { icon: Download, title: 'Download Video', text: 'Teaser video vertikal untuk Story & Status WhatsApp.' },
  { icon: Globe, title: 'Domain Sendiri', text: 'Request subdomain atau domain pribadi, admin siapkan dalam 24 jam.' },
  { icon: Repeat, title: 'Pakai Berkali-kali', text: 'Setelah terbit tetap bisa diedit, pakai ulang untuk acara lain: aqiqah, khitanan, syukuran.' },
  { icon: Send, title: 'Dashboard & Kirim WA', text: 'Atur undangan, pantau RSVP, dan kirim link personal ke nomor WhatsApp tamu.' },
  { icon: Wand2, title: 'Bebas Custom', text: 'Ganti tema, warna, font, foto, dan teks kapan saja, sesuai seleramu.' },
];

export const UndanganCatalogPage: React.FC = () => {
  const [cat, setCat] = useState<(typeof THEME_CATEGORIES)[number]>('Semua');
  const [settings, setSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);

  useEffect(() => {
    getPaymentSettings().then(setSettings).catch(() => undefined);
  }, []);

  const shown = THEMES.filter((t) => cat === 'Semua' || t.category === cat);

  return (
    <div className="space-y-20 pb-20">
      {/* HERO + MOCKUP */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FFF5F7] via-[#FFFAFB] to-white">
        <div className="absolute -top-32 -right-24 w-[420px] h-[420px] rounded-full bg-[#F7E6EA] blur-3xl opacity-70 pointer-events-none" />
        <div className="relative max-w-6xl mx-auto px-5 sm:px-6 lg:px-8 pt-10 pb-12 sm:pt-16 md:pb-20 grid md:grid-cols-2 gap-10 md:gap-8 items-center">
          <div className="text-center md:text-left space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#F0D5DC] text-sm font-semibold text-[#A95570] shadow-sm">
              <Sparkles className="w-4 h-4" /> Undangan Digital
            </div>
            <h1 className="font-serif-editorial text-[2.35rem] leading-[1.15] sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight text-[#29252A]">
              Undangan pernikahan digital yang <span className="italic text-[#A95570]">kamu banget</span>
            </h1>
            <p className="text-lg sm:text-xl text-[#4A444D] leading-relaxed max-w-xl mx-auto md:mx-0">
              Coba gratis tanpa daftar: pilih tema dan isi datamu sendiri. Cukup <b className="text-[#29252A]">{formatRupiah(settings.invitation_price)}</b> sekali bayar, bebas custom, dan bisa dipakai berkali-kali.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
              <Link
                to="/undangan-builder"
                className="px-7 py-4 rounded-2xl bg-[#A95570] text-white font-bold text-base hover:bg-[#92435b] shadow-lg shadow-[#A95570]/30 transition hover:-translate-y-0.5 text-center"
              >
                Coba Demo Gratis
              </Link>
              <a
                href="#tema"
                className="px-7 py-4 rounded-2xl bg-white border-2 border-[#EBD9DE] text-[#29252A] font-bold text-base hover:border-[#A95570] hover:text-[#A95570] transition text-center"
              >
                Lihat {THEMES.length} Tema
              </a>
            </div>
            <p className="text-sm text-[#5B5560]">Tanpa akun · Bayar hanya saat ingin menerbitkan</p>
          </div>
          <SakuraPhoneMockup />
        </div>
      </section>

      {/* THEMES */}
      <section id="tema" className="max-w-6xl mx-auto px-4 sm:px-6 space-y-6 scroll-mt-24">
        <div className="text-center space-y-2">
          <h2 className="font-serif-editorial text-3xl font-bold text-[#29252A]">Pilih Tema Favoritmu</h2>
          <p className="text-sm text-[#5B5560]">Klik “Lihat Contoh” untuk mencoba undangan langsung di layar.</p>
        </div>
        <div className="flex justify-center gap-2 flex-wrap">
          {THEME_CATEGORIES.map((k) => (
            <button
              key={k}
              onClick={() => setCat(k)}
              className={`px-4 py-2 rounded-full text-sm font-semibold transition ${cat === k ? 'bg-[#29252A] text-white' : 'bg-white border border-[#EBD9DE] text-[#4A444D] hover:border-[#A95570]'}`}
            >
              {k}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {shown.map((t) => (
            <div key={t.id} className="rounded-3xl overflow-hidden border border-[#F0E7E9] bg-white hover:shadow-xl transition group">
              <div className="aspect-[3/4] relative flex flex-col items-center justify-center text-center p-4 text-white" style={{ background: `linear-gradient(160deg, ${t.colors.coverFrom}, ${t.colors.coverTo})` }}>
                <span className="text-4xl mb-3 group-hover:scale-110 transition">{t.emoji}</span>
                <p className="text-[10px] uppercase tracking-[0.3em] opacity-80">The Wedding of</p>
                <p className="text-2xl" style={{ fontFamily: t.font === 'script' ? "'Great Vibes', cursive" : t.font === 'display' ? "'Bebas Neue', sans-serif" : t.font === 'playful' ? "'Fredoka', sans-serif" : t.font === 'mono' ? "'Courier Prime', monospace" : "'Cormorant Garamond', serif" }}>
                  Alif & Nisa
                </p>
                <span className="absolute top-3 left-3 px-2 py-0.5 rounded-full bg-white/20 backdrop-blur text-[10px] font-semibold">{t.category}</span>
              </div>
              <div className="p-3.5 space-y-2">
                <p className="text-base font-bold text-[#29252A]">{t.name}</p>
                <p className="text-sm text-[#5B5560] line-clamp-2 min-h-[2.5em]">{t.desc}</p>
                <Link
                  to={`/undangan/contoh/${t.id}`}
                  target="_blank"
                  className="w-full py-2 rounded-xl border border-[#F0E7E9] text-sm font-bold text-[#A95570] hover:bg-[#FFF5F7] flex items-center justify-center gap-1"
                >
                  <Eye className="w-3.5 h-3.5" /> Lihat Contoh
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="text-center space-y-2">
          <h2 className="font-serif-editorial text-3xl font-bold text-[#29252A]">Semua yang Kamu Butuhkan</h2>
          <p className="text-sm text-[#5B5560]">Fitur lengkap, kamu bebas pilih mana yang ditampilkan.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="p-5 rounded-2xl border border-[#F0E7E9] bg-white flex gap-3">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-[#FFF5F7] text-[#A95570] flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#29252A]">{title}</p>
                <p className="text-sm text-[#5B5560] leading-relaxed mt-0.5">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* PRICING */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="text-center space-y-2">
          <h2 className="font-serif-editorial text-3xl font-bold text-[#29252A]">Harga Transparan</h2>
          <p className="text-sm text-[#5B5560]">Tanpa langganan. Bayar sekali, undangan aktif selamanya dan bisa dipakai ulang.</p>
        </div>
        <div className="grid md:grid-cols-2 gap-5">
          <div className="p-7 rounded-3xl border-2 border-[#A95570] bg-white space-y-4 relative">
            <span className="absolute -top-3 left-7 px-3 py-0.5 rounded-full bg-[#A95570] text-white text-[11px] font-bold">Paling Populer</span>
            <p className="text-sm font-bold text-[#29252A]">Buat Undangan Sendiri</p>
            <p className="text-4xl font-bold text-[#A95570]">{formatRupiah(settings.invitation_price)}</p>
            <p className="text-sm text-[#5B5560]">sekali bayar · bebas custom · bisa dipakai berkali-kali</p>
            <ul className="space-y-2.5 text-sm text-[#29252A]">
              {[
                'Semua tema & fitur, bebas custom',
                `Link ${SITE_HOST}/undangan/nama`,
                'Edit & pakai ulang untuk berbagai acara',
                'Dashboard: atur undangan, RSVP, kirim ke WA tamu',
                'AI penulis kisah & download video teaser',
                'Disetujui & aktif maks. 24 jam',
              ].map((x) => (
                <li key={x} className="flex gap-2">
                  <BadgeCheck className="w-4 h-4 text-[#A95570] shrink-0" /> {x}
                </li>
              ))}
              <li className="flex gap-2 text-[#5B5560]">
                <Globe className="w-4 h-4 shrink-0" /> Subdomain +{formatRupiah(settings.subdomain_price)} · domain sendiri (.com/.id) +
                {formatRupiah(settings.custom_domain_price)}
              </li>
            </ul>
            <Link to="/undangan-builder" className="block text-center py-3 rounded-xl bg-[#A95570] text-white text-sm font-bold hover:bg-[#92435b]">
              Coba Demo Gratis
            </Link>
          </div>
          <div className="p-7 rounded-3xl border border-[#F0E7E9] bg-[#29252A] text-white space-y-4">
            <p className="text-sm font-bold">Paket Reseller</p>
            <p className="text-4xl font-bold">
              {formatRupiah(settings.reseller_price)}
              <span className="text-sm font-normal opacity-70"> sekali bayar</span>
            </p>
            <p className="text-sm opacity-70">jual undangan dengan brand sendiri, keuntungan berkali lipat</p>
            <ul className="space-y-2.5 text-sm">
              {[
                `${settings.reseller_free_quota} undangan pertama gratis (domain dari web)`,
                `Selanjutnya ${formatRupiah(settings.reseller_invitation_price)} per undangan`,
                `Subdomain ${formatRupiah(settings.subdomain_price)} · domain sendiri ${formatRupiah(settings.custom_domain_price)}`,
                'Brand kamu sendiri di setiap undangan',
                'Dashboard undangan & kirim ke WA tamu',
              ].map((x) => (
                <li key={x} className="flex gap-2">
                  <BadgeCheck className="w-4 h-4 text-[#F7C6D3] shrink-0" /> {x}
                </li>
              ))}
            </ul>
            <Link to="/reseller" className="block text-center py-3 rounded-xl bg-white text-[#29252A] text-sm font-bold hover:bg-[#FFF5F7]">
              Pelajari Paket Reseller
            </Link>
          </div>
        </div>
        <p className="text-center text-sm text-[#5B5560]">
          Ingin desain custom sesuai request? <Link to="/reseller#kontak" className="font-semibold text-[#A95570] underline">Hubungi admin</Link>.
        </p>
      </section>

      {/* FAQ UNDANGAN */}
      <section className="max-w-3xl mx-auto px-5 sm:px-6">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
          <span className="inline-block text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#A95570]">Tanya jawab</span>
          <h2 className="font-serif-editorial text-[1.75rem] leading-tight sm:text-4xl font-bold text-[#29252A]">Seputar undangan digital</h2>
        </div>
        <div className="space-y-3">
          {[
            {
              q: 'Apakah bisa coba tanpa daftar?',
              a: 'Bisa. Klik "Coba Demo Gratis", pilih tema, lalu isi datamu sendiri. Kamu baru perlu bayar saat ingin menerbitkan undangan.',
            },
            {
              q: 'Berapa harganya, apakah langganan?',
              a: `Bukan langganan. Cukup ${formatRupiah(settings.invitation_price)} sekali bayar, undangan tetap aktif dan bisa dipakai ulang untuk acara lain seperti aqiqah, khitanan, atau syukuran.`,
            },
            {
              q: 'Bagaimana cara bayarnya dan kapan undangan aktif?',
              a: 'Pembayaran lewat transfer bank atau QRIS. Setelah dikonfirmasi admin, undangan aktif maksimal 24 jam.',
            },
            {
              q: 'Apakah masih bisa diedit setelah terbit?',
              a: 'Bisa. Tema, warna, font, foto, dan teks tetap bisa diubah kapan saja dari dashboard undangan.',
            },
            {
              q: 'Bagaimana cara mengirim undangan ke tamu?',
              a: 'Masukkan daftar nama (dan nomor WA bila ada). Setiap tamu mendapat link dengan namanya sendiri, dan pesan WhatsApp disiapkan otomatis.',
            },
            {
              q: 'Bisa pakai domain sendiri?',
              a: `Bisa. Subdomain +${formatRupiah(settings.subdomain_price)} atau domain sendiri (.com/.id) +${formatRupiah(settings.custom_domain_price)}, disiapkan admin dalam 24 jam.`,
            },
            {
              q: 'Saya ingin jual undangan digital sendiri, bisa?',
              a: `Bisa, lewat Paket Reseller ${formatRupiah(settings.reseller_price)} sekali bayar. Kamu dapat ${settings.reseller_free_quota} undangan gratis, berikutnya ${formatRupiah(settings.reseller_invitation_price)} per undangan, dengan brand sendiri.`,
            },
          ].map((f) => (
            <details key={f.q} className="group rounded-2xl bg-white border border-[#F0E7E9] open:border-[#E8C9D2] open:shadow-sm transition">
              <summary className="flex items-center justify-between gap-4 cursor-pointer list-none p-5 text-base sm:text-lg font-bold text-[#29252A] [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="w-5 h-5 shrink-0 text-[#A95570] transition group-open:rotate-180" />
              </summary>
              <p className="px-5 pb-5 -mt-1 text-base text-[#4A444D] leading-relaxed">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* RESELLER AD */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="rounded-[2rem] p-8 sm:p-12 bg-gradient-to-br from-[#A95570] via-[#8E3F5B] to-[#29252A] text-white grid md:grid-cols-5 gap-8 items-center">
          <div className="md:col-span-3 space-y-4">
            <p className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-sm font-semibold">
              <Store className="w-3.5 h-3.5" /> Peluang Usaha
            </p>
            <h2 className="font-serif-editorial text-3xl sm:text-4xl font-bold leading-tight">Masih jual undangan digital secara affiliate?</h2>
            <p className="text-sm opacity-90 leading-relaxed">
              Dengan <b>Paket Reseller</b>, kamu punya <b>brand sendiri</b> dan <b>jual berkali-kali</b>. Bayar sekali{' '}
              <b>{formatRupiah(settings.reseller_price)}</b>, dapat {settings.reseller_free_quota} undangan gratis, berikutnya cuma{' '}
              <b>{formatRupiah(settings.reseller_invitation_price)}</b> per undangan. Kamu yang tentukan harga jual.
            </p>
            <Link to="/reseller" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-[#29252A] text-sm font-bold">
              <Repeat className="w-4 h-4" /> Mulai Jualan Sekarang
            </Link>
          </div>
          <div className="md:col-span-2 grid grid-cols-2 gap-3 text-center">
            {[
              [`${THEMES.length}+`, 'Tema siap jual'],
              [`${settings.reseller_free_quota}x`, 'Undangan gratis'],
              ['100%', 'Brand milikmu'],
              ['24 jam', 'Domain siap'],
            ].map(([a, b]) => (
              <div key={b} className="p-4 rounded-2xl bg-white/10 border border-white/15">
                <p className="text-2xl font-bold">{a}</p>
                <p className="text-xs opacity-80">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
