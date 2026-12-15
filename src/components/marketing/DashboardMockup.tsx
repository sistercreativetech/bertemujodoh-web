import React from 'react';
import { BookOpen, CheckCircle2, Clock, FileText, Heart, Lock, MessageCircle, ShieldCheck } from 'lucide-react';

/**
 * Tampilan contoh Dashboard Member (bukan data asli) untuk Beranda.
 * Meniru gaya dashboard: kartu profil + progres perjalanan + status taaruf.
 */
const STEPS = [
  { label: 'CV Taaruf', done: true },
  { label: 'Belajar', done: true },
  { label: 'Taaruf', active: true },
  { label: 'Nadzor' },
  { label: 'Menikah' },
];

export const DashboardMockup: React.FC = () => (
  <div className="relative mx-auto w-full max-w-[400px] md:max-w-[520px] pb-12">
    <div className="absolute inset-x-8 top-10 bottom-16 rounded-full bg-[#F7C6D3]/50 blur-3xl pointer-events-none" />

    {/* jendela aplikasi */}
    <div className="relative rounded-[1.6rem] bg-white border border-[#EBD9DE] shadow-2xl shadow-[#A95570]/20 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-2.5 bg-[#FBF4F6] border-b border-[#F0E7E9]">
        <span className="flex gap-1.5">
          <i className="w-2.5 h-2.5 rounded-full bg-[#F2B8C6]" />
          <i className="w-2.5 h-2.5 rounded-full bg-[#F5D7A1]" />
          <i className="w-2.5 h-2.5 rounded-full bg-[#BFE3C9]" />
        </span>
        <span className="flex-1 mx-2 px-3 py-1 rounded-lg bg-white text-[11px] text-[#5B5560] border border-[#F0E7E9] truncate">
          bertemujodoh.my.id/dashboard
        </span>
      </div>

      <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-[150px_1fr] gap-4 bg-[#FFFBFC]">
        {/* profil */}
        <div className="rounded-2xl bg-white border border-[#F0E7E9] overflow-hidden">
          <div className="h-10 bg-gradient-to-r from-[#F7E6EA] to-[#FFF5F7]" />
          <div className="px-3.5 pb-3.5 -mt-6 flex md:block items-end gap-3">
            <div className="w-12 h-12 rounded-xl border-2 border-white shadow bg-gradient-to-tr from-[#A95570] to-[#C77B91] flex items-center justify-center text-white font-bold font-serif-editorial text-lg shrink-0">
              A
            </div>
            <div className="md:mt-2 flex-1 min-w-0">
              <p className="font-serif-editorial font-bold text-[15px] text-[#29252A] truncate">Aisyah N.</p>
              <p className="text-[11px] text-[#5B5560]">Akhwat · Bandung</p>
            </div>
            <div className="md:mt-3 p-2 rounded-xl bg-[#FFF5F7] border border-[#F7E6EA] text-[10px] shrink-0">
              <p className="font-bold text-[#A95570] uppercase">Paket 6 Bulan</p>
              <p className="flex items-center gap-1 text-[#5B5560]">
                <Clock className="w-3 h-3" /> Sisa 142 hari
              </p>
            </div>
          </div>
          <div className="hidden md:block px-3.5 pb-3.5 space-y-1.5 text-[11px] font-medium text-[#29252A]">
            <p className="flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-[#A95570]" /> CV Taaruf</p>
            <p className="flex items-center gap-1.5"><BookOpen className="w-3.5 h-3.5 text-[#A95570]" /> Belajar</p>
            <p className="flex items-center gap-1.5"><Heart className="w-3.5 h-3.5 text-[#A95570]" /> Taaruf</p>
          </div>
        </div>

        <div className="space-y-3 min-w-0">
          {/* progres perjalanan */}
          <div className="rounded-2xl bg-white border border-[#F0E7E9] p-3.5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-[13px] font-bold text-[#29252A]">Perjalananmu</p>
              <span className="text-[11px] font-semibold text-[#A95570]">Tahap 3 dari 5</span>
            </div>
            <ol className="flex items-start justify-between relative">
              <span className="absolute top-3 left-3 right-3 h-0.5 bg-[#F0E7E9]" />
              <span className="absolute top-3 left-3 h-0.5 bg-[#A95570] w-[48%]" />
              {STEPS.map((s) => (
                <li key={s.label} className="relative flex flex-col items-center gap-1 w-12">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      s.done
                        ? 'bg-[#A95570] text-white'
                        : s.active
                          ? 'bg-white border-2 border-[#A95570] text-[#A95570] ring-4 ring-[#F7E6EA]'
                          : 'bg-white border-2 border-[#EBD9DE] text-[#B7AFB5]'
                    }`}
                  >
                    {s.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : '•'}
                  </span>
                  <span className={`text-[10px] font-semibold text-center leading-tight ${s.done || s.active ? 'text-[#29252A]' : 'text-[#8A8389]'}`}>
                    {s.label}
                  </span>
                </li>
              ))}
            </ol>
          </div>

          {/* status taaruf */}
          <div className="rounded-2xl bg-white border border-[#F0E7E9] p-3.5 flex gap-3">
            <div className="relative w-10 h-10 rounded-xl bg-gradient-to-tr from-[#E4EEF9] to-[#F3F7FC] flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-blue-700" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-bold text-[#29252A] truncate">Pengajuan taaruf · Ikhwan, 29 th</p>
              <p className="text-[11px] text-[#5B5560] truncate">Surat pengantar & kontak wali terlampir</p>
              <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                <CheckCircle2 className="w-3 h-3" /> Disetujui · lanjut nadzor
              </span>
            </div>
          </div>

          {/* belajar */}
          <div className="rounded-2xl bg-white border border-[#F0E7E9] p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-[13px] font-bold text-[#29252A] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-[#A95570]" /> Fiqih Pernikahan
              </p>
              <span className="text-[11px] font-semibold text-[#5B5560]">8/12 materi</span>
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-[#F7E6EA] overflow-hidden">
              <div className="h-full w-2/3 rounded-full bg-[#A95570]" />
            </div>
          </div>
        </div>
      </div>
    </div>

    {/* notifikasi melayang */}
    <div className="lp-float absolute z-10 -left-1 sm:-left-6 -top-4 flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-white shadow-lg border border-[#F0E7E9] [--r:-3deg]">
      <ShieldCheck className="w-5 h-5 text-[#A95570]" />
      <span className="text-sm font-bold text-[#29252A]">Foto diburamkan</span>
    </div>
    <div className="absolute z-10 bottom-0 right-2 sm:-right-4 flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-white shadow-xl border border-[#F0E7E9]">
      <span className="w-9 h-9 rounded-full bg-[#FFF5F7] text-[#A95570] flex items-center justify-center">
        <MessageCircle className="w-5 h-5" />
      </span>
      <div className="leading-tight">
        <p className="text-sm font-bold text-[#29252A]">Wali sudah terhubung</p>
        <p className="text-xs text-[#5B5560]">Tanpa chat bebas</p>
      </div>
    </div>
  </div>
);
