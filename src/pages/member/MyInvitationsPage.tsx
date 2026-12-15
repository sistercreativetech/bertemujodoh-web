import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Edit3,
  ExternalLink,
  Heart,
  Loader2,
  MessageCircle,
  Plus,
  Send,
  Store,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { THEMES } from '@/lib/themes';
import { invitationService, type Invitation, type RsvpEntry } from '@/services/invitationService';
import {
  DEFAULT_PAYMENT_SETTINGS,
  formatRupiah,
  getMyBrand,
  getPaymentSettings,
  isResellerActive,
  listMyOrders,
  resellerFreeUsed,
  SITE_URL,
  type InvitationOrder,
  type PaymentSettings,
  type ResellerBrand,
} from '@/services/orderService';

const STATUS: Record<Invitation['status'], { text: string; cls: string }> = {
  draft: { text: 'Draft', cls: 'bg-neutral-100 text-neutral-700' },
  pending: { text: 'Menunggu admin', cls: 'bg-amber-100 text-amber-800' },
  published: { text: 'Terbit', cls: 'bg-emerald-100 text-emerald-800' },
  rejected: { text: 'Ditolak', cls: 'bg-rose-100 text-rose-700' },
};

const ORDER_STATUS: Record<InvitationOrder['status'], string> = {
  pending: 'Menunggu',
  approved: 'Disetujui',
  rejected: 'Ditolak',
};

const RsvpPanel: React.FC<{ invitationId: string }> = ({ invitationId }) => {
  const [rows, setRows] = useState<RsvpEntry[] | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    invitationService
      .listRsvps(invitationId)
      .then(setRows)
      .catch((e) => setErr(e instanceof Error ? e.message : 'Gagal memuat RSVP.'));
  }, [invitationId]);

  if (err) return <p className="text-xs text-rose-600">{err}</p>;
  if (!rows) return <Loader2 className="w-4 h-4 animate-spin text-[#A95570]" />;
  if (rows.length === 0) return <p className="text-xs text-[#777078]">Belum ada tamu yang mengisi RSVP atau ucapan.</p>;

  const count = (a: RsvpEntry['attendance']) => rows.filter((r) => r.attendance === a).length;
  const guests = rows.filter((r) => r.attendance === 'hadir').reduce((n, r) => n + r.guestCount, 0);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
        {(
          [
            ['Hadir', count('hadir'), 'text-emerald-700'],
            ['Tidak hadir', count('tidak'), 'text-rose-600'],
            ['Ragu', count('ragu'), 'text-amber-700'],
            ['Perkiraan tamu', guests, 'text-[#A95570]'],
          ] as const
        ).map(([l, n, cls]) => (
          <div key={l} className="p-2.5 rounded-xl bg-neutral-50">
            <p className={`text-lg font-bold ${cls}`}>{n}</p>
            <p className="text-[10px] text-[#777078]">{l}</p>
          </div>
        ))}
      </div>
      <div className="max-h-64 overflow-y-auto divide-y divide-[#F0E7E9] border border-[#F0E7E9] rounded-xl">
        {rows.map((r) => (
          <div key={r.id} className="p-2.5 text-xs">
            <div className="flex justify-between gap-2">
              <span className="font-semibold text-[#29252A]">{r.name}</span>
              <span className="text-[10px] text-[#777078] shrink-0">
                {r.attendance === 'hadir' ? `Hadir (${r.guestCount})` : r.attendance === 'tidak' ? 'Tidak hadir' : 'Ragu'} ·{' '}
                {new Date(r.createdAt).toLocaleDateString('id-ID')}
              </span>
            </div>
            {r.message && <p className="text-[#777078] mt-0.5">{r.message}</p>}
          </div>
        ))}
      </div>
    </div>
  );
};

