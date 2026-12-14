import { supabase } from '@/lib/supabase';
import type { MembershipTier, Post, Role, TaarufRequest } from '@/types/database';

/** Satu baris dari RPC admin_list_users(). */
export interface AdminUserRecord {
  id: string;
  email: string;
  full_name: string;
  gender: 'male' | 'female';
  birth_year: number;
  city: string;
  province: string;
  occupation: string | null;
  role: Role;
  is_verified: boolean;
  created_at: string;
  email_confirmed_at: string | null;
  last_sign_in_at: string | null;
  is_banned: boolean;
  membership_tier: MembershipTier | null;
  membership_status: string | null;
  membership_expires_at: string | null;
  invitation_count: number;
}

export interface AdminTransaction {
  id: string;
  kind: 'membership' | 'invitation' | 'reseller';
  userName: string;
  userEmail: string;
  description: string;
  amount: number;
  paymentMethod: string;
  status: 'paid' | 'pending' | 'rejected';
  reference: string | null;
  createdAt: string;
}

export interface AdminStats {
  totalUsers: number;
  totalIkhwan: number;
  totalAkhwat: number;
  newUsers7d: number;
  unconfirmedEmail: number;
  verifiedUsers: number;
  premiumActive: number;
  freeTrialActive: number;
  totalRevenue: number;
  paidTransactions: number;
}

const unwrap = <T,>(v: T | T[] | null | undefined): T | undefined => (Array.isArray(v) ? v[0] : v ?? undefined);

/** Paket dianggap aktif bila status active dan belum lewat masa berlaku. */
export const isMembershipActive = (u: Pick<AdminUserRecord, 'membership_status' | 'membership_expires_at'>) =>
  u.membership_status === 'active' && !!u.membership_expires_at && new Date(u.membership_expires_at) > new Date();

export const adminService = {
  async getUsers(): Promise<AdminUserRecord[]> {
    const { data, error } = await supabase.rpc('admin_list_users');
    if (error) throw new Error(error.message);
    return ((data as AdminUserRecord[]) || []).map((u) => ({ ...u, invitation_count: Number(u.invitation_count) }));
  },

  async setVerified(userId: string, verified: boolean): Promise<void> {
    const { error } = await supabase.from('profiles').update({ is_verified: verified }).eq('id', userId);
    if (error) throw new Error(error.message);
  },

  async setRole(userId: string, role: Role): Promise<void> {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', userId);
    if (error) throw new Error(error.message);
  },

  async setBanned(userId: string, banned: boolean): Promise<void> {
    const { error } = await supabase.rpc('admin_set_user_ban', { p_user_id: userId, p_banned: banned });
    if (error) throw new Error(error.message);
  },

  async setMembership(userId: string, tier: MembershipTier, paymentNote: string): Promise<void> {
    const { error } = await supabase.rpc('admin_set_membership', {
      p_user_id: userId,
      p_tier: tier,
      p_payment_note: paymentNote,
    });
    if (error) throw new Error(error.message);
  },

  async getPosts(): Promise<Post[]> {
    const { data, error } = await supabase
      .from('posts')
      .select('*, author:profiles!posts_author_id_fkey(*)')
      .order('created_at', { ascending: false })
      .limit(200);
    if (error) throw new Error(error.message);
    return ((data as any[]) || []).map((p) => ({ ...p, author: unwrap(p.author) }) as Post);
  },

  async deletePost(postId: string): Promise<void> {
    const { error } = await supabase.from('posts').delete().eq('id', postId);
    if (error) throw new Error(error.message);
  },

  async getTaarufRequests(): Promise<TaarufRequest[]> {
    const { data, error } = await supabase
      .from('taaruf_requests')
      .select(
        '*, sender:profiles!taaruf_requests_sender_id_fkey(*), receiver:profiles!taaruf_requests_receiver_id_fkey(*)'
      )
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return ((data as any[]) || []).map(
      (r) => ({ ...r, sender: unwrap(r.sender), receiver: unwrap(r.receiver) }) as TaarufRequest
    );
  },

  /** Gabungan pembayaran membership (berbayar) dan pesanan undangan/reseller. */
  async getTransactions(): Promise<AdminTransaction[]> {
    const [memRes, orderRes] = await Promise.all([
      supabase
        .from('memberships')
        .select('id, tier, status, price, payment_method, payment_reference, created_at, user:profiles!memberships_user_id_fkey(full_name, email)')
        .gt('price', 0)
        .order('created_at', { ascending: false }),
      supabase
        .from('invitation_orders')
        .select('id, order_type, amount, payment_method, status, created_at, user:profiles!invitation_orders_user_id_fkey(full_name, email)')
        .order('created_at', { ascending: false }),
    ]);
    if (memRes.error) throw new Error(memRes.error.message);
    if (orderRes.error) throw new Error(orderRes.error.message);

    const TIER_LABEL: Record<string, string> = {
      '1_month': 'Membership 1 Bulan',
      '6_months': 'Membership 6 Bulan',
      '12_months': 'Membership 12 Bulan',
    };
    const METHOD_LABEL: Record<string, string> = {
      manual_admin: 'Diaktifkan admin',
      bank: 'Transfer bank',
      qris: 'QRIS',
      reseller_quota: 'Kuota reseller',
    };

    const memberships: AdminTransaction[] = ((memRes.data as any[]) || []).map((m) => {
      const user = unwrap(m.user) as { full_name?: string; email?: string } | undefined;
      return {
        id: m.id,
        kind: 'membership',
        userName: user?.full_name || '—',
        userEmail: user?.email || '',
        description: TIER_LABEL[m.tier] || m.tier,
        amount: Number(m.price),
        paymentMethod: METHOD_LABEL[m.payment_method] || m.payment_method || '—',
        status: m.status === 'pending' ? 'pending' : 'paid',
        reference: m.payment_reference,
        createdAt: m.created_at,
      };
    });

    const orders: AdminTransaction[] = ((orderRes.data as any[]) || []).map((o) => {
      const user = unwrap(o.user) as { full_name?: string; email?: string } | undefined;
      return {
        id: o.id,
        kind: o.order_type === 'reseller' ? 'reseller' : 'invitation',
        userName: user?.full_name || '—',
        userEmail: user?.email || '',
        description: o.order_type === 'reseller' ? 'Langganan Reseller' : 'Undangan Digital',
        amount: Number(o.amount),
        paymentMethod: METHOD_LABEL[o.payment_method] || o.payment_method,
        status: o.status === 'approved' ? 'paid' : o.status === 'rejected' ? 'rejected' : 'pending',
        reference: null,
        createdAt: o.created_at,
      };
    });

    return [...memberships, ...orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  computeStats(users: AdminUserRecord[], transactions: AdminTransaction[]): AdminStats {
    const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
    const paid = transactions.filter((t) => t.status === 'paid');
    const active = users.filter(isMembershipActive);
    return {
      totalUsers: users.length,
      totalIkhwan: users.filter((u) => u.gender === 'male').length,
      totalAkhwat: users.filter((u) => u.gender === 'female').length,
      newUsers7d: users.filter((u) => new Date(u.created_at).getTime() > weekAgo).length,
      unconfirmedEmail: users.filter((u) => !u.email_confirmed_at).length,
      verifiedUsers: users.filter((u) => u.is_verified).length,
      premiumActive: active.filter((u) => u.membership_tier !== 'free_trial').length,
      freeTrialActive: active.filter((u) => u.membership_tier === 'free_trial').length,
      totalRevenue: paid.reduce((sum, t) => sum + t.amount, 0),
      paidTransactions: paid.length,
    };
  },
};
