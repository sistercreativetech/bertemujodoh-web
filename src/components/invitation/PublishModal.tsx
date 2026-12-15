import React, { useState } from 'react';
import { Building2, Check, Copy, Globe, Loader2, QrCode, Upload, X } from 'lucide-react';
import {
  createOrder,
  formatRupiah,
  invitationPrice,
  SITE_HOST,
  type DomainType,
  type InvitationOrder,
  type PaymentMethod,
  type PaymentSettings,
} from '@/services/orderService';

interface Props {
  open: boolean;
  onClose: () => void;
  userId: string;
  defaultEmail: string;
  invitationId: string;
  slug: string;
  settings: PaymentSettings;
  resellerActive: boolean;
  /** Sisa kuota undangan gratis reseller. */
  resellerFreeLeft: number;
  onSubmitted: (order: InvitationOrder) => void;
}

const DOMAIN_RE = /^(?!-)[a-z0-9-]{1,63}(?<!-)(\.[a-z0-9-]{1,63})+$/;

export const PublishModal: React.FC<Props> = ({
  open,
  onClose,
  userId,
  defaultEmail,
  invitationId,
  slug,
  settings,
  resellerActive,
  resellerFreeLeft,
  onSubmitted,
}) => {
  const [domainType, setDomainType] = useState<DomainType>('path');
  const [customDomain, setCustomDomain] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('bank');
  const [proof, setProof] = useState<File | null>(null);
  const [email, setEmail] = useState(defaultEmail);
  const [wa, setWa] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const quote = invitationPrice(settings, domainType, { active: resellerActive, freeLeft: resellerFreeLeft });
  const price = quote.total;
  const needsPayment = price > 0;

  const requested =
    domainType === 'path'
      ? `${SITE_HOST}/undangan/${slug}`
      : domainType === 'subdomain'
        ? `${slug}.${SITE_HOST}`
        : customDomain.trim().toLowerCase();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (domainType === 'custom' && !DOMAIN_RE.test(customDomain.trim().toLowerCase())) {
      setErr('Format domain tidak valid. Contoh: alifnisa.com atau undangan.alifnisa.id');
      return;
    }
    if (proof && proof.size > 5 * 1024 * 1024) {
      setErr('Ukuran bukti transfer maksimal 5 MB.');
      return;
    }
    setBusy(true);
    try {
      const order = await createOrder({
        userId,
        orderType: 'invitation',
        invitationId,
        domainType,
        requestedDomain: requested,
        paymentMethod: needsPayment ? method : 'reseller_quota',
        proofFile: needsPayment ? proof : null,
        contactEmail: email,
        contactWhatsapp: wa,
        notes,
      });
      onSubmitted(order);
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Gagal mengirim pengajuan.');
    } finally {
      setBusy(false);
    }
  };

  const input = 'w-full px-3.5 py-2.5 rounded-xl border border-[#F0E7E9] text-sm focus:outline-none focus:border-[#A95570]';

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-6 space-y-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-serif-editorial text-2xl font-bold text-[#29252A]">Terbitkan Undangan</h2>
            <p className="text-xs text-[#5B5560] mt-1">
              Admin meninjau pembayaran dan menyiapkan alamat undangan Anda. Hasilnya dikirim ke email dalam <b>maks. 24 jam</b>.
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-full hover:bg-neutral-100" aria-label="Tutup">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Domain */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-[#29252A]">1. Pilih alamat undangan</h3>
          <div className="grid sm:grid-cols-3 gap-3">
            {(
              [
                ['path', 'Link Standar', `${SITE_HOST}/undangan/${slug}`, 'Gratis'],
                ['subdomain', 'Subdomain', `${slug}.${SITE_HOST}`, `+${formatRupiah(settings.subdomain_price)}`],
                ['custom', 'Domain Sendiri', 'namakalian.com', `+${formatRupiah(settings.custom_domain_price)}`],
              ] as const
            ).map(([v, label, example, priceNote]) => (
              <button
                type="button"
                key={v}
                onClick={() => setDomainType(v)}
                className={`text-left p-3.5 rounded-2xl border-2 transition ${domainType === v ? 'border-[#A95570] bg-[#FFF5F7]' : 'border-[#F0E7E9] hover:border-neutral-300'}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#29252A]">{label}</span>
                  {domainType === v && <Check className="w-4 h-4 text-[#A95570]" />}
                </div>
                <p className="text-[11px] text-[#5B5560] mt-1 break-all">{example}</p>
                <p className="text-[10px] font-semibold text-[#A95570] mt-1.5">{priceNote}</p>
              </button>
            ))}
          </div>
          {domainType === 'custom' && (
            <div className="space-y-1.5">
              <input
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                placeholder="contoh: alifnisa.com"
                className={input}
                required
              />
              <p className="text-[11px] text-[#5B5560]">
                Admin akan mendaftarkan/menghubungkan domain ini. Jika domain sudah Anda miliki, tulis di catatan agar admin mengirim panduan DNS.
              </p>
            </div>
          )}
        </section>

        {/* 2. Payment */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-[#29252A]">2. Pembayaran (sekali bayar)</h3>
          <div className="p-4 rounded-2xl bg-[#FFF5F7] border border-[#F7E6EA] space-y-1.5 text-xs text-[#5B5560]">
            <div className="flex justify-between">
              <span>
                {resellerActive
                  ? quote.free
                    ? `Undangan reseller (kuota gratis, sisa ${resellerFreeLeft})`
                    : 'Undangan reseller (kuota gratis habis)'
                  : 'Undangan digital'}
              </span>
              <span>{quote.base === 0 ? 'Gratis' : formatRupiah(quote.base)}</span>
            </div>
            {quote.domain > 0 && (
              <div className="flex justify-between">
                <span>{domainType === 'subdomain' ? 'Subdomain' : 'Domain sendiri'}</span>
                <span>{formatRupiah(quote.domain)}</span>
              </div>
            )}
            <div className="flex items-center justify-between pt-1.5 border-t border-[#F7E6EA]">
              <span className="font-semibold text-[#29252A]">Total</span>
              <span className="text-xl font-bold text-[#A95570]">{price === 0 ? 'Gratis' : formatRupiah(price)}</span>
            </div>
          </div>

          {needsPayment && (
            <>
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ['bank', 'Transfer Bank', Building2],
                    ['qris', 'QRIS', QrCode],
                  ] as const
                ).map(([v, label, Icon]) => (
                  <button
                    type="button"
                    key={v}
                    onClick={() => setMethod(v)}
                    className={`p-3 rounded-2xl border-2 flex items-center gap-2 text-sm font-semibold transition ${method === v ? 'border-[#A95570] bg-[#FFF5F7] text-[#A95570]' : 'border-[#F0E7E9] text-[#29252A]'}`}
                  >
                    <Icon className="w-4 h-4" /> {label}
                  </button>
                ))}
              </div>

              {method === 'bank' ? (
                <div className="p-4 rounded-2xl border border-[#F0E7E9] space-y-1">
                  {settings.account_number ? (
                    <>
                      <p className="text-xs text-[#5B5560]">{settings.bank_name}</p>
                      <div className="flex items-center gap-2">
                        <p className="text-lg font-mono font-bold tracking-wider text-[#29252A]">{settings.account_number}</p>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(settings.account_number);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 2000);
                          }}
                          className="p-1.5 rounded-lg hover:bg-neutral-100"
                          aria-label="Salin nomor rekening"
                        >
                          {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-[#5B5560]" />}
                        </button>
                      </div>
                      <p className="text-xs text-[#5B5560]">a.n. {settings.account_holder}</p>
                    </>
                  ) : (
                    <p className="text-xs text-amber-700">Rekening belum diatur admin. Silakan hubungi admin untuk detail pembayaran.</p>
                  )}
                </div>
              ) : (
                <div className="p-4 rounded-2xl border border-[#F0E7E9] text-center">
                  {settings.qris_image_url ? (
                    <img src={settings.qris_image_url} alt="QRIS pembayaran" className="mx-auto w-56 h-56 object-contain" />
                  ) : (
                    <p className="text-xs text-amber-700">QRIS belum diunggah admin. Silakan gunakan transfer bank atau hubungi admin.</p>
                  )}
                </div>
              )}

              <label className="block p-4 rounded-2xl border-2 border-dashed border-[#F0E7E9] text-center cursor-pointer hover:bg-neutral-50">
                <Upload className="w-5 h-5 mx-auto text-[#A95570]" />
                <span className="block text-xs font-semibold text-[#29252A] mt-1">
                  {proof ? proof.name : 'Unggah bukti transfer (opsional)'}
                </span>
                <span className="block text-[10px] text-[#5B5560]">JPG/PNG/PDF, maks. 5 MB. Mempercepat verifikasi.</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  className="hidden"
                  onChange={(e) => setProof(e.target.files?.[0] || null)}
                />
              </label>
            </>
          )}
        </section>

        {/* 3. Contact */}
        <section className="space-y-3">
          <h3 className="text-sm font-bold text-[#29252A]">3. Kirim hasil ke</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required className={input} />
            <input value={wa} onChange={(e) => setWa(e.target.value)} placeholder="No. WhatsApp (opsional)" className={input} />
          </div>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            maxLength={1000}
            placeholder="Catatan untuk admin (opsional): request custom desain, domain yang sudah dimiliki, dll."
            className={input}
          />
        </section>

        {err && <p className="text-xs text-red-600 bg-red-50 p-3 rounded-xl">{err}</p>}

        <button
          type="submit"
          disabled={busy}
          className="w-full py-3.5 rounded-xl bg-[#A95570] text-white text-sm font-bold hover:bg-[#92435b] transition flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
          {busy ? 'Mengirim...' : 'Kirim Pengajuan Terbit'}
        </button>
        <p className="text-[11px] text-center text-[#5B5560]">
          Butuh desain custom sesuai keinginan?{' '}
          {settings.admin_whatsapp ? (
            <a
              href={`https://wa.me/${settings.admin_whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent('Halo admin, saya ingin request custom undangan digital.')}`}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#A95570] underline"
            >
              Hubungi admin
            </a>
          ) : (
            'Tulis di catatan untuk admin.'
          )}
        </p>
      </form>
    </div>
  );
};
