import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Compass,
  FileText,
  Heart,
  Lock,
  Mail,
  MessageCircle,
  PenLine,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { DEFAULT_PAYMENT_SETTINGS, formatRupiah, getPaymentSettings, type PaymentSettings } from '@/services/orderService';
import { normalizeWaNumber, waLink } from '@/lib/whatsapp';
import { DashboardMockup } from '@/components/marketing/DashboardMockup';

/* ---------- komponen kecil ---------- */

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
    {off ? <X className="w-5 h-5 shrink-0 mt-0.5 text-[#B7AFB5]" /> : <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-[#A95570]" />}
    <span>{children}</span>
  </li>
);

/* ---------- data ---------- */

const JOURNEY = [
  {
    icon: UserPlus,
    title: 'Daftar & niatkan',
    text: 'Buat akun dalam 2 menit dan mulai Free Trial 7 hari. Luruskan niat: menikah untuk ibadah.',
    tag: 'Free Trial 7 hari',
  },
  {
    icon: PenLine,
    title: 'Kenali diri lewat refleksi',
    text: 'Tulis refleksi di feed komunitas, temukan visi pernikahan, dan perbaiki diri bersama.',
    tag: 'Feed Refleksi',
  },
  {
    icon: FileText,
    title: 'Susun CV Taaruf',
    text: 'Wizard CV yang rapi: biodata, visi-misi, kriteria pasangan. Bisa dicetak jadi PDF.',
    tag: 'CV Taaruf PDF',
  },
  {
    icon: BookOpen,
    title: 'Belajar ilmu pranikah',
    text: 'E-book dan video kajian: fiqih nikah, komunikasi pasutri, hingga keuangan keluarga.',
    tag: 'Modul Belajar',
  },
  {
    icon: Users,
    title: 'Ajukan taaruf',
    text: 'Pilih member yang sesuai kriteria, kirim pengajuan dengan surat pengantar dan kontak wali. Tanpa chat bebas.',
    tag: 'Member Taaruf',
  },
  {
    icon: ShieldCheck,
    title: 'Nadzor & khitbah bersama wali',
    text: 'Bila pengajuan diterima, kontak wali dipertukarkan untuk musyawarah keluarga, nadzor, lalu khitbah.',
    tag: 'Libatkan wali',
  },
  {
    icon: ClipboardList,
    title: 'Persiapan pernikahan',
    text: 'Checklist berkas KUA, daftar tugas, dan anggaran pernikahan dalam satu planner.',
    tag: 'Jodoh Planner',
  },
  {
    icon: Heart,
    title: 'Akad & walimah',
    text: 'Sebar undangan digital cantik ke semua tamu, lengkap dengan RSVP dan amplop digital.',
    tag: 'Undangan Digital',
  },
];

const FEATURES = [
  { icon: FileText, title: 'CV Taaruf Builder', text: 'Wizard langkah demi langkah, hasil PDF siap dikirim ke perantara.' },
  { icon: BookOpen, title: 'Modul Belajar & Kajian', text: 'Materi pranikah terstruktur, bisa dipelajari kapan saja.' },
  { icon: PenLine, title: 'Feed Refleksi Komunitas', text: 'Saling menguatkan lewat tulisan refleksi dan tagar.' },
  { icon: Mail, title: 'Surat Cinta untuk Jodoh', text: 'Tulis surat untuk calon pasangan, dibaca saat waktunya tiba.' },
  { icon: Calendar, title: 'Jodoh Planner', text: 'Checklist KUA, daftar tugas, dan target persiapan nikah.' },
  { icon: Compass, title: 'Arah Tujuan Jelas', text: 'Dashboard menunjukkan tahapmu sekarang dan langkah berikutnya.' },
];

const PLANS = [
  {
    badge: 'Uji Coba',
    name: 'Free Trial',
    desc: 'Masa aktif 7 hari untuk mengenal ekosistem.',
    price: 'Rp 0',
    per: '/ 7 hari',
    items: [{ t: 'Buat CV Taaruf rapi' }, { t: 'Akses feed komunitas' }, { t: 'Belum bisa kirim taaruf', off: true }, { t: 'E-book & video terkunci', off: true }],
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

const FAQS = [
  {
    q: 'Apa bedanya Bertemu Jodoh dengan aplikasi cari jodoh biasa?',
    a: 'Di sini tidak ada swipe dan chat bebas. Fokusnya mempersiapkan diri: refleksi, CV Taaruf, belajar ilmu pranikah, lalu taaruf yang melibatkan wali.',
  },
  {
    q: 'Bagaimana alur taaruf di sini?',
    a: 'Kamu mengirim pengajuan ke member yang sesuai, lengkap dengan surat pengantar dan kontak wali. Bila diterima, kontak wali dipertukarkan untuk musyawarah keluarga dan nadzor. Bila belum cocok, pihak penerima bisa menolak dengan sopan.',
  },
  {
    q: 'Apakah foto dan data saya aman?',
    a: 'Foto diburamkan di ruang publik, dan data kontak tidak ditampilkan. Biodata lengkap hanya bisa dilihat oleh member yang masuk.',
  },
  {
    q: 'Apa yang saya dapat dari Free Trial 7 hari?',
    a: 'Kamu bisa membuat CV Taaruf dan mengikuti feed komunitas. Untuk mengirim pengajuan taaruf dan membuka materi premium, pilih paket berbayar kapan saja.',
  },
];

/* ---------- halaman ---------- */

export const LandingPage: React.FC = () => {
  const [settings, setSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);

  useEffect(() => {
    getPaymentSettings().then(setSettings).catch(() => undefined);
  }, []);

  const wa = normalizeWaNumber(settings.admin_whatsapp || '');

  return (
    <div className="pb-6">
      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#FFF5F7] via-[#FFFAFB] to-white">
        <div className="absolute -top-32 -right-24 w-[420px] h-[420px] rounded-full bg-[#F7E6EA] blur-3xl opacity-70 pointer-events-none" />
        <div className="absolute top-40 -left-32 w-[360px] h-[360px] rounded-full bg-[#FCEEF1] blur-3xl opacity-80 pointer-events-none" />

        <div className="relative max-w-6xl mx-auto px-5 sm:px-6 lg:px-8 pt-10 pb-14 sm:pt-16 md:pt-20 md:pb-24 grid md:grid-cols-2 gap-14 md:gap-8 items-center">
          <div className="text-center md:text-left space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-[#F0D5DC] text-sm font-semibold text-[#A95570] shadow-sm">
              <Sparkles className="w-4 h-4" />
              <span>Taaruf syar'i & persiapan pranikah</span>
            </div>

            <h1 className="font-serif-editorial text-[2.35rem] leading-[1.15] sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-[#29252A]">
              Menata diri, berikhtiar, <span className="italic text-[#A95570]">menjemput jodoh</span>
            </h1>

            <p className="text-lg sm:text-xl text-[#4A444D] leading-relaxed max-w-xl mx-auto md:mx-0">
              Bukan sekadar aplikasi cari jodoh. Kami mendampingimu dari memperbaiki diri, belajar ilmu pranikah, taaruf bersama wali, sampai hari akad.
            </p>

            <div className="flex flex-col sm:flex-row gap-3 pt-1 justify-center md:justify-start">
              <Link
                to="/register"
                className="px-7 py-4 rounded-2xl bg-[#A95570] text-white font-bold text-base hover:bg-[#92435b] shadow-lg shadow-[#A95570]/30 transition hover:-translate-y-0.5 flex items-center justify-center gap-2"
              >
                Mulai Gratis 7 Hari
                <ArrowRight className="w-5 h-5" />
              </Link>
              <a
                href="#tahapan"
                className="px-7 py-4 rounded-2xl bg-white border-2 border-[#EBD9DE] text-[#29252A] font-bold text-base hover:border-[#A95570] hover:text-[#A95570] transition text-center"
              >
                Lihat Tahapannya
              </a>
            </div>

            <ul className="flex flex-wrap justify-center md:justify-start gap-x-5 gap-y-2 pt-2 text-sm font-medium text-[#4A444D]">
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#A95570]" /> Sesuai syariat
              </li>
              <li className="flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#A95570]" /> Foto diburamkan
              </li>
              <li className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#A95570]" /> Libatkan wali
              </li>
            </ul>
          </div>

          <DashboardMockup />
        </div>
      </section>

      {/* ================= TAHAPAN ================= */}
      <section id="tahapan" className="max-w-4xl mx-auto px-5 sm:px-6 lg:px-8 py-16 sm:py-24 scroll-mt-24">
        <SectionHead
          eyebrow="Dari awal sampai menikah"
          title="8 tahap yang kami dampingi"
          sub="Setiap tahap punya fitur sendiri di dashboard, jadi kamu selalu tahu langkah berikutnya."
        />
        <ol className="relative">
          <span className="absolute left-[1.45rem] sm:left-[1.7rem] top-2 bottom-2 w-0.5 bg-gradient-to-b from-[#E8C9D2] via-[#C77B91] to-[#A95570]" aria-hidden />
          {JOURNEY.map(({ icon: Icon, title, text, tag }, i) => (
            <li key={title} className="relative flex gap-4 sm:gap-6 pb-6 last:pb-0">
              <span className="relative z-10 shrink-0 w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-white border-2 border-[#E8C9D2] text-[#A95570] flex items-center justify-center shadow-sm">
                <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
              </span>
              <div className="flex-1 min-w-0 p-5 sm:p-6 rounded-3xl bg-white border border-[#F0E7E9] hover:border-[#E8C9D2] hover:shadow-md transition">
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="text-sm font-bold text-[#A95570]">Tahap {i + 1}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FFF5F7] text-[#A95570] text-xs font-semibold">{tag}</span>
                </div>
                <h3 className="font-bold text-lg sm:text-xl text-[#29252A]">{title}</h3>
                <p className="mt-1 text-base text-[#5B5560] leading-relaxed">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ================= FITUR DASHBOARD ================= */}
      <section className="bg-[#FFF8F9] border-y border-[#F5E8EC] py-16 sm:py-24">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8">
          <SectionHead eyebrow="Di dalam dashboard" title="Semua yang kamu butuhkan untuk berikhtiar" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex gap-4 p-5 sm:p-6 rounded-3xl bg-white border border-[#F0E7E9]">
                <span className="w-12 h-12 shrink-0 rounded-2xl bg-[#FFF5F7] text-[#A95570] flex items-center justify-center">
                  <Icon className="w-6 h-6" />
                </span>
                <div>
                  <h3 className="font-bold text-lg text-[#29252A]">{title}</h3>
                  <p className="mt-0.5 text-base text-[#5B5560] leading-relaxed">{text}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-10 rounded-[2rem] bg-[#29252A] text-white p-7 sm:p-10 grid md:grid-cols-3 gap-6">
            {[
              { icon: Lock, t: 'Foto diburamkan', d: 'Foto asli dan kontak tidak tampil di ruang publik.' },
              { icon: MessageCircle, t: 'Tanpa chat bebas', d: 'Komunikasi melalui pengajuan resmi, bukan obrolan pribadi.' },
              { icon: ShieldCheck, t: 'Wali dilibatkan', d: 'Setiap pengajuan menyertakan kontak wali sejak awal.' },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="flex gap-4">
                <Icon className="w-7 h-7 shrink-0 text-[#F7C6D3]" />
                <div>
                  <p className="font-bold text-lg">{t}</p>
                  <p className="text-base text-white/85 leading-relaxed">{d}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= HARGA ================= */}
      <section className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8 py-16 sm:py-24">
        <SectionHead
          eyebrow="Paket membership"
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

        <Link
          to="/undangan"
          className="mt-10 flex flex-col sm:flex-row items-center gap-4 sm:gap-6 p-6 sm:p-7 rounded-3xl bg-gradient-to-r from-[#FFF5F7] to-white border border-[#F0E7E9] hover:border-[#E8C9D2] hover:shadow-md transition text-center sm:text-left"
        >
          <span className="text-4xl">💌</span>
          <div className="flex-1">
            <p className="font-bold text-lg text-[#29252A]">Sudah menuju hari H? Buat undangan digitalnya di sini.</p>
            <p className="text-base text-[#5B5560]">Cukup {formatRupiah(settings.invitation_price)} sekali bayar, bisa coba gratis tanpa daftar.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 font-bold text-[#A95570]">
            Lihat Undangan <ArrowRight className="w-5 h-5" />
          </span>
        </Link>
      </section>

      {/* ================= FAQ ================= */}
      <section className="max-w-3xl mx-auto px-5 sm:px-6 pb-16 sm:pb-24">
        <SectionHead eyebrow="Tanya jawab" title="Pertanyaan yang sering masuk" />
        <div className="space-y-3">
          {FAQS.map((f) => (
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

      {/* ================= CTA ================= */}
      <section className="max-w-5xl mx-auto px-5 sm:px-6 lg:px-8 pb-16">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#A95570] via-[#93445F] to-[#5E2A3C] px-6 py-12 sm:p-14 text-white text-center space-y-6 shadow-xl shadow-[#A95570]/25">
          <div className="absolute -top-20 -right-20 w-64 h-64 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <h2 className="relative font-serif-editorial text-3xl sm:text-4xl font-bold max-w-2xl mx-auto leading-tight">
            Siap memulai ikhtiar yang bersih dan terhormat?
          </h2>
          <p className="relative max-w-xl mx-auto text-base sm:text-lg text-white/95 leading-relaxed">
            Bergabung bersama ikhwan dan akhwat yang berniat tulus membangun keluarga sakinah, mawaddah, warahmah.
          </p>
          <div className="relative flex flex-col sm:flex-row gap-3 justify-center pt-2">
            <Link
              to="/register"
              className="px-7 py-4 rounded-2xl bg-white text-[#A95570] font-bold text-base hover:bg-[#FFF5F7] shadow-md transition flex items-center justify-center gap-2"
            >
              Daftar Gratis 7 Hari <ArrowRight className="w-5 h-5" />
            </Link>
            <Link to="/daftar-member" className="px-7 py-4 rounded-2xl border-2 border-white/70 text-white font-bold text-base hover:bg-white/10 transition">
              Lihat Member Taaruf
            </Link>
          </div>
        </div>
      </section>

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
