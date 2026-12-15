export type ThemeFont = 'serif' | 'script' | 'sans' | 'display' | 'playful' | 'mono';
export type ThemeOrnament =
  | 'petals'
  | 'sakura'
  | 'stars'
  | 'waves'
  | 'mountains'
  | 'leaves'
  | 'bubbles'
  | 'film'
  | 'sparkle'
  | 'batik'
  | 'arch'
  | 'confetti'
  | 'speed'
  | 'books'
  | 'olive'
  | 'none';

export interface InvitationTheme {
  id: string;
  name: string;
  category: 'Estetik' | 'Pop Culture' | 'Alam' | 'Islami & Budaya' | 'Hobi';
  desc: string;
  emoji: string;
  font: ThemeFont;
  ornament: ThemeOrnament;
  /** Falling particle characters (optional) */
  particles?: string[];
  /**
   * Efek video latar (berlatar putih, dicampur dengan mix-blend-multiply) + ilustrasi kecil di pojok bawah.
   * Bila ada, menggantikan partikel emoji & ornamen SVG tema.
   */
  effect?: { video: string; poster?: string; illustration?: string };
  dark: boolean;
  colors: {
    bg: string;
    surface: string;
    text: string;
    muted: string;
    accent: string;
    accentText: string;
    coverFrom: string;
    coverTo: string;
  };
}

export const FONT_FAMILIES: Record<ThemeFont, string> = {
  serif: "'Cormorant Garamond', 'Playfair Display', Georgia, serif",
  script: "'Great Vibes', 'Playfair Display', cursive",
  sans: "'Plus Jakarta Sans', system-ui, sans-serif",
  display: "'Bebas Neue', 'Plus Jakarta Sans', sans-serif",
  playful: "'Fredoka', 'Plus Jakarta Sans', sans-serif",
  mono: "'Courier Prime', 'Courier New', monospace",
};

export const FONT_LABELS: Record<ThemeFont, string> = {
  serif: 'Elegan Serif',
  script: 'Script Romantis',
  sans: 'Modern Sans',
  display: 'Display Tebal',
  playful: 'Playful Rounded',
  mono: 'Mesin Ketik',
};

