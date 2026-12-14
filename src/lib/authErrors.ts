import type { AuthError } from '@supabase/supabase-js';

/** Ubah pesan error Supabase Auth (bahasa Inggris) menjadi pesan ramah berbahasa Indonesia. */
export const translateAuthError = (error: Pick<AuthError, 'message'> & { code?: string; status?: number }): string => {
  const code = error.code || '';
  const msg = (error.message || '').toLowerCase();

  if (code === 'over_email_send_rate_limit' || msg.includes('email rate limit')) {
    return 'Server sedang menerima banyak pendaftaran sehingga email konfirmasi belum bisa dikirim. Silakan coba lagi dalam 1 jam, atau hubungi admin via WhatsApp.';
  }
  if (code === 'over_request_rate_limit' || error.status === 429 || msg.includes('rate limit') || msg.includes('quota')) {
    return 'Terlalu banyak percobaan dalam waktu singkat. Mohon tunggu beberapa menit lalu coba lagi.';
  }
  if (code === 'user_already_exists' || code === 'email_exists' || msg.includes('already registered')) {
    return 'Email ini sudah terdaftar. Silakan masuk ke akun Anda.';
  }
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
    return 'Email Anda belum dikonfirmasi. Silakan buka email dari kami (cek juga folder Spam/Promosi) dan klik tautan konfirmasi.';
  }
  if (code === 'invalid_credentials' || msg.includes('invalid login credentials')) {
    return 'Email atau kata sandi salah.';
  }
  if (code === 'weak_password' || msg.includes('password should be')) {
    return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter.';
  }
  if (code === 'email_address_invalid' || msg.includes('invalid format') || msg.includes('is invalid')) {
    return 'Format alamat email tidak valid.';
  }
  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return 'Koneksi internet bermasalah. Periksa jaringan Anda lalu coba lagi.';
  }
  return error.message || 'Terjadi kendala. Silakan coba lagi.';
};
