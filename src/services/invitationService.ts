import { supabase } from '@/lib/supabase';

// ------------------------------------------------------------------------------
// Types
// ------------------------------------------------------------------------------
export interface GiftAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

export interface StoryMilestone {
  year: string;
  title: string;
  description: string;
}

export interface InvitationEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // free text, e.g. "Selesai" / "14:00"
  timezone: string; // WIB / WITA / WIT
  venue: string;
  address: string;
  mapsUrl: string;
}

export interface Person {
  fullName: string;
  nickname: string;
  fatherName: string;
  motherName: string;
  childOrder: string; // "Putra pertama", "Putri kedua"
  instagram: string;
  photoUrl: string;
}

export interface InvitationFeatures {
  quote: boolean;
  couple: boolean;
  countdown: boolean;
  events: boolean;
  story: boolean;
  gallery: boolean;
  livestream: boolean;
  rsvp: boolean;
  wishes: boolean;
  gift: boolean;
  music: boolean;
  closing: boolean;
}

export interface InvitationStyle {
  accentColor: string; // '' = theme default
  headingFont: '' | 'serif' | 'script' | 'sans' | 'display' | 'playful' | 'mono';
  coverOverlay: number; // 0..90 (% darkness)
}

export interface InvitationContent {
  title: string;
  openingGreeting: string;
  openingText: string;
  quoteArabic: string;
  quoteTranslation: string;
  quoteSource: string;
  groom: Person;
  bride: Person;
  events: InvitationEvent[];
  story: StoryMilestone[];
  gallery: string[];
  giftAccounts: GiftAccount[];
  giftAddress: string;
  coverImageUrl: string;
  heroImageUrl: string;
  musicUrl: string;
  liveStreamUrl: string;
  closingText: string;
  features: InvitationFeatures;
  style: InvitationStyle;
}

export type InvitationStatus = 'draft' | 'pending' | 'published' | 'rejected';

export interface Invitation {
  id: string;
  userId: string;
  brandId: string | null;
  slug: string;
  theme: string;
  content: InvitationContent;
  status: InvitationStatus;
  customDomain: string | null;
  publishedUrl: string | null;
  publishedAt: string | null;
  updatedAt: string;
  brand?: { brand_name: string; website: string | null; whatsapp: string | null } | null;
}

export interface RsvpEntry {
  id: string;
  name: string;
  attendance: 'hadir' | 'tidak' | 'ragu';
  guestCount: number;
  message: string;
  createdAt: string;
}

// ------------------------------------------------------------------------------
// Defaults
// ------------------------------------------------------------------------------
export const DEFAULT_FEATURES: InvitationFeatures = {
  quote: true,
  couple: true,
  countdown: true,
  events: true,
  story: true,
  gallery: true,
  livestream: false,
  rsvp: true,
  wishes: true,
  gift: true,
  music: true,
  closing: true,
};

const emptyPerson = (): Person => ({
  fullName: '',
  nickname: '',
  fatherName: '',
  motherName: '',
  childOrder: '',
  instagram: '',
  photoUrl: '',
});

export const newEvent = (title = 'Akad Nikah'): InvitationEvent => ({
  id: crypto.randomUUID(),
  title,
  date: '',
  startTime: '08:00',
  endTime: 'Selesai',
  timezone: 'WIB',
  venue: '',
  address: '',
  mapsUrl: '',
});

export function createEmptyContent(): InvitationContent {
  return {
    title: 'The Wedding of',
    openingGreeting: 'Assalamu’alaikum Warahmatullahi Wabarakatuh',
    openingText:
      'Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami. Merupakan kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.',
    quoteArabic:
      'وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُم مِّنْ أَنفُسِكُمْ أَزْوَاجًا لِّتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً',
    quoteTranslation:
      'Dan di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang.',
    quoteSource: 'QS. Ar-Rum: 21',
    groom: emptyPerson(),
    bride: emptyPerson(),
    events: [newEvent('Akad Nikah'), newEvent('Resepsi')],
    story: [],
    gallery: [],
    giftAccounts: [],
    giftAddress: '',
    coverImageUrl: '',
    heroImageUrl: '',
    musicUrl: '',
    liveStreamUrl: '',
    closingText:
      'Atas kehadiran dan doa restu Bapak/Ibu/Saudara/i, kami mengucapkan terima kasih. Wassalamu’alaikum Warahmatullahi Wabarakatuh.',
    features: { ...DEFAULT_FEATURES },
    style: { accentColor: '', headingFont: '', coverOverlay: 45 },
  };
}

