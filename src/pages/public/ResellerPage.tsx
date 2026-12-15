import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck, Building2, Check, Clock, Loader2, MessageCircle, QrCode, Store, Upload } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { THEMES } from '@/lib/themes';
import {
  createOrder,
  DEFAULT_PAYMENT_SETTINGS,
  formatRupiah,
  getMyBrand,
  getPaymentSettings,
  isResellerActive,
  listMyOrders,
  SITE_HOST,
  saveMyBrand,
  type InvitationOrder,
  type PaymentSettings,
  type ResellerBrand,
} from '@/services/orderService';

const STEPS = [
  ['Daftar & isi brand', 'Nama brand, WhatsApp, dan website/Instagram jualanmu.'],
  ['Bayar sekali', 'Transfer atau QRIS, admin aktifkan maks. 24 jam. Aktif selamanya.'],
  ['Buat undangan klien', '3 undangan pertama gratis, selanjutnya bayar per undangan.'],
  ['Jual dengan hargamu', 'Brand kamu tampil di footer, klien dapat dashboard sendiri.'],
];

export const ResellerPage: React.FC = () => {
  const { user, profile } = useAuth();
  const [settings, setSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [brand, setBrand] = useState<ResellerBrand | null>(null);
  const [orders, setOrders] = useState<InvitationOrder[]>([]);
  const [form, setForm] = useState({ brand_name: '', whatsapp: '', website: '' });
  const [method, setMethod] = useState<'bank' | 'qris'>('bank');
  const [proof, setProof] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    getPaymentSettings().then(setSettings).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!user) return;
    getMyBrand(user.id).then((b) => {
      setBrand(b);
      if (b) setForm({ brand_name: b.brand_name, whatsapp: b.whatsapp || '', website: b.website || '' });
    });
    listMyOrders(user.id).then((o) => setOrders(o.filter((x) => x.order_type === 'reseller'))).catch(() => undefined);
  }, [user]);

  const active = isResellerActive(brand);
  const pending = orders.find((o) => o.status === 'pending');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (active || pending) return saveBrandOnly();
    setBusy(true);
    setMsg(null);
    try {
      const b = await saveMyBrand(user.id, { brand_name: form.brand_name.trim(), whatsapp: form.whatsapp.trim() || null, website: form.website.trim() || null, logo_url: brand?.logo_url ?? null });
      setBrand(b);
      const order = await createOrder({
        userId: user.id,
        orderType: 'reseller',
        paymentMethod: method,
        proofFile: proof,
        contactEmail: profile?.email || user.email || '',
        contactWhatsapp: form.whatsapp,
        notes: `Paket reseller untuk brand ${form.brand_name}`,
      });
      setOrders((o) => [order, ...o]);
      setMsg({ ok: true, text: 'Pengajuan terkirim! Admin akan mengaktifkan paket reseller Anda dalam 24 jam.' });
    } catch (ex) {
      setMsg({ ok: false, text: ex instanceof Error ? ex.message : 'Gagal mengirim.' });
    } finally {
      setBusy(false);
    }
  };

  const saveBrandOnly = async () => {
    if (!user) return;
    setBusy(true);
    try {
      setBrand(await saveMyBrand(user.id, { brand_name: form.brand_name.trim(), whatsapp: form.whatsapp.trim() || null, website: form.website.trim() || null, logo_url: brand?.logo_url ?? null }));
      setMsg({ ok: true, text: 'Brand tersimpan.' });
    } catch (ex) {
      setMsg({ ok: false, text: ex instanceof Error ? ex.message : 'Gagal menyimpan.' });
    } finally {
      setBusy(false);
    }
  };

  const input = 'w-full px-3.5 py-2.5 rounded-xl border border-[#F0E7E9] text-sm focus:outline-none focus:border-[#A95570]';
  const waAdmin = settings.admin_whatsapp.replace(/\D/g, '');

  return (
    <div className="pb-20">
      <section className="bg-[#29252A] text-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-16 text-center space-y-5">
          <p className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-sm font-semibold">
            <Store className="w-3.5 h-3.5" /> Undangan Builder untuk Reseller
          </p>
          <h1 className="font-serif-editorial text-4xl sm:text-5xl font-bold leading-tight">
            Masih jual undangan digital
            <br />
            secara affiliate?
          </h1>
          <p className="text-base sm:text-lg opacity-85 max-w-2xl mx-auto leading-relaxed">
            Dengan Undangan Builder kamu bisa <b>punya brand sendiri</b> dan <b>jual berkali-kali</b>. Cukup bayar{' '}
            <b>{formatRupiah(settings.reseller_price)} sekali</b>, dapat <b>{settings.reseller_free_quota} undangan gratis</b>, setelah itu hanya{' '}
            <b>{formatRupiah(settings.reseller_invitation_price)} per undangan</b>. Jual dengan hargamu sendiri, keuntungan berkali lipat.
          </p>
          <a href="#aktifkan" className="inline-block px-7 py-3.5 rounded-xl bg-[#A95570] text-white text-sm font-bold hover:bg-[#92435b]">
            Aktifkan Sekarang
          </a>
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-14 grid md:grid-cols-2 gap-10">
        <div className="space-y-5">
          <h2 className="font-serif-editorial text-2xl font-bold text-[#29252A]">Kenapa jadi reseller?</h2>
          <ul className="space-y-3 text-sm text-[#29252A]">
            {[
              `${THEMES.length} tema kekinian siap jual: Estetik, Korea, Anime, Gen Z, Jawa, Mekah, Madinah, dll.`,
              `Sekali bayar ${formatRupiah(settings.reseller_price)}, aktif selamanya, tanpa biaya bulanan.`,
              `${settings.reseller_free_quota} undangan pertama gratis (link ${SITE_HOST}/undangan/nama).`,
              `Undangan berikutnya cuma ${formatRupiah(settings.reseller_invitation_price)}, kamu jual sesukamu.`,
              `Subdomain klien (nama.${SITE_HOST}) +${formatRupiah(settings.subdomain_price)}, domain sendiri (.com/.id) +${formatRupiah(settings.custom_domain_price)}.`,
              'Brand kamu tampil di setiap undangan, bukan brand kami.',
              'Dashboard undangan: atur undangan, pantau RSVP, kirim undangan ke WhatsApp tamu.',
              'Fitur AI kisah cinta, RSVP, amplop digital, musik, download video.',
            ].map((x) => (
              <li key={x} className="flex gap-2.5">
                <BadgeCheck className="w-5 h-5 text-[#A95570] shrink-0" /> {x}
              </li>
            ))}
          </ul>
          <div className="p-5 rounded-2xl bg-[#FFF5F7] border border-[#F7E6EA] text-sm text-[#29252A] space-y-1">
            <p className="font-bold">Simulasi sederhana (jual Rp 150.000 per undangan)</p>
            <p>
              20 undangan × Rp 150.000 = <b>{formatRupiah(20 * 150000)}</b>. Modal: paket {formatRupiah(settings.reseller_price)} +{' '}
              {Math.max(0, 20 - settings.reseller_free_quota)} × {formatRupiah(settings.reseller_invitation_price)} ={' '}
              {formatRupiah(settings.reseller_price + Math.max(0, 20 - settings.reseller_free_quota) * settings.reseller_invitation_price)}.
            </p>
            <p>
              Untung bersih{' '}
              <b>
                {formatRupiah(
                  20 * 150000 - settings.reseller_price - Math.max(0, 20 - settings.reseller_free_quota) * settings.reseller_invitation_price
                )}
              </b>
              .
            </p>
            <p className="text-[#5B5560]">Hasil nyata tergantung harga jual & jumlah klienmu.</p>
          </div>
        </div>
        <div className="space-y-4">
          <h2 className="font-serif-editorial text-2xl font-bold text-[#29252A]">Cara kerja</h2>
          {STEPS.map(([t, d], i) => (
            <div key={t} className="flex gap-4 p-4 rounded-2xl border border-[#F0E7E9] bg-white">
              <span className="w-8 h-8 shrink-0 rounded-full bg-[#A95570] text-white text-sm font-bold flex items-center justify-center">{i + 1}</span>
              <div>
                <p className="text-sm font-bold text-[#29252A]">{t}</p>
                <p className="text-sm text-[#5B5560]">{d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="aktifkan" className="max-w-2xl mx-auto px-4 sm:px-6 scroll-mt-24">
        <div className="p-6 sm:p-8 rounded-3xl border border-[#F0E7E9] bg-white space-y-5 shadow-sm">
          <h2 className="font-serif-editorial text-2xl font-bold text-[#29252A]">Aktifkan Paket Reseller</h2>

          {!user ? (
            <div className="text-sm text-[#5B5560] space-y-3">
              <p>Masuk atau daftar akun terlebih dahulu untuk mengaktifkan paket reseller.</p>
              <div className="flex gap-2">
                <Link to="/login" className="px-5 py-2.5 rounded-xl bg-[#A95570] text-white text-sm font-bold">
                  Masuk
                </Link>
                <Link to="/register" className="px-5 py-2.5 rounded-xl border border-[#F0E7E9] text-sm font-bold">
                  Daftar
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              {active && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-start gap-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>
                    Paket reseller <b>aktif</b>.{' '}
                    <Link to="/undangan-saya" className="underline font-semibold">
                      Buka Dashboard Undangan
                    </Link>
                  </span>
                </div>
              )}
              {pending && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-start gap-2">
                  <Clock className="w-4 h-4 shrink-0" /> Pengajuan {new Date(pending.created_at).toLocaleDateString('id-ID')} sedang ditinjau admin.
                </div>
              )}

              <div className="space-y-3">
                <input required value={form.brand_name} onChange={(e) => setForm({ ...form, brand_name: e.target.value })} placeholder="Nama brand (mis. Undangin.Aja)" className={input} />
                <div className="grid sm:grid-cols-2 gap-3">
                  <input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="WhatsApp jualan" className={input} />
                  <input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="Website / link Instagram" className={input} />
                </div>
                {(brand || active) && (
                  <button type="button" onClick={saveBrandOnly} disabled={busy} className="text-sm font-semibold text-[#A95570] underline">
                    Simpan brand saja
                  </button>
                )}
              </div>

              {!pending && !active && (
                <>
                  <div className="p-4 rounded-2xl bg-[#FFF5F7] flex items-center justify-between">
                    <span className="text-sm text-[#5B5560]">Paket reseller · sekali bayar, aktif selamanya</span>
                    <span className="text-xl font-bold text-[#A95570]">{formatRupiah(settings.reseller_price)}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {(
                      [
                        ['bank', 'Transfer Bank', Building2],
                        ['qris', 'QRIS', QrCode],
                      ] as const
                    ).map(([v, l, Icon]) => (
                      <button
                        type="button"
                        key={v}
                        onClick={() => setMethod(v)}
                        className={`p-3 rounded-2xl border-2 flex items-center gap-2 text-sm font-semibold ${method === v ? 'border-[#A95570] bg-[#FFF5F7] text-[#A95570]' : 'border-[#F0E7E9]'}`}
                      >
                        <Icon className="w-4 h-4" /> {l}
                      </button>
                    ))}
                  </div>
                  {method === 'bank' ? (
                    <div className="p-4 rounded-2xl border border-[#F0E7E9] text-sm">
                      {settings.account_number ? (
                        <>
                          <p className="text-sm text-[#5B5560]">{settings.bank_name}</p>
                          <p className="font-mono font-bold text-lg">{settings.account_number}</p>
                          <p className="text-sm text-[#5B5560]">a.n. {settings.account_holder}</p>
                        </>
                      ) : (
                        <p className="text-sm text-amber-700">Rekening belum diatur admin. Hubungi admin untuk detail pembayaran.</p>
                      )}
                    </div>
                  ) : (
                    <div className="p-4 rounded-2xl border border-[#F0E7E9] text-center">
                      {settings.qris_image_url ? (
                        <img src={settings.qris_image_url} alt="QRIS" className="mx-auto w-52 h-52 object-contain" />
                      ) : (
                        <p className="text-sm text-amber-700">QRIS belum tersedia. Gunakan transfer bank.</p>
                      )}
                    </div>
                  )}
                  <label className="block p-4 rounded-2xl border-2 border-dashed border-[#F0E7E9] text-center cursor-pointer">
                    <Upload className="w-5 h-5 mx-auto text-[#A95570]" />
                    <span className="block text-sm font-semibold mt-1">{proof ? proof.name : 'Unggah bukti transfer (opsional)'}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(e) => setProof(e.target.files?.[0] || null)} />
                  </label>
                  <button disabled={busy} className="w-full py-3.5 rounded-xl bg-[#A95570] text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60">
                    {busy && <Loader2 className="w-4 h-4 animate-spin" />} Aktifkan Paket Reseller
                  </button>
                </>
              )}
              {msg && <p className={`text-sm p-3 rounded-xl ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'}`}>{msg.text}</p>}
            </form>
          )}
        </div>

        <div id="kontak" className="text-center mt-8 text-sm text-[#5B5560] scroll-mt-24">
          Butuh undangan custom sesuai request atau punya pertanyaan?{' '}
          {waAdmin ? (
            <a
              href={`https://wa.me/${waAdmin}?text=${encodeURIComponent('Halo admin Bertemu Jodoh, saya ingin bertanya tentang undangan digital.')}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#A95570] underline"
            >
              <MessageCircle className="w-4 h-4" /> Chat admin
            </a>
          ) : settings.admin_email ? (
            <a href={`mailto:${settings.admin_email}`} className="font-semibold text-[#A95570] underline">
              {settings.admin_email}
            </a>
          ) : (
            <span>hubungi admin melalui halaman kontak.</span>
          )}
        </div>
      </section>
    </div>
  );
};
