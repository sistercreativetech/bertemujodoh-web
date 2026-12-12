-- ==============================================================================
-- BERTEMUJODOH.MY.ID — UNDANGAN DIGITAL, PESANAN, RESELLER (PHASE 2)
-- ==============================================================================
-- Alur:
-- 1. Member membuat undangan (status 'draft'): hanya pemilik & admin yang bisa melihat.
-- 2. Member menekan "Terbitkan": membuat baris di invitation_orders
--    (transfer bank / QRIS, bukti transfer opsional). Undangan otomatis jadi 'pending'.
-- 3. Admin menyetujui lewat fungsi admin_review_order(): undangan jadi 'published',
--    domain/URL hasil disimpan, dan member melihat hasilnya di dashboard (+ email dari admin).
-- 4. Paket Reseller (Undangan Builder) Rp 50.000/bulan: disetujui admin, aktif 30 hari.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. APP SETTINGS (rekening, QRIS, harga, kontak admin) — dapat diubah admin
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.app_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.app_settings (key, value) VALUES (
    'payment',
    jsonb_build_object(
        'bank_name', 'Bank Syariah Indonesia (BSI)',
        'account_number', '',
        'account_holder', '',
        'qris_image_url', '',
        'admin_whatsapp', '',
        'admin_email', '',
        'invitation_price', 99000,
        'custom_domain_price', 150000,
        'reseller_price', 50000
    )
) ON CONFLICT (key) DO NOTHING;

ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Settings readable by everyone" ON public.app_settings FOR SELECT USING (true);
CREATE POLICY "Settings writable by admin" ON public.app_settings FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- ------------------------------------------------------------------------------
-- 2. RESELLER BRANDS (Undangan Builder white-label)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reseller_brands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
    brand_name TEXT NOT NULL,
    logo_url TEXT,
    whatsapp TEXT,
    website TEXT,
    active_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.reseller_brands ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Brands readable by everyone" ON public.reseller_brands FOR SELECT USING (true);
CREATE POLICY "Owner inserts own brand" ON public.reseller_brands FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owner or admin updates brand" ON public.reseller_brands FOR UPDATE USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Admin deletes brand" ON public.reseller_brands FOR DELETE USING (public.is_admin());

-- Only admin (via admin_review_order) may change active_until
CREATE OR REPLACE FUNCTION public.protect_reseller_brand()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT public.is_admin() THEN
        IF TG_OP = 'INSERT' THEN
            NEW.active_until := NULL;
        ELSE
            NEW.active_until := OLD.active_until;
            NEW.user_id := OLD.user_id;
        END IF;
    END IF;
    NEW.updated_at := now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trigger_protect_reseller_brand ON public.reseller_brands;
CREATE TRIGGER trigger_protect_reseller_brand BEFORE INSERT OR UPDATE ON public.reseller_brands
FOR EACH ROW EXECUTE FUNCTION public.protect_reseller_brand();

CREATE OR REPLACE FUNCTION public.is_active_reseller(uid UUID)
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.reseller_brands
        WHERE user_id = uid AND active_until IS NOT NULL AND active_until > now()
    );
$$ LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE;

-- ------------------------------------------------------------------------------
-- 3. INVITATIONS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    brand_id UUID REFERENCES public.reseller_brands(id) ON DELETE SET NULL,
    slug TEXT NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{2,60}$'),
    theme TEXT NOT NULL DEFAULT 'estetik',
    content JSONB NOT NULL DEFAULT '{}'::jsonb,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending', 'published', 'rejected')),
    custom_domain TEXT UNIQUE,
    published_url TEXT,
    published_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invitations_user ON public.invitations(user_id);