/** Merge stored JSON with defaults so older/partial rows always render. */
export function normalizeContent(raw: unknown): InvitationContent {
  const base = createEmptyContent();
  const c = (raw && typeof raw === 'object' ? raw : {}) as Partial<InvitationContent>;
  return {
    ...base,
    ...c,
    groom: { ...base.groom, ...(c.groom || {}) },
    bride: { ...base.bride, ...(c.bride || {}) },
    events: Array.isArray(c.events) ? c.events.map((e) => ({ ...newEvent(), ...e })) : base.events,
    story: Array.isArray(c.story) ? c.story : [],
    gallery: Array.isArray(c.gallery) ? c.gallery : [],
    giftAccounts: Array.isArray(c.giftAccounts) ? c.giftAccounts : [],
    features: { ...base.features, ...(c.features || {}) },
    style: { ...base.style, ...(c.style || {}) },
  };
}

/** A filled-in sample used only for theme previews in the catalog. */
export function sampleContent(): InvitationContent {
  const c = createEmptyContent();
  c.groom = { ...c.groom, fullName: 'Muhammad Alif Ramadhan, S.Kom.', nickname: 'Alif', fatherName: 'Bpk. Rahmat Hidayat', motherName: 'Ibu Siti Nurhaliza', childOrder: 'Putra pertama dari' };
  c.bride = { ...c.bride, fullName: 'Khadijah Annisa Putri, S.Pd.', nickname: 'Nisa', fatherName: 'Bpk. Bambang Sutrisno', motherName: 'Ibu Aminah Wijaya', childOrder: 'Putri kedua dari' };
  const d = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
  c.events = [
    { ...newEvent('Akad Nikah'), date: d, startTime: '08:00', endTime: '10:00', venue: 'Masjid Raya', address: 'Jl. Contoh No. 1, Kota Anda', mapsUrl: 'https://maps.google.com' },
    { ...newEvent('Resepsi'), date: d, startTime: '11:00', endTime: 'Selesai', venue: 'Gedung Serbaguna', address: 'Jl. Contoh No. 2, Kota Anda', mapsUrl: 'https://maps.google.com' },
  ];
  c.story = [
    { year: '2024', title: 'Awal Bertemu', description: 'Dipertemukan dalam sebuah kajian, berawal dari saling menyapa dengan santun.' },
    { year: '2025', title: 'Taaruf & Khitbah', description: 'Bertukar CV taaruf dengan pendampingan, lalu bersilaturahmi bersama keluarga.' },
    { year: '2026', title: 'Menuju Halal', description: 'Dengan restu orang tua, kami melangkah menyempurnakan separuh agama.' },
  ];
  c.giftAccounts = [{ id: 'g1', bankName: 'Bank Syariah Indonesia', accountNumber: '0000000000', accountHolder: 'Nama Mempelai' }];
  return c;
}

// ------------------------------------------------------------------------------
// Row mapping
// ------------------------------------------------------------------------------
interface InvitationRow {
  id: string;
  user_id: string;
  brand_id: string | null;
  slug: string;
  theme: string;
  content: unknown;
  status: InvitationStatus;
  custom_domain: string | null;
  published_url: string | null;
  published_at: string | null;
  updated_at: string;
  reseller_brands?: { brand_name: string; website: string | null; whatsapp: string | null } | null;
}

function fromRow(row: InvitationRow): Invitation {
  return {
    id: row.id,
    userId: row.user_id,
    brandId: row.brand_id,
    slug: row.slug,
    theme: row.theme,
    content: normalizeContent(row.content),
    status: row.status,
    customDomain: row.custom_domain,
    publishedUrl: row.published_url,
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
    brand: row.reseller_brands ?? null,
  };
}

const SELECT_WITH_BRAND = '*, reseller_brands(brand_name, website, whatsapp)';

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function friendlyError(message: string): string {
  if (message.includes('invitations_slug_key') || message.includes('duplicate key')) {
    return 'Alamat (slug) undangan sudah dipakai orang lain. Silakan pilih slug lain.';
  }
  if (message.includes('invitations_slug_check')) {
    return 'Slug hanya boleh huruf kecil, angka, dan tanda minus (3–61 karakter).';
  }
  return message;
}

