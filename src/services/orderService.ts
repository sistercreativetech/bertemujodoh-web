import { supabase } from '@/lib/supabase';

export interface PaymentSettings {
  bank_name: string;
  account_number: string;
  account_holder: string;
  qris_image_url: string;
  admin_whatsapp: string;
  admin_email: string;
  invitation_price: number;
  subdomain_price: number;
  custom_domain_price: number;
  reseller_price: number;
  reseller_free_quota: number;
  reseller_invitation_price: number;
}

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  bank_name: 'Bank Syariah Indonesia (BSI)',
  account_number: '',
  account_holder: '',
  qris_image_url: '',
  admin_whatsapp: '',
  admin_email: '',
  invitation_price: 45000,
  subdomain_price: 50000,
  custom_domain_price: 250000,
  reseller_price: 99000,
  reseller_free_quota: 3,
  reseller_invitation_price: 35000,
};

export type DomainType = 'path' | 'subdomain' | 'custom';
export type PaymentMethod = 'bank' | 'qris' | 'reseller_quota';
export type OrderStatus = 'pending' | 'approved' | 'rejected';

export interface InvitationOrder {
  id: string;
  user_id: string;
  order_type: 'invitation' | 'reseller';
  invitation_id: string | null;
  domain_type: DomainType | null;
  requested_domain: string | null;
  amount: number;
  payment_method: PaymentMethod;
  proof_path: string | null;
  contact_email: string;
  contact_whatsapp: string | null;
  notes: string | null;
  status: OrderStatus;
  uses_free_quota?: boolean;
  admin_note: string | null;
  result_url: string | null;
  reviewed_at: string | null;
  created_at: string;
  invitations?: { slug: string; theme: string } | null;
  profiles?: { full_name: string; email: string } | null;
}

export interface ResellerBrand {
  id: string;
  user_id: string;
  brand_name: string;
  logo_url: string | null;
  whatsapp: string | null;
  website: string | null;
  active_until: string | null;
}

export const formatRupiah = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

export const SITE_URL: string = (import.meta.env.VITE_SITE_URL as string) || window.location.origin;
export const SITE_HOST = (() => {
  try {
    return new URL(SITE_URL).host;
  } catch {
    return window.location.host;
  }
})();

export function isResellerActive(brand: ResellerBrand | null): boolean {
  return Boolean(brand?.active_until && new Date(brand.active_until).getTime() > Date.now());
}

/** Tambahan biaya alamat undangan (link standar gratis). */
export function domainPrice(settings: PaymentSettings, domainType: DomainType): number {
  if (domainType === 'subdomain') return settings.subdomain_price;
  if (domainType === 'custom') return settings.custom_domain_price;
  return 0;
}

/** Kuota undangan gratis reseller yang sudah terpakai (pesanan yang tidak ditolak). */
export function resellerFreeUsed(orders: InvitationOrder[]): number {
  return orders.filter((o) => o.order_type === 'invitation' && o.uses_free_quota && o.status !== 'rejected').length;
}

/** Harga satu undangan, sama dengan perhitungan server (handle_new_order). */
export function invitationPrice(
  settings: PaymentSettings,
  domainType: DomainType,
  reseller: { active: boolean; freeLeft: number }
): { base: number; domain: number; total: number; free: boolean } {
  const free = reseller.active && reseller.freeLeft > 0;
  const base = reseller.active ? (free ? 0 : settings.reseller_invitation_price) : settings.invitation_price;
  const domain = domainPrice(settings, domainType);
  return { base, domain, total: base + domain, free };
}

// ------------------------------------------------------------------------------
// Settings
// ------------------------------------------------------------------------------
export async function getPaymentSettings(): Promise<PaymentSettings> {
  const { data } = await supabase.from('app_settings').select('value').eq('key', 'payment').maybeSingle();
  return { ...DEFAULT_PAYMENT_SETTINGS, ...((data?.value as Partial<PaymentSettings>) || {}) };
}

export async function savePaymentSettings(settings: PaymentSettings): Promise<void> {
  const { error } = await supabase
    .from('app_settings')
    .upsert({ key: 'payment', value: settings, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}

// ------------------------------------------------------------------------------
// Orders
// ------------------------------------------------------------------------------
async function uploadProof(userId: string, file: File): Promise<string> {
  const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `${userId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from('payment-proofs').upload(path, file, { contentType: file.type });
  if (error) throw new Error(`Gagal mengunggah bukti transfer: ${error.message}`);
  return path;
}

export interface NewOrderInput {
  userId: string;
  orderType: 'invitation' | 'reseller';
  invitationId?: string;
  domainType?: DomainType;
  requestedDomain?: string;
  paymentMethod: PaymentMethod;
  proofFile?: File | null;
  contactEmail: string;
  contactWhatsapp?: string;
  notes?: string;
}

export async function createOrder(input: NewOrderInput): Promise<InvitationOrder> {
  const proof_path = input.proofFile ? await uploadProof(input.userId, input.proofFile) : null;
  const { data, error } = await supabase
    .from('invitation_orders')
    .insert({
      user_id: input.userId,
      order_type: input.orderType,
      invitation_id: input.invitationId ?? null,
      domain_type: input.domainType ?? null,
      requested_domain: input.requestedDomain?.trim().toLowerCase() || null,
      payment_method: input.paymentMethod,
      proof_path,
      contact_email: input.contactEmail.trim(),
      contact_whatsapp: input.contactWhatsapp?.trim() || null,
      notes: input.notes?.trim() || null,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as InvitationOrder;
}

export async function listMyOrders(userId: string): Promise<InvitationOrder[]> {
  const { data, error } = await supabase
    .from('invitation_orders')
    .select('*, invitations(slug, theme)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data as InvitationOrder[];
}

export async function listAllOrders(status?: OrderStatus): Promise<InvitationOrder[]> {
  let q = supabase
    .from('invitation_orders')
    .select('*, invitations(slug, theme), profiles!invitation_orders_user_id_fkey(full_name, email)')
    .order('created_at', { ascending: false })
    .limit(200);
  if (status) q = q.eq('status', status);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data as InvitationOrder[];
}

export async function getProofUrl(path: string): Promise<string | null> {
  const { data } = await supabase.storage.from('payment-proofs').createSignedUrl(path, 600);
  return data?.signedUrl ?? null;
}

export async function reviewOrder(params: {
  orderId: string;
  approve: boolean;
  adminNote?: string;
  resultUrl?: string;
  customDomain?: string;
}): Promise<void> {
  const { error } = await supabase.rpc('admin_review_order', {
    p_order_id: params.orderId,
    p_approve: params.approve,
    p_admin_note: params.adminNote || null,
    p_result_url: params.resultUrl || null,
    p_custom_domain: params.customDomain || null,
  });
  if (error) throw new Error(error.message);
}

// ------------------------------------------------------------------------------
// Reseller brand
// ------------------------------------------------------------------------------
export async function getMyBrand(userId: string): Promise<ResellerBrand | null> {
  const { data } = await supabase.from('reseller_brands').select('*').eq('user_id', userId).maybeSingle();
  return (data as ResellerBrand) || null;
}

export async function saveMyBrand(
  userId: string,
  brand: Pick<ResellerBrand, 'brand_name' | 'logo_url' | 'whatsapp' | 'website'>
): Promise<ResellerBrand> {
  const { data, error } = await supabase
    .from('reseller_brands')
    .upsert({ user_id: userId, ...brand }, { onConflict: 'user_id' })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as ResellerBrand;
}
