import { normalizeContent, sampleContent, type InvitationContent } from '@/services/invitationService';

/** Undangan demo (tanpa akun) disimpan di localStorage browser pengunjung. */
const KEY = 'bj_demo_invitation_v1';

export interface DemoDraft {
  theme: string;
  content: InvitationContent;
  /** true setelah pengunjung mengubah sesuatu: hanya draft ini yang dipindah ke akun saat mendaftar. */
  touched: boolean;
}

export function loadDemoDraft(): DemoDraft {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw) as Partial<DemoDraft>;
      return { theme: d.theme || 'estetik', content: normalizeContent(d.content), touched: Boolean(d.touched) };
    }
  } catch {
    /* data rusak: mulai ulang */
  }
  return { theme: 'estetik', content: sampleContent(), touched: false };
}

export function saveDemoDraft(d: DemoDraft): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    /* penyimpanan penuh: demo tetap jalan tanpa disimpan */
  }
}

export function clearDemoDraft(): void {
  localStorage.removeItem(KEY);
}

export function hasTouchedDemoDraft(): boolean {
  try {
    const raw = localStorage.getItem(KEY);
    return Boolean(raw && (JSON.parse(raw) as Partial<DemoDraft>).touched);
  } catch {
    return false;
  }
}

/** Foto demo memakai blob: URL sementara yang tidak bisa dibawa ke akun: dibuang saat impor. */
export function stripTemporaryMedia(c: InvitationContent): InvitationContent {
  const keep = (u: string) => (u.startsWith('blob:') ? '' : u);
  return {
    ...c,
    coverImageUrl: keep(c.coverImageUrl),
    heroImageUrl: keep(c.heroImageUrl),
    musicUrl: keep(c.musicUrl),
    groom: { ...c.groom, photoUrl: keep(c.groom.photoUrl) },
    bride: { ...c.bride, photoUrl: keep(c.bride.photoUrl) },
    gallery: c.gallery.filter((u) => !u.startsWith('blob:')),
  };
}