export const MyInvitationsPage: React.FC = () => {
  const { user } = useAuth();
  const userId = user?.id || '';
  const [items, setItems] = useState<Invitation[]>([]);
  const [orders, setOrders] = useState<InvitationOrder[]>([]);
  const [brand, setBrand] = useState<ResellerBrand | null>(null);
  const [settings, setSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [openRsvp, setOpenRsvp] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    Promise.all([invitationService.listMine(userId), listMyOrders(userId), getMyBrand(userId), getPaymentSettings()])
      .then(([inv, ord, b, s]) => {
        setItems(inv);
        setOrders(ord);
        setBrand(b);
        setSettings(s);
      })
      .catch((e) => setErr(e instanceof Error ? e.message : 'Gagal memuat data.'))
      .finally(() => setLoading(false));
  }, [userId]);

  const reseller = isResellerActive(brand);
  const freeLeft = Math.max(0, settings.reseller_free_quota - resellerFreeUsed(orders));

  if (loading) {
    return (
      <div className="py-24 text-center">
        <Heart className="w-10 h-10 text-[#A95570] mx-auto animate-pulse" />
        <p className="text-xs text-[#777078] mt-2">Memuat undangan Anda...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#F0E7E9]">
        <div>
          <h1 className="font-serif-editorial text-3xl font-bold text-[#29252A]">Undangan Saya</h1>
          <p className="text-xs text-[#777078] mt-1">Atur undangan, pantau RSVP tamu, dan kirim undangan lewat WhatsApp.</p>
        </div>
        <Link
          to="/undangan-builder"
          className="px-4 py-2.5 rounded-xl bg-[#A95570] text-white text-xs font-bold flex items-center gap-1.5 hover:bg-[#92435b] self-start"
        >
          <Plus className="w-4 h-4" /> {items.length ? 'Buka Builder' : 'Buat Undangan'}
        </Link>
      </div>

      {err && <p className="text-xs p-3 rounded-xl bg-rose-50 text-rose-700">{err}</p>}

      {/* Paket */}
      {reseller ? (
        <div className="p-5 rounded-2xl bg-[#29252A] text-white grid sm:grid-cols-3 gap-4 items-center">
          <div className="sm:col-span-2 space-y-1">
            <p className="text-xs font-semibold flex items-center gap-1.5">
              <Store className="w-4 h-4" /> Paket Reseller aktif{brand?.brand_name ? ` · ${brand.brand_name}` : ''}
            </p>
            <p className="text-xs opacity-80">
              {freeLeft > 0
                ? `Sisa ${freeLeft} dari ${settings.reseller_free_quota} undangan gratis (link standar).`
                : `Kuota gratis habis. Undangan berikutnya ${formatRupiah(settings.reseller_invitation_price)} per undangan.`}{' '}
              Subdomain +{formatRupiah(settings.subdomain_price)}, domain sendiri +{formatRupiah(settings.custom_domain_price)}.
            </p>
          </div>
          <Link to="/reseller" className="text-center px-4 py-2 rounded-xl bg-white text-[#29252A] text-xs font-bold">
            Atur Brand
          </Link>
        </div>
      ) : (
        <div className="p-5 rounded-2xl border border-[#F0E7E9] bg-[#FFF5F7] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#29252A]">
            <b>Mau jualan undangan digital?</b> Paket Reseller {formatRupiah(settings.reseller_price)} sekali bayar: 3 undangan gratis, berikutnya{' '}
            {formatRupiah(settings.reseller_invitation_price)} per undangan, brand Anda sendiri.
          </p>
          <Link to="/reseller" className="shrink-0 text-center px-4 py-2 rounded-xl bg-[#A95570] text-white text-xs font-bold">
            Lihat Paket Reseller
          </Link>
        </div>
      )}

      {/* Daftar undangan */}
      {items.length === 0 ? (
        <div className="p-10 rounded-2xl border border-dashed border-[#F0E7E9] text-center space-y-3">
          <p className="text-sm text-[#777078]">Anda belum punya undangan.</p>
          <Link to="/undangan-builder" className="inline-flex px-5 py-2.5 rounded-xl bg-[#A95570] text-white text-xs font-bold">
            Buat Undangan Pertama
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((inv) => {
            const theme = THEMES.find((t) => t.id === inv.theme);
            const url = inv.publishedUrl || `${SITE_URL}/undangan/${inv.slug}`;
            const firstEvent = inv.content.events.find((e) => e.date);
            const rsvpOpen = openRsvp === inv.id;
            return (
              <div key={inv.id} className="rounded-2xl border border-[#F0E7E9] bg-white overflow-hidden">
                <div className="p-5 flex flex-col md:flex-row gap-4 md:items-center">
                  <div
                    className="w-14 h-14 shrink-0 rounded-2xl flex items-center justify-center text-2xl"
                    style={theme ? { background: `linear-gradient(160deg, ${theme.colors.coverFrom}, ${theme.colors.coverTo})` } : undefined}
                  >
                    {theme?.emoji || '💌'}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-[#29252A]">
                        {inv.content.groom.nickname || '?'} & {inv.content.bride.nickname || '?'}
                      </p>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${STATUS[inv.status].cls}`}>{STATUS[inv.status].text}</span>
                    </div>
                    <p className="text-[11px] text-[#777078] truncate">
                      Tema {theme?.name || inv.theme}
                      {firstEvent && ` · ${new Date(firstEvent.date).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}`}
                    </p>
                    <a href={url} target="_blank" rel="noreferrer" className="text-[11px] font-mono text-[#A95570] underline break-all">
                      {url.replace(/^https?:\/\//, '')}
                    </a>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/undangan-builder?id=${inv.id}`}
                      className="px-3 py-2 rounded-xl border border-[#F0E7E9] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#FFF5F7]"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#A95570]" /> Edit
                    </Link>
                    <Link
                      to={`/undangan-builder?id=${inv.id}&tab=publish`}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${inv.status === 'published' ? 'bg-emerald-600 text-white' : 'bg-[#29252A] text-white'}`}
                    >
                      {inv.status === 'published' ? <Send className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      {inv.status === 'published' ? 'Kirim ke Tamu (WA)' : inv.status === 'pending' ? 'Lihat Status' : 'Terbitkan'}
                    </Link>
                    <a
                      href={`/undangan/${inv.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-2 rounded-xl border border-[#F0E7E9] text-xs font-semibold flex items-center gap-1.5 hover:bg-[#FFF5F7]"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#A95570]" /> Lihat
                    </a>
                  </div>
                </div>
                <button
                  onClick={() => setOpenRsvp(rsvpOpen ? null : inv.id)}
                  className="w-full px-5 py-2.5 border-t border-[#F0E7E9] text-xs font-semibold text-[#29252A] flex items-center justify-between hover:bg-neutral-50"
                >
                  <span className="flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-[#A95570]" /> RSVP & Ucapan Tamu
                  </span>
                  <ChevronDown className={`w-4 h-4 transition ${rsvpOpen ? 'rotate-180' : ''}`} />
                </button>
                {rsvpOpen && (
                  <div className="px-5 pb-5">
                    <RsvpPanel invitationId={inv.id} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Riwayat pesanan */}
      {orders.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-bold text-sm text-[#29252A]">Riwayat Pesanan</h2>
          <div className="rounded-2xl border border-[#F0E7E9] bg-white divide-y divide-[#F0E7E9]">
            {orders.map((o) => (
              <div key={o.id} className="p-4 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <p className="font-semibold text-[#29252A]">
                    {o.order_type === 'reseller' ? 'Paket Reseller' : `Undangan /${o.invitations?.slug || '—'}`}
                    {o.requested_domain && o.order_type === 'invitation' && (
                      <span className="ml-1.5 font-normal text-[#777078]">→ {o.requested_domain}</span>
                    )}
                  </p>
                  <p className="text-[#777078]">
                    {new Date(o.created_at).toLocaleString('id-ID')} · {o.amount === 0 ? 'Gratis (kuota reseller)' : formatRupiah(o.amount)}
                  </p>
                  {o.admin_note && <p className="text-[#777078]">Catatan admin: {o.admin_note}</p>}
                </div>
                <span
                  className={`self-start sm:self-auto px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                    o.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : o.status === 'rejected' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {o.status === 'approved' ? <CheckCircle2 className="w-3 h-3" /> : o.status === 'rejected' ? <XCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                  {ORDER_STATUS[o.status]}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {settings.admin_whatsapp && (
        <p className="text-center text-xs text-[#777078]">
          Butuh bantuan atau desain custom?{' '}
          <a
            href={`https://wa.me/${settings.admin_whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent('Halo admin, saya butuh bantuan undangan digital.')}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 font-semibold text-[#A95570] underline"
          >
            <MessageCircle className="w-3.5 h-3.5" /> Chat admin
          </a>
        </p>
      )}
    </div>
  );
};
