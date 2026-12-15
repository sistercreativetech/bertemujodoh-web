import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Compass,
  Eye,
  Gift,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  Music,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { FONT_FAMILIES, THEMES, type InvitationTheme } from '@/lib/themes';
import { DEFAULT_PAYMENT_SETTINGS, formatRupiah, getPaymentSettings, type PaymentSettings } from '@/services/orderService';
import { normalizeWaNumber, waLink } from '@/lib/whatsapp';
import { SakuraPhoneMockup } from '@/components/invitation/SakuraPhoneMockup';

/* ---------- kecil-kecil yang dipakai berulang ---------- */

const Eyebrow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="inline-block text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[#A95570]">{children}</span>
);

const SectionHead: React.FC<{ eyebrow: string; title: React.ReactNode; sub?: string }> = ({ eyebrow, title, sub }) => (
  <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14 space-y-3">
    <Eyebrow>{eyebrow}</Eyebrow>
    <h2 className="font-serif-editorial text-[1.75rem] leading-tight sm:text-4xl font-bold text-[#29252A]">{title}</h2>
    {sub && <p className="text-base sm:text-lg text-[#5B5560] leading-relaxed">{sub}</p>}
  </div>
);

const Check: React.FC<{ children: React.ReactNode; off?: boolean }> = ({ children, off }) => (
  <li className={`flex items-start gap-2.5 ${off ? 'text-[#8A8389]' : 'text-[#29252A]'}`}>
    {off ? (
      <X className="w-5 h-5 shrink-0 mt-0.5 text-[#B7AFB5]" />
    ) : (
      <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#A95570]" />
    )}
    <span>{children}</span>
  </li>
);

/** Kartu sampul undangan mini, memakai warna & font tema asli. */
const ThemeCover: React.FC<{ theme: InvitationTheme; className?: string; names?: string }> = ({ theme, className = '', names = 'Alif & Nisa' }) => (
  <div
    className={`w-full h-full flex flex-col items-center justify-center text-center text-white overflow-hidden ${className}`}
    style={{ background: `linear-gradient(160deg, ${theme.colors.coverFrom}, ${theme.colors.coverTo})` }}
  >
    <span className="text-4xl mb-3 drop-shadow">{theme.emoji}</span>
    <p className="text-[10px] uppercase tracking-[0.3em] opacity-90">The Wedding of</p>
    <p className="text-2xl sm:text-[1.7rem] leading-tight px-3 drop-shadow-sm" style={{ fontFamily: FONT_FAMILIES[theme.font] }}>
      {names}
    </p>
  </div>
);

/* ---------- data halaman ---------- */

const PILLARS = [
  {
    no: '01',
    icon: Compass,
    title: 'CV Taaruf Elegan',
    text: 'Susun profil diri, visi pernikahan, dan kriteria pasangan dengan wizard yang rapi, siap dicetak PDF.',
  },
  {
    no: '02',
    icon: BookOpen,
    title: 'Belajar Ilmu Pranikah',
    text: 'E-book dan video kajian: fiqih nikah, komunikasi pasutri, hingga keuangan keluarga.',
  },
  {
    no: '03',
    icon: Users,
    title: 'Taaruf Terarah',
    text: 'Ajukan taaruf dengan aman, tanpa chat bebas, dan selalu melibatkan perantara serta wali.',
  },
  {
    no: '04',
    icon: Calendar,
    title: 'Planner & Undangan',
    text: 'Checklist KUA, budget planner, dan undangan digital cantik yang bisa kamu buat sendiri.',
  },
];

const INVITE_FEATURES = [
  { icon: Heart, label: 'RSVP & ucapan tamu' },
  { icon: Gift, label: 'Amplop digital' },
  { icon: MapPin, label: 'Peta lokasi acara' },
  { icon: Music, label: 'Musik latar' },
  { icon: Calendar, label: 'Hitung mundur hari H' },
  { icon: Send, label: 'Kirim per nama tamu via WA' },
];

