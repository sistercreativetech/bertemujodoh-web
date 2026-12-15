import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Gift,
  Globe,
  Heart,
  Image as ImageIcon,
  Loader2,
  LogIn,
  Palette,
  Plus,
  Save,
  Share2,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { FONT_LABELS, THEMES, THEME_CATEGORIES, type ThemeFont } from '@/lib/themes';
import {
  generateStory,
  invitationService,
  newEvent,
  slugify,
  uploadInvitationMedia,
  type GiftAccount,
  type Invitation,
  type InvitationContent,
  type InvitationEvent,
  type InvitationFeatures,
  type Person,
  type StoryMilestone,
} from '@/services/invitationService';
import {
  getMyBrand,
  getPaymentSettings,
  isResellerActive,
  listMyOrders,
  resellerFreeUsed,
  SITE_HOST,
  SITE_URL,
  DEFAULT_PAYMENT_SETTINGS,
  type InvitationOrder,
  type PaymentSettings,
  type ResellerBrand,
} from '@/services/orderService';
import { InvitationRenderer } from '@/components/invitation/InvitationRenderer';
import { PublishModal } from '@/components/invitation/PublishModal';
import { parseGuests } from '@/lib/whatsapp';
import { clearDemoDraft, hasTouchedDemoDraft, loadDemoDraft, saveDemoDraft, stripTemporaryMedia } from '@/lib/demoDraft';
import { canExportVideo, exportInvitationVideo } from '@/lib/videoExport';

const DEMO_ID = 'demo';
const REGISTER_STATE = { from: { pathname: '/undangan-builder' } };

function demoInvitation(): Invitation {
  const d = loadDemoDraft();
  return {
    id: DEMO_ID,
    userId: '',
    brandId: null,
    slug: 'demo',
    theme: d.theme,
    content: d.content,
    status: 'draft',
    customDomain: null,
    publishedUrl: null,
    publishedAt: null,
    updatedAt: new Date().toISOString(),
  };
}

const TAB_IDS = ['theme', 'design', 'couple', 'events', 'story', 'gallery', 'gifts', 'publish'] as const;

type Tab = 'theme' | 'design' | 'couple' | 'events' | 'story' | 'gallery' | 'gifts' | 'publish';

const TABS: Array<{ id: Tab; label: string; icon: React.ElementType }> = [
  { id: 'theme', label: 'Tema', icon: Palette },
  { id: 'design', label: 'Desain & Fitur', icon: SlidersHorizontal },
  { id: 'couple', label: 'Mempelai', icon: Users },
  { id: 'events', label: 'Acara', icon: Calendar },
  { id: 'story', label: 'Kisah', icon: BookOpen },
  { id: 'gallery', label: 'Galeri', icon: ImageIcon },
  { id: 'gifts', label: 'Amplop', icon: Gift },
  { id: 'publish', label: 'Terbit & Bagikan', icon: Globe },
];

const FEATURE_LABELS: Record<keyof InvitationFeatures, string> = {
  quote: 'Ayat / Kutipan',
  couple: 'Profil Mempelai',
  countdown: 'Hitung Mundur',
  events: 'Jadwal Acara & Peta',
  story: 'Kisah Cinta',
  gallery: 'Galeri Foto',
  livestream: 'Live Streaming',
  rsvp: 'RSVP Kehadiran',
  wishes: 'Ucapan & Doa',
  gift: 'Amplop Digital',
  music: 'Musik Latar',
  closing: 'Penutup',
};

const input =
  'w-full px-3.5 py-2 rounded-xl border border-[#F0E7E9] text-xs focus:outline-none focus:border-[#A95570] bg-white';
const label = 'block text-xs font-semibold text-[#29252A] mb-1';
const panel = 'bg-white p-5 sm:p-6 rounded-2xl border border-[#F0E7E9] space-y-4';

const STATUS_BADGE: Record<Invitation['status'], { text: string; cls: string }> = {
  draft: { text: 'Draft', cls: 'bg-neutral-100 text-neutral-700' },
  pending: { text: 'Menunggu Persetujuan Admin', cls: 'bg-amber-100 text-amber-800' },
  published: { text: 'Terbit', cls: 'bg-emerald-100 text-emerald-800' },
  rejected: { text: 'Ditolak', cls: 'bg-rose-100 text-rose-700' },
};

