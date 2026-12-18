# فتشوا الكتب

مكتبة إلكترونية عربية مستقلة: تصفح وبحث وقراءة PDF داخل الموقع وتحميل ومفضلة وتقييمات وبلاغات ولوحة إدارة كاملة.
الشعار: مكتبتك العربية لاكتشاف المعرفة والقراءة.

## البنية
- Next.js 16 + TypeScript + Tailwind CSS (RTL عربي كامل).
- وضعان للحفظ يختار بينهما الكود تلقائيًا من متغيرات البيئة:
  - **النشر (Supabase)**: عند وجود `DATABASE_URL` تُحفظ البيانات في PostgreSQL على Supabase، وعند وجود `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` تُحفظ ملفات PDF والأغلفة في Supabase Storage (حاويتا `book-files` و`covers`). هكذا لا تضيع الكتب عند نوم Render المجاني أو إعادة تشغيله، لأنه يمسح أي ملفات محلية.
  - **التطوير المحلي**: بدون تلك المتغيرات يعمل الموقع بـ SQLite (`data/library.db`) وملفات محلية في `data/uploads/` للتجربة على جهازك فقط.
- قارئ PDF بـ PDF.js: تكبير، تنقل، رقم صفحة، بحث داخل النص، ملء شاشة، وضع ليلي، حفظ آخر صفحة محليًا.
- PWA: manifest + service worker للملفات الثابتة وصفحة offline (لا تُخزَّن ملفات PDF تلقائيًا).

## التشغيل المحلي
```bash
npm install
cp .env.example .env.local   # عدّل القيم
npm run build
npm start
```
افتح http://localhost:3000 — لوحة الإدارة على `/admin`.

## إنشاء المدير الأول
من متغيرات البيئة فقط (لا كلمات مرور في الكود):
```
ADMIN_EMAIL=you@example.com
ADMIN_PASSWORD=كلمة-مرور-قوية
SESSION_SECRET=سر-طويل-عشوائي
NEXT_PUBLIC_SITE_URL=https://your-domain.com
```
يُنشأ المدير تلقائيًا عند أول تشغيل. مديرون إضافيون من تبويب «المديرون» (أدوار admin/editor).

## النشر المجاني: Supabase للحفظ + Render للتشغيل
Render المجاني يمسح أي ملفات يكتبها الموقع عند النوم بعد 15 دقيقة خمول أو إعادة التشغيل، لذلك الحفظ كله خارجي على Supabase وRender للتشغيل فقط.

### 1) إنشاء مشروع Supabase مجاني
1. ادخل supabase.com وأنشئ حسابًا مجانيًا ثم مشروعًا جديدًا (New project)، واختر كلمة مرور قوية لقاعدة البيانات واحفظها.
2. من القائمة اليسرى افتح **SQL Editor**، والصق محتوى ملف `supabase-schema.sql` كاملًا واضغط **Run**. ينشئ الجداول والفهارس وحاويتي التخزين `book-files` و`covers` وسياسات الوصول (قراءة عامة للكتب المنشورة وملفاتها، وكتابة للإدارة من السيرفر فقط).
3. انسخ القيم التالية (ستضعها في Render، لا في الكود):
   - `DATABASE_URL`: من **Project Settings ← Database ← Connection string** اختر **Transaction pooler** (منفذ 6543)، وضع كلمة مرور قاعدة البيانات مكان `[YOUR-PASSWORD]`.
   - `SUPABASE_URL`: من **Project Settings ← API ← Project URL**.
   - `SUPABASE_SERVICE_ROLE_KEY`: من **Project Settings ← API ← service_role**. مفتاح سرّي للسيرفر فقط؛ لا تضعه في أي كود يعمل في المتصفح ولا تشاركه.

### 2) النشر على Render
1. ارفع المشروع إلى GitHub، ثم في render.com أنشئ **Web Service** مجانيًا من المستودع.
2. أمر البناء `npm run build` وأمر التشغيل `npm start`.
3. في **Environment** أضف المتغيرات: `DATABASE_URL` و`SUPABASE_URL` و`SUPABASE_SERVICE_ROLE_KEY` و`ADMIN_EMAIL` و`ADMIN_PASSWORD` و`SESSION_SECRET` و`NEXT_PUBLIC_SITE_URL` (رابط موقعك على Render مثل `https://fatteshou-alkutub.onrender.com`).
4. انشر، وافتح الرابط؛ يُنشأ المدير الأول والتصنيفات والعينات التجريبية تلقائيًا عند أول تشغيل.

### حدود الخطة المجانية — بصراحة
- Supabase المجاني: قاعدة بيانات 500MB، تخزين ملفات 1GB، وحد أقصى لحجم الملف الواحد 50MB. يكفي بداية المكتبة؛ عشرات آلاف الكتب أو ملفات PDF كبيرة تحتاج ترقية مدفوعة لاحقًا دون إعادة بناء.
- مشروع Supabase المجاني يتوقف مؤقتًا بعد أسبوع بلا أي نشاط، لكن البيانات لا تُحذف. للإيقاظ: افتح لوحة Supabase واضغط **Restore/Resume project**، أو ببساطة زر موقعك بانتظام فلا ينام المشروع.
- Render المجاني ينام بعد 15 دقيقة خمول، فأول زيارة بعد النوم بطيئة (نحو دقيقة) ثم يعمل طبيعيًا.



## إدارة المحتوى
- الكتب بحالات Draft / Pending Review / Published / Archived، ولا يُنشر كتاب دون مصدر وترخيص واعتماد حقوق.
- استيراد CSV/Excel من تبويب «استيراد بالجملة» مع معاينة واكتشاف تكرار وتقرير أخطاء؛ تُستورد كمسودات.
- أعمدة الاستيراد: title, author, category, short_desc, description, cover, pdf, language, publisher, year, pages, source, license.
- الإعلانات من تبويب «الإعلانات» (الصق كود AdSense الخاص بك؛ لا إعلانات وهمية افتراضيًا).
- البيانات الافتراضية 3 عينات تجريبية معلنة بوضوح لاختبار القراءة؛ احذفها أو استبدلها من لوحة الإدارة.

## الأمان
كلمات مرور مشفرة scrypt، جلسات موقعة HttpOnly، تحقق صلاحيات على الخادم لكل عملية إدارة، تحقق نوع وحجم الرفع (PDF فقط للكتب، حد 200MB)، Rate limiting وHoneypot ضد Spam، تعليقات بموافقة الإدارة، Audit logs.

## النسخ الاحتياطي
في وضع Supabase بياناتك وملفاتك محفوظة عنده؛ صدّر نسخة دوريًا من لوحته (Database ← Backups في الخطط المدفوعة، أو `pg_dump` برابط الاتصال). في الوضع المحلي انسخ `data/library.db` ومجلد `data/uploads/`.
