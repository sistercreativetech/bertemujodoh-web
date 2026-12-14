-- ==============================================================================
-- 004 — Admin console: data pengguna asli & aksi admin
-- Semua fungsi SECURITY DEFINER memeriksa is_admin() sehingga aman dipanggil
-- dari browser (anon key).
-- ==============================================================================

-- Admin boleh mengubah profil siapa pun (verifikasi & role). Trigger
-- protect_profile_privileges tetap mencegah non-admin mengubah role/is_verified.
DROP POLICY IF EXISTS "Admins can update any profile" ON public.profiles;
CREATE POLICY "Admins can update any profile" ON public.profiles
    FOR UPDATE USING (public.is_admin());

-- ------------------------------------------------------------------------------
-- Daftar pengguna + status akun (auth.users) + membership terbaru
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_list_users()
RETURNS TABLE (
    id UUID,
    email TEXT,
    full_name TEXT,
    gender TEXT,
    birth_year INTEGER,
    city TEXT,
    province TEXT,
    occupation TEXT,
    role TEXT,
    is_verified BOOLEAN,
    created_at TIMESTAMPTZ,
    email_confirmed_at TIMESTAMPTZ,
    last_sign_in_at TIMESTAMPTZ,
    is_banned BOOLEAN,
    membership_tier TEXT,
    membership_status TEXT,
    membership_expires_at TIMESTAMPTZ,
    invitation_count BIGINT
) AS $$
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Hanya admin yang dapat mengakses data pengguna.';
    END IF;

    RETURN QUERY
    SELECT
        p.id, p.email, p.full_name, p.gender, p.birth_year, p.city, p.province, p.occupation,
        p.role, p.is_verified, p.created_at,
        u.email_confirmed_at, u.last_sign_in_at,
        (u.banned_until IS NOT NULL AND u.banned_until > now()) AS is_banned,
        m.tier, m.status, m.expires_at,
        (SELECT count(*) FROM public.invitations i WHERE i.user_id = p.id) AS invitation_count
    FROM public.profiles p
    JOIN auth.users u ON u.id = p.id
    LEFT JOIN LATERAL (
        SELECT mm.tier, mm.status, mm.expires_at
        FROM public.memberships mm
        WHERE mm.user_id = p.id
        ORDER BY mm.created_at DESC
        LIMIT 1
    ) m ON TRUE
    ORDER BY p.created_at DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public STABLE;

-- ------------------------------------------------------------------------------
-- Bekukan / buka akun (memblokir login & refresh token di Supabase Auth)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_set_user_ban(p_user_id UUID, p_banned BOOLEAN)
RETURNS VOID AS $$
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Hanya admin yang dapat membekukan akun.';
    END IF;
    IF p_user_id = auth.uid() THEN
        RAISE EXCEPTION 'Anda tidak dapat membekukan akun sendiri.';
    END IF;

    UPDATE auth.users
    SET banned_until = CASE WHEN p_banned THEN 'infinity'::timestamptz ELSE NULL END
    WHERE id = p_user_id;

    IF p_banned THEN
        DELETE FROM auth.sessions WHERE user_id = p_user_id;
        DELETE FROM auth.refresh_tokens WHERE user_id = p_user_id::text;
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- Aktifkan paket membership secara manual (setelah pembayaran dicek admin)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_set_membership(
    p_user_id UUID,
    p_tier TEXT,
    p_payment_note TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
    v_days INTEGER;
    v_price NUMERIC;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Hanya admin yang dapat mengubah paket.';
    END IF;

    CASE p_tier
        WHEN 'free_trial' THEN v_days := 7;   v_price := 0;
        WHEN '1_month'    THEN v_days := 30;  v_price := 19000;
        WHEN '6_months'   THEN v_days := 180; v_price := 89000;
        WHEN '12_months'  THEN v_days := 365; v_price := 149000;
        ELSE RAISE EXCEPTION 'Paket tidak valid: %', p_tier;
    END CASE;

    -- Tutup paket aktif sebelumnya
    UPDATE public.memberships
    SET status = 'cancelled', updated_at = now()
    WHERE user_id = p_user_id AND status = 'active';

    INSERT INTO public.memberships (
        user_id, tier, status, price, starts_at, expires_at,
        can_create_cv, can_send_taaruf, can_access_premium,
        payment_method, payment_reference
    ) VALUES (
        p_user_id, p_tier, 'active', v_price, now(), now() + make_interval(days => v_days),
        TRUE, p_tier <> 'free_trial', p_tier <> 'free_trial',
        'manual_admin', NULLIF(p_payment_note, '')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.admin_list_users() FROM public, anon;
REVOKE ALL ON FUNCTION public.admin_set_user_ban(UUID, BOOLEAN) FROM public, anon;
REVOKE ALL ON FUNCTION public.admin_set_membership(UUID, TEXT, TEXT) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_user_ban(UUID, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_membership(UUID, TEXT, TEXT) TO authenticated;
