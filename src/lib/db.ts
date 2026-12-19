import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

// ---------------------------------------------------------------------------
// طبقة البيانات: وضعان
// 1) Supabase/PostgreSQL عند وجود DATABASE_URL (وضع النشر — البيانات والملفات
//    خارج خادم التشغيل فلا تضيع عند نوم Render المجاني أو إعادة تشغيله).
// 2) SQLite محلي عند غياب DATABASE_URL (تطوير محلي فقط).
// كل الدوال async وتقبل SQL بعلامات ? وتترجمها داخليًا حسب المحرك.
// ---------------------------------------------------------------------------

export const usingSupabaseDb = !!process.env.DATABASE_URL;
export const usingSupabaseStorage = !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

export function hashPassword(pw: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(pw, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}
export function verifyPassword(pw: string, stored: string) {
  const [salt, hash] = (stored || "").split(":");
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(pw, salt, 64);
  return crypto.timingSafeEqual(test, Buffer.from(hash, "hex"));
}
export const slugify = (s: string) =>
  s.toLowerCase().trim().replace(/[\u064B-\u0652]/g, "")
   .replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
   .replace(/[^a-z0-9\u0600-\u06FF]+/g, "-").replace(/^-+|-+$/g, "") || crypto.randomUUID().slice(0, 8);
export const normalizeAr = (s: string) =>
  (s || "").toLowerCase().replace(/[\u064B-\u0652ـ]/g, "")
    .replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي");

// --- ترجمة SQL من صيغة SQLite إلى PostgreSQL عند الحاجة ---
const ID_TABLES = new Set(["roles","admin_users","authors","categories","tags","books","copyright_records","ratings","reports","quotes","homepage_sections","ad_placements","contact_messages","analytics_events","audit_logs"]);
function toPg(sql: string): string {
  let s = sql;
  s = s.replace(/INSERT OR IGNORE INTO/gi, "INSERT INTO");
  const wasIgnore = /INSERT OR IGNORE/i.test(sql);
  s = s.replace(/show_date\s*=\s*date\('now'\)/gi, "show_date=to_char(CURRENT_DATE,'YYYY-MM-DD')"); // show_date نص
  s = s.replace(/date\('now'\)/gi, "CURRENT_DATE");
  s = s.replace(/date\((\w+(?:\.\w+)?)\)/gi, "($1)::date");
  s = s.replace(/excluded\./gi, "EXCLUDED.");
  let i = 0;
  s = s.replace(/\?/g, () => `$${++i}`);
  const insert = s.match(/^\s*INSERT INTO\s+(\w+)/i);
  if (insert) {
    if (wasIgnore && !/ON CONFLICT/i.test(s)) s += " ON CONFLICT DO NOTHING";
    if (ID_TABLES.has(insert[1].toLowerCase()) && !/RETURNING/i.test(s)) s += " RETURNING id";
  }
  return s;
}

type Row = Record<string, any>;
let sqliteDb: any = null;
let pgPool: any = null;
let initPromise: Promise<void> | null = null;

async function rawQuery(sql: string, params: any[] = []): Promise<Row[]> {
  if (usingSupabaseDb) {
    if (!pgPool) {
      const { Pool, types } = await import("pg");
      // أعداد صحيحة كبيرة ومتوسطات وأوقات كنصوص/أرقام عادية مثل SQLite
      types.setTypeParser(20, (v: string) => parseInt(v, 10));       // int8 (COUNT)
      types.setTypeParser(1700, (v: string) => parseFloat(v));       // numeric (AVG)
      types.setTypeParser(1114, (v: string) => v);                   // timestamp
      types.setTypeParser(1184, (v: string) => v);                   // timestamptz
      pgPool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: { rejectUnauthorized: false }, // Supabase يفرض SSL
        max: 1,        idleTimeoutMillis: 10000,
      });
    }
    const res = await pgPool.query(toPg(sql), params.map(p => (p === undefined ? null : p)));
    return res.rows;
  }
  if (!sqliteDb) {
    const { DatabaseSync } = await import("node:sqlite");
    const dbPath = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "library.db");
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    fs.mkdirSync(path.join(process.cwd(), "data", "uploads"), { recursive: true });
    sqliteDb = new DatabaseSync(dbPath);
    sqliteDb.exec("PRAGMA busy_timeout=15000; PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;");
  }
  const stmt = sqliteDb.prepare(sql);
  if (/^\s*(SELECT|WITH)/i.test(sql)) return stmt.all(...params) as Row[];
  const info = stmt.run(...params);
  return [{ id: Number(info.lastInsertRowid) }];
}

