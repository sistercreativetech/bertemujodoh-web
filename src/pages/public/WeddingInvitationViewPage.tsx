import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Clock, Heart, Lock } from 'lucide-react';
import { InvitationRenderer } from '@/components/invitation/InvitationRenderer';
import { getTheme } from '@/lib/themes';
import {
  invitationService,
  sampleContent,
  type Invitation,
  type RsvpEntry,
} from '@/services/invitationService';

const FullScreenMessage: React.FC<{ icon: React.ReactNode; title: string; text: string }> = ({ icon, title, text }) => (
  <div className="min-h-[100dvh] flex items-center justify-center bg-[#FFF5F7] px-6">
    <div className="max-w-sm text-center space-y-3">
      <div className="w-14 h-14 mx-auto rounded-full bg-white border border-[#F7E6EA] flex items-center justify-center text-[#A95570]">{icon}</div>
      <h1 className="font-serif-editorial text-2xl font-bold text-[#29252A]">{title}</h1>
      <p className="text-sm text-[#5B5560]">{text}</p>
      <Link to="/undangan" className="inline-block text-xs font-semibold text-[#A95570] underline pt-2">
        Buat undangan digitalmu sendiri
      </Link>
    </div>
  </div>
);

function useDocumentMeta(inv: Invitation | null) {
  useEffect(() => {
    if (!inv) return;
    const c = inv.content;
    const prevTitle = document.title;
    document.title = `The Wedding of ${c.groom.nickname || ''} & ${c.bride.nickname || ''}`;
    const meta = document.querySelector('meta[name="theme-color"]');
    const prevColor = meta?.getAttribute('content');
    meta?.setAttribute('content', getTheme(inv.theme).colors.coverFrom);
    return () => {
      document.title = prevTitle;
      if (prevColor) meta?.setAttribute('content', prevColor);
    };
  }, [inv]);
}

/** Shared logic for slug-based and domain-based invitation pages. */
const InvitationLoader: React.FC<{ load: () => Promise<Invitation | null> }> = ({ load }) => {
  const [searchParams] = useSearchParams();
  const guestName = (searchParams.get('to') || '').slice(0, 80);
  const [inv, setInv] = useState<Invitation | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'notfound' | 'error'>('loading');
  const [rsvps, setRsvps] = useState<RsvpEntry[]>([]);

  useEffect(() => {
    let alive = true;
    load()
      .then((data) => {
        if (!alive) return;
        setInv(data);
        setState(data ? 'ready' : 'notfound');
      })
      .catch(() => alive && setState('error'));
    return () => {
      alive = false;
    };
  }, [load]);

  const refreshRsvps = useCallback(async () => {
    if (!inv) return;
    try {
      setRsvps(await invitationService.listRsvps(inv.id));
    } catch {
      /* ignore */
    }
  }, [inv]);

  useEffect(() => {
    refreshRsvps();
  }, [refreshRsvps]);

  useDocumentMeta(inv);

  if (state === 'loading') {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[#FFF5F7]">
        <Heart className="w-10 h-10 text-[#A95570] animate-pulse" />
      </div>
    );
  }
  if (state === 'error') {
    return <FullScreenMessage icon={<Heart className="w-6 h-6" />} title="Gagal memuat" text="Periksa koneksi internet Anda lalu muat ulang halaman." />;
  }
  if (!inv) {
    return (
      <FullScreenMessage
        icon={<Lock className="w-6 h-6" />}
        title="Undangan tidak ditemukan"
        text="Undangan ini belum diterbitkan atau alamatnya salah. Silakan hubungi pengirim undangan."
      />
    );
  }

  const published = inv.status === 'published';

  return (
    <>
      {!published && (
        <div className="fixed top-0 inset-x-0 z-[60] bg-amber-500 text-white text-[11px] font-semibold text-center py-1.5 flex items-center justify-center gap-1.5">
          <Clock className="w-3.5 h-3.5" />
          Pratinjau pemilik — undangan belum terbit {inv.status === 'pending' ? '(menunggu persetujuan admin)' : ''}
        </div>
      )}
      <InvitationRenderer
        invitation={inv}
        guestName={guestName}
        rsvps={rsvps}
        onSubmitRsvp={
          published
            ? async (entry) => {
                await invitationService.addRsvp(inv.id, entry);
                await refreshRsvps();
              }
            : undefined
        }
        rsvpDisabledReason={published ? undefined : 'RSVP aktif setelah undangan terbit.'}
      />
    </>
  );
};

export const WeddingInvitationViewPage: React.FC = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  const load = useCallback(() => invitationService.getBySlug(slug), [slug]);
  return <InvitationLoader key={slug} load={load} />;
};

export const DomainInvitationPage: React.FC<{ host: string }> = ({ host }) => {
  const load = useCallback(() => invitationService.getByDomain(host), [host]);
  return <InvitationLoader load={load} />;
};

/** Public theme sample (catalog "Lihat Contoh"). Not tied to any real invitation. */
export const ThemeSamplePage: React.FC = () => {
  const { themeId = 'estetik' } = useParams<{ themeId: string }>();
  const [searchParams] = useSearchParams();
  const theme = getTheme(themeId);
  const [rsvps, setRsvps] = useState<RsvpEntry[]>([]);
  return (
    <>
      <div className="fixed top-0 inset-x-0 z-[60] bg-[#29252A] text-white text-[11px] text-center py-1.5">
        Contoh tema <b>{theme.name}</b> ·{' '}
        <Link to="/undangan-builder" className="underline font-semibold">
          Pakai tema ini
        </Link>
      </div>
      <InvitationRenderer
        invitation={{ slug: 'contoh', theme: theme.id, content: sampleContent() }}
        guestName={searchParams.get('to') || 'Nama Tamu'}
        rsvps={rsvps}
        onSubmitRsvp={async (entry) =>
          setRsvps((r) => [{ ...entry, id: crypto.randomUUID(), createdAt: new Date().toISOString() }, ...r])
        }
      />
    </>
  );
};
