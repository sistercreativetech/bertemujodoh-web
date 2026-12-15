-- ==============================================================================
-- 005 — Harga baru, kuota reseller, dan pendaftaran tanpa verifikasi email
-- ==============================================================================
-- Harga:
--   * Undangan sendiri            : Rp 45.000 sekali bayar (bisa diedit & dipakai ulang)
--   * Paket Reseller              : Rp 99.000 sekali bayar (aktif selamanya)
--       - 3 undangan pertama gratis (link standar), berikutnya Rp 35.000 / undangan
--   * Tambahan subdomain          : Rp 50.000
--   * Tambahan domain sendiri     : Rp 250.000
-- Semua angka bisa diubah admin di Admin → Pesanan Undangan.
-- ==============================================================================

-- 1. Harga baru (menimpa nilai lama, kolom lain seperti rekening tetap)
UPDATE public.app_settings
SET value = value || jsonb_build_object(
        'invitation_price', 45000,
        'subdomain_price', 50000,
        'custom_domain_price', 250000,
        'reseller_price', 99000,
        'reseller_free_quota', 3,
        'reseller_invitation_price', 35000
    ),
    updated_at = now()
WHERE key = 'payment';

-- 2. Tandai pesanan yang memakai kuota gratis reseller
ALTER TABLE public.invitation_orders
    ADD COLUMN IF NOT EXISTS uses_free_quota BOOLEAN NOT NULL DEFAULT false;

-- 3. Hitung harga di server
CREATE OR REPLACE FUNCTION public.handle_new_order()
RETURNS TRIGGER AS $$
DECLARE
    settings JSONB;
    free_quota INTEGER;
    free_used INTEGER;
    base_price INTEGER;
    domain_price INTEGER;
BEGIN
    SELECT value INTO settings FROM public.app_settings WHERE key = 'payment';

    NEW.status := 'pending';
    NEW.admin_note := NULL;
    NEW.result_url := NULL;
    NEW.reviewed_by := NULL;
    NEW.reviewed_at := NULL;
    NEW.uses_free_quota := false;

    IF NEW.order_type = 'invitation' THEN
        IF NEW.invitation_id IS NULL OR NOT EXISTS (
            SELECT 1 FROM public.invitations WHERE id = NEW.invitation_id AND user_id = NEW.user_id
        ) THEN
            RAISE EXCEPTION 'Undangan tidak ditemukan atau bukan milik Anda.';
        END IF;

        domain_price := CASE NEW.domain_type
            WHEN 'subdomain' THEN COALESCE((settings->>'subdomain_price')::INTEGER, 50000)
            WHEN 'custom' THEN COALESCE((settings->>'custom_domain_price')::INTEGER, 250000)
            ELSE 0 END;

        IF public.is_active_reseller(NEW.user_id) THEN
            free_quota := COALESCE((settings->>'reseller_free_quota')::INTEGER, 3);
            SELECT count(*) INTO free_used FROM public.invitation_orders
            WHERE user_id = NEW.user_id AND uses_free_quota AND status <> 'rejected';

            IF free_used < free_quota THEN
                NEW.uses_free_quota := true;
                base_price := 0;
            ELSE
                base_price := COALESCE((settings->>'reseller_invitation_price')::INTEGER, 35000);
            END IF;
        ELSE
            base_price := COALESCE((settings->>'invitation_price')::INTEGER, 45000);
        END IF;

        NEW.amount := base_price + domain_price;
        IF NEW.amount = 0 THEN
            NEW.payment_method := 'reseller_quota';
        ELSIF NEW.payment_method = 'reseller_quota' THEN
            NEW.payment_method := 'bank';
        END IF;

    ELSE
        IF NEW.payment_method = 'reseller_quota' THEN
            RAISE EXCEPTION 'Metode pembayaran tidak valid.';
        END IF;
        NEW.invitation_id := NULL;
        NEW.domain_type := NULL;
        NEW.amount := COALESCE((settings->>'reseller_price')::INTEGER, 99000);
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4. Paket reseller sekali bayar: aktif selamanya setelah disetujui
CREATE OR REPLACE FUNCTION public.admin_review_order(
    p_order_id UUID,
    p_approve BOOLEAN,
    p_admin_note TEXT DEFAULT NULL,
    p_result_url TEXT DEFAULT NULL,
    p_custom_domain TEXT DEFAULT NULL
)
RETURNS public.invitation_orders AS $$
DECLARE
    o public.invitation_orders;
BEGIN
    IF NOT public.is_admin() THEN
        RAISE EXCEPTION 'Hanya admin yang dapat meninjau pesanan.';
    END IF;

    SELECT * INTO o FROM public.invitation_orders WHERE id = p_order_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pesanan tidak ditemukan.';
    END IF;

    UPDATE public.invitation_orders SET
        status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,
        admin_note = p_admin_note,
        result_url = p_result_url,
        reviewed_by = auth.uid(),
        reviewed_at = now()
    WHERE id = p_order_id
    RETURNING * INTO o;

    IF o.order_type = 'invitation' AND o.invitation_id IS NOT NULL THEN
        IF p_approve THEN
            UPDATE public.invitations SET
                status = 'published',
                custom_domain = NULLIF(lower(trim(p_custom_domain)), ''),
                published_url = p_result_url,
                published_at = COALESCE(published_at, now())
            WHERE id = o.invitation_id;
        ELSE
            UPDATE public.invitations SET status = 'rejected'
            WHERE id = o.invitation_id AND status = 'pending';
        END IF;
    ELSIF o.order_type = 'reseller' AND p_approve THEN
        UPDATE public.reseller_brands SET active_until = now() + INTERVAL '100 years'
        WHERE user_id = o.user_id;
    END IF;

    RETURN o;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.admin_review_order(UUID, BOOLEAN, TEXT, TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_review_order(UUID, BOOLEAN, TEXT, TEXT, TEXT) TO authenticated;

-- Reseller yang sudah aktif (langganan bulanan lama) ikut jadi selamanya
UPDATE public.reseller_brands SET active_until = now() + INTERVAL '100 years'
WHERE active_until IS NOT NULL AND active_until > now();

-- 5. Tanpa verifikasi email: akun langsung terkonfirmasi saat mendaftar.
--    Matikan juga "Confirm email" di Supabase → Authentication → Sign In / Providers → Email
--    agar Supabase tidak mengirim email konfirmasi sama sekali.
CREATE OR REPLACE FUNCTION public.auto_confirm_email()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.email_confirmed_at IS NULL THEN
        NEW.email_confirmed_at := now();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trigger_auto_confirm_email ON auth.users;
CREATE TRIGGER trigger_auto_confirm_email BEFORE INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.auto_confirm_email();

-- Akun lama yang tertahan karena belum konfirmasi
UPDATE auth.users SET email_confirmed_at = now() WHERE email_confirmed_at IS NULL;