const SCHEMA_SQLITE = `
CREATE TABLE IF NOT EXISTS roles(id INTEGER PRIMARY KEY, name TEXT UNIQUE, permissions TEXT DEFAULT '[]');
CREATE TABLE IF NOT EXISTS admin_users(id INTEGER PRIMARY KEY, email TEXT UNIQUE, name TEXT, password_hash TEXT, role_id INTEGER REFERENCES roles(id), created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS authors(id INTEGER PRIMARY KEY, name TEXT UNIQUE, bio TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS categories(id INTEGER PRIMARY KEY, name TEXT, slug TEXT UNIQUE, parent_id INTEGER REFERENCES categories(id), icon TEXT DEFAULT '📚', image TEXT DEFAULT '', sort INTEGER DEFAULT 0, archived INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS tags(id INTEGER PRIMARY KEY, name TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS books(
 id INTEGER PRIMARY KEY, title TEXT, slug TEXT UNIQUE, author_id INTEGER REFERENCES authors(id),
 author_name TEXT DEFAULT '', short_desc TEXT DEFAULT '', description TEXT DEFAULT '',
 cover TEXT DEFAULT '', pdf TEXT DEFAULT '', pdf_size INTEGER DEFAULT 0, pages INTEGER DEFAULT 0,
 language TEXT DEFAULT 'العربية', publisher TEXT DEFAULT '', year INTEGER, status TEXT DEFAULT 'draft',
 source TEXT DEFAULT '', rights_owner TEXT DEFAULT '', license TEXT DEFAULT '', source_url TEXT DEFAULT '',
 rights_proof TEXT DEFAULT '', rights_status TEXT DEFAULT 'pending', featured INTEGER DEFAULT 0,
 editors_pick INTEGER DEFAULT 0, book_of_day INTEGER DEFAULT 0, comments_enabled INTEGER DEFAULT 1,
 views INTEGER DEFAULT 0, reads INTEGER DEFAULT 0, downloads INTEGER DEFAULT 0,
 created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS book_categories(book_id INTEGER, category_id INTEGER, PRIMARY KEY(book_id,category_id));
CREATE TABLE IF NOT EXISTS book_tags(book_id INTEGER, tag_id INTEGER, PRIMARY KEY(book_id,tag_id));
CREATE TABLE IF NOT EXISTS copyright_records(id INTEGER PRIMARY KEY, book_id INTEGER, source TEXT, owner TEXT, license TEXT, source_url TEXT, proof TEXT, status TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS ratings(id INTEGER PRIMARY KEY, book_id INTEGER, name TEXT, stars INTEGER, comment TEXT DEFAULT '', status TEXT DEFAULT 'pending', ip_hash TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY, book_id INTEGER, type TEXT, message TEXT, email TEXT DEFAULT '', status TEXT DEFAULT 'open', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS quotes(id INTEGER PRIMARY KEY, text TEXT, book_title TEXT DEFAULT '', author TEXT DEFAULT '', page INTEGER, source TEXT DEFAULT '', show_date TEXT DEFAULT '', active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS site_settings(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS homepage_sections(id INTEGER PRIMARY KEY, key TEXT UNIQUE, title TEXT, sort INTEGER, visible INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS ad_placements(id INTEGER PRIMARY KEY, position TEXT UNIQUE, code TEXT DEFAULT '', visible INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS contact_messages(id INTEGER PRIMARY KEY, name TEXT, email TEXT, subject TEXT, message TEXT, status TEXT DEFAULT 'new', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS analytics_events(id INTEGER PRIMARY KEY, type TEXT, book_id INTEGER, category_id INTEGER, visitor_hash TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS audit_logs(id INTEGER PRIMARY KEY, admin_email TEXT, action TEXT, details TEXT DEFAULT '', created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS idx_books_status ON books(status);
CREATE INDEX IF NOT EXISTS idx_books_title ON books(title);
CREATE INDEX IF NOT EXISTS idx_events_type ON analytics_events(type, created_at);
`;

