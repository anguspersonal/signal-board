-- ========================================
-- Migration: Cleanup duplicate FK + add indexes
-- ========================================

-- 🗑 Remove duplicate foreign key from `users` table
ALTER TABLE public.users 
DROP CONSTRAINT IF EXISTS users_id_fkey;

-- 🛠 Add composite indexes for performance
CREATE INDEX IF NOT EXISTS idx_startups_user_id_created_at 
    ON public.startups(user_id, created_at);

CREATE INDEX IF NOT EXISTS idx_startup_ratings_startup_id_user_id 
    ON public.startup_ratings(startup_id, user_id);

CREATE INDEX IF NOT EXISTS idx_startup_engagements_startup_id_created_at 
    ON public.startup_engagements(startup_id, created_at);

-- ✅ Optional: Add index for role-based access lookups
CREATE INDEX IF NOT EXISTS idx_startup_access_user_id_role 
    ON public.startup_access(user_id, role);

-- 📊 Optional: Add index for ratings by dimension
CREATE INDEX IF NOT EXISTS idx_startup_ratings_startup_id_dimension 
    ON public.startup_ratings(startup_id, dimension);