// ------------------------------------------------------------------------------
// Invitations
// ------------------------------------------------------------------------------
export const invitationService = {
  async listMine(userId: string): Promise<Invitation[]> {
    const { data, error } = await supabase
      .from('invitations')
      .select(SELECT_WITH_BRAND)
      .eq('user_id', userId)
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data as InvitationRow[]).map(fromRow);
  },

  async create(userId: string, slugHint: string, theme = 'estetik'): Promise<Invitation> {
    const base = slugify(slugHint) || 'undangan';
    let slug = base.length >= 3 ? base : `${base}-undangan`;
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data, error } = await supabase
        .from('invitations')
        .insert({ user_id: userId, slug, theme, content: createEmptyContent() })
        .select(SELECT_WITH_BRAND)
        .single();
      if (!error) return fromRow(data as InvitationRow);
      if (!error.message.includes('duplicate key')) throw new Error(friendlyError(error.message));
      slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
    }
    throw new Error('Gagal membuat slug unik, coba lagi.');
  },

  async save(inv: Invitation): Promise<Invitation> {
    const { data, error } = await supabase
      .from('invitations')
      .update({ slug: inv.slug, theme: inv.theme, content: inv.content, brand_id: inv.brandId })
      .eq('id', inv.id)
      .select(SELECT_WITH_BRAND)
      .single();
    if (error) throw new Error(friendlyError(error.message));
    return fromRow(data as InvitationRow);
  },

  async remove(id: string): Promise<void> {
    const { error } = await supabase.from('invitations').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  /** Returns the invitation if it is published, or if the viewer is its owner/admin (RLS). */
  async getBySlug(slug: string): Promise<Invitation | null> {
    const { data, error } = await supabase
      .from('invitations')
      .select(SELECT_WITH_BRAND)
      .eq('slug', slug.toLowerCase())
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? fromRow(data as InvitationRow) : null;
  },

  async getByDomain(host: string): Promise<Invitation | null> {
    const { data, error } = await supabase
      .from('invitations')
      .select(SELECT_WITH_BRAND)
      .eq('custom_domain', host.toLowerCase())
      .eq('status', 'published')
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ? fromRow(data as InvitationRow) : null;
  },

  async listRsvps(invitationId: string): Promise<RsvpEntry[]> {
    const { data, error } = await supabase
      .from('invitation_rsvps')
      .select('*')
      .eq('invitation_id', invitationId)
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return (data || []).map((r) => ({
      id: r.id,
      name: r.name,
      attendance: r.attendance,
      guestCount: r.guest_count,
      message: r.message || '',
      createdAt: r.created_at,
    }));
  },

  async addRsvp(invitationId: string, rsvp: Omit<RsvpEntry, 'id' | 'createdAt'>): Promise<void> {
    const { error } = await supabase.from('invitation_rsvps').insert({
      invitation_id: invitationId,
      name: rsvp.name.slice(0, 80),
      attendance: rsvp.attendance,
      guest_count: Math.min(Math.max(rsvp.guestCount, 1), 10),
      message: rsvp.message.slice(0, 500),
    });
    if (error) throw new Error(error.message);
  },
};

// ------------------------------------------------------------------------------
// Media upload (public bucket, path: <uid>/<folder>/<file>)
// ------------------------------------------------------------------------------
export async function uploadInvitationMedia(userId: string, file: File, folder: string): Promise<string> {
  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${userId}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from('invitation-media').upload(path, file, {
    cacheControl: '31536000',
    upsert: false,
    contentType: file.type,
  });
  if (error) throw new Error(error.message);
  return supabase.storage.from('invitation-media').getPublicUrl(path).data.publicUrl;
}

// ------------------------------------------------------------------------------
// AI story generator (Edge Function) with an offline template fallback
// ------------------------------------------------------------------------------
export interface StoryPrompt {
  groom: string;
  bride: string;
  howMet: string;
  moments: string;
  metYear: string;
  weddingYear: string;
  tone: string;
}

export async function generateStory(prompt: StoryPrompt): Promise<{ story: StoryMilestone[]; source: 'ai' | 'template' }> {
  try {
    const { data, error } = await supabase.functions.invoke('generate-story', { body: prompt });
    if (!error && data && Array.isArray(data.story) && data.story.length > 0) {
      return { story: data.story as StoryMilestone[], source: 'ai' };
    }
  } catch {
    // fall through to template
  }
  return { story: templateStory(prompt), source: 'template' };
}

function templateStory(p: StoryPrompt): StoryMilestone[] {
  const g = p.groom || 'Mempelai pria';
  const b = p.bride || 'mempelai wanita';
  const met = p.metYear || String(new Date().getFullYear() - 1);
  const wed = p.weddingYear || String(new Date().getFullYear());
  return [
    {
      year: met,
      title: 'Awal Pertemuan',
      description: p.howMet
        ? `${g} dan ${b} dipertemukan ${p.howMet.trim().replace(/\.$/, '')}. Tak disangka, pertemuan sederhana itu menjadi awal kisah kami.`
        : `Allah mempertemukan ${g} dan ${b} dengan cara yang indah dan tak terduga.`,
    },
    {
      year: met,
      title: 'Saling Mengenal',
      description: p.moments
        ? `${p.moments.trim().replace(/\.$/, '')}. Perlahan kami yakin untuk melangkah lebih serius.`
        : 'Kami saling mengenal dengan cara yang baik, melibatkan keluarga, dan meluruskan niat.',
    },
    {
      year: wed,
      title: 'Lamaran',
      description: 'Dengan restu kedua orang tua, niat baik itu kami sampaikan dalam acara lamaran yang hangat.',
    },
    {
      year: wed,
      title: 'Hari Bahagia',
      description: 'Kini, dengan memohon ridho Allah, kami menyempurnakan separuh agama dalam ikatan pernikahan.',
    },
  ];
}
