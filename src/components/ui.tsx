"use client";
import { useEffect, useState } from "react";
export function FavoriteButton({ slug }: { slug: string }) {
  const [fav, setFav] = useState(false);
  useEffect(() => { setFav((JSON.parse(localStorage.getItem("favorites") || "[]") as string[]).includes(slug)); }, [slug]);
  return <button className="btn2" onClick={() => {
    const list = JSON.parse(localStorage.getItem("favorites") || "[]") as string[];
    const next = list.includes(slug) ? list.filter(s => s !== slug) : [...list, slug];
    localStorage.setItem("favorites", JSON.stringify(next)); setFav(next.includes(slug));
  }}>{fav ? "♥ في المفضلة" : "♡ أضف إلى المفضلة"}</button>;
}
export function ShareButtons({ title }: { title: string }) {
  const [url, setUrl] = useState("");
  useEffect(() => setUrl(location.href), []);
  return <div className="flex gap-2 flex-wrap">
    <a className="btn2" target="_blank" href={`https://wa.me/?text=${encodeURIComponent(title + " " + url)}`}>WhatsApp</a>
    <a className="btn2" target="_blank" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}>Facebook</a>
    <button className="btn2" onClick={() => { navigator.clipboard.writeText(url); alert("تم نسخ الرابط"); }}>نسخ الرابط</button>
  </div>;
}
export function RatingForm({ bookId, enabled }: { bookId: number; enabled: boolean }) {
  const [msg, setMsg] = useState("");
  if (!enabled) return <p>التعليقات موقوفة على هذا الكتاب.</p>;
  return <form className="space-y-2" onSubmit={async e => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    if (f.get("website")) return;
    const r = await fetch("/api/ratings", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookId, name: f.get("name"), stars: Number(f.get("stars")), comment: f.get("comment") }) });
    setMsg(r.ok ? "شكرًا، سيظهر تقييمك بعد موافقة الإدارة." : "حدث خطأ، حاول لاحقًا.");
  }}>
    <input name="website" className="hidden" tabIndex={-1} autoComplete="off" />
    <input name="name" required placeholder="الاسم" />
    <select name="stars">{[5,4,3,2,1].map(n => <option key={n} value={n}>{n} نجوم</option>)}</select>
    <textarea name="comment" placeholder="تعليقك" />
    <button className="btn">إرسال التقييم</button>{msg && <p>{msg}</p>}
  </form>;
}
export function ReportForm({ bookId }: { bookId?: number }) {
  const [msg, setMsg] = useState("");
  return <form className="space-y-2" onSubmit={async e => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const r = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookId, type: f.get("type"), message: f.get("message"), email: f.get("email") }) });
    setMsg(r.ok ? "تم استلام البلاغ، شكرًا." : "حدث خطأ.");
  }}>
    <select name="type"><option>حقوق نشر</option><option>رابط لا يعمل</option><option>محتوى مخالف</option><option>أخرى</option></select>
    <input name="email" type="email" placeholder="البريد (اختياري)" />
    <textarea name="message" required placeholder="تفاصيل المشكلة" />
    <button className="btn">إرسال البلاغ</button>{msg && <p>{msg}</p>}
  </form>;
}
export function SearchBox({ big }: { big?: boolean }) {
  const [q, setQ] = useState(""); const [sug, setSug] = useState<any[]>([]);
  useEffect(() => {
    if (q.length < 2) { setSug([]); return; }
    const t = setTimeout(() => fetch("/api/suggest?q=" + encodeURIComponent(q)).then(r => r.json()).then(setSug).catch(() => {}), 250);
    return () => clearTimeout(t);
  }, [q]);
  return <form action="/search" className="relative w-full">
    <input name="q" value={q} onChange={e => setQ(e.target.value)} placeholder="ابحث عن كتاب أو مؤلف…" className={big ? "text-lg py-3" : ""} />
    {sug.length > 0 && <div className="absolute z-20 bg-white border rounded-xl w-full mt-1 shadow">
      {sug.map((b: any) => <a key={b.id} href={`/book/${b.slug}`} className="block px-3 py-2 hover:bg-[#FBF6EC]">{b.title} — {b.author_name}</a>)}
    </div>}
  </form>;
}
export function ContinueReading() {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => {
    const prog = JSON.parse(localStorage.getItem("reading-progress") || "{}");
    setItems(Object.entries(prog).map(([slug, v]: any) => ({ slug, ...v })));
  }, []);
  if (!items.length) return null;
  return <section className="max-w-6xl mx-auto px-4 mt-8"><h2 className="text-2xl font-bold mb-3">استكمل القراءة</h2>
    <div className="flex gap-3 flex-wrap">{items.map(i => <a key={i.slug} className="card p-3" href={`/read/${i.slug}`}>{i.title || i.slug} — صفحة {i.page}</a>)}</div></section>;
}