const STEPS = [
  { title: 'Pilih tema', text: 'Lihat contoh langsung di HP-mu, pilih yang paling cocok.' },
  { title: 'Isi data', text: 'Nama, jadwal akad & resepsi, foto, dan lokasi. Coba gratis tanpa daftar.' },
  { title: 'Terbitkan', text: 'Bayar sekali saat sudah puas. Aktif maksimal 24 jam.' },
  { title: 'Sebar ke tamu', text: 'Link personal untuk tiap tamu, langsung terkirim lewat WhatsApp.' },
];

const PLANS = [
  {
    badge: 'Uji Coba',
    name: 'Free Trial',
    desc: 'Masa aktif 7 hari untuk mengenal ekosistem.',
    price: 'Rp 0',
    per: '/ 7 hari',
    items: [
      { t: 'Buat CV Taaruf rapi' },
      { t: 'Akses feed komunitas' },
      { t: 'Belum bisa kirim taaruf', off: true },
      { t: 'E-book & video terkunci', off: true },
    ],
    cta: 'Daftar Gratis',
  },
  {
    badge: '1 Bulan',
    name: 'Bulanan',
    desc: 'Cocok untuk mulai ikhtiar aktif taaruf.',
    price: 'Rp 19.000',
    per: '/ bulan',
    items: [{ t: 'Kirim pengajuan taaruf' }, { t: 'Ekspor CV Taaruf PDF' }, { t: 'Semua e-book & video' }, { t: 'Planner jodoh interaktif' }],
    cta: 'Pilih 1 Bulan',
  },
  {
    badge: 'Hemat 22%',
    name: '6 Bulan',
    desc: 'Durasi ideal persiapan mental dan taaruf.',
    strike: 'Rp 114.000',
    price: 'Rp 89.000',
    per: '/ 6 bulan',
    popular: true,
    items: [{ t: 'Semua fitur Bulanan' }, { t: 'Prioritas review CV Taaruf' }, { t: 'Builder undangan digital' }, { t: 'Wedding budget planner' }],
    cta: 'Pilih 6 Bulan',
  },
  {
    badge: 'Hemat 35%',
    name: '12 Bulan',
    desc: 'Pendampingan penuh sampai akad & walimah.',
    strike: 'Rp 228.000',
    price: 'Rp 149.000',
    per: '/ tahun',
    items: [{ t: 'Akses penuh semua modul' }, { t: 'Undangan digital tanpa batas' }, { t: "Konsultasi syar'i pranikah" }, { t: 'Update modul seumur hidup' }],
    cta: 'Pilih 12 Bulan',
  },
];

const FAQS = (s: PaymentSettings) => [
  {
    q: 'Apakah bisa coba undangan digital tanpa daftar?',
    a: 'Bisa. Buka menu Undangan, pilih tema, lalu isi datamu sendiri. Kamu baru perlu bayar saat ingin menerbitkan undangan.',
  },
  {
    q: 'Berapa harga undangan digitalnya?',
    a: `Cukup ${formatRupiah(s.invitation_price)} sekali bayar, tanpa langganan. Undangan tetap bisa diedit dan dipakai ulang untuk acara lain seperti aqiqah atau syukuran.`,
  },
  {
    q: 'Bagaimana cara mengirim undangan ke tamu?',
    a: 'Dari dashboard, masukkan daftar nama (dan nomor WA bila ada). Setiap tamu mendapat link dengan namanya sendiri, dan pesan WhatsApp disiapkan otomatis.',
  },
  {
    q: 'Bagaimana taaruf di sini menjaga adab?',
    a: 'Foto diburamkan, tidak ada chat bebas, dan setiap pengajuan taaruf melibatkan perantara serta wali.',
  },
  {
    q: 'Apa yang saya dapat dari Free Trial 7 hari?',
    a: 'Kamu bisa membuat CV Taaruf dan mengikuti feed komunitas. Untuk mengirim pengajuan taaruf dan membuka materi premium, pilih paket berbayar kapan saja.',
  },
  {
    q: 'Saya ingin jual undangan digital sendiri, bisa?',
    a: `Bisa, lewat Paket Reseller ${formatRupiah(s.reseller_price)} sekali bayar. Kamu dapat ${s.reseller_free_quota} undangan gratis dan memakai brand sendiri.`,
  },
];

