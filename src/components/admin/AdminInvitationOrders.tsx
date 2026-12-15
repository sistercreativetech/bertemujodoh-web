import React, { useCallback, useEffect, useState } from 'react';
import { Check, ExternalLink, FileImage, Loader2, Mail, RefreshCw, Save, Upload, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { uploadInvitationMedia } from '@/services/invitationService';
import {
  formatRupiah,
  getPaymentSettings,
  getProofUrl,
  listAllOrders,
  reviewOrder,
  savePaymentSettings,
  SITE_URL,
  DEFAULT_PAYMENT_SETTINGS,
  type InvitationOrder,
  type OrderStatus,
  type PaymentSettings,
} from '@/services/orderService';

const input = 'w-full px-3 py-2 rounded-xl border border-[#F0E7E9] text-xs focus:outline-none focus:border-[#A95570]';

function suggestedResult(o: InvitationOrder): { url: string; domain: string } {
  if (o.order_type !== 'invitation') return { url: '', domain: '' };
  const slug = o.invitations?.slug || '';
  if (o.domain_type === 'subdomain' || o.domain_type === 'custom') {
    const host = (o.requested_domain || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    return { url: `https://${host}`, domain: host };
  }
  return { url: `${SITE_URL}/undangan/${slug}`, domain: '' };
}

const OrderRow: React.FC<{ order: InvitationOrder; onDone: () => void }> = ({ order: o, onDone }) => {
  const sug = suggestedResult(o);
  const [resultUrl, setResultUrl] = useState(o.result_url || sug.url);
  const [domain, setDomain] = useState(sug.domain);
  const [note, setNote] = useState(o.admin_note || '');
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const viewProof = async () => {
    if (!o.proof_path) return;
    const url = await getProofUrl(o.proof_path);
    if (url) window.open(url, '_blank', 'noopener');
  };

  const act = async (approve: boolean) => {
    if (!approve && !note.trim() && !window.confirm('Tolak tanpa catatan untuk pelanggan?')) return;
    setBusy(approve ? 'approve' : 'reject');
    setErr(null);
    try {
      await reviewOrder({ orderId: o.id, approve, adminNote: note, resultUrl: approve ? resultUrl : undefined, customDomain: approve ? domain : undefined });
      onDone();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Gagal');
    } finally {
      setBusy(null);
    }
  };

  const mailto = () => {
    const subject = o.status === 'approved' ? 'Undangan digital Anda sudah aktif' : 'Status pesanan undangan digital';
    const body =
      o.order_type === 'reseller'
        ? `Assalamu'alaikum ${o.profiles?.full_name || ''},\n\nPaket Reseller Undangan Builder Anda sudah ${o.status === 'approved' ? 'AKTIF (selamanya)' : 'ditinjau'}.\n${o.admin_note ? `\nCatatan: ${o.admin_note}\n` : ''}\nSilakan masuk ke ${SITE_URL}/undangan-saya untuk mulai membuat undangan klien.\n\nTerima kasih,\nAdmin BertemuJodoh.my.id`
        : `Assalamu'alaikum ${o.profiles?.full_name || ''},\n\n${o.status === 'approved' ? `Alhamdulillah, undangan digital Anda sudah TERBIT dan bisa dibagikan:\n${o.result_url}\n` : 'Mohon maaf, pengajuan undangan Anda belum dapat kami setujui.'}\n${o.admin_note ? `\nCatatan admin: ${o.admin_note}\n` : ''}\nKelola undangan, pantau RSVP & kirim ke WhatsApp tamu di ${SITE_URL}/undangan-saya\n\nTerima kasih,\nAdmin BertemuJodoh.my.id`;
    window.location.href = `mailto:${o.contact_email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const ageH = (Date.now() - new Date(o.created_at).getTime()) / 3600000;

  return (
    <div className="p-4 rounded-2xl border border-[#F0E7E9] bg-white space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-bold text-[#29252A]">
            {o.order_type === 'reseller' ? 'Paket Reseller' : `Undangan /${o.invitations?.slug || '—'}`}
            <span className="ml-2 text-xs font-semibold text-[#A95570]">{o.amount === 0 ? 'Kuota reseller' : formatRupiah(o.amount)}</span>
          </p>
          <p className="text-[11px] text-[#777078]">
            {o.profiles?.full_name} · {o.contact_email}
            {o.contact_whatsapp ? ` · WA ${o.contact_whatsapp}` : ''} · {o.payment_method.toUpperCase()} · {new Date(o.created_at).toLocaleString('id-ID')}
          </p>
          {o.requested_domain && (
            <p className="text-[11px] text-[#29252A] mt-0.5">
              Alamat diminta ({o.domain_type}): <b>{o.requested_domain}</b>
            </p>
          )}
          {o.notes && <p className="text-[11px] text-[#777078] mt-0.5 italic">“{o.notes}”</p>}
        </div>
        <div className="flex items-center gap-2">
          {o.status === 'pending' && ageH > 20 && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">{Math.floor(ageH)} jam</span>}
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${o.status === 'pending' ? 'bg-amber-100 text-amber-800' : o.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-700'}`}
          >
            {o.status}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {o.proof_path ? (
          <button onClick={viewProof} className="px-3 py-1.5 rounded-lg border border-[#F0E7E9] text-[11px] font-semibold flex items-center gap-1">
            <FileImage className="w-3.5 h-3.5" /> Lihat bukti transfer
          </button>
        ) : (
          <span className="px-3 py-1.5 rounded-lg bg-neutral-50 text-[11px] text-[#777078]">Tanpa bukti transfer: cek mutasi</span>
        )}
        {o.invitations?.slug && (
          <a href={`/undangan/${o.invitations.slug}`} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg border border-[#F0E7E9] text-[11px] font-semibold flex items-center gap-1">
            <ExternalLink className="w-3.5 h-3.5" /> Pratinjau undangan
          </a>
        )}
        {o.status !== 'pending' && (
          <button onClick={mailto} className="px-3 py-1.5 rounded-lg bg-[#29252A] text-white text-[11px] font-semibold flex items-center gap-1">
            <Mail className="w-3.5 h-3.5" /> Email hasil ke pelanggan
          </button>
        )}
      </div>

      {o.status === 'pending' && (
        <div className="grid sm:grid-cols-2 gap-2 pt-2 border-t border-[#F0E7E9]">
          {o.order_type === 'invitation' && (
            <>
              <input value={resultUrl} onChange={(e) => setResultUrl(e.target.value)} placeholder="URL hasil yang dikirim ke pelanggan" className={input} />
              <input value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="Host domain custom (kosongkan jika link standar)" className={input} />
            </>
          )}
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Catatan untuk pelanggan (opsional)" className={`${input} sm:col-span-2`} />
          {err && <p className="text-[11px] text-rose-600 sm:col-span-2">{err}</p>}
          <div className="flex gap-2 sm:col-span-2">
            <button onClick={() => act(true)} disabled={!!busy} className="flex-1 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60">
              {busy === 'approve' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Setujui & Terbitkan
            </button>
            <button onClick={() => act(false)} disabled={!!busy} className="px-4 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold flex items-center gap-1.5 disabled:opacity-60">
              {busy === 'reject' ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />} Tolak
            </button>
          </div>
          {o.domain_type && o.domain_type !== 'path' && (
            <p className="text-[10px] text-[#777078] sm:col-span-2">
              Sebelum menyetujui: tambahkan <b>{domain || o.requested_domain}</b> sebagai Custom Domain di proyek Cloudflare Pages (dan DNS-nya). Aplikasi otomatis menampilkan undangan saat
              domain itu dibuka.
            </p>
          )}
        </div>
      )}
      {o.status !== 'pending' && o.result_url && (
        <p className="text-[11px] text-[#29252A]">
          Hasil:{' '}
          <a href={o.result_url} target="_blank" rel="noreferrer" className="underline">
            {o.result_url}
          </a>
        </p>
      )}
    </div>
  );
};

const SettingsForm: React.FC = () => {
  const { user } = useAuth();
  const [s, setS] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    getPaymentSettings().then(setS);
  }, []);

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await savePaymentSettings(s);
      setMsg('Pengaturan tersimpan.');
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Gagal menyimpan.');
    } finally {
      setBusy(false);
    }
  };

  const field = (key: keyof PaymentSettings, label: string, type = 'text') => (
    <label className="block">
      <span className="block text-[11px] font-semibold text-[#29252A] mb-1">{label}</span>
      <input
        type={type}
        value={s[key] as string | number}
        onChange={(e) => setS({ ...s, [key]: type === 'number' ? Number(e.target.value) : e.target.value })}
        className={input}
      />
    </label>
  );

  return (
    <div className="p-5 rounded-2xl border border-[#F0E7E9] bg-white space-y-4">
      <h3 className="text-sm font-bold text-[#29252A]">Pengaturan Pembayaran & Harga</h3>
      <div className="grid sm:grid-cols-3 gap-3">
        {field('bank_name', 'Nama bank')}
        {field('account_number', 'Nomor rekening')}
        {field('account_holder', 'Atas nama')}
        {field('invitation_price', 'Harga undangan (Rp, sekali bayar)', 'number')}
        {field('subdomain_price', 'Tambahan subdomain (Rp)', 'number')}
        {field('custom_domain_price', 'Tambahan domain sendiri (Rp)', 'number')}
        {field('reseller_price', 'Paket reseller (Rp, sekali bayar)', 'number')}
        {field('reseller_free_quota', 'Kuota undangan gratis reseller', 'number')}
        {field('reseller_invitation_price', 'Harga undangan reseller setelah kuota habis (Rp)', 'number')}
        {field('admin_whatsapp', 'WhatsApp admin (62...)')}
        {field('admin_email', 'Email admin', 'email')}
      </div>
      <div className="flex items-center gap-4">
        <div className="w-24 h-24 rounded-xl border border-[#F0E7E9] bg-neutral-50 flex items-center justify-center overflow-hidden">
          {s.qris_image_url ? <img src={s.qris_image_url} alt="QRIS" className="w-full h-full object-contain" /> : <span className="text-[10px] text-[#777078]">QRIS</span>}
        </div>
        <label className="px-3 py-2 rounded-lg bg-[#FFF5F7] text-[#A95570] text-xs font-semibold cursor-pointer flex items-center gap-1.5">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} Unggah gambar QRIS
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f || !user) return;
              setUploading(true);
              try {
                const url = await uploadInvitationMedia(user.id, f, 'qris');
                setS((prev) => ({ ...prev, qris_image_url: url }));
              } catch (ex) {
                setMsg(ex instanceof Error ? ex.message : 'Gagal mengunggah');
              } finally {
                setUploading(false);
              }
            }}
          />
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button onClick={save} disabled={busy} className="px-4 py-2.5 rounded-xl bg-[#A95570] text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-60">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Simpan Pengaturan
        </button>
        {msg && <span className="text-xs text-[#777078]">{msg}</span>}
      </div>
    </div>
  );
};

