import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Download,
  Heart,
  Lock,
  MailCheck,
  MailWarning,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import { AdminInvitationOrders } from '@/components/admin/AdminInvitationOrders';
import {
  adminService,
  isMembershipActive,
  type AdminTransaction,
  type AdminUserRecord,
} from '@/services/adminService';
import { MEMBERSHIP_PLANS } from '@/services/membershipService';
import type { MembershipTier, Post, Role, TaarufRequest } from '@/types/database';

type Tab = 'users' | 'undangan' | 'moderation' | 'taaruf' | 'finance';
type PackageFilter = 'all' | 'premium' | 'free_trial' | 'expired';

const TIER_SHORT: Record<MembershipTier, string> = {
  free_trial: 'Free Trial',
  '1_month': '1 Bulan',
  '6_months': '6 Bulan',
  '12_months': '12 Bulan',
};

const fmtDate = (iso: string | null, withTime = false) =>
  iso
    ? new Date(iso).toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
      })
    : '—';

const fmtRelative = (iso: string | null) => {
  if (!iso) return 'Belum pernah';
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${Math.max(mins, 1)} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} hari lalu`;
  return fmtDate(iso);
};

const rupiah = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

const downloadUsersCsv = (users: AdminUserRecord[]) => {
  const header = [
    'Nama', 'Email', 'Gender', 'Tahun Lahir', 'Kota', 'Provinsi', 'Pekerjaan', 'Role', 'Terverifikasi',
    'Email Dikonfirmasi', 'Terakhir Login', 'Paket', 'Status Paket', 'Berlaku Sampai', 'Dibekukan', 'Tanggal Daftar',
  ];
  const rows = users.map((u) => [
    u.full_name, u.email, u.gender === 'male' ? 'Ikhwan' : 'Akhwat', u.birth_year, u.city, u.province,
    u.occupation || '', u.role, u.is_verified ? 'Ya' : 'Tidak', u.email_confirmed_at ? 'Ya' : 'Belum',
    u.last_sign_in_at || '', u.membership_tier ? TIER_SHORT[u.membership_tier] : '',
    isMembershipActive(u) ? 'Aktif' : 'Tidak aktif', u.membership_expires_at || '', u.is_banned ? 'Ya' : 'Tidak',
    u.created_at,
  ]);
  const csv = [header, ...rows]
    .map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `pengguna-bertemujodoh-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
};

