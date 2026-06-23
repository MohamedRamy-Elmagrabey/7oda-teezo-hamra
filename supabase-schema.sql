-- ============================================================
-- اتحاد شباب الوطن - مصر  ·  Supabase Schema
-- Run this in Supabase SQL Editor (https://supabase.com/dashboard)
-- ============================================================

CREATE TABLE IF NOT EXISTS governorates (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  rank_1_id TEXT,
  rank_2_id TEXT,
  rank_3_id TEXT
);

INSERT INTO governorates (code, name) VALUES
  ('AL','الإسكندرية'),
  ('CA','القاهرة'),
  ('QB','القليوبية'),
  ('MN','المنوفية'),
  ('SS','جنوب سيناء')
ON CONFLICT (code) DO NOTHING;

CREATE TABLE IF NOT EXISTS members (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  national_id TEXT NOT NULL,
  phone TEXT,
  whatsapp TEXT,
  address TEXT,
  qualification TEXT,
  gov_code TEXT REFERENCES governorates(code),
  photo_url TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  total_score NUMERIC DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS evaluations (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  member_id TEXT REFERENCES members(member_id),
  score NUMERIC NOT NULL CHECK (score >= 0 AND score <= 100),
  notes TEXT,
  evaluator TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS news (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT,
  image_url TEXT,
  date TEXT,
  pinned BOOLEAN DEFAULT false,
  tags TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  date TEXT,
  location TEXT,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS applications (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name TEXT NOT NULL,
  national_id TEXT NOT NULL,
  phone TEXT,
  whatsapp TEXT,
  address TEXT,
  qualification TEXT,
  committee_id TEXT,
  gov_code TEXT,
  photo_url TEXT,
  experience TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS committees (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT DEFAULT 'fas fa-users',
  short_desc TEXT,
  full_desc TEXT,
  sort_order INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS leaders (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  committee_id TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('president','vp')),
  name TEXT DEFAULT '',
  role TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  image TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS coordinator (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  type TEXT UNIQUE NOT NULL CHECK (type IN ('president','vp')),
  name TEXT DEFAULT '',
  role TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  image TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS admin_roles (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL DEFAULT 'hr',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS login_log (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email TEXT,
  role TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Default committees
INSERT INTO committees (id, name, icon, short_desc, full_desc, sort_order) VALUES
  ('c1','الشباب والرياضة','fas fa-running','دعم الأنشطة الرياضية','',1),
  ('c2','الإعلام','fas fa-bullhorn','التغطية الإعلامية والنشر','',2),
  ('c3','التنمية البشرية','fas fa-chart-line','تطوير المهارات الشخصية','',3),
  ('c4','العلاقات العامة','fas fa-handshake','التواصل والعلاقات','',4),
  ('c5','العمل الجماعي والتطوعي','fas fa-hands-helping','تنظيم العمل التطوعي','',5),
  ('c6','المشروعات','fas fa-project-diagram','دعم المشروعات الصغيرة','',6)
ON CONFLICT (id) DO NOTHING;

-- Index for fast search by member_id
CREATE INDEX idx_members_member_id ON members(member_id);
CREATE INDEX idx_evaluations_member_id ON evaluations(member_id);

-- Enable Row Level Security (read-only anon)
ALTER TABLE governorates ENABLE ROW LEVEL SECURITY;
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE news ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE committees ENABLE ROW LEVEL SECURITY;
ALTER TABLE leaders ENABLE ROW LEVEL SECURITY;
ALTER TABLE coordinator ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_log ENABLE ROW LEVEL SECURITY;

-- Allow anon read on governorates, news, events
CREATE POLICY "anon read governorates" ON governorates FOR SELECT USING (true);
CREATE POLICY "anon read news" ON news FOR SELECT USING (true);
CREATE POLICY "anon read events" ON events FOR SELECT USING (true);
CREATE POLICY "anon read members" ON members FOR SELECT USING (true);

-- Allow anon insert on applications and members
CREATE POLICY "anon insert applications" ON applications FOR INSERT WITH CHECK (true);
CREATE POLICY "anon insert members" ON members FOR INSERT WITH CHECK (true);

-- Allow anon insert evaluations
CREATE POLICY "anon insert evaluations" ON evaluations FOR INSERT WITH CHECK (true);

-- Allow anon update members (for score updates)
CREATE POLICY "anon update members" ON members FOR UPDATE USING (true) WITH CHECK (true);

-- Allow anon delete evaluations and events
CREATE POLICY "anon delete events" ON events FOR DELETE USING (true);

-- Allow anon read on committees, leaders, coordinator
CREATE POLICY "anon read committees" ON committees FOR SELECT USING (true);
CREATE POLICY "anon read leaders" ON leaders FOR SELECT USING (true);
CREATE POLICY "anon read coordinator" ON coordinator FOR SELECT USING (true);

-- Allow authenticated admin full access on admin_roles, login_log, committees, leaders, coordinator
CREATE POLICY "auth all admin_roles" ON admin_roles FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth all login_log" ON login_log FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth all committees" ON committees FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth all leaders" ON leaders FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "auth all coordinator" ON coordinator FOR ALL USING (auth.role() = 'authenticated');

-- ═══════════════════════════════════════════════════════════
-- بعد تشغيل SQL↑:
-- 1. Storage ← Create 3 buckets (public):
--    · member-photos
--    · event-images
--    · news-images
-- 2. لكل bucket ← Policies ← Allow INSERT + SELECT + DELETE للـ anon
-- 3. Authentication ← Add User (للأدمن dashboard)
-- 4. أدخل البريد بتاعك في admin_roles:
--    INSERT INTO admin_roles (email, role) VALUES ('your-email@gmail.com', 'admin');
-- ═══════════════════════════════════════════════════════════