// نفس المخطط بصيغة PostgreSQL (يطابق ملف fatteshou-supabase-schema.sql)
const SCHEMA_PG = SCHEMA_SQLITE
  .replace(/INTEGER PRIMARY KEY/g, "BIGSERIAL PRIMARY KEY")
  .replace(/created_at TEXT DEFAULT CURRENT_TIMESTAMP/g, "created_at TIMESTAMPTZ DEFAULT now()")
  .replace(/updated_at TEXT DEFAULT CURRENT_TIMESTAMP/g, "updated_at TIMESTAMPTZ DEFAULT now()");

async function init() {
  if (usingSupabaseDb) {
    for (const stmt of SCHEMA_PG.split(";").map(s => s.trim()).filter(Boolean)) {
      await rawQuery(stmt);
    }
  } else {
    await rawQuery("SELECT 1"); // يفتح SQLite
    sqliteDb.exec(SCHEMA_SQLITE);
  }
  // بذور أولية (لا تُكرَّر بفضل UNIQUE + INSERT OR IGNORE / ON CONFLICT DO NOTHING)
  const cats = ["روايات وقصص","علم النفس وتطوير الذات","الفلسفة والفكر","التاريخ والحضارات","الطب والعلوم","الدين والروحانيات","الأدب والشعر","التنمية البشرية","الإدارة وريادة الأعمال","الثقافة العامة","السير الذاتية","الأطفال والناشئة"];
  const icons = ["📖","🧠","💭","🏛️","🔬","🕊️","✒️","🌱","💼","🌍","👤","🧒"];
  for (let i = 0; i < cats.length; i++)
    await rawQuery("INSERT OR IGNORE INTO categories(name,slug,icon,sort) VALUES(?,?,?,?)", [cats[i], slugify(cats[i]), icons[i], i + 1]);
  await rawQuery("INSERT OR IGNORE INTO roles(id,name,permissions) VALUES(1,'admin','[\"*\"]')");
  await rawQuery("INSERT OR IGNORE INTO roles(id,name,permissions) VALUES(2,'editor','[\"books\",\"categories\",\"quotes\",\"comments\"]')");
  const sections: [string, string][] = [["book_of_day","كتاب اليوم"],["latest","أحدث الكتب المضافة"],["most_read","الأكثر قراءة"],["most_downloaded","الأكثر تحميلًا"],["selected","كتب مختارة لك"],["editors","اختيارات المحرر"],["worth","كتب تستحق القراءة"],["categories","تصفح حسب التصنيف"],["quote","اقتباس اليوم"],["featured","الكتب المميزة"]];
  for (let i = 0; i < sections.length; i++)
    await rawQuery("INSERT OR IGNORE INTO homepage_sections(key,title,sort) VALUES(?,?,?)", [sections[i][0], sections[i][1], i + 1]);
  for (const p of ["home","category","book","reader"])
    await rawQuery("INSERT OR IGNORE INTO ad_placements(position) VALUES(?)", [p]);
  const pages: Record<string, string> = {
    about: "فتشوا الكتب مكتبة إلكترونية عربية لاكتشاف المعرفة والقراءة، تضم كتبًا مجانية وملكية عامة ومأذونًا بنشرها.",
    privacy: "نحترم خصوصيتك. المفضلة وتقدم القراءة يُحفظان على جهازك. نجمع إحصائيات مجمعة لتحسين الخدمة دون بيع بياناتك.",
    terms: "باستخدامك الموقع توافق على احترام حقوق النشر وعدم إساءة الاستخدام أو نشر تعليقات مخالفة.",
    copyright: "ننشر فقط كتبًا مجانية أو ملكية عامة أو مأذونًا بها. للإبلاغ عن انتهاك حقوق تواصل معنا وسيُوقف النشر عند التحقق.",
    cookies: "نستخدم تخزينًا محليًا للمفضلة وتقدم القراءة وملفات ضرورية لتشغيل الموقع.",
  };
  for (const [k, v] of Object.entries(pages))
    await rawQuery("INSERT OR IGNORE INTO site_settings(key,value) VALUES(?,?)", ["page_" + k, v]);

  const adminEmail = process.env.ADMIN_EMAIL, adminPw = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPw) {
    const exists = await rawQuery("SELECT id FROM admin_users WHERE email=?", [adminEmail]);
    if (!exists.length)
      await rawQuery("INSERT INTO admin_users(email,name,password_hash,role_id) VALUES(?,?,?,1)", [adminEmail, "المدير", hashPassword(adminPw)]);
  }

  // عينات تجريبية معلنة — فقط لو لا كتب بعد
  const count = (await rawQuery("SELECT COUNT(*) c FROM books"))[0].c;
  if (Number(count) === 0) {
    const samples = [
      ["كليلة ودمنة — عينة تجريبية", "ابن المقفع", "روايات وقصص", "عينة اختبار من عمل تراثي في الملكية العامة لاختبار القراءة والتحميل.", 1, 1],
      ["مقدمة ابن خلدون — عينة تجريبية", "ابن خلدون", "التاريخ والحضارات", "عينة اختبار من عمل تراثي في الملكية العامة لاختبار التصنيف والبحث.", 1, 0],
      ["الأدب الصغير — عينة تجريبية", "ابن المقفع", "الأدب والشعر", "عينة اختبار قصيرة لاختبار القارئ والمفضلة والتقييم.", 0, 1],
    ] as const;
    for (let i = 0; i < samples.length; i++) {
      const [title, author, cat, desc, featured, pick] = samples[i];
      await rawQuery("INSERT OR IGNORE INTO authors(name) VALUES(?)", [author]);
      const authorId = (await rawQuery("SELECT id FROM authors WHERE name=?", [author]))[0].id;
      const info = await rawQuery(
        `INSERT INTO books(title,slug,author_id,author_name,short_desc,description,cover,pdf,pages,language,status,source,rights_owner,license,source_url,rights_status,featured,editors_pick,book_of_day)
         VALUES(?,?,?,?,?,?,?,?,?,'العربية','published','عينة اختبار مولّدة محليًا','ملكية عامة','Public Domain','','approved',?,?,?)`,
        [title, slugify(title), authorId, author, desc,
         desc + " هذه عينة للاختبار فقط وليست نسخة الكتاب الكاملة؛ استبدلها من لوحة الإدارة بملف موثّق الحقوق.",
         `/samples/cover-${i + 1}.svg`, `/samples/sample-${i + 1}.pdf`, 3, featured, pick, i === 0 ? 1 : 0]);
      const catId = (await rawQuery("SELECT id FROM categories WHERE name=?", [cat]))[0].id;
      await rawQuery("INSERT OR IGNORE INTO book_categories VALUES(?,?)", [info[0].id, catId]);
    }
    await rawQuery("INSERT INTO quotes(text,book_title,author,source) VALUES(?,?,?,?)",
      ["العلم في الصغر كالنقش على الحجر، والعلم في الكبر كالنقش على الماء.", "", "مثل عربي", "مثل عربي مشهور"]);
  }
}