CREATE INDEX IF NOT EXISTS idx_invitations_status ON public.invitations(status);

ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published invitations are public" ON public.invitations FOR SELECT
    USING (status = 'published' OR auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Members create own invitations" ON public.invitations FOR INSERT
    WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Owner or admin updates invitation" ON public.invitations FOR UPDATE
    USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Owner or admin deletes invitation" ON public.invitations FOR DELETE
    USING (auth.uid() = user_id OR public.is_admin());

-- Members cannot publish themselves or assign domains: only admin can.
CREATE OR REPLACE FUNCTION public.protect_invitation_status()
RETURNS TRIGGER AS $$
BEGIN
    IF NOT public.is_admin() THEN
        IF TG_OP = 'INSERT' THEN
            NEW.status := 'draft';
            NEW.custom_domain := NULL;
            NEW.published_url := NULL;
            NEW.published_at := NULL;
        ELSE
            -- Only allowed transition: draft/rejected -> pending, while a pending order exists
            IF NOT (NEW.status = 'pending' AND OLD.status IN ('draft', 'rejected') AND EXISTS (
                SELECT 1 FROM public.invitation_orders
                WHERE invitation_id = OLD.id AND status = 'pending'
            )) THEN
                NEW.status := OLD.status;
            END IF;
            NEW.custom_domain := OLD.custom_domain;
            NEW.published_url := OLD.published_url;
            NEW.published_at := OLD.published_at;
            NEW.user_id := OLD.user_id;
        END IF;
        -- brand_id must belong to the member's own brand
        IF NEW.brand_id IS NOT NULL AND NOT EXISTS (
            SELECT 1 FROM public.reseller_brands WHERE id = NEW.brand_id AND user_id = auth.uid()
        ) THEN
            NEW.brand_id := NULL;
        END IF;
    END IF;
    NEW.updated_at := now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trigger_protect_invitation_status ON public.invitations;
CREATE TRIGGER trigger_protect_invitation_status BEFORE INSERT OR UPDATE ON public.invitations
FOR EACH ROW EXECUTE FUNCTION public.protect_invitation_status();

-- ------------------------------------------------------------------------------
-- 4. RSVP & UCAPAN TAMU
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invitation_rsvps (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invitation_id UUID NOT NULL REFERENCES public.invitations(id) ON DELETE CASCADE,
    name TEXT NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
    attendance TEXT NOT NULL CHECK (attendance IN ('hadir', 'tidak', 'ragu')),
    guest_count INTEGER NOT NULL DEFAULT 1 CHECK (guest_count BETWEEN 1 AND 10),
    message TEXT CHECK (char_length(message) <= 500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rsvps_invitation ON public.invitation_rsvps(invitation_id, created_at DESC);

ALTER TABLE public.invitation_rsvps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "RSVPs visible on published invitations" ON public.invitation_rsvps FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.invitations i WHERE i.id = invitation_id
            AND (i.status = 'published' OR i.user_id = auth.uid() OR public.is_admin()))
);
CREATE POLICY "Guests can RSVP on published invitations" ON public.invitation_rsvps FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM public.invitations i WHERE i.id = invitation_id AND i.status = 'published')
);
CREATE POLICY "Owner or admin deletes RSVP" ON public.invitation_rsvps FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.invitations i WHERE i.id = invitation_id
            AND (i.user_id = auth.uid() OR public.is_admin()))
);

-- ------------------------------------------------------------------------------
-- 5. ORDERS (Penerbitan undangan & langganan reseller)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invitation_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    order_type TEXT NOT NULL CHECK (order_type IN ('invitation', 'reseller')),
    invitation_id UUID REFERENCES public.invitations(id) ON DELETE SET NULL,
    domain_type TEXT CHECK (domain_type IN ('path', 'subdomain', 'custom')),
    requested_domain TEXT,
    amount INTEGER NOT NULL DEFAULT 0 CHECK (amount >= 0),
    payment_method TEXT NOT NULL CHECK (payment_method IN ('bank', 'qris', 'reseller_quota')),
    proof_path TEXT,
    contact_email TEXT NOT NULL,
    contact_whatsapp TEXT,
    notes TEXT CHECK (char_length(notes) <= 1000),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    admin_note TEXT,
    result_url TEXT,
    reviewed_by UUID REFERENCES public.profiles(id),
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON public.invitation_orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.invitation_orders(status, created_at DESC);

ALTER TABLE public.invitation_orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owner or admin reads orders" ON public.invitation_orders FOR SELECT
    USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Members create own orders" ON public.invitation_orders FOR INSERT
    WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admin updates orders" ON public.invitation_orders FOR UPDATE
    USING (public.is_admin());

-- On new order: force pending, compute price server-side, move invitation to 'pending'.
CREATE OR REPLACE FUNCTION public.handle_new_order()
RETURNS TRIGGER AS $$
DECLARE
    settings JSONB;
