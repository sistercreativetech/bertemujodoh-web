import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Gift,
  Heart,
  Home,
  AtSign,
  MailOpen,
  MapPin,
  MessageCircle,
  Music,
  Pause,
  Send,
  Users,
  Video,
  X,
} from 'lucide-react';
import { FONT_FAMILIES, getTheme } from '@/lib/themes';
import type { InvitationContent, InvitationEvent, RsvpEntry } from '@/services/invitationService';
import { ThemeOrnament } from './ThemeOrnament';

export interface RenderableInvitation {
  slug: string;
  theme: string;
  content: InvitationContent;
  brand?: { brand_name: string; website: string | null } | null;
}

interface Props {
  invitation: RenderableInvitation;
  guestName?: string;
  /** Inside the builder phone frame / catalog preview */
  embedded?: boolean;
  startOpen?: boolean;
  rsvps?: RsvpEntry[];
  onSubmitRsvp?: (entry: Omit<RsvpEntry, 'id' | 'createdAt'>) => Promise<void>;
  rsvpDisabledReason?: string;
}

const TZ_MAP: Record<string, string> = { WIB: 'Asia/Jakarta', WITA: 'Asia/Makassar', WIT: 'Asia/Jayapura' };

export function formatDateID(date: string, opts: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) {
  if (!date) return 'Tanggal menyusul';
  const d = new Date(`${date}T00:00:00`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString('id-ID', opts);
}

function calendarUrl(ev: InvitationEvent, title: string) {
  if (!ev.date) return null;
  const start = `${ev.date.replace(/-/g, '')}T${(ev.startTime || '08:00').replace(':', '')}00`;
  const endMatch = /^(\d{1,2}):(\d{2})/.exec(ev.endTime || '');
  const end = endMatch
    ? `${ev.date.replace(/-/g, '')}T${endMatch[1].padStart(2, '0')}${endMatch[2]}00`
    : `${ev.date.replace(/-/g, '')}T${String(Math.min(23, parseInt((ev.startTime || '08').slice(0, 2), 10) + 3)).padStart(2, '0')}${(ev.startTime || '08:00').slice(3, 5)}00`;
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${ev.title} — ${title}`,
    dates: `${start}/${end}`,
    location: [ev.venue, ev.address].filter(Boolean).join(', '),
    ctz: TZ_MAP[ev.timezone] || 'Asia/Jakarta',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function useCountdown(target: Date | null) {
  const [left, setLeft] = useState({ d: 0, h: 0, m: 0, s: 0 });
  useEffect(() => {
    if (!target) return;
    const tick = () => {
      const diff = Math.max(0, target.getTime() - Date.now());
      setLeft({
        d: Math.floor(diff / 86400000),
        h: Math.floor((diff % 86400000) / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);
  return left;
}

// ------------------------------------------------------------------------------
// Presentational helpers (module-level so inputs inside keep focus across renders)
// ------------------------------------------------------------------------------
const SectionTitle: React.FC<{ kicker?: string; title: string; accent: string; headingFont: string }> = ({ kicker, title, headingFont }) => (
  <div className="text-center space-y-1 mb-6">
    {kicker && <p className="text-[11px] uppercase tracking-[0.3em] text-[var(--inv-muted)]">{kicker}</p>}
    <h2 className="text-3xl leading-tight text-[var(--inv-accent)]" style={{ fontFamily: headingFont }}>
      {title}
    </h2>
  </div>
);

const Card: React.FC<{ children: React.ReactNode; className?: string; accent: string }> = ({ children, className = '', accent }) => (
  <div className={`rounded-3xl p-5 border shadow-sm ${className}`} style={{ background: 'var(--inv-surface)', borderColor: `${accent}33` }}>
    {children}
  </div>
);

const PersonBlock: React.FC<{ p: InvitationContent['groom']; fallback: string; accent: string; headingFont: string }> = ({
  p,
  fallback,
  accent,
  headingFont,
}) => (
  <div className="text-center space-y-3 inv-reveal">
    <div className="mx-auto w-36 h-36 rounded-full p-1.5" style={{ background: `linear-gradient(135deg, ${accent}, ${accent}55)` }}>
      {p.photoUrl ? (
        <img src={p.photoUrl} alt={p.fullName || fallback} className="w-full h-full rounded-full object-cover" />
      ) : (
        <div className="w-full h-full rounded-full flex items-center justify-center text-5xl" style={{ background: 'var(--inv-surface)', color: accent, fontFamily: headingFont }}>
          {(p.nickname || fallback).charAt(0)}
        </div>
      )}
    </div>
    <h3 className="text-2xl text-[var(--inv-text)]" style={{ fontFamily: headingFont }}>
      {p.fullName || fallback}
    </h3>
    {(p.fatherName || p.motherName) && (
      <p className="text-xs leading-relaxed text-[var(--inv-muted)]">
        {p.childOrder || 'Putra/Putri dari'}
        <br />
        <span className="font-semibold text-[var(--inv-text)]">
          {p.fatherName}
          {p.fatherName && p.motherName ? ' & ' : ''}
          {p.motherName}
        </span>
      </p>
    )}
    {p.instagram && (
      <a
        href={`https://instagram.com/${p.instagram.replace(/^@/, '')}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold"
        style={{ background: accent, color: 'var(--inv-accent-text)' }}
      >
        <AtSign className="w-3.5 h-3.5" /> {p.instagram.startsWith('@') ? p.instagram : `@${p.instagram}`}
      </a>
    )}
  </div>
);