export const AdminInvitationOrders: React.FC = () => {
  const [filter, setFilter] = useState<OrderStatus | 'all'>('pending');
  const [orders, setOrders] = useState<InvitationOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      setOrders(await listAllOrders(filter === 'all' ? undefined : filter));
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Gagal memuat pesanan');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {(['pending', 'approved', 'rejected', 'all'] as const).map((k) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold ${filter === k ? 'bg-[#29252A] text-white' : 'bg-neutral-100 text-[#777078]'}`}
            >
              {k === 'pending' ? 'Menunggu' : k === 'approved' ? 'Disetujui' : k === 'rejected' ? 'Ditolak' : 'Semua'}
            </button>
          ))}
        </div>
        <button onClick={load} className="px-3 py-1.5 rounded-lg border border-[#F0E7E9] text-xs font-semibold flex items-center gap-1.5">
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Muat ulang
        </button>
      </div>
      {err && <p className="text-xs text-rose-600">{err}</p>}
      {!loading && orders.length === 0 && <p className="text-xs text-[#777078] text-center py-10">Tidak ada pesanan.</p>}
      <div className="space-y-3">
        {orders.map((o) => (
          <OrderRow key={o.id} order={o} onDone={load} />
        ))}
      </div>
      <SettingsForm />
    </div>
  );
};