/* ---------- halaman ---------- */

export const LandingPage: React.FC = () => {
  const [settings, setSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);

  useEffect(() => {
    getPaymentSettings().then(setSettings).catch(() => undefined);
  }, []);

  const featured = THEMES.slice(0, 4);
  const wa = normalizeWaNumber(settings.admin_whatsapp || '');

  return (
    <div className="pb-6">
      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FFF5F7] via-[#FFFAFB] to-white">
        <div className="absolute -top-32 -right-24 w-[420px] h-[420px] rounded-full bg-[#F7E6EA] blur-3xl opacity-70 pointer-events-none" />
        <div className="absolute top-40 -left-32 w-[360px] h-[360px] rounded-full bg-[#FCEEF1] blur-3xl opacity-80 pointer-events-none" />

        <div className="relative max-w-6xl mx-auto px-5 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-16 md:pt-20 md:pb-24 grid md:grid-cols-2 gap-12 md:gap-8 items-center">
          {/* Teks */}
          <div className="text-center md:text-left space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#F0D5DC] text-sm font-semibold text-[#A95570] shadow-sm">
              <Sparkles className="w-4 h-4" />
              <span>Pendamping ikhtiar menuju pernikahan</span>
            </div>

            <h1 className="font-serif-editorial text-[2.35rem] leading-[1.15] sm:text-5xl lg:text-[3.6rem] font-bold tracking-tight text-[#29252A]">
              Dari taaruf, persiapan, sampai{' '}
              <span className="italic text-[#A95570]">undangan</span> dalam satu tempat
            </h1>

            <p className="text-lg sm:text-xl text-[#4A444D] leading-relaxed max-w-xl mx-auto md:mx-0">
              Buat CV taaruf, belajar ilmu pranikah, rencanakan hari bahagia, lalu sebar undangan digital yang cantik ke semua tamu.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1 justify-center md:justify-start">
              <Link
                to="/undangan"
                className="px-7 py-4 rounded-2xl bg-[#A95570] text-white font-bold text-base hover:bg-[#92435b] shadow-lg shadow-[#A95570]/30 transition hover:-translate-y-0.5 flex items-center justify-center gap-2"
              >
                Buat Undangan
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                to="/register"
                className="px-7 py-4 rounded-2xl bg-white border-2 border-[#EBD9DE] text-[#29252A] font-bold text-base hover:border-[#A95570] hover:text-[#A95570] transition flex items-center justify-center gap-2"
              >
                <Heart className="w-5 h-5 text-[#A95570]" />
                Mulai Taaruf Gratis
              </Link>
            </div>

            <ul className="flex flex-wrap justify-center md:justify-start gap-x-5 gap-y-2 pt-2 text-sm font-medium text-[#4A444D]">
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#A95570]" /> Sesuai syariat
              </li>
              <li className="flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#A95570]" /> Privasi terjaga
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#A95570]" /> Libatkan wali
              </li>
            </ul>
          </div>

          {/* Mockup HP: contoh undangan tema Sakura */}
          <SakuraPhoneMockup />
        </div>
      </section>

      {/* ================= 4 PILAR ================= */}
      <section className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8 py-16 sm:py-24">
        <SectionHead
          eyebrow="Satu ekosistem"
          title="Perjalanan lengkap, dari memperbaiki diri hingga pelaminan"
          sub="Setiap tahap dirancang untuk menjaga kehormatan, keikhlasan, dan kejelasan visi berumah tangga."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {PILLARS.map(({ no, icon: Icon, title, text }) => (
            <div key={no} className="group p-6 sm:p-7 rounded-3xl bg-white border border-[#F0E7E9] hover:border-[#E8C9D2] hover:shadow-lg hover:shadow-[#A95570]/5 transition">
              <div className="flex items-center justify-between mb-5">
                <span className="font-serif-editorial text-4xl font-bold text-[#EBD3DA] group-hover:text-[#C77B91] transition">{no}</span>
                <span className="w-12 h-12 rounded-2xl bg-[#FFF5F7] text-[#A95570] flex items-center justify-center">
                  <Icon className="w-6 h-6" />
                </span>
              </div>
              <h3 className="font-bold text-lg sm:text-xl text-[#29252A] mb-2">{title}</h3>
              <p className="text-base text-[#5B5560] leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= UNDANGAN SHOWCASE ================= */}
      <section className="bg-[#FFF8F9] border-y border-[#F5E8EC] py-16 sm:py-24">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8">
          <SectionHead
            eyebrow="Undangan digital"
            title={
              <>
                {THEMES.length}+ tema undangan, <span className="italic text-[#A95570]">coba langsung</span> di HP
              </>
            }
            sub={`Cukup ${formatRupiah(settings.invitation_price)} sekali bayar. Bebas custom, bisa dipakai berkali-kali.`}
          />

          <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 overflow-x-auto snap-x snap-mandatory -mx-5 px-5 sm:mx-0 sm:px-0 pb-3 inv-scroll">
            {featured.map((t) => (
              <div key={t.id} className="snap-start shrink-0 w-[72%] sm:w-auto rounded-3xl overflow-hidden bg-white border border-[#F0E7E9] shadow-sm hover:shadow-xl transition">
                <div className="aspect-[3/4]">
                  <ThemeCover theme={t} />
                </div>
                <div className="p-4 sm:p-5 space-y-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#A95570]">{t.category}</p>
                    <p className="text-lg font-bold text-[#29252A]">{t.name}</p>
                  </div>
                  <Link
                    to={`/undangan/contoh/${t.id}`}
                    target="_blank"
                    className="w-full py-3 rounded-xl bg-[#29252A] text-white text-sm font-bold hover:bg-[#A95570] transition flex items-center justify-center gap-2"
                  >
                    <Eye className="w-4 h-4" /> Coba Langsung
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-3xl mx-auto">
            {INVITE_FEATURES.map(({ icon: Icon, label }) => (
              <div key={label} className="flex items-center gap-3 p-3.5 sm:p-4 rounded-2xl bg-white border border-[#F0E7E9]">
                <Icon className="w-5 h-5 text-[#A95570] shrink-0" />
                <span className="text-sm sm:text-base font-semibold text-[#29252A] leading-snug">{label}</span>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/undangan-builder"
              className="px-7 py-4 rounded-2xl bg-[#A95570] text-white font-bold text-base hover:bg-[#92435b] shadow-lg shadow-[#A95570]/25 transition flex items-center justify-center gap-2"
            >
              Coba Demo Gratis <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              to="/undangan"
              className="px-7 py-4 rounded-2xl bg-white border-2 border-[#EBD9DE] text-[#29252A] font-bold text-base hover:border-[#A95570] hover:text-[#A95570] transition text-center"
            >
              Lihat Semua Tema
            </Link>
          </div>
        </div>
      </section>

      {/* ================= CARA KERJA ================= */}
      <section className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8 py-16 sm:py-24">
        <SectionHead eyebrow="Mudah sekali" title="Undangan jadi dalam 4 langkah" sub="Tanpa perlu jago desain. Semua bisa dikerjakan dari HP." />
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative flex sm:block gap-4 p-5 sm:p-7 rounded-3xl bg-white border border-[#F0E7E9]">
              <span className="shrink-0 w-11 h-11 sm:mb-5 rounded-full bg-[#A95570] text-white font-bold text-lg flex items-center justify-center shadow-md shadow-[#A95570]/30">
                {i + 1}
              </span>
              <div>
                <h3 className="font-bold text-lg text-[#29252A] mb-1">{s.title}</h3>
                <p className="text-base text-[#5B5560] leading-relaxed">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ================= HARGA MEMBERSHIP ================= */}
      <section className="bg-[#FFF8F9] border-y border-[#F5E8EC] py-16 sm:py-24">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8">
          <SectionHead
            eyebrow="Paket membership taaruf"
            title="Harga bersahabat untuk ikhtiar yang serius"
            sub="Mulai gratis 7 hari tanpa komitmen. Upgrade kapan saja untuk mengirim taaruf dan membuka materi premium."
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {PLANS.map((p) => (
              <div
                key={p.name}
                className={`relative rounded-3xl p-6 sm:p-7 flex flex-col bg-white ${
                  p.popular ? 'border-2 border-[#A95570] shadow-xl shadow-[#A95570]/15 lg:-translate-y-2' : 'border border-[#F0E7E9]'
                }`}
              >
                {p.popular && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-[#A95570] text-white text-xs font-bold uppercase tracking-wider whitespace-nowrap">
                    Paling Populer
                  </span>
                )}
                <span className="self-start px-3 py-1 rounded-full text-xs font-bold bg-[#F7E6EA] text-[#A95570]">{p.badge}</span>
                <h3 className="mt-4 font-bold text-xl text-[#29252A]">{p.name}</h3>
                <p className="mt-1 text-sm text-[#5B5560]">{p.desc}</p>
                <div className="mt-4">
                  {p.strike && <p className="text-sm text-[#8A8389] line-through">{p.strike}</p>}
                  <span className={`text-3xl font-extrabold ${p.popular ? 'text-[#A95570]' : 'text-[#29252A]'}`}>{p.price}</span>
                  <span className="text-sm text-[#5B5560]"> {p.per}</span>
                </div>
                <ul className="mt-5 pt-5 border-t border-[#F0E7E9] space-y-3 text-[15px] flex-1">
                  {p.items.map((it) => (
                    <Check key={it.t} off={'off' in it && it.off}>
                      {it.t}
                    </Check>
                  ))}
                </ul>
                <Link
                  to="/register"
                  className={`mt-6 w-full py-3.5 rounded-xl font-bold text-base text-center transition ${
                    p.popular
                      ? 'bg-[#A95570] text-white hover:bg-[#92435b] shadow-md shadow-[#A95570]/25'
                      : 'border-2 border-[#A95570] text-[#A95570] hover:bg-[#FFF5F7]'
                  }`}
                >
                  {p.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= FAQ ================= */}
      <section className="max-w-3xl mx-auto px-5 sm:px-6 py-16 sm:py-24">
        <SectionHead eyebrow="Tanya jawab" title="Pertanyaan yang sering masuk" />
        <div className="space-y-3">
          {FAQS(settings).map((f) => (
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

      {/* ================= CTA PENUTUP ================= */}
      <section className="max-w-5xl mx-auto px-5 sm:px-6 lg:px-8 pb-16">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#A95570] via-[#93445F] to-[#5E2A3C] px-6 py-12 sm:p-14 text-white text-center space-y-6 shadow-xl shadow-[#A95570]/25">
          <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <h2 className="relative font-serif-editorial text-3xl sm:text-4xl font-bold max-w-2xl mx-auto leading-tight">
            Mulai rancang hari bahagiamu hari ini
          </h2>
          <p className="relative max-w-xl mx-auto text-base sm:text-lg text-white/95 leading-relaxed">
            Bergabung bersama ikhwan dan akhwat yang berniat tulus membangun keluarga sakinah, mawaddah, warahmah.
          </p>
          <div className="relative flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link
              to="/undangan"
              className="px-7 py-4 rounded-2xl bg-white text-[#A95570] font-bold text-base hover:bg-[#FFF5F7] shadow-md transition flex items-center justify-center gap-2"
            >
              Buat Undangan <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              to="/register"
              className="px-7 py-4 rounded-2xl border-2 border-white/70 text-white font-bold text-base hover:bg-white/10 transition"
            >
              Daftar Gratis 7 Hari
            </Link>
          </div>
        </div>
      </section>

      {/* Tombol WhatsApp melayang */}
      {wa && (
        <a
          href={waLink(wa, 'Assalamualaikum, saya ingin bertanya tentang Bertemu Jodoh.')}
          target="_blank"
          rel="noreferrer"
          className="fixed bottom-5 right-5 z-40 flex items-center gap-2 pl-4 pr-5 py-3.5 rounded-full bg-[#25D366] text-white font-bold text-sm shadow-xl shadow-black/15 hover:scale-105 transition"
          aria-label="Tanya kami via WhatsApp"
        >
          <MessageCircle className="w-5 h-5" />
          Tanya Kami
        </a>
      )}
    </div>
  );
};
