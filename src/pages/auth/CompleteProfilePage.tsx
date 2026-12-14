import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { supabase } from '@/lib/supabase';
import type { Gender } from '@/types/database';
import { AlertCircle, ArrowRight, Briefcase, Calendar, MapPin, User, UserCheck } from 'lucide-react';

const inputClass =
  'w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-[#F0E7E9] text-xs text-[#29252A] focus:outline-none focus:border-[#A95570]';

/** Dipakai akun Google: lengkapi data wajib yang tidak didapat dari Google. */
export const CompleteProfilePage: React.FC = () => {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [gender, setGender] = useState<Gender | null>(null);
  const [birthYear, setBirthYear] = useState<number | ''>('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('');
  const [occupation, setOccupation] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (profile && profile.profile_completed !== false) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!user) return;
    if (!gender) {
      setErrorMessage('Silakan pilih jenis kelamin.');
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({
        full_name: fullName.trim(),
        display_name: fullName.trim().split(' ')[0],
        gender,
        birth_year: Number(birthYear),
        city: city.trim(),
        province: province.trim(),
        occupation: occupation.trim() || null,
        profile_completed: true,
      })
      .eq('id', user.id);

    if (error) {
      setErrorMessage('Gagal menyimpan profil. Silakan coba lagi.');
      setSaving(false);
      return;
    }

    await refreshProfile();
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-[#FFF5F7] to-white">
      <div className="max-w-xl w-full space-y-6 bg-white p-8 sm:p-10 rounded-3xl border border-[#F0E7E9] shadow-xl shadow-[#F7E6EA]/40">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#A95570] to-[#C77B91] flex items-center justify-center text-white mx-auto shadow-sm">
            <UserCheck className="w-6 h-6" />
          </div>
          <h2 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#29252A]">Lengkapi Profil Anda</h2>
          <p className="text-xs text-[#777078]">
            Satu langkah lagi untuk mengaktifkan <span className="font-bold text-[#A95570]">Free Trial 7 Hari</span>.
            Data ini dipakai untuk mencocokkan taaruf dan tidak bisa diambil dari akun Google.
          </p>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#29252A] mb-1">Nama Lengkap Sesuai KTP</label>
            <div className="relative">
              <User className="w-4 h-4 text-[#777078] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#29252A] mb-1">Jenis Kelamin</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGender('female')}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition ${
                    gender === 'female' ? 'bg-[#FFF0F3] border-[#A95570] text-[#A95570]' : 'border-[#F0E7E9] text-[#777078] hover:bg-[#FFF5F7]'
                  }`}
                >
                  Akhwat (Wanita)
                </button>
                <button
                  type="button"
                  onClick={() => setGender('male')}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border transition ${
                    gender === 'male' ? 'bg-blue-50 border-blue-600 text-blue-700' : 'border-[#F0E7E9] text-[#777078] hover:bg-[#FFF5F7]'
                  }`}
                >
                  Ikhwan (Pria)
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#29252A] mb-1">Tahun Kelahiran</label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-[#777078] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="number"
                  required
                  min={1960}
                  max={2008}
                  placeholder="Contoh: 1999"
                  value={birthYear}
                  onChange={(e) => setBirthYear(e.target.value === '' ? '' : Number(e.target.value))}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#29252A] mb-1">Kota Domisili</label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#777078] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input type="text" required placeholder="Contoh: Bandung" value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#29252A] mb-1">Provinsi</label>
              <input
                type="text"
                required
                placeholder="Contoh: Jawa Barat"
                value={province}
                onChange={(e) => setProvince(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#F0E7E9] text-xs text-[#29252A] focus:outline-none focus:border-[#A95570]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#29252A] mb-1">Profesi / Pekerjaan Saat Ini</label>
            <div className="relative">
              <Briefcase className="w-4 h-4 text-[#777078] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                placeholder="Contoh: Guru, Software Engineer, Wiraswasta"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 rounded-xl bg-[#A95570] text-white font-semibold text-xs hover:bg-[#92435b] transition shadow-md shadow-[#A95570]/20 flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
          >
            {saving ? (
              <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Simpan & Mulai Free Trial</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