export const InvitationRenderer: React.FC<Props> = ({
  invitation,
  guestName,
  embedded = false,
  startOpen = false,
  rsvps = [],
  onSubmitRsvp,
  rsvpDisabledReason,
}) => {
  const { content: c } = invitation;
  const theme = getTheme(invitation.theme);
  const accent = c.style.accentColor || theme.colors.accent;
  const headingFont = FONT_FAMILIES[c.style.headingFont || theme.font];
  const f = c.features;

  const [isOpen, setIsOpen] = useState(startOpen);
  const [playing, setPlaying] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // RSVP form
  const [rName, setRName] = useState(guestName || '');
  const [rStatus, setRStatus] = useState<RsvpEntry['attendance']>('hadir');
  const [rCount, setRCount] = useState(1);
  const [rMsg, setRMsg] = useState('');
  const [rBusy, setRBusy] = useState(false);
  const [rDone, setRDone] = useState(false);
  const [rErr, setRErr] = useState<string | null>(null);

  useEffect(() => setIsOpen(startOpen), [startOpen]);

  const groomNick = c.groom.nickname || 'Mempelai Pria';
  const brideNick = c.bride.nickname || 'Mempelai Wanita';
  const coupleTitle = `${groomNick} & ${brideNick}`;
  const firstEvent = c.events.find((e) => e.date) || c.events[0];
  const target = useMemo(
    () => (firstEvent?.date ? new Date(`${firstEvent.date}T${firstEvent.startTime || '08:00'}:00`) : null),
    [firstEvent?.date, firstEvent?.startTime]
  );
  const left = useCountdown(target);

  // Reveal-on-scroll
  useEffect(() => {
    const root = scrollRef.current;
    if (!root || !isOpen) return;
    const els = root.querySelectorAll('.inv-reveal');
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add('is-visible')),
      { root, threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [isOpen, invitation]);

  const openInvitation = () => {
    setIsOpen(true);
    if (f.music && c.musicUrl && audioRef.current && !embedded) {
      audioRef.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };

  const toggleMusic = () => {
    const a = audioRef.current;
    if (!a) return;
    if (playing) {
      a.pause();
      setPlaying(false);
    } else {
      a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
    }
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const scrollTo = (id: string) => {
    const root = scrollRef.current;
    const el = root?.querySelector(`#inv-${id}`) as HTMLElement | null;
    if (root && el) root.scrollTo({ top: el.offsetTop - 8, behavior: 'smooth' });
  };

  const submitRsvp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSubmitRsvp || !rName.trim()) return;
    setRBusy(true);
    setRErr(null);
    try {
      await onSubmitRsvp({ name: rName.trim(), attendance: rStatus, guestCount: rCount, message: rMsg.trim() });
      setRDone(true);
      setRMsg('');
    } catch (err) {
      setRErr(err instanceof Error ? err.message : 'Gagal mengirim.');
    } finally {
      setRBusy(false);
    }
  };

  const cssVars = {
    '--inv-bg': theme.colors.bg,
    '--inv-surface': theme.colors.surface,
    '--inv-text': theme.colors.text,
    '--inv-muted': theme.colors.muted,
    '--inv-accent': accent,
    '--inv-accent-text': theme.colors.accentText,
  } as React.CSSProperties;

  const coverBg = c.coverImageUrl
    ? `url("${c.coverImageUrl}")`
    : `linear-gradient(160deg, ${theme.colors.coverFrom}, ${theme.colors.coverTo})`;
  const heroImg = c.heroImageUrl || c.coverImageUrl;
  const fx = theme.effect;
  /** Tema dengan efek video & tanpa foto sampul: sampul terang ala mockup. */
  const lightCover = !!fx && !c.coverImageUrl;
  const coverText = lightCover ? theme.colors.text : '#ffffff';
  const overlay = Math.min(90, Math.max(0, c.style.coverOverlay ?? 45)) / 100;
  const heading = () => ({ fontFamily: headingFont });
  const ui = { accent, headingFont };

  const navItems = [
    { id: 'home', icon: Home, show: true },
    { id: 'couple', icon: Heart, show: f.couple },
    { id: 'event', icon: Calendar, show: f.events },
    { id: 'gallery', icon: Camera, show: f.gallery && c.gallery.length > 0 },
    { id: 'rsvp', icon: MessageCircle, show: f.rsvp || f.wishes },
    { id: 'gift', icon: Gift, show: f.gift && (c.giftAccounts.length > 0 || !!c.giftAddress) },
  ].filter((n) => n.show);

  return (
    <div
      className={`relative overflow-hidden ${embedded ? 'h-full w-full' : 'h-[100dvh] w-full'} flex`}
      style={{ ...cssVars, background: theme.colors.coverFrom, color: theme.colors.text }}
    >
      {c.musicUrl && f.music && <audio ref={audioRef} src={c.musicUrl} loop preload="none" />}

      {/* ---------------- COVER ---------------- */}
      <div className={`inv-cover absolute inset-0 z-40 flex ${isOpen ? 'is-open' : ''}`}>
        {lightCover ? (
          <div className="absolute inset-0" style={{ background: theme.colors.bg }} />
        ) : (
          <>
            <div className="absolute inset-0 bg-cover bg-center inv-zoom" style={{ backgroundImage: coverBg }} />
            <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, rgba(0,0,0,${overlay * 0.6}) 0%, rgba(0,0,0,${overlay}) 100%)` }} />
          </>
        )}
        {fx ? <EffectVideo src={fx.video} poster={fx.poster} play={!isOpen} /> : <ThemeOrnament theme={theme} accent="#ffffff" variant="cover" />}
        {fx?.illustration && (
          <img src={fx.illustration} alt="" aria-hidden className="absolute z-[5] bottom-1 left-1 w-[30%] max-w-[150px] pointer-events-none select-none" />
        )}
        <div className={`relative z-10 m-auto w-full max-w-md px-8 py-10 ${fx?.illustration ? 'pb-32' : ''} text-center flex flex-col items-center gap-5`} style={{ color: coverText }}>
          <p className="text-[11px] uppercase tracking-[0.35em] opacity-90">{c.title || 'The Wedding of'}</p>
          <h1
            className={`${embedded ? 'text-4xl' : 'text-5xl sm:text-6xl'} leading-tight ${lightCover ? '' : 'drop-shadow'}`}
            style={{ ...heading(), color: lightCover ? accent : undefined }}
          >
            {groomNick}
            <span className="block text-3xl my-1 opacity-90">&</span>
            {brideNick}
          </h1>
          {firstEvent?.date && <p className="text-sm tracking-widest opacity-90">{formatDateID(firstEvent.date, { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, ' . ')}</p>}
          <div className="mt-4 space-y-1">
            <p className="text-xs opacity-80">Kepada Yth. Bapak/Ibu/Saudara/i</p>
            <div
              className={`px-6 py-2.5 rounded-2xl backdrop-blur border min-w-[200px] ${lightCover ? 'bg-white/70 shadow-sm' : 'bg-white/15 border-white/25'}`}
              style={lightCover ? { borderColor: `${accent}33` } : undefined}
            >
              <p className="text-base font-semibold">{guestName || 'Tamu Undangan'}</p>
            </div>
            <p className="text-[10px] opacity-70 pt-1">Mohon maaf apabila ada kesalahan penulisan nama/gelar</p>
          </div>
          <button
            onClick={openInvitation}
            className="mt-3 inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold shadow-lg inv-float"
            style={{ background: accent, color: theme.colors.accentText }}
          >
            <MailOpen className="w-4 h-4" /> Buka Undangan
          </button>
        </div>
      </div>

      {/* ---------------- DESKTOP SIDE PANEL ---------------- */}
      {!embedded && (
        <div className="hidden lg:flex relative flex-1 items-end overflow-hidden">
          {lightCover ? (
            <div className="absolute inset-0" style={{ background: theme.colors.bg }} />
          ) : (
            <>
              <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: coverBg }} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
            </>
          )}
          {fx && <EffectVideo src={fx.video} poster={fx.poster} play={isOpen} />}
          <div className="relative p-14 space-y-3" style={{ color: coverText }}>
            <p className="text-xs uppercase tracking-[0.4em] opacity-80">{c.title || 'The Wedding of'}</p>
            <h2 className="text-7xl leading-none" style={heading()}>
              {coupleTitle}
            </h2>
            {firstEvent?.date && <p className="text-sm opacity-90">{formatDateID(firstEvent.date)}</p>}
            {f.quote && c.quoteTranslation && (
              <p className="max-w-xl text-sm italic opacity-80 pt-4">
                “{c.quoteTranslation}” — {c.quoteSource}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ---------------- MAIN COLUMN ---------------- */}
      <div className={`relative ${embedded ? 'w-full' : 'w-full lg:w-[440px] lg:shrink-0'} h-full`} style={{ background: 'var(--inv-bg)' }}>
        {fx && <EffectVideo src={fx.video} poster={fx.poster} play={isOpen} className="opacity-70" />}
        <div ref={scrollRef} className="inv-scroll relative z-[1] h-full overflow-y-auto overflow-x-hidden">
          {/* HERO */}
          <section id="inv-home" className="relative min-h-[100%] flex flex-col items-center justify-end text-center overflow-hidden">
            {!(fx && !heroImg) && (
              <>
                <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: heroImg ? `url("${heroImg}")` : coverBg }} />
                <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, rgba(0,0,0,0.05) 30%, ${theme.colors.bg} 96%)` }} />
              </>
            )}
            <div className={`relative z-10 px-6 pb-12 ${fx && !heroImg ? 'pt-16' : 'pt-40'} space-y-4 w-full`}>
              {fx?.illustration && !heroImg && (
                <img src={fx.illustration} alt="" aria-hidden className="mx-auto w-48 inv-reveal pointer-events-none select-none" />
              )}
              <p className="text-[11px] uppercase tracking-[0.35em] text-[var(--inv-muted)]">{c.title || 'The Wedding of'}</p>
              <h1 className="text-5xl text-[var(--inv-accent)]" style={heading()}>
                {coupleTitle}
              </h1>
              {firstEvent?.date && <p className="text-sm text-[var(--inv-text)]">{formatDateID(firstEvent.date)}</p>}
              {f.countdown && target && (
                <div className="flex justify-center gap-2 pt-2">
                  {[
                    [left.d, 'Hari'],
                    [left.h, 'Jam'],
                    [left.m, 'Menit'],
                    [left.s, 'Detik'],
                  ].map(([v, l]) => (
                    <div key={l as string} className="w-16 py-2 rounded-2xl shadow-sm" style={{ background: accent, color: theme.colors.accentText }}>
                      <div className="text-xl font-bold leading-none">{String(v).padStart(2, '0')}</div>
                      <div className="text-[10px] mt-1 opacity-90">{l}</div>
                    </div>
                  ))}
                </div>
              )}
              {firstEvent && calendarUrl(firstEvent, coupleTitle) && (
                <a
                  href={calendarUrl(firstEvent, coupleTitle)!}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border"
                  style={{ borderColor: accent, color: accent }}
                >
                  <Calendar className="w-3.5 h-3.5" /> Simpan ke Kalender
                </a>
              )}
            </div>
          </section>

          <div className="relative">
            {!fx && <ThemeOrnament theme={theme} accent={accent} />}

            {/* OPENING + QUOTE */}
            <section className="relative px-6 py-14 text-center space-y-5">
              {c.openingGreeting && (
                <p className="text-lg text-[var(--inv-accent)] inv-reveal" style={heading()}>
                  {c.openingGreeting}
                </p>
              )}
              {c.openingText && <p className="text-sm leading-relaxed text-[var(--inv-muted)] inv-reveal">{c.openingText}</p>}
              {f.quote && (c.quoteArabic || c.quoteTranslation) && (
                <Card accent={accent} className="inv-reveal space-y-3 mt-6">
                  {c.quoteArabic && (
                    <p dir="rtl" className="font-arabic text-2xl leading-loose text-[var(--inv-text)]">
                      {c.quoteArabic}
                    </p>
                  )}
                  {c.quoteTranslation && <p className="text-xs italic leading-relaxed text-[var(--inv-muted)]">“{c.quoteTranslation}”</p>}
                  {c.quoteSource && <p className="text-xs font-semibold text-[var(--inv-accent)]">{c.quoteSource}</p>}
                </Card>
              )}
            </section>

            {/* COUPLE */}
            {f.couple && (
              <section id="inv-couple" className="relative px-6 py-14 space-y-10">
                <SectionTitle {...ui} kicker="Mempelai" title="Bride & Groom" />
                <PersonBlock {...ui} p={c.groom} fallback="Mempelai Pria" />
                <p className="text-center text-5xl text-[var(--inv-accent)] inv-reveal" style={heading()}>
                  &
                </p>
                <PersonBlock {...ui} p={c.bride} fallback="Mempelai Wanita" />
              </section>
            )}

            {/* EVENTS */}
            {f.events && c.events.length > 0 && (
              <section id="inv-event" className="relative px-6 py-14 space-y-5">
                <SectionTitle {...ui} kicker="Save the Date" title="Rangkaian Acara" />
                {c.events.map((ev) => (
                  <Card accent={accent} key={ev.id} className="inv-reveal text-center space-y-3">
                    <h3 className="text-2xl text-[var(--inv-accent)]" style={heading()}>
                      {ev.title}
                    </h3>
                    <div className="space-y-1.5 text-sm text-[var(--inv-text)]">
                      <p className="flex items-center justify-center gap-2">
                        <Calendar className="w-4 h-4 text-[var(--inv-accent)]" /> {formatDateID(ev.date)}
                      </p>
                      <p className="flex items-center justify-center gap-2">
                        <Clock className="w-4 h-4 text-[var(--inv-accent)]" /> {ev.startTime} – {ev.endTime} {ev.timezone}
                      </p>
                    </div>
                    {(ev.venue || ev.address) && (
                      <div className="pt-2 border-t" style={{ borderColor: `${accent}22` }}>
                        <p className="font-semibold text-sm pt-2 text-[var(--inv-text)]">{ev.venue}</p>
                        <p className="text-xs text-[var(--inv-muted)] leading-relaxed">{ev.address}</p>
                      </div>
                    )}
                    <div className="flex flex-wrap justify-center gap-2 pt-1">
                      {ev.mapsUrl && (
                        <a
                          href={ev.mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold"
                          style={{ background: accent, color: theme.colors.accentText }}
                        >
                          <MapPin className="w-3.5 h-3.5" /> Lihat Lokasi
                        </a>
                      )}
                      {calendarUrl(ev, coupleTitle) && (
                        <a
                          href={calendarUrl(ev, coupleTitle)!}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border"
                          style={{ borderColor: accent, color: accent }}
                        >
                          <Calendar className="w-3.5 h-3.5" /> Kalender
                        </a>
                      )}
                    </div>
                  </Card>
                ))}
              </section>
            )}

            {/* LIVE STREAM */}
            {f.livestream && c.liveStreamUrl && (
              <section className="relative px-6 py-8">
                <Card accent={accent} className="inv-reveal text-center space-y-3">
                  <Video className="w-8 h-8 mx-auto text-[var(--inv-accent)]" />
                  <h3 className="text-xl text-[var(--inv-text)]" style={heading()}>
                    Live Streaming
                  </h3>
                  <p className="text-xs text-[var(--inv-muted)]">Saksikan momen bahagia kami secara virtual.</p>
                  <a
                    href={c.liveStreamUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex px-4 py-2 rounded-full text-xs font-semibold"
                    style={{ background: accent, color: theme.colors.accentText }}
                  >
                    Tonton Siaran
                  </a>
                </Card>
              </section>
            )}

            {/* STORY */}
            {f.story && c.story.length > 0 && (
              <section className="relative px-6 py-14">
                <SectionTitle {...ui} kicker="Our Journey" title="Kisah Kami" />
                <div className="relative pl-6 space-y-6">
                  <div className="absolute left-2 top-1 bottom-1 w-px" style={{ background: `${accent}55` }} />
                  {c.story.map((s, i) => (
                    <div key={i} className="relative inv-reveal">
                      <div className="absolute -left-[22px] top-1.5 w-3.5 h-3.5 rounded-full border-2" style={{ background: 'var(--inv-bg)', borderColor: accent }} />
                      <Card accent={accent} className="space-y-1">
                        <p className="text-[11px] font-bold tracking-wider text-[var(--inv-accent)]">{s.year}</p>
                        <h4 className="text-lg text-[var(--inv-text)]" style={heading()}>
                          {s.title}
                        </h4>
                        <p className="text-xs leading-relaxed text-[var(--inv-muted)]">{s.description}</p>
                      </Card>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* GALLERY */}
            {f.gallery && c.gallery.length > 0 && (
              <section id="inv-gallery" className="relative px-6 py-14">
                <SectionTitle {...ui} kicker="Moments" title="Galeri" />
                <div className="grid grid-cols-2 gap-2">
                  {c.gallery.map((src, i) => (
                    <button
                      key={src + i}
                      onClick={() => setLightbox(i)}
                      className={`inv-reveal overflow-hidden rounded-2xl ${i % 3 === 0 ? 'col-span-2 aspect-[4/3]' : 'aspect-square'}`}
                    >
                      <img src={src} alt={`Galeri ${i + 1}`} loading="lazy" className="w-full h-full object-cover hover:scale-105 transition duration-500" />
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* RSVP + WISHES */}
            {(f.rsvp || f.wishes) && (
              <section id="inv-rsvp" className="relative px-6 py-14 space-y-6">
                <SectionTitle {...ui} kicker="RSVP" title="Konfirmasi & Doa" />
                {f.rsvp && (
                  <Card accent={accent} className="inv-reveal">
                    {rDone ? (
                      <div className="text-center py-6 space-y-2">
                        <Check className="w-10 h-10 mx-auto text-[var(--inv-accent)]" />
                        <p className="text-sm font-semibold text-[var(--inv-text)]">Terima kasih atas konfirmasi & doanya!</p>
                      </div>
                    ) : (
                      <form onSubmit={submitRsvp} className="space-y-3 text-left">
                        <input
                          value={rName}
                          onChange={(e) => setRName(e.target.value)}
                          placeholder="Nama Anda"
                          maxLength={80}
                          required
                          className="w-full px-4 py-2.5 rounded-xl border text-sm bg-transparent text-[var(--inv-text)] placeholder:text-[var(--inv-muted)] focus:outline-none"
                          style={{ borderColor: `${accent}44` }}
                        />
                        <div className="grid grid-cols-3 gap-2">
                          {(
                            [
                              ['hadir', 'Hadir'],
                              ['ragu', 'Ragu'],
                              ['tidak', 'Tidak Hadir'],
                            ] as const
                          ).map(([v, l]) => (
                            <button
                              type="button"
                              key={v}
                              onClick={() => setRStatus(v)}
                              className="py-2 rounded-xl text-xs font-semibold border transition"
                              style={
                                rStatus === v
                                  ? { background: accent, color: theme.colors.accentText, borderColor: accent }
                                  : { borderColor: `${accent}44`, color: 'var(--inv-text)' }
                              }
                            >
                              {l}
                            </button>
                          ))}
                        </div>
                        {rStatus !== 'tidak' && (
                          <label className="flex items-center justify-between text-xs text-[var(--inv-muted)]">
                            <span className="flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5" /> Jumlah tamu
                            </span>
                            <select
                              value={rCount}
                              onChange={(e) => setRCount(Number(e.target.value))}
                              className="px-3 py-1.5 rounded-lg border bg-transparent text-[var(--inv-text)]"
                              style={{ borderColor: `${accent}44` }}
                            >
                              {[1, 2, 3, 4, 5].map((n) => (
                                <option key={n} value={n} className="text-black">
                                  {n} orang
                                </option>
                              ))}
                            </select>
                          </label>
                        )}
                        {f.wishes && (
                          <textarea
                            value={rMsg}
                            onChange={(e) => setRMsg(e.target.value)}
                            placeholder="Tulis ucapan & doa untuk kedua mempelai"
                            rows={3}
                            maxLength={500}
                            className="w-full px-4 py-2.5 rounded-xl border text-sm bg-transparent text-[var(--inv-text)] placeholder:text-[var(--inv-muted)] focus:outline-none"
                            style={{ borderColor: `${accent}44` }}
                          />
                        )}
                        {rErr && <p className="text-xs text-red-500">{rErr}</p>}
                        {rsvpDisabledReason && <p className="text-[11px] text-[var(--inv-muted)] italic">{rsvpDisabledReason}</p>}
                        <button
                          type="submit"
                          disabled={rBusy || !onSubmitRsvp}
                          className="w-full py-3 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60"
                          style={{ background: accent, color: theme.colors.accentText }}
                        >
                          <Send className="w-4 h-4" /> {rBusy ? 'Mengirim...' : 'Kirim'}
                        </button>
                      </form>
                    )}
                  </Card>
                )}
                {f.wishes && rsvps.length > 0 && (
                  <div className="space-y-2 max-h-96 overflow-y-auto inv-scroll pr-1">
                    <p className="text-xs font-semibold text-[var(--inv-muted)]">{rsvps.length} ucapan</p>
                    {rsvps
                      .filter((r) => r.message)
                      .map((r) => (
                        <div key={r.id} className="rounded-2xl p-3.5 border text-left" style={{ background: 'var(--inv-surface)', borderColor: `${accent}22` }}>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-semibold text-[var(--inv-text)]">{r.name}</p>
                            <span className="text-[10px] px-2 py-0.5 rounded-full" style={{ background: `${accent}22`, color: accent }}>
                              {r.attendance === 'hadir' ? 'Hadir' : r.attendance === 'ragu' ? 'Ragu' : 'Tidak hadir'}
                            </span>
                          </div>
                          <p className="text-xs text-[var(--inv-muted)] mt-1 leading-relaxed">{r.message}</p>
                        </div>
                      ))}
                  </div>
                )}
              </section>
            )}

            {/* GIFT */}
            {f.gift && (c.giftAccounts.length > 0 || c.giftAddress) && (
              <section id="inv-gift" className="relative px-6 py-14 space-y-4">
                <SectionTitle {...ui} kicker="Wedding Gift" title="Amplop Digital" />
                <p className="text-xs text-center text-[var(--inv-muted)] leading-relaxed">
                  Doa restu Anda adalah karunia terindah bagi kami. Namun jika ingin memberikan tanda kasih, dapat melalui:
                </p>
                {c.giftAccounts.map((acc) => (
                  <Card accent={accent} key={acc.id} className="inv-reveal space-y-2 relative overflow-hidden">
                    <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full" style={{ background: `${accent}18` }} />
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--inv-accent)]">{acc.bankName}</p>
                    <p className="text-xl font-mono tracking-widest text-[var(--inv-text)]">{acc.accountNumber}</p>
                    <p className="text-xs text-[var(--inv-muted)]">a.n. {acc.accountHolder}</p>
                    <button
                      onClick={() => copyText(acc.id, acc.accountNumber)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold"
                      style={{ background: accent, color: theme.colors.accentText }}
                    >
                      {copied === acc.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied === acc.id ? 'Tersalin' : 'Salin Nomor'}
                    </button>
                  </Card>
                ))}
                {c.giftAddress && (
                  <Card accent={accent} className="inv-reveal space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--inv-accent)]">Kirim Kado</p>
                    <p className="text-xs text-[var(--inv-text)] leading-relaxed whitespace-pre-line">{c.giftAddress}</p>
                    <button
                      onClick={() => copyText('addr', c.giftAddress)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border"
                      style={{ borderColor: accent, color: accent }}
                    >
                      {copied === 'addr' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} Salin Alamat
                    </button>
                  </Card>
                )}
              </section>
            )}

            {/* CLOSING */}
            {f.closing && (
              <section className="relative px-6 pt-14 pb-28 text-center space-y-5">
                {heroImg && (
                  <div className="mx-auto w-44 h-56 rounded-t-full overflow-hidden border-4 inv-reveal" style={{ borderColor: accent }}>
                    <img src={heroImg} alt="" className="w-full h-full object-cover" />
                  </div>
                )}
                <p className="text-sm leading-relaxed text-[var(--inv-muted)] inv-reveal">{c.closingText}</p>
                <p className="text-xs text-[var(--inv-muted)]">Kami yang berbahagia,</p>
                <h2 className="text-4xl text-[var(--inv-accent)]" style={heading()}>
                  {coupleTitle}
                </h2>
              </section>
            )}

            <footer className="relative pb-24 pt-4 text-center text-[10px] text-[var(--inv-muted)]">
              {invitation.brand?.brand_name ? (
                <span>
                  Undangan digital oleh{' '}
                  {invitation.brand.website ? (
                    <a href={invitation.brand.website} target="_blank" rel="noreferrer" className="font-semibold underline">
                      {invitation.brand.brand_name}
                    </a>
                  ) : (
                    <span className="font-semibold">{invitation.brand.brand_name}</span>
                  )}
                </span>
              ) : (
                <span>
                  Dibuat dengan <Heart className="inline w-3 h-3" fill="currentColor" /> di <span className="font-semibold">BertemuJodoh.my.id</span>
                </span>
              )}
            </footer>
          </div>
        </div>

        {/* FLOATING NAV */}
        {isOpen && navItems.length > 1 && (
          <nav
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 px-2 py-1.5 rounded-full shadow-lg backdrop-blur border"
            style={{ background: `${theme.colors.surface}E6`, borderColor: `${accent}33` }}
          >
            {navItems.map(({ id, icon: Icon }) => (
              <button key={id} onClick={() => scrollTo(id)} className="p-2 rounded-full transition hover:opacity-80" style={{ color: accent }} aria-label={id}>
                <Icon className="w-4 h-4" />
              </button>
            ))}
          </nav>
        )}

        {/* MUSIC BUTTON */}
        {isOpen && f.music && c.musicUrl && (
          <button
            onClick={toggleMusic}
            className="absolute bottom-20 right-4 z-30 w-10 h-10 rounded-full shadow-lg flex items-center justify-center"
            style={{ background: accent, color: theme.colors.accentText }}
            aria-label={playing ? 'Jeda musik' : 'Putar musik'}
          >
            {playing ? <Music className="w-4 h-4 inv-spin" /> : <Pause className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* LIGHTBOX */}
      {lightbox !== null && (
        <div className="absolute inset-0 z-50 bg-black/90 flex items-center justify-center" onClick={() => setLightbox(null)}>
          <button className="absolute top-4 right-4 text-white p-2" aria-label="Tutup">
            <X className="w-6 h-6" />
          </button>
          <button
            className="absolute left-2 text-white p-2"
            onClick={(e) => {
              e.stopPropagation();
              setLightbox((lightbox - 1 + c.gallery.length) % c.gallery.length);
            }}
            aria-label="Sebelumnya"
          >
            <ChevronLeft className="w-7 h-7" />
          </button>
          <img src={c.gallery[lightbox]} alt="" className="max-h-[85%] max-w-[90%] object-contain rounded-xl" onClick={(e) => e.stopPropagation()} />
          <button
            className="absolute right-2 text-white p-2"
            onClick={(e) => {
              e.stopPropagation();
              setLightbox((lightbox + 1) % c.gallery.length);
            }}
            aria-label="Berikutnya"
          >
            <ChevronRight className="w-7 h-7" />
          </button>
        </div>
      )}
    </div>
  );
};

/** Video efek berlatar putih; mix-blend-multiply membuat putihnya menyatu dengan latar apa pun. */
const EffectVideo: React.FC<{ src: string; poster?: string; play: boolean; className?: string }> = ({ src, poster, play, className = '' }) => {
  const ref = React.useRef<HTMLVideoElement>(null);
  React.useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (play) v.play().catch(() => undefined);
    else v.pause();
  }, [play]);
  return (
    <video
      ref={ref}
      className={`absolute inset-0 w-full h-full object-cover mix-blend-multiply pointer-events-none ${className}`}
      src={src}
      poster={poster}
      muted
      loop
      playsInline
      autoPlay={play}
      preload="auto"
      aria-hidden="true"
    />
  );
};
