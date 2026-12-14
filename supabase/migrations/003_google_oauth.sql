-- ==============================================================================
-- 003 — Google Sign-In support
-- Pengguna OAuth (Google) tidak mengisi form pendaftaran, sehingga gender, tahun
-- lahir, dan domisili belum diketahui. Profil mereka ditandai belum lengkap dan
-- aplikasi mengarahkan ke halaman "Lengkapi Profil" sebelum bisa memakai fitur.
-- ==============================================================================

ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS profile_completed BOOLEAN NOT NULL DEFAULT TRUE;

CREATE OR REPLACE FUNCTION public.handle_new_user_signup()
RETURNS TRIGGER AS $$
DECLARE
    meta JSONB := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
    user_gender TEXT;
    user_full_name TEXT;
    user_city TEXT;
    user_province TEXT;
    user_birth_year INTEGER;
    is_complete BOOLEAN;
BEGIN
    -- Form pendaftaran email selalu mengirim gender; OAuth tidak.
    is_complete := (meta->>'gender') IN ('male', 'female');

    user_full_name := COALESCE(NULLIF(meta->>'full_name', ''), NULLIF(meta->>'name', ''), 'Hamba Allah');
    user_gender := CASE WHEN is_complete THEN meta->>'gender' ELSE 'female' END; -- placeholder sampai dilengkapi
    user_city := COALESCE(NULLIF(meta->>'city', ''), '-');
    user_province := COALESCE(NULLIF(meta->>'province', ''), '-');
    user_birth_year := COALESCE((meta->>'birth_year')::INTEGER, 2000);

    INSERT INTO public.profiles (
        id, email, full_name, display_name, gender, birth_year, city, province,
        occupation, education, bio, avatar_url, role, privacy_level, profile_completed
    ) VALUES (
        NEW.id,
        NEW.email,
        user_full_name,
        COALESCE(meta->>'display_name', split_part(user_full_name, ' ', 1)),
        user_gender,
        user_birth_year,
        user_city,
        user_province,
        meta->>'occupation',
        meta->>'education',
        meta->>'bio',
        COALESCE(meta->>'avatar_url', meta->>'picture'),
        'member',
        'public',
        is_complete
    );

    INSERT INTO public.memberships (
        user_id, tier, status, price, starts_at, expires_at,
        can_create_cv, can_send_taaruf, can_access_premium
    ) VALUES (
        NEW.id, 'free_trial', 'active', 0, now(), now() + INTERVAL '7 days',
        TRUE, FALSE, FALSE
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