const formatRp = (n: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

// ------------------------------------------------------------------------------
// Small UI pieces
// ------------------------------------------------------------------------------
const Field: React.FC<{ label: string; children: React.ReactNode; className?: string }> = ({ label: l, children, className }) => (
  <div className={className}>
    <label className={label}>{l}</label>
    {children}
  </div>
);

const MediaUpload: React.FC<{
  userId: string;
  folder: string;
  value: string;
  onChange: (url: string) => void;
  accept?: string;
  hint?: string;
  round?: boolean;
}> = ({ userId, folder, value, onChange, accept = 'image/*', hint, round }) => {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const isAudio = accept.startsWith('audio');
  return (
    <div className="flex items-center gap-3">
      {!isAudio && (
        <div className={`w-16 h-16 shrink-0 bg-[#FFF5F7] border border-[#F0E7E9] overflow-hidden flex items-center justify-center ${round ? 'rounded-full' : 'rounded-xl'}`}>
          {value ? <img src={value} alt="" className="w-full h-full object-cover" /> : <ImageIcon className="w-5 h-5 text-[#C77B91]" />}
        </div>
      )}
      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex flex-wrap gap-2">
          <label className="px-3 py-1.5 rounded-lg bg-[#FFF5F7] text-[#A95570] text-[11px] font-semibold cursor-pointer hover:bg-[#F7E6EA] inline-flex items-center gap-1">
            {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            {value ? 'Ganti' : 'Unggah'}
            <input
              type="file"
              accept={accept}
              className="hidden"
              disabled={busy}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                if (file.size > 10 * 1024 * 1024) {
                  setErr('Maksimal 10 MB');
                  return;
                }
                setBusy(true);
                setErr(null);
                try {
                  // Mode demo (tanpa akun): pratinjau saja, file tidak diunggah.
                  onChange(userId ? await uploadInvitationMedia(userId, file, folder) : URL.createObjectURL(file));
                } catch (ex) {
                  setErr(ex instanceof Error ? ex.message : 'Gagal mengunggah');
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
          {value && (
            <button type="button" onClick={() => onChange('')} className="px-3 py-1.5 rounded-lg text-[11px] font-semibold text-rose-600 hover:bg-rose-50">
              Hapus
            </button>
          )}
        </div>
        {isAudio && value && <audio src={value} controls className="w-full h-8" />}
        {hint && <p className="text-[10px] text-[#777078]">{hint}</p>}
        {err && <p className="text-[10px] text-rose-600">{err}</p>}
      </div>
    </div>
  );
};

// ------------------------------------------------------------------------------
// Page
// ------------------------------------------------------------------------------
export const WeddingInvitationBuilderPage: React.FC = () => {
  const { user, profile } = useAuth();
  const userId = user?.id || '';
  const demo = !user;
  const [searchParams] = useSearchParams();

  const [list, setList] = useState<Invitation[]>([]);
  const [inv, setInv] = useState<Invitation | null>(null);
  const [dirty, setDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [tab, setTab] = useState<Tab>(() => {
    const t = searchParams.get('tab');
    return (TAB_IDS as readonly string[]).includes(t || '') ? (t as Tab) : 'theme';
  });
  const [previewCover, setPreviewCover] = useState(true);
  const [mobilePreview, setMobilePreview] = useState(false);

  const [settings, setSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [brand, setBrand] = useState<ResellerBrand | null>(null);
  const [orders, setOrders] = useState<InvitationOrder[]>([]);
  const [publishOpen, setPublishOpen] = useState(false);

  // new invitation form
  const [newGroom, setNewGroom] = useState('');
  const [newBride, setNewBride] = useState('');
  const [creating, setCreating] = useState(false);

  const flash = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 4000);
  };

  const refreshOrders = useCallback(async () => {
    if (!userId) return;
    try {
      setOrders(await listMyOrders(userId));
    } catch {
      /* non-blocking */
    }
  }, [userId]);

  useEffect(() => {
    if (!userId) {
      // Mode demo: tanpa akun, undangan disimpan di browser.
      const d = demoInvitation();
      setList([d]);
      setInv(d);
      setDirty(false);
      getPaymentSettings().then(setSettings).catch(() => undefined);
      setLoading(false);
      return;
    }
    (async () => {
      setLoading(true);
      try {
        const [loaded, s, b] = await Promise.all([invitationService.listMine(userId), getPaymentSettings(), getMyBrand(userId)]);
        let items = loaded;
        let imported: Invitation | null = null;
        // Draft dari mode demo dipindah ke akun setelah daftar/masuk.
        if (hasTouchedDemoDraft()) {
          const d = loadDemoDraft();
          try {
            const created = await invitationService.create(
              userId,
              `${d.content.groom.nickname || 'undangan'}-${d.content.bride.nickname || 'kita'}`,
              d.theme
            );
            imported = await invitationService.save({ ...created, content: stripTemporaryMedia(d.content) });
            items = [...loaded, imported];
            clearDemoDraft();
            flash('ok', 'Undangan demo Anda sudah tersimpan ke akun. Unggah ulang foto bila ada yang hilang.');
          } catch {
            /* biarkan draft tetap di browser, coba lagi lain kali */
          }
        }
        setList(items);
        const wanted = searchParams.get('id');
        setInv(imported || items.find((x) => x.id === wanted) || items[0] || null);
        setSettings(s);
        setBrand(b);
        await refreshOrders();
      } catch (e) {
        flash('err', e instanceof Error ? e.message : 'Gagal memuat data undangan.');
      } finally {
        setLoading(false);
      }
    })();
    // searchParams hanya dibaca saat pertama dimuat
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, refreshOrders]);

  // Mode demo: simpan otomatis ke browser setiap ada perubahan.
  useEffect(() => {
    if (demo && inv && dirty) {
      saveDemoDraft({ theme: inv.theme, content: inv.content, touched: true });
      setDirty(false);
    }
  }, [demo, inv, dirty]);

  // warn on unsaved changes
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const resellerActive = isResellerActive(brand);
  const resellerFreeLeft = Math.max(0, settings.reseller_free_quota - resellerFreeUsed(orders));

  // ------------------------------- mutators -------------------------------
  const patch = (fn: (prev: Invitation) => Invitation) => {
    setInv((prev) => (prev ? fn(prev) : prev));
    setDirty(true);
  };
  const setContent = <K extends keyof InvitationContent>(key: K, value: InvitationContent[K]) =>
    patch((p) => ({ ...p, content: { ...p.content, [key]: value } }));
  const setPerson = (who: 'groom' | 'bride', key: keyof Person, value: string) =>
    patch((p) => ({ ...p, content: { ...p.content, [who]: { ...p.content[who], [key]: value } } }));
  const setEvent = (id: string, key: keyof InvitationEvent, value: string) =>
    setContent('events', inv!.content.events.map((e) => (e.id === id ? { ...e, [key]: value } : e)));
  const setStory = (i: number, key: keyof StoryMilestone, value: string) =>
    setContent('story', inv!.content.story.map((s, idx) => (idx === i ? { ...s, [key]: value } : s)));
  const setGift = (id: string, key: keyof GiftAccount, value: string) =>
    setContent('giftAccounts', inv!.content.giftAccounts.map((g) => (g.id === id ? { ...g, [key]: value } : g)));

  const handleSave = async () => {
    if (!inv) return;
    setSaving(true);
    try {
      const saved = await invitationService.save(inv);
      setInv(saved);
      setList((l) => l.map((x) => (x.id === saved.id ? saved : x)));
      setDirty(false);
      flash('ok', 'Perubahan tersimpan.');
    } catch (e) {
      flash('err', e instanceof Error ? e.message : 'Gagal menyimpan.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const created = await invitationService.create(userId, `${newGroom}-${newBride}`);
      created.content.groom.nickname = newGroom.trim();
      created.content.bride.nickname = newBride.trim();
      const saved = await invitationService.save(created);
      setList((l) => [...l, saved]);
      setInv(saved);
      setDirty(false);
      setNewGroom('');
      setNewBride('');
      setTab('theme');
    } catch (ex) {
      flash('err', ex instanceof Error ? ex.message : 'Gagal membuat undangan.');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!inv) return;
    if (!window.confirm(`Hapus undangan "${inv.slug}" secara permanen? Data RSVP juga akan terhapus.`)) return;
    try {
      await invitationService.remove(inv.id);
      const rest = list.filter((x) => x.id !== inv.id);
      setList(rest);
      setInv(rest[0] || null);
      setDirty(false);
    } catch (e) {
      flash('err', e instanceof Error ? e.message : 'Gagal menghapus.');
    }
  };

  const switchTo = (id: string) => {
    if (dirty && !window.confirm('Ada perubahan yang belum disimpan. Tetap pindah?')) return;
    setInv(list.find((x) => x.id === id) || null);
    setDirty(false);
  };

  // ------------------------------- loading / empty -------------------------------
  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <Heart className="w-10 h-10 text-[#A95570] mx-auto animate-pulse" />
        <p className="text-xs text-[#777078] mt-2">Memuat Undangan Builder...</p>
      </div>
    );
  }

  const canCreateMore = list.length === 0 || resellerActive || list.every((x) => x.status === 'published');

  const createForm = (
    <form onSubmit={handleCreate} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Panggilan mempelai pria">
          <input value={newGroom} onChange={(e) => setNewGroom(e.target.value)} placeholder="Alif" required className={input} />
        </Field>
        <Field label="Panggilan mempelai wanita">
          <input value={newBride} onChange={(e) => setNewBride(e.target.value)} placeholder="Nisa" required className={input} />
        </Field>
      </div>
      <button disabled={creating} className="w-full py-2.5 rounded-xl bg-[#A95570] text-white text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-60">
        {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Buat Undangan
      </button>
    </form>
  );

  if (!inv) {
    return (
      <div className="max-w-xl mx-auto px-4 py-14 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7E6EA] text-[#A95570] text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" /> Undangan Builder
          </div>
          <h1 className="font-serif-editorial text-3xl font-bold text-[#29252A]">Buat Undangan Digital Pertama Anda</h1>
          <p className="text-xs text-[#777078]">
            Pilih dari {THEMES.length} tema kekinian, atur fitur sesuka hati, lalu terbitkan. Bayar sekali saja.
          </p>
        </div>
        {notice && <p className={`text-xs p-3 rounded-xl ${notice.type === 'ok' ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'}`}>{notice.text}</p>}
        <div className={panel}>{createForm}</div>
      </div>
    );
  }

  const c = inv.content;
  const publicUrl = inv.publishedUrl || `${SITE_URL}/undangan/${inv.slug}`;
  const myOrders = orders.filter((o) => o.invitation_id === inv.id);
  const lastOrder = myOrders[0];

  const preview = (
    <InvitationRenderer
      key={`${inv.id}-${previewCover}`}
      invitation={{ slug: inv.slug, theme: inv.theme, content: c, brand: inv.brandId && brand ? brand : null }}
      embedded
      startOpen={!previewCover}
      guestName="Nama Tamu"
      rsvpDisabledReason="Pratinjau — RSVP aktif setelah undangan terbit."
    />
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-4 border-b border-[#F0E7E9]">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7E6EA] text-[#A95570] text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" /> Undangan Builder
            {resellerActive && <span className="ml-1 px-1.5 rounded bg-[#A95570] text-white">Reseller</span>}
            {demo && <span className="ml-1 px-1.5 rounded bg-[#29252A] text-white">Demo Gratis</span>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={inv.id}
              onChange={(e) => switchTo(e.target.value)}
              className="font-serif-editorial text-xl sm:text-2xl font-bold text-[#29252A] bg-transparent focus:outline-none pr-2"
            >
              {list.map((x) => (
                <option key={x.id} value={x.id}>
                  {(x.content.groom.nickname || '?') + ' & ' + (x.content.bride.nickname || '?')} — /{x.slug}
                </option>
              ))}
            </select>
            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${STATUS_BADGE[inv.status].cls}`}>{STATUS_BADGE[inv.status].text}</span>
            {dirty && <span className="text-[10px] font-semibold text-amber-700">● Belum disimpan</span>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setMobilePreview(true)}
            className="lg:hidden px-3 py-2.5 rounded-xl border border-[#F0E7E9] bg-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Eye className="w-4 h-4 text-[#A95570]" /> Pratinjau
          </button>
          {demo ? (
            <Link
              to="/register"
              state={REGISTER_STATE}
              className="px-4 py-2.5 rounded-xl bg-[#A95570] text-white text-xs font-semibold hover:bg-[#92435b] transition flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Simpan & Terbitkan
            </Link>
          ) : (
          <>
          <a
            href={`/undangan/${inv.slug}`}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2.5 rounded-xl border border-[#F0E7E9] bg-white text-xs font-semibold flex items-center gap-1.5 hover:bg-[#FFF5F7]"
          >
            <ExternalLink className="w-4 h-4 text-[#A95570]" /> Buka Halaman
          </a>
          <button
            onClick={handleSave}
            disabled={saving || !dirty}
            className="px-4 py-2.5 rounded-xl bg-[#A95570] text-white text-xs font-semibold hover:bg-[#92435b] transition flex items-center gap-1.5 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Simpan
          </button>
          {inv.status !== 'published' && inv.status !== 'pending' && (
            <button
              onClick={async () => {
                if (dirty) await handleSave();
                setPublishOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#29252A] text-white text-xs font-semibold hover:bg-black transition flex items-center gap-1.5"
            >
              <Globe className="w-4 h-4" /> Terbitkan
            </button>
          )}
          </>
          )}
        </div>
      </div>

      {demo && (
        <div className="p-4 rounded-2xl bg-[#29252A] text-white text-xs flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <p className="leading-relaxed">
            <b>Mode demo gratis.</b> Pilih tema dan isi datanya sepuasnya, perubahan tersimpan otomatis di browser ini. Daftar akun (gratis, tanpa verifikasi email)
            untuk menyimpan permanen, mengunggah foto, dan menerbitkan undangan seharga <b>{formatRp(settings.invitation_price)}</b>.
          </p>
          <div className="flex gap-2 shrink-0">
            <Link to="/register" state={REGISTER_STATE} className="px-4 py-2 rounded-xl bg-white text-[#29252A] font-bold">
              Daftar Gratis
            </Link>
            <Link to="/login" state={REGISTER_STATE} className="px-4 py-2 rounded-xl border border-white/30 font-semibold flex items-center gap-1">
              <LogIn className="w-3.5 h-3.5" /> Masuk
            </Link>
          </div>
        </div>
      )}

      {notice && (
        <div className={`p-3 text-xs rounded-xl flex items-center gap-2 ${notice.type === 'ok' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-rose-50 border border-rose-200 text-rose-700'}`}>
          {notice.type === 'ok' ? <Check className="w-4 h-4" /> : <XCircle className="w-4 h-4" />} {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT: editors */}
        <div className="lg:col-span-7 space-y-5 min-w-0">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 border-b border-[#F0E7E9] text-xs font-semibold">
            {TABS.map(({ id, label: l, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`px-3 py-2 rounded-xl flex items-center gap-1.5 whitespace-nowrap transition ${tab === id ? 'bg-[#A95570] text-white' : 'text-[#777078] hover:bg-[#FFF5F7]'}`}
              >
                <Icon className="w-4 h-4" /> {l}
              </button>
            ))}
          </div>

          {tab === 'theme' && <ThemeTab theme={inv.theme} onPick={(t) => patch((p) => ({ ...p, theme: t }))} />}

          {tab === 'design' && (
            <div className="space-y-5">
              <div className={panel}>
                <h3 className="font-bold text-sm text-[#29252A]">Gambar Pembuka (Cover)</h3>
                <p className="text-xs text-[#777078] -mt-2">Foto layar penuh yang pertama dilihat tamu sebelum menekan “Buka Undangan”.</p>
                <MediaUpload userId={userId} folder="cover" value={c.coverImageUrl} onChange={(v) => setContent('coverImageUrl', v)} hint="Disarankan foto potret (vertikal), min. 1080px." />
                <Field label={`Kegelapan overlay cover: ${c.style.coverOverlay}%`}>
                  <input
                    type="range"
                    min={0}
                    max={90}
                    value={c.style.coverOverlay}
                    onChange={(e) => setContent('style', { ...c.style, coverOverlay: Number(e.target.value) })}
                    className="w-full accent-[#A95570]"
                  />
                </Field>
                <h3 className="font-bold text-sm text-[#29252A] pt-2">Foto Utama (Hero)</h3>
                <MediaUpload userId={userId} folder="hero" value={c.heroImageUrl} onChange={(v) => setContent('heroImageUrl', v)} hint="Kosongkan untuk memakai foto cover." />
              </div>

              <div className={panel}>
                <h3 className="font-bold text-sm text-[#29252A]">Gaya Desain</h3>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Field label="Warna aksen">
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={c.style.accentColor || THEMES.find((t) => t.id === inv.theme)?.colors.accent || '#A95570'}
                        onChange={(e) => setContent('style', { ...c.style, accentColor: e.target.value })}
                        className="w-10 h-9 rounded-lg border border-[#F0E7E9]"
                      />
                      <button type="button" onClick={() => setContent('style', { ...c.style, accentColor: '' })} className="text-[11px] text-[#A95570] font-semibold">
                        Pakai warna tema
                      </button>
                    </div>
                  </Field>
                  <Field label="Font judul">
                    <select
                      value={c.style.headingFont}
                      onChange={(e) => setContent('style', { ...c.style, headingFont: e.target.value as InvitationContent['style']['headingFont'] })}
                      className={input}
                    >
                      <option value="">Ikuti tema</option>
                      {(Object.keys(FONT_LABELS) as ThemeFont[]).map((k) => (
                        <option key={k} value={k}>
                          {FONT_LABELS[k]}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
              </div>

              <div className={panel}>
                <h3 className="font-bold text-sm text-[#29252A]">Pilih Fitur</h3>
                <p className="text-xs text-[#777078] -mt-2">Nyalakan hanya bagian yang Anda butuhkan.</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {(Object.keys(FEATURE_LABELS) as Array<keyof InvitationFeatures>).map((k) => (
                    <label
                      key={k}
                      className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs cursor-pointer ${c.features[k] ? 'border-[#A95570] bg-[#FFF5F7] text-[#29252A]' : 'border-[#F0E7E9] text-[#777078]'}`}
                    >
                      <input
                        type="checkbox"
                        checked={c.features[k]}
                        onChange={(e) => setContent('features', { ...c.features, [k]: e.target.checked })}
                        className="accent-[#A95570]"
                      />
                      {FEATURE_LABELS[k]}
                    </label>
                  ))}
                </div>
              </div>

              <div className={panel}>
                <h3 className="font-bold text-sm text-[#29252A]">Teks Pembuka & Penutup</h3>
                <Field label="Judul kecil">
                  <input value={c.title} onChange={(e) => setContent('title', e.target.value)} className={input} />
                </Field>
                <Field label="Salam pembuka">
                  <input value={c.openingGreeting} onChange={(e) => setContent('openingGreeting', e.target.value)} className={input} />
                </Field>
                <Field label="Kalimat pembuka">
                  <textarea rows={3} value={c.openingText} onChange={(e) => setContent('openingText', e.target.value)} className={input} />
                </Field>
                {c.features.quote && (
                  <>
                    <Field label="Ayat / kutipan (Arab, opsional)">
                      <textarea dir="rtl" rows={2} value={c.quoteArabic} onChange={(e) => setContent('quoteArabic', e.target.value)} className={`${input} font-arabic text-base`} />
                    </Field>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <Field label="Terjemahan / kutipan" className="sm:col-span-2">
                        <textarea rows={2} value={c.quoteTranslation} onChange={(e) => setContent('quoteTranslation', e.target.value)} className={input} />
                      </Field>
                      <Field label="Sumber">
                        <input value={c.quoteSource} onChange={(e) => setContent('quoteSource', e.target.value)} className={input} />
                      </Field>
                    </div>
                  </>
                )}
                <Field label="Kalimat penutup">
                  <textarea rows={2} value={c.closingText} onChange={(e) => setContent('closingText', e.target.value)} className={input} />
                </Field>
              </div>

              {(c.features.music || c.features.livestream) && (
                <div className={panel}>
                  {c.features.music && (
                    <>
                      <h3 className="font-bold text-sm text-[#29252A]">Musik Latar</h3>
                      <MediaUpload
                        userId={userId}
                        folder="music"
                        accept="audio/mpeg,audio/mp4,audio/ogg,audio/wav"
                        value={c.musicUrl}
                        onChange={(v) => setContent('musicUrl', v)}
                        hint="MP3 maks. 10 MB. Pastikan Anda berhak memakai lagu tersebut."
                      />
                    </>
                  )}
                  {c.features.livestream && (
                    <Field label="Link live streaming (YouTube / Instagram / Zoom)">
                      <input value={c.liveStreamUrl} onChange={(e) => setContent('liveStreamUrl', e.target.value)} placeholder="https://" className={input} />
                    </Field>
                  )}
                </div>
              )}

              {resellerActive && brand && (
                <div className={panel}>
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#29252A]">
                    <input
                      type="checkbox"
                      checked={inv.brandId === brand.id}
                      onChange={(e) => patch((p) => ({ ...p, brandId: e.target.checked ? brand.id : null }))}
                      className="accent-[#A95570]"
                    />
                    Tampilkan brand saya (“{brand.brand_name}”) di footer undangan ini
                  </label>
                </div>
              )}
            </div>
          )}

          {tab === 'couple' && (
            <div className="space-y-5">
              {(['groom', 'bride'] as const).map((who) => {
                const p = c[who];
                return (
                  <div key={who} className={panel}>
                    <h3 className="font-bold text-sm text-[#29252A]">{who === 'groom' ? 'Mempelai Pria' : 'Mempelai Wanita'}</h3>
                    <MediaUpload userId={userId} folder="couple" value={p.photoUrl} onChange={(v) => setPerson(who, 'photoUrl', v)} round hint="Foto profil (opsional)." />
                    <div className="grid sm:grid-cols-2 gap-3">
                      <Field label="Nama lengkap & gelar">
                        <input value={p.fullName} onChange={(e) => setPerson(who, 'fullName', e.target.value)} className={input} />
                      </Field>
                      <Field label="Nama panggilan">
                        <input value={p.nickname} onChange={(e) => setPerson(who, 'nickname', e.target.value)} className={input} />
                      </Field>
                      <Field label="Keterangan anak ke-">
                        <input value={p.childOrder} onChange={(e) => setPerson(who, 'childOrder', e.target.value)} placeholder={who === 'groom' ? 'Putra pertama dari' : 'Putri kedua dari'} className={input} />
                      </Field>
                      <Field label="Instagram">
                        <input value={p.instagram} onChange={(e) => setPerson(who, 'instagram', e.target.value)} placeholder="@username" className={input} />
                      </Field>
                      <Field label="Nama ayah">
                        <input value={p.fatherName} onChange={(e) => setPerson(who, 'fatherName', e.target.value)} className={input} />
                      </Field>
                      <Field label="Nama ibu">
                        <input value={p.motherName} onChange={(e) => setPerson(who, 'motherName', e.target.value)} className={input} />
                      </Field>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'events' && (
            <div className="space-y-5">
              {c.events.map((ev) => (
                <div key={ev.id} className={`${panel} relative`}>
                  <button
                    onClick={() => setContent('events', c.events.filter((x) => x.id !== ev.id))}
                    className="absolute top-4 right-4 text-rose-500 hover:text-rose-700"
                    aria-label="Hapus acara"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <Field label="Nama acara" className="pr-8">
                    <input value={ev.title} onChange={(e) => setEvent(ev.id, 'title', e.target.value)} className={input} />
                  </Field>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <Field label="Tanggal" className="col-span-2 sm:col-span-1">
                      <input type="date" value={ev.date} onChange={(e) => setEvent(ev.id, 'date', e.target.value)} className={input} />
                    </Field>
                    <Field label="Mulai">
                      <input type="time" value={ev.startTime} onChange={(e) => setEvent(ev.id, 'startTime', e.target.value)} className={input} />
                    </Field>
                    <Field label="Selesai">
                      <input value={ev.endTime} onChange={(e) => setEvent(ev.id, 'endTime', e.target.value)} placeholder="Selesai / 14:00" className={input} />
                    </Field>
                    <Field label="Zona">
                      <select value={ev.timezone} onChange={(e) => setEvent(ev.id, 'timezone', e.target.value)} className={input}>
                        <option>WIB</option>
                        <option>WITA</option>
                        <option>WIT</option>
                      </select>
                    </Field>
                  </div>
                  <Field label="Nama tempat">
                    <input value={ev.venue} onChange={(e) => setEvent(ev.id, 'venue', e.target.value)} className={input} />
                  </Field>
                  <Field label="Alamat lengkap">
                    <textarea rows={2} value={ev.address} onChange={(e) => setEvent(ev.id, 'address', e.target.value)} className={input} />
                  </Field>
                  <Field label="Link Google Maps">
                    <input value={ev.mapsUrl} onChange={(e) => setEvent(ev.id, 'mapsUrl', e.target.value)} placeholder="https://maps.app.goo.gl/..." className={input} />
                  </Field>
                </div>
              ))}
              <button
                onClick={() => setContent('events', [...c.events, newEvent('Acara Baru')])}
                className="w-full py-3 rounded-2xl border-2 border-dashed border-[#F0E7E9] text-xs font-semibold text-[#A95570] hover:bg-[#FFF5F7] flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Tambah Acara
              </button>
            </div>
          )}

          {tab === 'story' && (
            <StoryTab
              story={c.story}
              groom={c.groom.nickname}
              bride={c.bride.nickname}
              weddingYear={(c.events.find((e) => e.date)?.date || '').slice(0, 4)}
              onReplace={(s) => setContent('story', s)}
              onUpdate={setStory}
            />
          )}

          {tab === 'gallery' && (
            <div className={panel}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-sm text-[#29252A]">Galeri Foto</h3>
                  <p className="text-xs text-[#777078]">Maksimal 12 foto. Klik × untuk menghapus.</p>
                </div>
                <span className="text-xs text-[#777078]">{c.gallery.length}/12</span>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {c.gallery.map((src, i) => (
                  <div key={src + i} className="relative aspect-square rounded-xl overflow-hidden group">
                    <img src={src} alt="" className="w-full h-full object-cover" />
                    <button
                      onClick={() => setContent('gallery', c.gallery.filter((_, idx) => idx !== i))}
                      className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white flex items-center justify-center"
                      aria-label="Hapus foto"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {c.gallery.length < 12 && (
                  <GalleryAdd userId={userId} onAdd={(urls) => setContent('gallery', [...c.gallery, ...urls].slice(0, 12))} />
                )}
              </div>
            </div>
          )}

          {tab === 'gifts' && (
            <div className={panel}>
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-sm text-[#29252A]">Amplop Digital</h3>
                <button
                  onClick={() =>
                    setContent('giftAccounts', [
                      ...c.giftAccounts,
                      { id: crypto.randomUUID(), bankName: '', accountNumber: '', accountHolder: c.groom.fullName || '' },
                    ])
                  }
                  className="px-3 py-1.5 rounded-xl bg-[#FFF5F7] text-[#A95570] text-xs font-semibold hover:bg-[#F7E6EA] flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Rekening / E-Wallet
                </button>
              </div>
              {c.giftAccounts.length === 0 && <p className="text-xs text-[#777078]">Belum ada rekening.</p>}
              {c.giftAccounts.map((g) => (
                <div key={g.id} className="p-4 rounded-xl border border-[#F0E7E9] grid sm:grid-cols-3 gap-3 relative">
                  <Field label="Bank / E-Wallet">
                    <input value={g.bankName} onChange={(e) => setGift(g.id, 'bankName', e.target.value)} placeholder="BSI / BCA / DANA" className={input} />
                  </Field>
                  <Field label="Nomor">
                    <input value={g.accountNumber} onChange={(e) => setGift(g.id, 'accountNumber', e.target.value)} className={`${input} font-mono`} />
                  </Field>
                  <Field label="Atas nama">
                    <div className="flex gap-2">
                      <input value={g.accountHolder} onChange={(e) => setGift(g.id, 'accountHolder', e.target.value)} className={input} />
                      <button onClick={() => setContent('giftAccounts', c.giftAccounts.filter((x) => x.id !== g.id))} className="text-rose-500" aria-label="Hapus rekening">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </Field>
                </div>
              ))}
              <Field label="Alamat kirim kado (opsional)">
                <textarea rows={2} value={c.giftAddress} onChange={(e) => setContent('giftAddress', e.target.value)} className={input} />
              </Field>
            </div>
          )}

          {tab === 'publish' && demo && (
            <div className={panel}>
              <h3 className="font-bold text-sm text-[#29252A]">Terbitkan & Kirim ke Tamu</h3>
              <p className="text-xs text-[#777078] leading-relaxed">
                Suka dengan hasilnya? Daftar akun gratis, undangan demo ini otomatis pindah ke akun Anda. Setelah itu Anda bisa menerbitkan undangan (
                {formatRp(settings.invitation_price)} sekali bayar, bisa diedit dan dipakai ulang untuk acara lain), lalu kirim ke tamu lewat WhatsApp dari dashboard.
              </p>
              <Link to="/register" state={REGISTER_STATE} className="inline-flex px-4 py-2.5 rounded-xl bg-[#A95570] text-white text-xs font-bold items-center gap-1.5">
                <Save className="w-4 h-4" /> Daftar & Simpan Undangan
              </Link>
            </div>
          )}

          {tab === 'publish' && !demo && (
            <PublishTab
              inv={inv}
              publicUrl={publicUrl}
              lastOrder={lastOrder}
              settings={settings}
              dirty={dirty}
              onSlug={(s) => patch((p) => ({ ...p, slug: slugify(s) }))}
              onOpenPublish={async () => {
                if (dirty) await handleSave();
                setPublishOpen(true);
              }}
              onDelete={handleDelete}
            />
          )}

          {!demo && canCreateMore && (
            <details className={panel}>
              <summary className="text-xs font-bold text-[#A95570] cursor-pointer flex items-center gap-1.5">
                <Plus className="w-4 h-4" /> Buat undangan baru
              </summary>
              <div className="pt-3">{createForm}</div>
            </details>
          )}
          {!demo && !canCreateMore && (
            <p className="text-[11px] text-[#777078]">
              Ingin membuat undangan untuk klien? <Link to="/reseller" className="font-semibold text-[#A95570] underline">Aktifkan paket Reseller</Link>: 3 undangan gratis, selanjutnya {formatRp(settings.reseller_invitation_price)} per undangan.
            </p>
          )}
        </div>

        {/* RIGHT: live preview */}
        <div className="hidden lg:block lg:col-span-5 sticky top-24">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-bold text-[#29252A] flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-[#A95570]" /> Pratinjau Langsung
            </span>
            <button
              onClick={() => setPreviewCover((v) => !v)}
              className="px-2.5 py-1 rounded-lg bg-white border border-[#F0E7E9] text-[11px] font-medium text-[#777078] hover:text-[#A95570]"
            >
              {previewCover ? 'Lihat isi undangan' : 'Lihat cover'}
            </button>
          </div>
          <div className="w-[340px] h-[680px] mx-auto bg-neutral-900 rounded-[44px] p-3 shadow-2xl border-4 border-neutral-800">
            <div className="w-full h-full rounded-[34px] overflow-hidden relative">{preview}</div>
          </div>
        </div>
      </div>

      {/* Mobile preview overlay */}
      {mobilePreview && (
        <div className="fixed inset-0 z-[90] bg-black">
          <button onClick={() => setMobilePreview(false)} className="absolute top-3 right-3 z-[95] w-9 h-9 rounded-full bg-white/90 flex items-center justify-center" aria-label="Tutup pratinjau">
            <X className="w-5 h-5" />
          </button>
          {preview}
        </div>
      )}

      <PublishModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        userId={userId}
        defaultEmail={profile?.email || user?.email || ''}
        invitationId={inv.id}
        slug={inv.slug}
        settings={settings}
        resellerActive={resellerActive}
        resellerFreeLeft={resellerFreeLeft}
        onSubmitted={async () => {
          setPublishOpen(false);
          const items = await invitationService.listMine(userId);
          setList(items);
          setInv(items.find((x) => x.id === inv.id) || items[0] || null);
          await refreshOrders();
          setTab('publish');
          flash('ok', 'Pengajuan terkirim! Admin akan memverifikasi & mengirim hasilnya ke email Anda dalam 24 jam.');
        }}
      />
    </div>
  );
};

// ------------------------------------------------------------------------------
// Theme tab
// ------------------------------------------------------------------------------
const ThemeTab: React.FC<{ theme: string; onPick: (id: string) => void }> = ({ theme, onPick }) => {
  const [cat, setCat] = useState<(typeof THEME_CATEGORIES)[number]>('Semua');
  const shown = THEMES.filter((t) => cat === 'Semua' || t.category === cat);
  return (
    <div className={panel}>
      <div>
        <h3 className="font-bold text-sm text-[#29252A]">Pilih Tema ({THEMES.length})</h3>
        <p className="text-xs text-[#777078]">Semua tema bisa dikustom lagi warna, font, dan fiturnya di tab “Desain & Fitur”.</p>
      </div>
      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {THEME_CATEGORIES.map((k) => (
          <button
            key={k}
            onClick={() => setCat(k)}
            className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap ${cat === k ? 'bg-[#29252A] text-white' : 'bg-neutral-100 text-[#777078]'}`}
          >
            {k}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {shown.map((t) => (
          <button
            key={t.id}
            onClick={() => onPick(t.id)}
            className={`text-left rounded-2xl border-2 overflow-hidden transition ${theme === t.id ? 'border-[#A95570] ring-2 ring-[#F7E6EA]' : 'border-[#F0E7E9] hover:border-neutral-300'}`}
          >
            <div className="h-20 flex items-center justify-center text-3xl relative" style={{ background: `linear-gradient(135deg, ${t.colors.coverFrom}, ${t.colors.coverTo})` }}>
              {t.emoji}
              {theme === t.id && (
                <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-white flex items-center justify-center">
                  <Check className="w-3.5 h-3.5 text-[#A95570]" />
                </span>
              )}
            </div>
            <div className="p-2.5" style={{ background: t.colors.bg }}>
              <p className="text-[11px] font-bold" style={{ color: t.colors.text }}>
                {t.name}
              </p>
              <p className="text-[10px] line-clamp-2" style={{ color: t.colors.muted }}>
                {t.desc}
              </p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

// ------------------------------------------------------------------------------
// Story tab with AI generator
// ------------------------------------------------------------------------------
const StoryTab: React.FC<{
  story: StoryMilestone[];
  groom: string;
  bride: string;
  weddingYear: string;
  onReplace: (s: StoryMilestone[]) => void;
  onUpdate: (i: number, key: keyof StoryMilestone, v: string) => void;
}> = ({ story, groom, bride, weddingYear, onReplace, onUpdate }) => {
  const [howMet, setHowMet] = useState('');
  const [moments, setMoments] = useState('');
  const [metYear, setMetYear] = useState('');
  const [tone, setTone] = useState('islami & romantis');
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  const run = async () => {
    setBusy(true);
    setInfo(null);
    const res = await generateStory({ groom, bride, howMet, moments, metYear, weddingYear, tone });
    onReplace(res.story);
    setInfo(res.source === 'ai' ? 'Kisah dibuat oleh AI. Silakan sunting sesuai keinginan.' : 'AI sedang tidak tersedia, kami pakai template. Silakan sunting.');
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      <div className="p-5 sm:p-6 rounded-2xl border border-[#F7E6EA] bg-gradient-to-br from-[#FFF5F7] to-white space-y-3">
        <h3 className="font-bold text-sm text-[#29252A] flex items-center gap-1.5">
          <Wand2 className="w-4 h-4 text-[#A95570]" /> Tulis Kisah dengan AI
        </h3>
        <p className="text-xs text-[#777078] -mt-1">Ceritakan singkat, AI merangkainya menjadi kisah yang indah.</p>
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Bagaimana kalian bertemu?" className="sm:col-span-2">
            <input value={howMet} onChange={(e) => setHowMet(e.target.value)} placeholder="Contoh: di kajian kampus, dikenalkan sahabat" className={input} />
          </Field>
          <Field label="Momen penting" className="sm:col-span-2">
            <textarea rows={2} value={moments} onChange={(e) => setMoments(e.target.value)} placeholder="Contoh: taaruf lewat ustadz, lamaran saat Idul Fitri" className={input} />
          </Field>
          <Field label="Tahun bertemu">
            <input value={metYear} onChange={(e) => setMetYear(e.target.value)} placeholder="2024" className={input} />
          </Field>
          <Field label="Nada cerita">
            <select value={tone} onChange={(e) => setTone(e.target.value)} className={input}>
              <option>islami & romantis</option>
              <option>romantis & puitis</option>
              <option>santai & lucu</option>
              <option>singkat & formal</option>
            </select>
          </Field>
        </div>
        <button onClick={run} disabled={busy} className="px-4 py-2.5 rounded-xl bg-[#A95570] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />} {busy ? 'Menulis...' : 'Generate Kisah'}
        </button>
        {info && <p className="text-[11px] text-[#777078]">{info}</p>}
      </div>

      <div className={panel}>
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-sm text-[#29252A]">Babak Kisah</h3>
          <button
            onClick={() => onReplace([...story, { year: '', title: 'Momen Baru', description: '' }])}
            className="px-3 py-1.5 rounded-xl bg-[#FFF5F7] text-[#A95570] text-xs font-semibold flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah
          </button>
        </div>
        {story.length === 0 && <p className="text-xs text-[#777078]">Belum ada kisah. Gunakan AI di atas atau tambah manual.</p>}
        {story.map((s, i) => (
          <div key={i} className="p-4 rounded-xl border border-[#F0E7E9] space-y-2 relative">
            <button onClick={() => onReplace(story.filter((_, idx) => idx !== i))} className="absolute top-3 right-3 text-rose-500" aria-label="Hapus babak">
              <Trash2 className="w-4 h-4" />
            </button>
            <div className="grid grid-cols-4 gap-2 pr-6">
              <input value={s.year} onChange={(e) => onUpdate(i, 'year', e.target.value)} placeholder="Tahun" className={input} />
              <input value={s.title} onChange={(e) => onUpdate(i, 'title', e.target.value)} placeholder="Judul" className={`${input} col-span-3`} />
            </div>
            <textarea rows={2} value={s.description} onChange={(e) => onUpdate(i, 'description', e.target.value)} className={input} />
          </div>
        ))}
      </div>
    </div>
  );
};

// ------------------------------------------------------------------------------
// Gallery add tile
// ------------------------------------------------------------------------------
const GalleryAdd: React.FC<{ userId: string; onAdd: (urls: string[]) => void }> = ({ userId, onAdd }) => {
  const [busy, setBusy] = useState(false);
  return (
    <label className="aspect-square rounded-xl border-2 border-dashed border-[#F0E7E9] flex flex-col items-center justify-center text-[#A95570] cursor-pointer hover:bg-[#FFF5F7]">
      {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
      <span className="text-[10px] font-semibold mt-1">{busy ? 'Mengunggah' : 'Tambah'}</span>
      <input
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        disabled={busy}
        onChange={async (e) => {
          const files = Array.from(e.target.files || []).filter((f) => f.size <= 10 * 1024 * 1024);
          e.target.value = '';
          if (!files.length) return;
          setBusy(true);
          try {
            const urls = userId
              ? await Promise.all(files.map((f) => uploadInvitationMedia(userId, f, 'gallery')))
              : files.map((f) => URL.createObjectURL(f));
            onAdd(urls);
          } finally {
            setBusy(false);
          }
        }}
      />
    </label>
  );
};

// ------------------------------------------------------------------------------
// Publish & share tab
// ------------------------------------------------------------------------------
const PublishTab: React.FC<{
  inv: Invitation;
  publicUrl: string;
  lastOrder?: InvitationOrder;
  settings: PaymentSettings;
  dirty: boolean;
  onSlug: (s: string) => void;
  onOpenPublish: () => void;
  onDelete: () => void;
}> = ({ inv, publicUrl, lastOrder, settings, dirty, onSlug, onOpenPublish, onDelete }) => {
  const [guests, setGuests] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const c = inv.content;
  const published = inv.status === 'published';
  const couple = `${c.groom.nickname} & ${c.bride.nickname}`;

  const copy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const guestLink = (name: string) => `${publicUrl}${publicUrl.includes('?') ? '&' : '?'}to=${encodeURIComponent(name)}`;
  const waText = (name: string) =>
    `Assalamu’alaikum Warahmatullahi Wabarakatuh.\n\nKepada Yth.\n*${name}*\n\nTanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di acara pernikahan kami:\n\n*${couple}*\n\nInfo lengkap acara, lokasi & RSVP:\n${guestLink(name)}\n\nMerupakan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.\n\nWassalamu’alaikum Warahmatullahi Wabarakatuh.`;

  const guestList = useMemo(() => parseGuests(guests), [guests]);

  const shareNative = async () => {
    const data = { title: `Undangan ${couple}`, text: `Undangan pernikahan ${couple}`, url: publicUrl };
    if (navigator.share) {
      try {
        await navigator.share(data);
      } catch {
        /* cancelled */
      }
    } else {
      copy('url', publicUrl);
    }
  };

  const downloadVideo = async () => {
    setVideoBusy(true);
    setVideoProgress(0);
    try {
      const { blob, ext } = await exportInvitationVideo(inv.theme, c, setVideoProgress);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `undangan-${inv.slug}.${ext}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Gagal membuat video.');
    } finally {
      setVideoBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Status */}
      <div className={panel}>
        <h3 className="font-bold text-sm text-[#29252A]">Status Penerbitan</h3>
        {inv.status === 'draft' && (
          <div className="space-y-3">
            <p className="text-xs text-[#777078]">
              Undangan masih <b>draft</b> dan hanya bisa dilihat oleh Anda. Terbitkan agar tamu bisa membuka undangan. Bayar sekali{' '}
              <b>{formatRp(settings.invitation_price)}</b> (link standar gratis, subdomain +{formatRp(settings.subdomain_price)}, domain sendiri +
              {formatRp(settings.custom_domain_price)}). Setelah terbit, undangan tetap bisa diedit dan dipakai ulang untuk acara lain.
            </p>
            <button onClick={onOpenPublish} className="px-4 py-2.5 rounded-xl bg-[#29252A] text-white text-xs font-bold flex items-center gap-1.5">
              <Globe className="w-4 h-4" /> Terbitkan Sekarang
            </button>
          </div>
        )}
        {inv.status === 'pending' && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
            <p className="font-semibold flex items-center gap-1.5">
              <Clock className="w-4 h-4" /> Menunggu persetujuan admin
            </p>
            <p>
              Diajukan {lastOrder ? new Date(lastOrder.created_at).toLocaleString('id-ID') : ''}. Alamat diminta: <b>{lastOrder?.requested_domain}</b>. Hasil dikirim ke{' '}
              <b>{lastOrder?.contact_email}</b> maks. 24 jam.
            </p>
          </div>
        )}
        {inv.status === 'rejected' && (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
              <p className="font-semibold">Pengajuan ditolak</p>
              {lastOrder?.admin_note && <p className="mt-1">Catatan admin: {lastOrder.admin_note}</p>}
            </div>
            <button onClick={onOpenPublish} className="px-4 py-2.5 rounded-xl bg-[#29252A] text-white text-xs font-bold">
              Ajukan Ulang
            </button>
          </div>
        )}
        {published && (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
            <p className="font-semibold flex items-center gap-1.5">
              <Check className="w-4 h-4" /> Undangan sudah terbit
            </p>
            <a href={publicUrl} target="_blank" rel="noreferrer" className="font-mono underline break-all">
              {publicUrl}
            </a>
            {inv.customDomain && <p>Domain: https://{inv.customDomain}</p>}
            {lastOrder?.admin_note && <p>Catatan admin: {lastOrder.admin_note}</p>}
          </div>
        )}
      </div>

      {/* Slug */}
      <div className={panel}>
        <label className={label}>Alamat link (slug)</label>
        <div className="flex items-center">
          <span className="px-3 py-2 bg-neutral-100 border border-r-0 border-[#F0E7E9] rounded-l-xl text-[11px] text-[#777078] whitespace-nowrap">{SITE_HOST}/undangan/</span>
          <input
            value={inv.slug}
            onChange={(e) => onSlug(e.target.value)}
            disabled={published}
            className="flex-1 min-w-0 px-3 py-2 border border-[#F0E7E9] rounded-r-xl text-xs font-medium focus:outline-none focus:border-[#A95570] disabled:bg-neutral-50"
          />
        </div>
        {published && <p className="text-[10px] text-[#777078]">Slug terkunci setelah terbit agar link tamu tidak rusak.</p>}
        {dirty && <p className="text-[10px] text-amber-700">Simpan dulu agar slug baru berlaku.</p>}
      </div>

      {/* Share */}
      <div className={panel}>
        <h3 className="font-bold text-sm text-[#29252A] flex items-center gap-1.5">
          <Share2 className="w-4 h-4 text-[#A95570]" /> Bagikan
        </h3>
        {!published && <p className="text-[11px] text-amber-700">Link bisa dibagikan setelah undangan terbit. Saat ini tamu akan melihat pesan “belum diterbitkan”.</p>}
        <div className="flex flex-wrap gap-2">
          <button onClick={() => copy('url', publicUrl)} className="px-3 py-2 rounded-xl border border-[#F0E7E9] text-xs font-semibold flex items-center gap-1.5">
            {copied === 'url' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />} Salin Link
          </button>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(waText('Bapak/Ibu/Saudara/i'))}`}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <Share2 className="w-4 h-4" /> WhatsApp
          </a>
          <button onClick={shareNative} className="px-3 py-2 rounded-xl border border-[#F0E7E9] text-xs font-semibold flex items-center gap-1.5">
            <Share2 className="w-4 h-4" /> Bagikan Lainnya
          </button>
        </div>

        <div className="pt-3 border-t border-[#F0E7E9] space-y-2">
          <label className={label}>Kirim undangan ke tamu lewat WhatsApp</label>
          <p className="text-[10px] text-[#777078] -mt-1">
            Satu tamu per baris. Tambahkan nomor WA setelah koma agar langsung terbuka di chat tamu, contoh: <i>Ustadz Ahmad, 0812 3456 7890</i>
          </p>
          <textarea
            rows={4}
            value={guests}
            onChange={(e) => setGuests(e.target.value)}
            placeholder={'Ustadz Ahmad, 081234567890\nKeluarga Bpk. Budi, 0857xxxxxxx\nRina & Partner'}
            className={input}
          />
          {guestList.length > 0 && (
            <div className="max-h-72 overflow-y-auto space-y-1.5">
              {guestList.map((g) => (
                <div key={g.key} className="flex items-center gap-2 p-2 rounded-lg bg-neutral-50 text-xs">
                  <span className="flex-1 min-w-0 truncate font-medium">
                    {g.name}
                    {g.phone && <span className="ml-1.5 text-[10px] text-[#777078] font-mono">+{g.phone}</span>}
                  </span>
                  <button onClick={() => copy(`g-${g.key}`, guestLink(g.name))} className="px-2 py-1 rounded-md border border-[#F0E7E9] bg-white text-[10px] font-semibold">
                    {copied === `g-${g.key}` ? 'Tersalin' : 'Link'}
                  </button>
                  <a
                    href={`https://wa.me/${g.phone}?text=${encodeURIComponent(waText(g.name))}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-2 py-1 rounded-md bg-emerald-600 text-white text-[10px] font-semibold"
                  >
                    Kirim WA
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Video */}
      <div className={panel}>
        <h3 className="font-bold text-sm text-[#29252A] flex items-center gap-1.5">
          <Download className="w-4 h-4 text-[#A95570]" /> Download Versi Video
        </h3>
        <p className="text-xs text-[#777078] -mt-2">Video teaser vertikal (9:16, ±15 detik) dari cover, kutipan, galeri, dan tanggal: cocok untuk Story/Status WA.</p>
        {canExportVideo() ? (
          <button onClick={downloadVideo} disabled={videoBusy} className="px-4 py-2.5 rounded-xl bg-[#A95570] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60">
            {videoBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            {videoBusy ? `Merekam ${Math.round(videoProgress * 100)}%` : 'Buat & Unduh Video'}
          </button>
        ) : (
          <p className="text-[11px] text-amber-700">Browser ini belum mendukung perekaman video. Gunakan Chrome/Edge terbaru.</p>
        )}
      </div>

      {!published && (
        <button onClick={onDelete} className="text-xs font-semibold text-rose-600 hover:underline flex items-center gap-1">
          <Trash2 className="w-3.5 h-3.5" /> Hapus undangan ini
        </button>
      )}
    </div>
  );
};