// ------------------------------------------------------------------------------
// Modal kelola pengguna: detail, aktivasi paket, bekukan akun
// ------------------------------------------------------------------------------
const ManageUserModal: React.FC<{
  user: AdminUserRecord;
  isSelf: boolean;
  onClose: () => void;
  onDone: (message: string) => void;
}> = ({ user, isSelf, onClose, onDone }) => {
  const [tier, setTier] = useState<MembershipTier>('6_months');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmBan, setConfirmBan] = useState(false);

  const run = async (fn: () => Promise<void>, message: string) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      onDone(message);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan perubahan.');
      setBusy(false);
    }
  };

  const active = isMembershipActive(user);
  const age = new Date().getFullYear() - user.birth_year;

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4 overflow-y-auto" onClick={onClose}>
      <div
        className="bg-white rounded-2xl w-full max-w-lg p-6 space-y-5 shadow-2xl border border-[#F0E7E9] my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-bold text-base text-[#29252A]">{user.full_name}</h3>
            <p className="text-xs text-[#777078] break-all">{user.email}</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-neutral-100 text-[#777078]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs bg-[#FFF9FA] border border-[#F7E6EA] rounded-xl p-4">
          <dt className="text-[#777078]">Gender</dt>
          <dd className="font-semibold text-[#29252A]">{user.gender === 'male' ? 'Ikhwan' : 'Akhwat'}</dd>
          <dt className="text-[#777078]">Usia</dt>
          <dd className="font-semibold text-[#29252A]">{age} tahun ({user.birth_year})</dd>
          <dt className="text-[#777078]">Domisili</dt>
          <dd className="font-semibold text-[#29252A]">{user.city}, {user.province}</dd>
          <dt className="text-[#777078]">Pekerjaan</dt>
          <dd className="font-semibold text-[#29252A]">{user.occupation || '—'}</dd>
          <dt className="text-[#777078]">Mendaftar</dt>
          <dd className="font-semibold text-[#29252A]">{fmtDate(user.created_at, true)}</dd>
          <dt className="text-[#777078]">Email</dt>
          <dd className={`font-semibold ${user.email_confirmed_at ? 'text-emerald-700' : 'text-amber-700'}`}>
            {user.email_confirmed_at ? 'Sudah dikonfirmasi' : 'Belum dikonfirmasi'}
          </dd>
          <dt className="text-[#777078]">Terakhir login</dt>
          <dd className="font-semibold text-[#29252A]">{fmtRelative(user.last_sign_in_at)}</dd>
          <dt className="text-[#777078]">Paket</dt>
          <dd className="font-semibold text-[#29252A]">
            {user.membership_tier ? TIER_SHORT[user.membership_tier] : '—'}{' '}
            <span className={active ? 'text-emerald-700' : 'text-rose-600'}>
              ({active ? `s/d ${fmtDate(user.membership_expires_at)}` : 'tidak aktif'})
            </span>
          </dd>
          <dt className="text-[#777078]">Undangan dibuat</dt>
          <dd className="font-semibold text-[#29252A]">{user.invitation_count}</dd>
        </dl>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Aktivasi paket */}
        <div className="space-y-2">
          <h4 className="text-xs font-bold text-[#29252A]">Aktifkan Paket Membership</h4>
          <p className="text-[11px] text-[#777078]">
            Gunakan setelah pembayaran dicek. Paket aktif sebelumnya akan diganti dan masa berlaku dihitung mulai hari ini.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {(Object.keys(MEMBERSHIP_PLANS) as MembershipTier[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTier(t)}
                className={`p-2 rounded-xl border text-[11px] font-semibold text-center transition ${
                  tier === t ? 'border-[#A95570] bg-[#FFF0F3] text-[#A95570]' : 'border-[#F0E7E9] text-[#777078] hover:bg-[#FFF5F7]'
                }`}
              >
                {TIER_SHORT[t]}
                <span className="block text-[10px] font-normal">{rupiah(MEMBERSHIP_PLANS[t].price)}</span>
              </button>
            ))}
          </div>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan pembayaran (mis. Transfer BSI 14 Des, a.n. ...)"
            className="w-full px-3 py-2 rounded-xl border border-[#F0E7E9] text-xs focus:outline-none focus:border-[#A95570]"
          />
          <button
            disabled={busy}
            onClick={() =>
              run(
                () => adminService.setMembership(user.id, tier, note),
                `Paket ${TIER_SHORT[tier]} untuk ${user.full_name} berhasil diaktifkan.`
              )
            }
            className="w-full py-2.5 rounded-xl bg-[#A95570] text-white text-xs font-semibold hover:bg-[#92435b] disabled:opacity-50 flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Aktifkan Paket {TIER_SHORT[tier]}
          </button>
        </div>

        {/* Bekukan akun */}
        {!isSelf && (
          <div className="pt-4 border-t border-[#F0E7E9] space-y-2">
            <h4 className="text-xs font-bold text-[#29252A]">{user.is_banned ? 'Akun Dibekukan' : 'Bekukan Akun'}</h4>
            <p className="text-[11px] text-[#777078]">
              {user.is_banned
                ? 'Pengguna ini tidak bisa masuk. Buka pembekuan untuk mengizinkan login kembali.'
                : 'Pengguna akan langsung dikeluarkan dan tidak bisa masuk sampai pembekuan dibuka.'}
            </p>
            {user.is_banned ? (
              <button
                disabled={busy}
                onClick={() => run(() => adminService.setBanned(user.id, false), `Pembekuan akun ${user.full_name} dibuka.`)}
                className="w-full py-2.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                <Unlock className="w-3.5 h-3.5" /> Buka Pembekuan
              </button>
            ) : confirmBan ? (
              <div className="flex gap-2">
                <button
                  onClick={() => setConfirmBan(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#F0E7E9] text-xs font-semibold text-[#777078]"
                >
                  Batal
                </button>
                <button
                  disabled={busy}
                  onClick={() => run(() => adminService.setBanned(user.id, true), `Akun ${user.full_name} dibekukan.`)}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 disabled:opacity-50"
                >
                  Ya, Bekukan
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmBan(true)}
                className="w-full py-2.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100 flex items-center justify-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" /> Bekukan Akun
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// ------------------------------------------------------------------------------
// Halaman admin
// ------------------------------------------------------------------------------
export const AdminDashboardPage: React.FC = () => {
  const { profile } = useAuth();
  const isAdmin = profile?.role === 'admin';

  const [activeTab, setActiveTab] = useState<Tab>('users');
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [taarufRequests, setTaarufRequests] = useState<TaarufRequest[]>([]);
  const [transactions, setTransactions] = useState<AdminTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<'all' | 'male' | 'female'>('all');
  const [packageFilter, setPackageFilter] = useState<PackageFilter>('all');
  const [managing, setManaging] = useState<AdminUserRecord | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const showNotice = (type: 'ok' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 3500);
  };

  const refreshData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const results = await Promise.allSettled([
      adminService.getUsers(),
      adminService.getTransactions(),
      adminService.getPosts(),
      adminService.getTaarufRequests(),
    ]);
    const [u, t, p, r] = results;
    if (u.status === 'fulfilled') setUsers(u.value);
    if (t.status === 'fulfilled') setTransactions(t.value);
    if (p.status === 'fulfilled') setPosts(p.value);
    if (r.status === 'fulfilled') setTaarufRequests(r.value);
    const failed = results.find((x) => x.status === 'rejected') as PromiseRejectedResult | undefined;
    if (failed) setLoadError(failed.reason instanceof Error ? failed.reason.message : 'Sebagian data gagal dimuat.');
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isAdmin) refreshData();
  }, [isAdmin, refreshData]);

  const stats = useMemo(() => adminService.computeStats(users, transactions), [users, transactions]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const matchesSearch =
        !q ||
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q) ||
        (u.occupation || '').toLowerCase().includes(q);
      const matchesGender = genderFilter === 'all' || u.gender === genderFilter;
      const active = isMembershipActive(u);
      const matchesPackage =
        packageFilter === 'all' ||
        (packageFilter === 'premium' && active && u.membership_tier !== 'free_trial') ||
        (packageFilter === 'free_trial' && active && u.membership_tier === 'free_trial') ||
        (packageFilter === 'expired' && !active);
      return matchesSearch && matchesGender && matchesPackage;
    });
  }, [users, searchQuery, genderFilter, packageFilter]);

  const handleToggleVerification = async (u: AdminUserRecord) => {
    try {
      await adminService.setVerified(u.id, !u.is_verified);
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, is_verified: !u.is_verified } : x)));
      showNotice('ok', `${u.full_name} ${u.is_verified ? 'tidak lagi terverifikasi' : 'ditandai terverifikasi'}.`);
    } catch (e) {
      showNotice('error', e instanceof Error ? e.message : 'Gagal mengubah verifikasi.');
    }
  };

  const handleChangeRole = async (u: AdminUserRecord, role: Role) => {
    try {
      await adminService.setRole(u.id, role);
      setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, role } : x)));
      showNotice('ok', `Role ${u.full_name} diubah menjadi ${role}.`);
    } catch (e) {
      showNotice('error', e instanceof Error ? e.message : 'Gagal mengubah role.');
    }
  };

  const handleDeletePost = async (postId: string) => {
    try {
      await adminService.deletePost(postId);
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      showNotice('ok', 'Postingan berhasil dihapus.');
    } catch (e) {
      showNotice('error', e instanceof Error ? e.message : 'Gagal menghapus postingan.');
    }
  };

  if (!isAdmin) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200 shadow-sm">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h2 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#29252A]">
            Akses Khusus Administrator
          </h2>
          <p className="text-xs sm:text-sm text-[#777078] max-w-lg mx-auto leading-relaxed">
            Halaman ini hanya untuk admin. Anda masuk dengan role{' '}
            <span className="font-semibold text-[#A95570] uppercase">{profile?.role || 'Tamu'}</span>.
          </p>
        </div>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'users', label: `Pengguna (${users.length})`, icon: Users },
    { id: 'undangan', label: 'Pesanan Undangan', icon: CreditCard },
    { id: 'finance', label: `Transaksi (${transactions.length})`, icon: Wallet },
    { id: 'moderation', label: `Moderasi Feed (${posts.length})`, icon: ShieldAlert },
    { id: 'taaruf', label: `Taaruf (${taarufRequests.length})`, icon: Heart },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#F0E7E9]">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 uppercase tracking-wider">
              Admin
            </span>
            <span className="text-xs text-[#777078]">
              Masuk sebagai: <strong className="text-[#29252A]">{profile.full_name}</strong>
            </span>
          </div>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-[#29252A] mt-1">Dashboard Admin</h1>
        </div>
        <button
          onClick={refreshData}
          disabled={loading}
          className="px-3.5 py-2 rounded-xl border border-[#F0E7E9] bg-white text-xs font-semibold text-[#777078] hover:bg-[#FFF5F7] transition flex items-center gap-1.5 self-start sm:self-auto disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{loading ? 'Memuat...' : 'Refresh Data'}</span>
        </button>
      </div>

      {notice && (
        <div
          className={`p-3 border text-xs rounded-xl flex items-center gap-2 ${
            notice.type === 'ok' ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {notice.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          <span>{notice.text}</span>
        </div>
      )}

      {loadError && (
        <div className="p-3 bg-amber-50 border border-amber-200 text-amber-800 text-xs rounded-xl flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          <span>Sebagian data gagal dimuat: {loadError}</span>
        </div>
      )}

      {/* KPI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white p-5 rounded-2xl border border-[#F0E7E9] space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#777078] uppercase">Total Pengguna</span>
            <Users className="w-4 h-4 text-[#A95570]" />
          </div>
          <p className="text-2xl font-bold text-[#29252A] font-serif-editorial">{stats.totalUsers}</p>
          <div className="flex items-center gap-2 text-[10px] text-[#777078] pt-1">
            <span className="text-blue-600 font-semibold">{stats.totalIkhwan} Ikhwan</span>
            <span>•</span>
            <span className="text-pink-600 font-semibold">{stats.totalAkhwat} Akhwat</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#F0E7E9] space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#777078] uppercase">Pendaftar Baru</span>
            <UserPlus className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-2xl font-bold text-[#29252A] font-serif-editorial">{stats.newUsers7d}</p>
          <p className="text-[10px] text-[#777078] pt-1">
            7 hari terakhir • <span className="text-amber-700 font-semibold">{stats.unconfirmedEmail} belum konfirmasi email</span>
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#F0E7E9] space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#777078] uppercase">Member Premium Aktif</span>
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-[#29252A] font-serif-editorial">{stats.premiumActive}</p>
          <p className="text-[10px] text-[#777078] pt-1">{stats.freeTrialActive} dalam masa Free Trial</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#F0E7E9] space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-[#777078] uppercase">Total Pendapatan</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-emerald-700 font-serif-editorial">{rupiah(stats.totalRevenue)}</p>
          <p className="text-[10px] text-emerald-700 pt-1 font-medium">Dari {stats.paidTransactions} transaksi lunas</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-[#F0E7E9] overflow-x-auto pb-2 text-xs font-semibold">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition whitespace-nowrap ${
              activeTab === id ? 'bg-[#A95570] text-white' : 'text-[#777078] hover:bg-[#FFF5F7]'
            }`}
          >
            <Icon className="w-4 h-4" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {activeTab === 'undangan' && <AdminInvitationOrders />}

      {/* PENGGUNA */}
      {activeTab === 'users' && (
        <div className="bg-white rounded-2xl border border-[#F0E7E9] p-4 sm:p-6 space-y-4">
          <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
            <div className="relative w-full lg:w-72">
              <Search className="w-4 h-4 text-[#777078] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Cari nama, email, kota, pekerjaan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#F0E7E9] text-xs focus:outline-none focus:border-[#A95570]"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={genderFilter}
                onChange={(e) => setGenderFilter(e.target.value as 'all' | 'male' | 'female')}
                className="px-3 py-2 rounded-xl border border-[#F0E7E9] text-xs focus:outline-none bg-white"
              >
                <option value="all">Semua gender</option>
                <option value="male">Ikhwan</option>
                <option value="female">Akhwat</option>
              </select>
              <select
                value={packageFilter}
                onChange={(e) => setPackageFilter(e.target.value as PackageFilter)}
                className="px-3 py-2 rounded-xl border border-[#F0E7E9] text-xs focus:outline-none bg-white"
              >
                <option value="all">Semua paket</option>
                <option value="premium">Premium aktif</option>
                <option value="free_trial">Free Trial aktif</option>
                <option value="expired">Paket habis</option>
              </select>
              <button
                onClick={() => downloadUsersCsv(filteredUsers)}
                disabled={filteredUsers.length === 0}
                className="px-3 py-2 rounded-xl border border-[#F0E7E9] text-xs font-semibold text-[#777078] hover:bg-[#FFF5F7] flex items-center gap-1.5 disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5" /> Unduh CSV
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[#777078]">
            Menampilkan {filteredUsers.length} dari {users.length} pengguna, terbaru di atas.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFF5F7] text-[#777078] uppercase text-[10px] tracking-wider border-y border-[#F7E6EA]">
                <tr>
                  <th className="py-3 px-4">Pengguna</th>
                  <th className="py-3 px-3">Profil</th>
                  <th className="py-3 px-3">Status Akun</th>
                  <th className="py-3 px-3">Paket</th>
                  <th className="py-3 px-3">Role</th>
                  <th className="py-3 px-3">Verifikasi</th>
                  <th className="py-3 px-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E7E9]">
                {loading && users.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[#777078]">Memuat data pengguna...</td>
                  </tr>
                )}
                {!loading && filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-[#777078] italic">Tidak ada pengguna yang cocok.</td>
                  </tr>
                )}
                {filteredUsers.map((u) => {
                  const active = isMembershipActive(u);
                  const isSelf = u.id === profile.id;
                  return (
                    <tr key={u.id} className="hover:bg-neutral-50/60 transition align-top">
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#29252A] flex items-center gap-1.5">
                          <span>{u.full_name}</span>
                          {u.is_verified && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                          {u.is_banned && (
                            <span className="px-1.5 py-0.5 rounded text-[9px] bg-rose-100 text-rose-700 font-bold">Dibekukan</span>
                          )}
                        </div>
                        <span className="text-[11px] text-[#777078] break-all">{u.email}</span>
                        <span className="block text-[10px] text-[#A39BA2]">Daftar {fmtDate(u.created_at, true)}</span>
                      </td>

                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-semibold ${
                            u.gender === 'male' ? 'bg-blue-50 text-blue-700' : 'bg-pink-50 text-pink-700'
                          }`}
                        >
                          {u.gender === 'male' ? 'Ikhwan' : 'Akhwat'} • {new Date().getFullYear() - u.birth_year} th
                        </span>
                        <span className="block text-[10px] text-[#777078] mt-0.5">{u.city}, {u.province}</span>
                        {u.occupation && <span className="block text-[10px] text-[#A39BA2]">{u.occupation}</span>}
                      </td>

                      <td className="py-3 px-3">
                        {u.email_confirmed_at ? (
                          <span className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                            <MailCheck className="w-3 h-3" /> Email terkonfirmasi
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-[10px] font-semibold text-amber-700">
                            <MailWarning className="w-3 h-3" /> Belum konfirmasi
                          </span>
                        )}
                        <span className="block text-[10px] text-[#777078] mt-0.5">Login: {fmtRelative(u.last_sign_in_at)}</span>
                      </td>

                      <td className="py-3 px-3">
                        <span className="font-semibold text-[#29252A]">
                          {u.membership_tier ? TIER_SHORT[u.membership_tier] : '—'}
                        </span>
                        <span className={`block text-[10px] ${active ? 'text-emerald-700' : 'text-rose-600'}`}>
                          {active ? `s/d ${fmtDate(u.membership_expires_at)}` : 'Tidak aktif'}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        <select
                          value={u.role}
                          disabled={isSelf}
                          title={isSelf ? 'Anda tidak dapat mengubah role sendiri' : undefined}
                          onChange={(e) => handleChangeRole(u, e.target.value as Role)}
                          className="px-2 py-1 rounded-lg border border-[#F0E7E9] text-[11px] font-semibold bg-white disabled:opacity-60"
                        >
                          <option value="member">Member</option>
                          <option value="moderator">Moderator</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>

                      <td className="py-3 px-3">
                        <button
                          onClick={() => handleToggleVerification(u)}
                          className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold flex items-center gap-1 transition ${
                            u.is_verified
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-neutral-100 text-[#777078] hover:bg-neutral-200'
                          }`}
                        >
                          {u.is_verified ? (
                            <>
                              <UserCheck className="w-3 h-3" /> Terverifikasi
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3 h-3" /> Belum
                            </>
                          )}
                        </button>
                      </td>

                      <td className="py-3 px-3 text-right">
                        <button
                          onClick={() => setManaging(u)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FFF5F7] text-[#A95570] text-[11px] font-semibold hover:bg-[#FFE9EE] inline-flex items-center gap-1"
                        >
                          <Settings2 className="w-3.5 h-3.5" /> Kelola
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TRANSAKSI */}
      {activeTab === 'finance' && (
        <div className="bg-white rounded-2xl border border-[#F0E7E9] p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-sm text-[#29252A]">Riwayat Transaksi</h3>
              <p className="text-xs text-[#777078]">
                Paket membership berbayar dan pesanan undangan/reseller. Status pesanan undangan dikelola di tab Pesanan Undangan.
              </p>
            </div>
            <span className="text-xs font-bold text-emerald-700">Total lunas: {rupiah(stats.totalRevenue)}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFF5F7] text-[#777078] uppercase text-[10px] tracking-wider border-y border-[#F7E6EA]">
                <tr>
                  <th className="py-3 px-4">Waktu</th>
                  <th className="py-3 px-3">Anggota</th>
                  <th className="py-3 px-3">Item</th>
                  <th className="py-3 px-3">Metode</th>
                  <th className="py-3 px-3">Nominal</th>
                  <th className="py-3 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0E7E9]">
                {transactions.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[#777078] italic">
                      {loading ? 'Memuat...' : 'Belum ada transaksi.'}
                    </td>
                  </tr>
                )}
                {transactions.map((trx) => (
                  <tr key={`${trx.kind}-${trx.id}`} className="hover:bg-neutral-50/60 transition">
                    <td className="py-3 px-4 text-[11px] text-[#777078] whitespace-nowrap">{fmtDate(trx.createdAt, true)}</td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[#29252A]">{trx.userName}</div>
                      <div className="text-[10px] text-[#777078]">{trx.userEmail}</div>
                    </td>
                    <td className="py-3 px-3 font-medium text-[#29252A]">
                      {trx.description}
                      {trx.reference && <span className="block text-[10px] font-normal text-[#777078]">{trx.reference}</span>}
                    </td>
                    <td className="py-3 px-3 text-[11px] text-[#777078]">{trx.paymentMethod}</td>
                    <td className="py-3 px-3 font-bold text-emerald-700">{rupiah(trx.amount)}</td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          trx.status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : trx.status === 'rejected'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {trx.status === 'paid' ? 'Lunas' : trx.status === 'rejected' ? 'Ditolak' : 'Menunggu'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODERASI */}
      {activeTab === 'moderation' && (
        <div className="bg-white rounded-2xl border border-[#F0E7E9] p-4 sm:p-6 space-y-4">
          <div>
            <h3 className="font-bold text-sm text-[#29252A]">Moderasi Postingan Komunitas</h3>
            <p className="text-xs text-[#777078]">Hapus postingan yang melanggar adab, spam, atau tidak syar’i.</p>
          </div>
          <div className="space-y-3">
            {posts.length === 0 && (
              <p className="text-xs text-[#777078] italic text-center py-6">{loading ? 'Memuat...' : 'Belum ada postingan.'}</p>
            )}
            {posts.map((post) => (
              <div
                key={post.id}
                className="p-4 rounded-xl border border-[#F0E7E9] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-xs text-[#29252A]">{post.author?.full_name || 'Member'}</span>
                    <span className="text-[10px] text-[#777078]">{fmtDate(post.created_at, true)}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-neutral-100 text-neutral-600 font-semibold">
                      {post.likes_count} suka
                    </span>
                  </div>
                  <p className="text-xs text-[#29252A] leading-relaxed line-clamp-2">{post.content}</p>
                </div>
                <button
                  onClick={() => handleDeletePost(post.id)}
                  className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100 transition flex items-center gap-1 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Hapus
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAARUF */}
      {activeTab === 'taaruf' && (
        <div className="bg-white rounded-2xl border border-[#F0E7E9] p-4 sm:p-6 space-y-4">
          <div>
            <h3 className="font-bold text-sm text-[#29252A]">Pengawasan Taaruf</h3>
            <p className="text-xs text-[#777078]">Semua pengajuan taaruf antar anggota beserta kontak wali.</p>
          </div>
          <div className="space-y-3">
            {taarufRequests.length === 0 && (
              <p className="text-xs text-[#777078] italic text-center py-6">
                {loading ? 'Memuat...' : 'Belum ada pengajuan taaruf.'}
              </p>
            )}
            {taarufRequests.map((req) => (
              <div key={req.id} className="p-4 rounded-xl border border-[#F0E7E9] space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-xs text-[#29252A]">{req.sender?.full_name || 'Pengirim'}</span>
                    <span className="text-[10px] text-[#777078]">mengajukan taaruf ke</span>
                    <span className="font-bold text-xs text-[#A95570]">{req.receiver?.full_name || 'Penerima'}</span>
                    <span className="text-[10px] text-[#A39BA2]">{fmtDate(req.created_at, true)}</span>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded font-bold uppercase ${
                      req.status === 'accepted'
                        ? 'bg-emerald-50 text-emerald-700'
                        : req.status === 'rejected' || req.status === 'cancelled'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {{ pending: 'Menunggu', accepted: 'Diterima', rejected: 'Ditolak', cancelled: 'Dibatalkan' }[req.status] ||
                      req.status}
                  </span>
                </div>
                {req.introduction_note && <p className="text-xs text-[#29252A] line-clamp-2">{req.introduction_note}</p>}
                <div className="p-2.5 bg-neutral-50 rounded-lg text-xs text-[#777078]">
                  <span className="font-semibold text-[#29252A]">Kontak wali: </span>
                  {req.wali_phone || '—'}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {managing && (
        <ManageUserModal
          user={managing}
          isSelf={managing.id === profile.id}
          onClose={() => setManaging(null)}
          onDone={(msg) => {
            setManaging(null);
            showNotice('ok', msg);
            refreshData();
          }}
        />
      )}
    </div>
  );
};
