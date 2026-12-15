import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye } from 'lucide-react';

/**
 * Mockup HP berisi contoh undangan tema Sakura:
 * video kelopak sakura berguguran sebagai latar + ilustrasi pengantin kecil di pojok bawah.
 * Dipakai di Beranda dan halaman Undangan Digital.
 */
export const SakuraPhoneMockup: React.FC<{ names?: string; date?: string; showTryLink?: boolean }> = ({
  names = 'Alif & Nisa',
  date = 'Ahad, 12 Juli 2026',
  showTryLink = true,
}) => {
  const [a, b] = names.split('&').map((s) => s.trim());

  return (
    <div className="relative mx-auto w-full max-w-[340px] sm:max-w-[400px] pt-4 pb-16">
      {/* glow lembut di belakang HP */}
      <div className="absolute inset-x-6 top-16 bottom-24 rounded-full bg-[#F7C6D3]/60 blur-3xl pointer-events-none" />

      {/* label tema */}
      <div className="lp-float absolute z-20 left-0 sm:-left-2 top-10 flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/95 shadow-lg border border-[#F0E7E9] [--r:-4deg]">
        <span className="text-lg leading-none">🌸</span>
        <span className="text-sm font-bold text-[#29252A]">Tema Sakura</span>
      </div>

      {/* bingkai HP */}
      <div className="relative z-10 mx-auto w-[240px] sm:w-[262px] aspect-[9/18.5] rounded-[2.7rem] bg-[#29252A] p-2.5 shadow-2xl shadow-[#A95570]/30">
        <div className="relative w-full h-full rounded-[2.2rem] overflow-hidden bg-white">
          <video
            className="absolute inset-0 w-full h-full object-cover"
            src="/media/sakura-effect.mp4"
            poster="/media/sakura-effect-poster.jpg"
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
            aria-hidden="true"
          />

          {/* notch */}
          <div className="absolute z-20 top-2 left-1/2 -translate-x-1/2 w-20 h-5 rounded-full bg-[#29252A]" />

          {/* isi undangan */}
          <div className="absolute inset-0 z-10 flex flex-col items-center text-center px-5 pt-[30%]">
            <p className="text-[10px] font-semibold uppercase tracking-[0.32em] text-[#9C5A70]">The Wedding of</p>
            <p className="mt-2 text-[2.1rem] leading-[1.05] text-[#5E2A3D]" style={{ fontFamily: "'Great Vibes', cursive" }}>
              {a}
              {b && (
                <>
                  <span className="block text-xl my-0.5 text-[#C2577A]">&amp;</span>
                  {b}
                </>
              )}
            </p>
            <div className="mt-3 flex items-center gap-2 text-[#9C5A70]">
              <span className="h-px w-6 bg-current opacity-50" />
              <span className="text-[11px] font-semibold tracking-wide" style={{ fontFamily: "'Cormorant Garamond', serif" }}>
                {date}
              </span>
              <span className="h-px w-6 bg-current opacity-50" />
            </div>

            <div className="mt-5 space-y-0.5">
              <p className="text-[10px] text-[#7A5662]">Kepada Yth.</p>
              <p className="text-sm font-bold text-[#3B2A30]">Bapak/Ibu/Saudara/i</p>
            </div>
            <span className="mt-3 px-5 py-2 rounded-full bg-[#C2577A] text-white text-xs font-bold shadow-md shadow-[#C2577A]/30">
              Buka Undangan
            </span>
          </div>

          {/* ilustrasi pengantin di pojok bawah */}
          <img
            src="/media/ilustrasi-pengantin.webp"
            alt=""
            className="absolute z-10 bottom-1 left-1 w-[46%] pointer-events-none select-none"
            loading="lazy"
          />
        </div>
      </div>

      {/* RSVP */}
      <div className="absolute z-20 bottom-0 left-1/2 -translate-x-1/2 sm:left-auto sm:right-0 sm:translate-x-0 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-white shadow-xl border border-[#F0E7E9] whitespace-nowrap">
        <span className="w-9 h-9 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <CheckCircle2 className="w-5 h-5" />
        </span>
        <div className="leading-tight">
          <p className="text-sm font-bold text-[#29252A]">Hadir, insyaAllah</p>
          <p className="text-xs text-[#5B5560]">RSVP masuk otomatis</p>
        </div>
      </div>

      {showTryLink && (
        <Link
          to="/undangan/contoh/sakura"
          target="_blank"
          className="hidden sm:flex absolute z-20 right-0 top-24 items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-[#29252A] text-white text-sm font-bold shadow-lg hover:bg-[#A95570] transition"
        >
          <Eye className="w-4 h-4" /> Coba langsung
        </Link>
      )}
    </div>
  );
};