export const THEMES: InvitationTheme[] = [
  {
    id: 'estetik',
    name: 'Estetik Beige',
    category: 'Estetik',
    desc: 'Minimalis beige & krem ala feed Instagram, tipografi serif lembut.',
    emoji: '🤍',
    font: 'serif',
    ornament: 'sparkle',
    dark: false,
    colors: { bg: '#F6F1EA', surface: '#FFFDF9', text: '#3B3229', muted: '#8C7D6E', accent: '#A68A6D', accentText: '#FFFFFF', coverFrom: '#3B3229', coverTo: '#A68A6D' },
  },
  {
    id: 'wedding-dream',
    name: 'Wedding Dream',
    category: 'Estetik',
    desc: 'Putih gading & emas, nuansa ballroom mewah seperti negeri impian.',
    emoji: '💍',
    font: 'script',
    ornament: 'sparkle',
    particles: ['✦', '✧'],
    dark: false,
    colors: { bg: '#FFFCF5', surface: '#FFFFFF', text: '#3A3226', muted: '#9A8B6F', accent: '#C5A253', accentText: '#FFFFFF', coverFrom: '#2E2618', coverTo: '#C5A253' },
  },
  {
    id: 'gen-z',
    name: 'Gen Z Y2K',
    category: 'Pop Culture',
    desc: 'Gradasi neon, stiker, dan vibe Y2K yang playful dan berani.',
    emoji: '🫶',
    font: 'playful',
    ornament: 'confetti',
    particles: ['✨', '💖', '⭐', '🫧'],
    dark: false,
    colors: { bg: '#FDF4FF', surface: '#FFFFFF', text: '#2A1B3D', muted: '#7C6A93', accent: '#D946EF', accentText: '#FFFFFF', coverFrom: '#7C3AED', coverTo: '#EC4899' },
  },
  {
    id: 'korea',
    name: 'Seoul Romance',
    category: 'Pop Culture',
    desc: 'Pastel lembut ala drama Korea, manis dan sinematik.',
    emoji: '🫰',
    font: 'sans',
    ornament: 'petals',
    particles: ['🌸', '💗'],
    dark: false,
    colors: { bg: '#FFF7F9', surface: '#FFFFFF', text: '#3D2B33', muted: '#9C7F8B', accent: '#E58FA8', accentText: '#FFFFFF', coverFrom: '#B56A86', coverTo: '#F5C6D3' },
  },
  {
    id: 'anime',
    name: 'Anime Shoujo',
    category: 'Pop Culture',
    desc: 'Warna cerah, garis kecepatan manga, dan bintang berkilau.',
    emoji: '🌟',
    font: 'playful',
    ornament: 'speed',
    particles: ['⭐', '✨'],
    dark: false,
    colors: { bg: '#F0F7FF', surface: '#FFFFFF', text: '#1E2A44', muted: '#6B7A99', accent: '#3B82F6', accentText: '#FFFFFF', coverFrom: '#1E3A8A', coverTo: '#F472B6' },
  },
  {
    id: 'negeri-dongeng',
    name: 'Negeri Dongeng',
    category: 'Pop Culture',
    desc: 'Nuansa animasi fantasi: langit biru, awan, dan padang hijau yang hangat.',
    emoji: '☁️',
    font: 'serif',
    ornament: 'leaves',
    particles: ['☁️', '🍃'],
    dark: false,
    colors: { bg: '#F2F8F1', surface: '#FFFFFF', text: '#2F3B2C', muted: '#6F806A', accent: '#5B8C5A', accentText: '#FFFFFF', coverFrom: '#4A7FB0', coverTo: '#8FBF7A' },
  },
  {
    id: 'bioskop',
    name: 'Bioskop Klasik',
    category: 'Pop Culture',
    desc: 'Karpet merah, tiket film, dan pita seluloid: undangan seperti premiere.',
    emoji: '🎬',
    font: 'display',
    ornament: 'film',
    dark: true,
    colors: { bg: '#1A1414', surface: '#261D1D', text: '#F7EDE2', muted: '#BFA9A0', accent: '#E0B33A', accentText: '#1A1414', coverFrom: '#0D0A0A', coverTo: '#7A1F1F' },
  },
  {
    id: 'streaming',
    name: 'Streaming Night',
    category: 'Pop Culture',
    desc: 'Layar gelap dan aksen merah ala aplikasi streaming: kisah kalian jadi "episode".',
    emoji: '📺',
    font: 'display',
    ornament: 'none',
    dark: true,
    colors: { bg: '#0F0F0F', surface: '#1C1C1C', text: '#FFFFFF', muted: '#A3A3A3', accent: '#E50914', accentText: '#FFFFFF', coverFrom: '#000000', coverTo: '#5C0A0E' },
  },
  {
    id: 'pantai',
    name: 'Pantai Senja',
    category: 'Alam',
    desc: 'Pasir hangat, ombak, dan langit senja untuk beach wedding.',
    emoji: '🏖️',
    font: 'script',
    ornament: 'waves',
    dark: false,
    colors: { bg: '#FFF8EF', surface: '#FFFFFF', text: '#2D3A45', muted: '#7D8C96', accent: '#F28C52', accentText: '#FFFFFF', coverFrom: '#1F6F8B', coverTo: '#F6B26B' },
  },
  {
    id: 'gunung',
    name: 'Puncak Gunung',
    category: 'Alam',
    desc: 'Siluet pegunungan berkabut dan hutan pinus untuk jiwa petualang.',
    emoji: '🏔️',
    font: 'serif',
    ornament: 'mountains',
    dark: false,
    colors: { bg: '#F1F4F2', surface: '#FFFFFF', text: '#243127', muted: '#6E7D72', accent: '#3E6B52', accentText: '#FFFFFF', coverFrom: '#1E2B26', coverTo: '#6E8F7E' },
  },
  {
    id: 'forest',
    name: 'Enchanted Forest',
    category: 'Alam',
    desc: 'Hijau hutan yang dalam dengan dedaunan dan cahaya kunang-kunang.',
    emoji: '🌲',
    font: 'serif',
    ornament: 'leaves',
    particles: ['🍃', '✦'],
    dark: true,
    colors: { bg: '#14231B', surface: '#1C3025', text: '#EDF3EC', muted: '#A7BCA9', accent: '#C9B26B', accentText: '#14231B', coverFrom: '#0A140F', coverTo: '#2F5A3F' },
  },
  {
    id: 'flora',
    name: 'Flora Garden',
    category: 'Alam',
    desc: 'Taman bunga warna-warni dengan rangkaian floral yang segar.',
    emoji: '🌷',
    font: 'script',
    ornament: 'petals',
    particles: ['🌷', '🌼', '🌸'],
    dark: false,
    colors: { bg: '#FFF9F5', surface: '#FFFFFF', text: '#3E2C2C', muted: '#9A7F7A', accent: '#D96C7C', accentText: '#FFFFFF', coverFrom: '#7A3B4A', coverTo: '#F2A7A0' },
  },
  {
    id: 'sakura',
    name: 'Sakura Jepang',
    category: 'Alam',
    desc: 'Kelopak sakura berguguran dengan nuansa musim semi Jepang.',
    emoji: '🌸',
    font: 'serif',
    ornament: 'sakura',
    particles: ['🌸'],
    effect: {
      video: '/media/sakura-effect.mp4',
      poster: '/media/sakura-effect-poster.jpg',
      illustration: '/media/ilustrasi-pengantin.webp',
    },
    dark: false,
    colors: { bg: '#FFF5F7', surface: '#FFFFFF', text: '#3B2A30', muted: '#9C7F88', accent: '#C2577A', accentText: '#FFFFFF', coverFrom: '#5E2A3D', coverTo: '#E8A3B8' },
  },
  {
    id: 'water',
    name: 'Ocean Water',
    category: 'Alam',
    desc: 'Biru air jernih, gelembung, dan riak lembut yang menenangkan.',
    emoji: '🌊',
    font: 'sans',
    ornament: 'bubbles',
    particles: ['🫧'],
    dark: false,
    colors: { bg: '#F0F9FF', surface: '#FFFFFF', text: '#0C2D48', muted: '#5E7F99', accent: '#0E88C7', accentText: '#FFFFFF', coverFrom: '#0B3A5C', coverTo: '#38B6E8' },
  },
  {
    id: 'jawa',
    name: 'Adat Jawa',
    category: 'Islami & Budaya',
    desc: 'Cokelat sogan & emas dengan motif batik: anggun dan berwibawa.',
    emoji: '🪷',
    font: 'serif',
    ornament: 'batik',
    dark: true,
    colors: { bg: '#2B1D14', surface: '#3A2819', text: '#F5E9D6', muted: '#C9B394', accent: '#D4A64A', accentText: '#2B1D14', coverFrom: '#1A110B', coverTo: '#6B4527' },
  },
  {
    id: 'mekah',
    name: 'Mekah Al-Mukarramah',
    category: 'Islami & Budaya',
    desc: 'Hitam & emas yang khidmat dengan lengkung kaligrafi islami.',
    emoji: '🕋',
    font: 'serif',
    ornament: 'arch',
    dark: true,
    colors: { bg: '#121212', surface: '#1D1B17', text: '#F4ECD8', muted: '#B8AA8A', accent: '#C9A24A', accentText: '#121212', coverFrom: '#050505', coverTo: '#3D3220' },
  },
  {
    id: 'madinah',
    name: 'Madinah Al-Munawwarah',
    category: 'Islami & Budaya',
    desc: 'Hijau kubah yang teduh berpadu putih dan emas.',
    emoji: '🕌',
    font: 'serif',
    ornament: 'arch',
    particles: ['✦'],
    dark: false,
    colors: { bg: '#F3F8F4', surface: '#FFFFFF', text: '#1F3328', muted: '#6B8273', accent: '#1F7A4D', accentText: '#FFFFFF', coverFrom: '#0F3D27', coverTo: '#4FA373' },
  },
  {
    id: 'masjid',
    name: 'Masjid Agung',
    category: 'Islami & Budaya',
    desc: 'Siluet kubah & menara, nuansa akad di masjid yang syahdu.',
    emoji: '🌙',
    font: 'serif',
    ornament: 'arch',
    particles: ['✦', '☾'],
    dark: true,
    colors: { bg: '#0F1E2E', surface: '#16293D', text: '#EEF3F8', muted: '#9FB3C8', accent: '#E3C27A', accentText: '#0F1E2E', coverFrom: '#08111B', coverTo: '#24476B' },
  },
  {
    id: 'palestina',
    name: 'Palestina',
    category: 'Islami & Budaya',
    desc: 'Hitam, putih, hijau, merah dengan ranting zaitun: cinta dan doa untuk Al-Aqsa.',
    emoji: '🍉',
    font: 'serif',
    ornament: 'olive',
    dark: false,
    colors: { bg: '#F7F7F2', surface: '#FFFFFF', text: '#1C1C1C', muted: '#6B6B66', accent: '#14864A', accentText: '#FFFFFF', coverFrom: '#111111', coverTo: '#14864A' },
  },
  {
    id: 'sport',
    name: 'Sport Match Day',
    category: 'Hobi',
    desc: 'Papan skor, lapangan hijau, dan semangat "pertandingan" seumur hidup.',
    emoji: '⚽',
    font: 'display',
    ornament: 'confetti',
    particles: ['⚽', '🏆'],
    dark: false,
    colors: { bg: '#F2F7F2', surface: '#FFFFFF', text: '#14251A', muted: '#61756A', accent: '#16A34A', accentText: '#FFFFFF', coverFrom: '#0B3D1E', coverTo: '#22C55E' },
  },
  {
    id: 'kutu-buku',
    name: 'Kutu Buku',
    category: 'Hobi',
    desc: 'Kertas tua, mesin ketik, dan rak buku: kisah kalian seperti novel.',
    emoji: '📚',
    font: 'mono',
    ornament: 'books',
    dark: false,
    colors: { bg: '#F5EEDC', surface: '#FBF7EC', text: '#3A2E1F', muted: '#857356', accent: '#8B4A2B', accentText: '#FFFFFF', coverFrom: '#3A2E1F', coverTo: '#8B6B43' },
  },
  {
    id: 'kampus',
    name: 'Kampus Love',
    category: 'Hobi',
    desc: 'Toga, almamater, dan kenangan kampus: dari teman kuliah jadi teman hidup.',
    emoji: '🎓',
    font: 'sans',
    ornament: 'stars',
    particles: ['🎓', '✦'],
    dark: false,
    colors: { bg: '#F4F6FB', surface: '#FFFFFF', text: '#1B2340', muted: '#69708C', accent: '#1E3A8A', accentText: '#FFFFFF', coverFrom: '#0F1B45', coverTo: '#B8862F' },
  },
  {
    id: 'royal-emerald',
    name: 'Royal Emerald Syar’i',
    category: 'Islami & Budaya',
    desc: 'Hijau zamrud agung dan teduh dengan sentuhan arabesque mewah.',
    emoji: '💚',
    font: 'serif',
    ornament: 'arch',
    dark: false,
    colors: { bg: '#F1F7F4', surface: '#FFFFFF', text: '#173326', muted: '#5F7D6D', accent: '#0F6B4A', accentText: '#FFFFFF', coverFrom: '#08301F', coverTo: '#2E8B65' },
  },
];

export const THEME_CATEGORIES = ['Semua', 'Estetik', 'Pop Culture', 'Alam', 'Islami & Budaya', 'Hobi'] as const;

const LEGACY_THEME_MAP: Record<string, string> = {
  'sakura-blush': 'sakura',
  'emerald-syari': 'royal-emerald',
  'ivory-minimalist': 'estetik',
  'terracotta-earth': 'flora',
};

export function getTheme(id: string | null | undefined): InvitationTheme {
  const key = id ? LEGACY_THEME_MAP[id] || id : 'estetik';
  return THEMES.find((t) => t.id === key) || THEMES[0];
}
