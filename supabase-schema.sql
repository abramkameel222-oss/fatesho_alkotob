-- =====================================================================
-- فتشوا الكتب — إعداد Supabase (يُلصق مرة واحدة في SQL Editor ثم Run)
-- ينشئ الجداول والفهارس وحاويات التخزين وسياسات الوصول.
-- آمن للتشغيل أكثر من مرة (IF NOT EXISTS / ON CONFLICT DO NOTHING).
-- ملحوظة: خادم الموقع يتصل بقاعدة البيانات مباشرة (DATABASE_URL) ويرفع
-- الملفات بمفتاح service_role من السيرفر فقط، وكلاهما يتجاوز RLS.
-- سياسات RLS التالية تحمي الوصول المباشر عبر واجهة Supabase العامة (anon):
-- قراءة عامة للكتب المنشورة وملحقاتها فقط، ولا كتابة للعامة إطلاقًا.
-- =====================================================================

CREATE TABLE IF NOT EXISTS roles(id BIGSERIAL PRIMARY KEY, name TEXT UNIQUE, permissions TEXT DEFAULT '[]');
CREATE TABLE IF NOT EXISTS admin_users(id BIGSERIAL PRIMARY KEY, email TEXT UNIQUE, name TEXT, password_hash TEXT, role_id INTEGER REFERENCES roles(id), created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS authors(id BIGSERIAL PRIMARY KEY, name TEXT UNIQUE, bio TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS categories(id BIGSERIAL PRIMARY KEY, name TEXT, slug TEXT UNIQUE, parent_id INTEGER REFERENCES categories(id), icon TEXT DEFAULT '📚', image TEXT DEFAULT '', sort INTEGER DEFAULT 0, archived INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS tags(id BIGSERIAL PRIMARY KEY, name TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS books(
 id BIGSERIAL PRIMARY KEY, title TEXT, slug TEXT UNIQUE, author_id INTEGER REFERENCES authors(id),
 author_name TEXT DEFAULT '', short_desc TEXT DEFAULT '', description TEXT DEFAULT '',
 cover TEXT DEFAULT '', pdf TEXT DEFAULT '', pdf_size INTEGER DEFAULT 0, pages INTEGER DEFAULT 0,
 language TEXT DEFAULT 'العربية', publisher TEXT DEFAULT '', year INTEGER, status TEXT DEFAULT 'draft',
 source TEXT DEFAULT '', rights_owner TEXT DEFAULT '', license TEXT DEFAULT '', source_url TEXT DEFAULT '',
 rights_proof TEXT DEFAULT '', rights_status TEXT DEFAULT 'pending', featured INTEGER DEFAULT 0,
 editors_pick INTEGER DEFAULT 0, book_of_day INTEGER DEFAULT 0, comments_enabled INTEGER DEFAULT 1,
 views INTEGER DEFAULT 0, reads INTEGER DEFAULT 0, downloads INTEGER DEFAULT 0,
 created_at TIMESTAMPTZ DEFAULT now(), updated_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS book_categories(book_id INTEGER, category_id INTEGER, PRIMARY KEY(book_id,category_id));
CREATE TABLE IF NOT EXISTS book_tags(book_id INTEGER, tag_id INTEGER, PRIMARY KEY(book_id,tag_id));
CREATE TABLE IF NOT EXISTS copyright_records(id BIGSERIAL PRIMARY KEY, book_id INTEGER, source TEXT, owner TEXT, license TEXT, source_url TEXT, proof TEXT, status TEXT, created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS ratings(id BIGSERIAL PRIMARY KEY, book_id INTEGER, name TEXT, stars INTEGER, comment TEXT DEFAULT '', status TEXT DEFAULT 'pending', ip_hash TEXT DEFAULT '', created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS reports(id BIGSERIAL PRIMARY KEY, book_id INTEGER, type TEXT, message TEXT, email TEXT DEFAULT '', status TEXT DEFAULT 'open', created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS quotes(id BIGSERIAL PRIMARY KEY, text TEXT, book_title TEXT DEFAULT '', author TEXT DEFAULT '', page INTEGER, source TEXT DEFAULT '', show_date TEXT DEFAULT '', active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS site_settings(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS homepage_sections(id BIGSERIAL PRIMARY KEY, key TEXT UNIQUE, title TEXT, sort INTEGER, visible INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS ad_placements(id BIGSERIAL PRIMARY KEY, position TEXT UNIQUE, code TEXT DEFAULT '', visible INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS contact_messages(id BIGSERIAL PRIMARY KEY, name TEXT, email TEXT, subject TEXT, message TEXT, status TEXT DEFAULT 'new', created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS analytics_events(id BIGSERIAL PRIMARY KEY, type TEXT, book_id INTEGER, category_id INTEGER, visitor_hash TEXT DEFAULT '', created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS audit_logs(id BIGSERIAL PRIMARY KEY, admin_email TEXT, action TEXT, details TEXT DEFAULT '', created_at TIMESTAMPTZ DEFAULT now());
CREATE INDEX IF NOT EXISTS idx_books_status ON books(status);
CREATE INDEX IF NOT EXISTS idx_books_title ON books(title);
CREATE INDEX IF NOT EXISTS idx_events_type ON analytics_events(type, created_at);

-- ---------- حماية الصفوف RLS ----------
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE authors ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE books ENABLE ROW LEVEL SECURITY;
ALTER TABLE book_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE book_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE copyright_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE ratings ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE homepage_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE ad_placements ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- قراءة عامة محدودة (لا سياسات كتابة للعامة — الكتابة من السيرفر فقط)
DROP POLICY IF EXISTS public_read_published_books ON books;
CREATE POLICY public_read_published_books ON books FOR SELECT USING (status = 'published');
DROP POLICY IF EXISTS public_read_categories ON categories;
CREATE POLICY public_read_categories ON categories FOR SELECT USING (archived = 0);
DROP POLICY IF EXISTS public_read_authors ON authors;
CREATE POLICY public_read_authors ON authors FOR SELECT USING (true);
DROP POLICY IF EXISTS public_read_tags ON tags;
CREATE POLICY public_read_tags ON tags FOR SELECT USING (true);
DROP POLICY IF EXISTS public_read_book_categories ON book_categories;
CREATE POLICY public_read_book_categories ON book_categories FOR SELECT USING (true);
DROP POLICY IF EXISTS public_read_book_tags ON book_tags;
CREATE POLICY public_read_book_tags ON book_tags FOR SELECT USING (true);
DROP POLICY IF EXISTS public_read_approved_ratings ON ratings;
CREATE POLICY public_read_approved_ratings ON ratings FOR SELECT USING (status = 'approved');
DROP POLICY IF EXISTS public_read_quotes ON quotes;
CREATE POLICY public_read_quotes ON quotes FOR SELECT USING (active = 1);
DROP POLICY IF EXISTS public_read_sections ON homepage_sections;
CREATE POLICY public_read_sections ON homepage_sections FOR SELECT USING (visible = 1);
-- باقي الجداول (admin_users, reports, contact_messages, analytics_events,
-- audit_logs, copyright_records, site_settings, ad_placements, roles)
-- بلا أي سياسة عامة = مغلقة تمامًا أمام anon.

-- ---------- حاويات التخزين ----------
INSERT INTO storage.buckets (id, name, public)
VALUES ('book-files', 'book-files', true), ('covers', 'covers', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- قراءة عامة للملفات (الكتب المنشورة وأغلفتها)؛ الرفع/الحذف من السيرفر فقط
DROP POLICY IF EXISTS public_read_book_files ON storage.objects;
CREATE POLICY public_read_book_files ON storage.objects
  FOR SELECT USING (bucket_id IN ('book-files', 'covers'));

-- ضبط تسلسل الأدوار بعد البذور ذات الأرقام الثابتة في التطبيق
SELECT setval(pg_get_serial_sequence('roles', 'id'), GREATEST((SELECT COALESCE(MAX(id),1) FROM roles), 2));