BEGIN
    SELECT value INTO settings FROM public.app_settings WHERE key = 'payment';

    NEW.status := 'pending';
    NEW.admin_note := NULL;
    NEW.result_url := NULL;
    NEW.reviewed_by := NULL;
    NEW.reviewed_at := NULL;

    IF NEW.order_type = 'invitation' THEN
        IF NEW.invitation_id IS NULL OR NOT EXISTS (
            SELECT 1 FROM public.invitations WHERE id = NEW.invitation_id AND user_id = NEW.user_id
        ) THEN
            RAISE EXCEPTION 'Undangan tidak ditemukan atau bukan milik Anda.';
        END IF;

        IF public.is_active_reseller(NEW.user_id) THEN
            NEW.payment_method := 'reseller_quota';
            NEW.amount := 0;
        ELSE
            IF NEW.payment_method = 'reseller_quota' THEN
                RAISE EXCEPTION 'Paket reseller Anda belum aktif.';
            END IF;
            NEW.amount := COALESCE((settings->>'invitation_price')::INTEGER, 99000)
                + CASE WHEN NEW.domain_type = 'custom'
                       THEN COALESCE((settings->>'custom_domain_price')::INTEGER, 0) ELSE 0 END;
        END IF;

    ELSE
        IF NEW.payment_method = 'reseller_quota' THEN
            RAISE EXCEPTION 'Metode pembayaran tidak valid.';
        END IF;
        NEW.invitation_id := NULL;
        NEW.amount := COALESCE((settings->>'reseller_price')::INTEGER, 50000);
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trigger_handle_new_order ON public.invitation_orders;
CREATE TRIGGER trigger_handle_new_order BEFORE INSERT ON public.invitation_orders
FOR EACH ROW EXECUTE FUNCTION public.handle_new_order();

CREATE OR REPLACE FUNCTION public.after_new_order()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.order_type = 'invitation' AND NEW.invitation_id IS NOT NULL THEN
        UPDATE public.invitations SET status = 'pending'
        WHERE id = NEW.invitation_id AND status IN ('draft', 'rejected');
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS trigger_after_new_order ON public.invitation_orders;
CREATE TRIGGER trigger_after_new_order AFTER INSERT ON public.invitation_orders
FOR EACH ROW EXECUTE FUNCTION public.after_new_order();

-- Admin approves / rejects an order in one call.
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
        UPDATE public.reseller_brands SET
            active_until = GREATEST(COALESCE(active_until, now()), now()) + INTERVAL '30 days'
        WHERE user_id = o.user_id;
    END IF;

    RETURN o;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

REVOKE ALL ON FUNCTION public.admin_review_order(UUID, BOOLEAN, TEXT, TEXT, TEXT) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_review_order(UUID, BOOLEAN, TEXT, TEXT, TEXT) TO authenticated;

-- ------------------------------------------------------------------------------
-- 6. STORAGE BUCKETS
-- ------------------------------------------------------------------------------
-- invitation-media : publik (foto cover, galeri, musik, QRIS admin). Path: <user_id>/...
-- payment-proofs   : privat (bukti transfer). Path: <user_id>/...
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('invitation-media', 'invitation-media', true, 10485760,
        ARRAY['image/jpeg','image/png','image/webp','image/gif','audio/mpeg','audio/mp4','audio/ogg','audio/wav'])
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('payment-proofs', 'payment-proofs', false, 5242880,
        ARRAY['image/jpeg','image/png','image/webp','application/pdf'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Members upload own media" ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'invitation-media' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin()));
CREATE POLICY "Members update own media" ON storage.objects FOR UPDATE TO authenticated
    USING (bucket_id = 'invitation-media' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin()));
CREATE POLICY "Members delete own media" ON storage.objects FOR DELETE TO authenticated
    USING (bucket_id = 'invitation-media' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin()));

CREATE POLICY "Members upload own payment proof" ON storage.objects FOR INSERT TO authenticated
    WITH CHECK (bucket_id = 'payment-proofs' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Owner or admin reads payment proof" ON storage.objects FOR SELECT TO authenticated
    USING (bucket_id = 'payment-proofs' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin()));