function ensureInit(): Promise<void> {
  if (!initPromise) initPromise = init().catch(e => { initPromise = null; throw e; });
  return initPromise;
}

/** استعلام يعيد كل الصفوف */
export async function q(sql: string, params: any[] = []): Promise<Row[]> {
  await ensureInit();
  return rawQuery(sql, params);
}
/** استعلام يعيد أول صف أو undefined */
export async function one(sql: string, params: any[] = []): Promise<any> {
  const rows = await q(sql, params);
  return rows[0];
}
/** كتابة (INSERT/UPDATE/DELETE) — تعيد { lastInsertRowid } */
export async function run(sql: string, params: any[] = []): Promise<{ lastInsertRowid: number }> {
  const rows = await q(sql, params);
  return { lastInsertRowid: rows[0]?.id ?? 0 };
}

export async function bookRow(r: any) {
  if (!r) return null;
  const cats2 = await q("SELECT c.* FROM categories c JOIN book_categories bc ON bc.category_id=c.id WHERE bc.book_id=?", [r.id]);
  const tags = (await q("SELECT t.name FROM tags t JOIN book_tags bt ON bt.tag_id=t.id WHERE bt.book_id=?", [r.id])).map((x: any) => x.name);
  const rating = await one("SELECT AVG(stars) a, COUNT(*) c FROM ratings WHERE book_id=? AND status='approved'", [r.id]);
  return { ...r, categories: cats2, tags, rating: rating?.a ? Math.round(rating.a * 10) / 10 : 0, ratings_count: rating?.c || 0 };
}
export async function getBooks(where = "status='published'", params: any[] = [], order = "created_at DESC", limit = 100, offset = 0) {
  const rows = await q(`SELECT * FROM books WHERE ${where} ORDER BY ${order} LIMIT ? OFFSET ?`, [...params, limit, offset]);
  return Promise.all(rows.map(bookRow));
}
export async function audit(email: string, action: string, details = "") {
  try { await run("INSERT INTO audit_logs(admin_email,action,details) VALUES(?,?,?)", [email, action, details]); } catch {}
}
export async function track(type: string, bookId: number | null, visitor: string) {
  const day = new Date().toISOString().slice(0, 10);
  const hash = crypto.createHash("sha256").update(visitor + day + type + (bookId || "")).digest("hex");
  const dup = await one("SELECT id FROM analytics_events WHERE type=? AND visitor_hash=? AND date(created_at)=date('now')", [type, hash]);
  if (dup) return false;
  await run("INSERT INTO analytics_events(type,book_id,visitor_hash) VALUES(?,?,?)", [type, bookId, hash]);
  if (bookId) {
    const col = type === "view" ? "views" : type === "read" ? "reads" : type === "download" ? "downloads" : null;
    if (col) await run(`UPDATE books SET ${col}=${col}+1 WHERE id=?`, [bookId]);
  }
  return true;
}

// ---------------------------------------------------------------------------
// تخزين الملفات: Supabase Storage عند وجود SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY
// (مفتاح service role على السيرفر فقط — لا يصل للمتصفح أبدًا)، وإلا محليًا.
// ---------------------------------------------------------------------------
export async function storeFile(kind: string, name: string, buf: Buffer, contentType: string): Promise<string> {
  if (usingSupabaseStorage) {
    const bucket = kind === "cover" ? "covers" : "book-files";
    const base = process.env.SUPABASE_URL!.replace(/\/$/, "");
    const res = await fetch(`${base}/storage/v1/object/${bucket}/${name}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
        "Content-Type": contentType,
        "x-upsert": "true",
      },
      body: new Uint8Array(buf),
    });
    if (!res.ok) throw new Error("فشل الرفع إلى Supabase Storage: " + (await res.text()).slice(0, 200));
    return `${base}/storage/v1/object/public/${bucket}/${name}`;
  }
  const dir = path.join(process.cwd(), "data", "uploads");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), buf);
  return "/api/files/" + name;
}
