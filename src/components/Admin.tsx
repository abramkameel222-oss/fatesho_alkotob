"use client";
import { useEffect, useState } from "react";
// نقرأ النص أولًا ثم نحاول فكّه كـJSON: ردود الأخطاء من الاستضافة نص عادي وليست JSON
async function readBody(r: Response) {
  const text = await r.text().catch(() => "");
  try { return JSON.parse(text); } catch { return { error: text.trim().slice(0, 300) || `خطأ ${r.status}` }; }
}
async function post(url: string, body: any) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await readBody(r);
  if (!r.ok) throw new Error(d.error || `خطأ ${r.status}`);
  return d;
}
export default function Admin() {
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState("stats");
  const [msg, setMsg] = useState("");
  const [book, setBook] = useState<any>({ status: "draft", rights_status: "pending", language: "العربية", comments_enabled: 1 });
  const [importResult, setImportResult] = useState<any>(null);
  const [pct, setPct] = useState<number | null>(null);
  const load = () => fetch("/api/admin/data").then(r => r.ok ? r.json() : null).then(setData).catch(() => setData(null));
  useEffect(() => { load(); }, []);
  if (!data) return <div className="max-w-md mx-auto px-4 py-16">
    <h1 className="text-3xl font-bold mb-4">دخول الإدارة</h1>
    <form className="card p-6 space-y-3" onSubmit={async e => {
      e.preventDefault(); const f = new FormData(e.currentTarget);
      try { await post("/api/admin/login", { email: f.get("email"), password: f.get("password") }); load(); }
      catch (err: any) { setMsg(err.message); }
    }}>
      <input name="email" type="email" required placeholder="البريد الإلكتروني" />
      <input name="password" type="password" required placeholder="كلمة المرور" />
      <button className="btn w-full">تسجيل الدخول</button>{msg && <p className="text-red-700">{msg}</p>}
      <p className="text-sm">يُنشأ المدير الأول من متغيرات البيئة ADMIN_EMAIL وADMIN_PASSWORD.</p>
    </form></div>;
  const tabs: [string, string][] = [["stats","الإحصائيات"],["books","الكتب"],["categories","التصنيفات"],["sections","الصفحة الرئيسية"],["quotes","الاقتباسات"],["comments","التعليقات"],["reports","البلاغات"],["pages","الصفحات"],["ads","الإعلانات"],["import","استيراد بالجملة"],["messages","الرسائل"],["admins","المديرون"],["audit","سجل العمليات"]];
  const act = async (fn: () => Promise<any>) => { try { await fn(); setMsg("تم الحفظ"); load(); } catch (e: any) { setMsg(e.message); } };
  async function upload(file: File, kind: string, field: string) {
    // الرفع على أجزاء 3 ميجا: حد حجم الطلب على الاستضافة ~4.5 ميجا، فالملفات الكبيرة تتقسم
    const CHUNK = 3 * 1024 * 1024;
    setMsg(""); setPct(0);
    try {
      const init = await post("/api/admin/upload/init", { name: file.name, mime: file.type || "application/octet-stream", size: file.size, kind });
      let sent = 0;
      for (let off = 0; off < file.size; off += CHUNK) {
        const part = file.slice(off, off + CHUNK);
        const r = await fetch(`/api/admin/upload/chunk?id=${encodeURIComponent(init.id)}`, { method: "POST", headers: { "Content-Type": "application/octet-stream" }, body: part });
        if (!r.ok) { const d = await readBody(r); throw new Error(d.error || `فشل رفع الجزء (${r.status})`); }
        sent += part.size;
        setPct(Math.min(99, Math.round((sent / file.size) * 100)));
      }
      const fin = await post("/api/admin/upload/finish", { id: init.id });
      setPct(null);
      setBook(prev => ({ ...prev, [field]: fin.url, ...(field === "pdf" ? { pdf_size: fin.size } : {}) }));
      setMsg(`تم رفع «${file.name}» — ${(file.size / 1048576).toFixed(2)} ميجا`);
    } catch (e: any) {
      setPct(null);
      setMsg(e.message || "فشل الرفع");
    }
  }
  const s = data.stats;
  return <div className="max-w-6xl mx-auto px-4 py-8">
    <div className="flex justify-between items-center flex-wrap gap-3">
      <h1 className="text-3xl font-bold">لوحة تحكم الإدارة</h1>
      <span>{data.admin.email} ({data.admin.role}) <button className="btn2" onClick={async () => { await post("/api/admin/logout", {}); setData(null); }}>خروج</button></span>
    </div>
    {msg && <p className="card p-3 mt-3">{msg}</p>}
    {pct !== null && <div className="card p-3 mt-3">
      <div>جارٍ الرفع… {pct}%</div>
      <div style={{ height: 8, background: "#EFE7D8", borderRadius: 4, marginTop: 6 }}>
        <div style={{ height: 8, width: `${pct}%`, background: "#45210B", borderRadius: 4 }} />
      </div>
    </div>}
    <div className="flex gap-2 flex-wrap mt-5">{tabs.map(([k, t]) =>
      <button key={k} className={tab === k ? "btn" : "btn2"} onClick={() => setTab(k)}>{t}</button>)}</div>

    {tab === "stats" && <div className="grid md:grid-cols-4 gap-4 mt-6">
      {[["مشاهدات صفحات الكتب", s.views], ["زوار فريدون تقريبيًا", s.visitors], ["قراءات PDF", s.reads], ["تحميلات", s.downloads],
        ["متوسط التقييم", Number(s.avgRating).toFixed(1)], ["التعليقات", s.comments], ["بلاغات مفتوحة", s.reports], ["إجمالي الكتب", data.books.length]]
        .map(([t, v]: any) => <div key={t} className="card p-5"><div className="text-3xl font-bold">{v}</div><div>{t}</div></div>)}
      <div className="card p-5 md:col-span-2"><h3 className="font-bold">الأكثر قراءة</h3>{s.topRead.map((b: any) => <p key={b.title}>{b.title}: {b.reads}</p>)}</div>
      <div className="card p-5 md:col-span-2"><h3 className="font-bold">الأكثر تحميلًا</h3>{s.topDownload.map((b: any) => <p key={b.title}>{b.title}: {b.downloads}</p>)}</div>
      <div className="card p-5 md:col-span-4"><h3 className="font-bold">التصنيفات الأكثر كتبًا</h3>{s.topCategories.map((c: any) => <span key={c.name} className="ml-4">{c.name}: {c.n}</span>)}</div>
    </div>}

    {tab === "books" && <div className="mt-6 space-y-6">
      <form className="card p-5 grid md:grid-cols-3 gap-3" onSubmit={e => { e.preventDefault(); act(() => post("/api/admin/books", book)); }}>
        <h2 className="font-bold text-xl md:col-span-3">{book.id ? "تعديل كتاب" : "إضافة كتاب"}</h2>
        {[["title","العنوان *"],["author_name","المؤلف"],["short_desc","وصف مختصر"],["publisher","الناشر"],["year","سنة النشر"],["pages","عدد الصفحات"],["language","اللغة"],["source","مصدر الكتاب *"],["rights_owner","صاحب الحقوق"],["license","نوع الترخيص *"],["source_url","رابط المصدر"],["rights_proof","إثبات الإذن"],["cover","رابط الغلاف"],["pdf","رابط PDF"]]
          .map(([f, l]) => <label key={f}>{l}<input value={book[f] || ""} onChange={e => setBook({ ...book, [f]: e.target.value })} /></label>)}
        <label className="md:col-span-3">نبذة تفصيلية<textarea rows={4} value={book.description || ""} onChange={e => setBook({ ...book, description: e.target.value })} /></label>
        <label>الحالة<select value={book.status} onChange={e => setBook({ ...book, status: e.target.value })}>
          <option value="draft">Draft</option><option value="pending">Pending Review</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
        <label>مراجعة الحقوق<select value={book.rights_status} onChange={e => setBook({ ...book, rights_status: e.target.value })}>
          <option value="pending">قيد المراجعة</option><option value="approved">معتمدة</option><option value="rejected">مرفوضة</option></select></label>
        <label>الكلمات المفتاحية (بفواصل)<input value={book.tags || ""} onChange={e => setBook({ ...book, tags: e.target.value })} /></label>
        <label>رفع غلاف<input type="file" accept="image/*" onChange={e => e.target.files && upload(e.target.files[0], "cover", "cover")} /></label>
        <label>رفع PDF<input type="file" accept="application/pdf" onChange={e => e.target.files && upload(e.target.files[0], "pdf", "pdf")} /></label>
        <div className="md:col-span-3"><b>التصنيفات:</b> <span className="flex gap-3 flex-wrap mt-2">
          {data.categories.filter((c: any) => !c.archived).map((c: any) => <label key={c.id} className="flex gap-1 items-center">
            <input type="checkbox" style={{ width: "auto" }} checked={(book.category_ids || []).includes(c.id)}
              onChange={e => setBook({ ...book, category_ids: e.target.checked ? [...(book.category_ids || []), c.id] : (book.category_ids || []).filter((x: number) => x !== c.id) })} />{c.name}</label>)}
        </span></div>
        {[["featured","مميز"],["editors_pick","اختيار المحرر"],["book_of_day","كتاب اليوم"],["comments_enabled","التعليقات مفعلة"]]
          .map(([f, l]) => <label key={f} className="flex gap-2 items-center"><input type="checkbox" style={{ width: "auto" }}
            checked={!!book[f]} onChange={e => setBook({ ...book, [f]: e.target.checked ? 1 : 0 })} />{l}</label>)}
        <div className="md:col-span-3 flex gap-2"><button className="btn">حفظ الكتاب</button>
          <button type="button" className="btn2" onClick={() => setBook({ status: "draft", rights_status: "pending", language: "العربية", comments_enabled: 1 })}>كتاب جديد</button></div>
      </form>
      <table><thead><tr><th>العنوان</th><th>المؤلف</th><th>الحالة</th><th>قراءة/تحميل</th><th>إجراءات</th></tr></thead>
      <tbody>{data.books.map((b: any) => <tr key={b.id}><td>{b.title}</td><td>{b.author_name}</td><td>{b.status}</td><td>{b.reads}/{b.downloads}</td>
        <td className="flex gap-1"><button className="btn2" onClick={() => setBook({ ...b, category_ids: b.category_ids || [] })}>تعديل</button>
        <button className="btn2" onClick={() => act(() => post("/api/admin/books", { ...b, status: "archived" }))}>أرشفة</button>
        <button className="btn2" onClick={() => confirm("حذف نهائي؟") && act(() => post("/api/admin/books", { action: "delete", id: b.id }))}>حذف</button></td></tr>)}</tbody></table>
    </div>}

    {tab === "categories" && <CrudList items={data.categories} fields={[["name","الاسم"],["icon","أيقونة"],["image","صورة"],["sort","الترتيب"],["parent_id","تصنيف أب (رقم)"]]}
      onSave={(v: any) => act(() => post("/api/admin/categories", v))} onDelete={(id: number) => act(() => post("/api/admin/categories", { action: "delete", id }))} />}
    {tab === "quotes" && <CrudList items={data.quotes} fields={[["text","الاقتباس"],["book_title","الكتاب"],["author","المؤلف"],["page","الصفحة"],["source","المصدر"],["show_date","تاريخ الظهور"]]}
      onSave={(v: any) => act(() => post("/api/admin/quotes", v))} onDelete={(id: number) => act(() => post("/api/admin/quotes", { action: "delete", id }))} />}

    {tab === "sections" && <div className="mt-6 space-y-2">{data.sections.map((x: any) => <SectionRow key={x.id} x={x} act={act} />)}</div>}
    {tab === "ads" && <div className="mt-6 space-y-4"><p>الصق كود AdSense أو إعلانك الداخلي هنا. لا توجد إعلانات وهمية افتراضيًا.</p>
      {data.ads.map((x: any) => <AdRow key={x.id} x={x} act={act} />)}</div>}
    {tab === "pages" && <div className="mt-6 space-y-4">{["about","privacy","terms","copyright","cookies"].map(k =>
      <PageRow key={k} k={k} value={data.settings["page_" + k] || ""} act={act} />)}</div>}

    {tab === "comments" && <table className="mt-6"><thead><tr><th>الاسم</th><th>النجوم</th><th>التعليق</th><th>الحالة</th><th>إجراء</th></tr></thead>
      <tbody>{data.comments.map((c: any) => <tr key={c.id}><td>{c.name}</td><td>{c.stars}</td><td>{c.comment}</td><td>{c.status}</td>
      <td className="flex gap-1">{["approved","rejected"].map(st => <button key={st} className="btn2" onClick={() => act(() => post("/api/admin/comments", { id: c.id, status: st }))}>{st}</button>)}
      <button className="btn2" onClick={() => act(() => post("/api/admin/comments", { action: "delete", id: c.id }))}>حذف</button></td></tr>)}</tbody></table>}

    {tab === "reports" && <table className="mt-6"><thead><tr><th>النوع</th><th>الرسالة</th><th>الكتاب</th><th>الحالة</th><th>إجراء</th></tr></thead>
      <tbody>{data.reports.map((r: any) => <tr key={r.id}><td>{r.type}</td><td>{r.message}</td><td>{r.book_id || "—"}</td><td>{r.status}</td>
      <td className="flex gap-1">{["open","reviewing","closed"].map(st => <button key={st} className="btn2" onClick={() => act(() => post("/api/admin/reports", { id: r.id, status: st }))}>{st}</button>)}
      {r.book_id && <button className="btn2" onClick={() => act(() => post("/api/admin/reports", { id: r.id, status: "closed", book_id: r.book_id, unpublish_book: 1 }))}>إيقاف نشر الكتاب</button>}</td></tr>)}</tbody></table>}

    {tab === "import" && <div className="card p-6 mt-6 space-y-3">
      <p>استيراد CSV أو Excel. الأعمدة: title, author, category, short_desc, description, cover, pdf, language, publisher, year, pages, source, license. تُستورد الكتب كمسودات لحين مراجعة الحقوق.</p>
      <input type="file" id="import-file" accept=".csv,.xlsx,.xls" />
      <div className="flex gap-2">
        <button className="btn2" onClick={async () => { const f = (document.getElementById("import-file") as HTMLInputElement).files?.[0]; if (!f) return;
          const fd = new FormData(); fd.append("file", f); fd.append("mode", "preview");
          setImportResult(await (await fetch("/api/admin/import", { method: "POST", body: fd })).json()); }}>معاينة وتحقق</button>
        <button className="btn" onClick={async () => { const f = (document.getElementById("import-file") as HTMLInputElement).files?.[0]; if (!f) return;
          const fd = new FormData(); fd.append("file", f); fd.append("mode", "commit");
          setImportResult(await (await fetch("/api/admin/import", { method: "POST", body: fd })).json()); load(); }}>تنفيذ الاستيراد</button>
      </div>
      {importResult && <pre className="bg-white p-4 rounded-xl overflow-auto" dir="ltr">{JSON.stringify(importResult, null, 2)}</pre>}
    </div>}

    {tab === "messages" && <table className="mt-6"><thead><tr><th>الموضوع</th><th>الاسم</th><th>البريد</th><th>الرسالة</th><th>الوقت</th></tr></thead>
      <tbody>{(data.messages || []).length ? (data.messages || []).map((m: any) => <tr key={m.id}><td>{m.subject || "—"}</td><td>{m.name}</td><td>{m.email}</td><td>{m.message}</td><td>{m.created_at}</td></tr>)
        : <tr><td colSpan={5}>لا توجد رسائل</td></tr>}</tbody></table>}
    {tab === "admins" && <div className="mt-6 space-y-4">
      <table><thead><tr><th>البريد</th><th>الاسم</th><th>الدور</th></tr></thead>
      <tbody>{data.admins.map((a: any) => <tr key={a.id}><td>{a.email}</td><td>{a.name}</td><td>{a.role}</td></tr>)}</tbody></table>
      <form className="card p-5 grid md:grid-cols-4 gap-3" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget);
        act(() => post("/api/admin/admins", { email: f.get("email"), name: f.get("name"), password: f.get("password"), role: f.get("role") })); }}>
        <input name="email" type="email" required placeholder="البريد" /><input name="name" placeholder="الاسم" />
        <input name="password" type="password" required placeholder="كلمة المرور" />
        <select name="role"><option value="editor">editor</option><option value="admin">admin</option></select>
        <button className="btn">إضافة مدير</button></form></div>}
    {tab === "audit" && <table className="mt-6"><thead><tr><th>المدير</th><th>الإجراء</th><th>التفاصيل</th><th>الوقت</th></tr></thead>
      <tbody>{data.audit.map((a: any) => <tr key={a.id}><td>{a.admin_email}</td><td>{a.action}</td><td>{a.details}</td><td>{a.created_at}</td></tr>)}</tbody></table>}
  </div>;
}
function CrudList({ items, fields, onSave, onDelete }: any) {
  const [v, setV] = useState<any>({});
  return <div className="mt-6 space-y-4">
    <form className="card p-5 grid md:grid-cols-3 gap-3" onSubmit={e => { e.preventDefault(); onSave(v); setV({}); }}>
      {fields.map(([f, l]: any) => <label key={f}>{l}<input value={v[f] || ""} onChange={e => setV({ ...v, [f]: e.target.value })} /></label>)}
      <button className="btn">{v.id ? "حفظ التعديل" : "إضافة"}</button>
    </form>
    <table><tbody>{items.map((x: any) => <tr key={x.id}>
      <td>{fields.map(([f]: any) => x[f]).filter(Boolean).join(" — ")}{x.archived ? " (مؤرشف)" : ""}</td>
      <td className="flex gap-1"><button className="btn2" onClick={() => setV(x)}>تعديل</button>
      <button className="btn2" onClick={() => onDelete(x.id)}>حذف/أرشفة</button></td></tr>)}</tbody></table>
  </div>;
}
function SectionRow({ x, act }: any) {
  const [v, setV] = useState(x);
  return <div className="card p-3 flex gap-3 items-center flex-wrap">
    <input style={{ width: 220 }} value={v.title} onChange={e => setV({ ...v, title: e.target.value })} />
    <label>الترتيب <input style={{ width: 70 }} type="number" value={v.sort} onChange={e => setV({ ...v, sort: Number(e.target.value) })} /></label>
    <label className="flex gap-1"><input type="checkbox" style={{ width: "auto" }} checked={!!v.visible} onChange={e => setV({ ...v, visible: e.target.checked ? 1 : 0 })} /> ظاهر</label>
    <button className="btn2" onClick={() => act(() => post("/api/admin/sections", v))}>حفظ</button></div>;
}
function AdRow({ x, act }: any) {
  const [v, setV] = useState(x);
  return <div className="card p-4 space-y-2"><b>موضع: {x.position}</b>
    <textarea dir="ltr" rows={3} value={v.code || ""} onChange={e => setV({ ...v, code: e.target.value })} placeholder="Ad code" />
    <label className="flex gap-1"><input type="checkbox" style={{ width: "auto" }} checked={!!v.visible} onChange={e => setV({ ...v, visible: e.target.checked ? 1 : 0 })} /> مفعّل</label>
    <button className="btn2" onClick={() => act(() => post("/api/admin/ads", v))}>حفظ</button></div>;
}
function PageRow({ k, value, act }: any) {
  const [v, setV] = useState(value);
  return <div className="card p-4 space-y-2"><b>{k}</b>
    <textarea rows={4} value={v} onChange={e => setV(e.target.value)} />
    <button className="btn2" onClick={() => act(() => post("/api/admin/pages", { key: k, value: v }))}>حفظ</button></div>;
}
