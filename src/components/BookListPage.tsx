import Link from "next/link";
import { q } from "@/lib/db";
import { searchBooks } from "@/lib/search";
import { BookGrid } from "./BookCard";
export default async function BookListPage({ title, params, base }: { title: string; params: any; base: string }) {
  const page = Number(params.page || 1);
  const { books, total, per } = await searchBooks({ q: params.q, category: params.category, author: params.author, sort: params.sort, page });
  const cats = await q("SELECT * FROM categories WHERE archived=0 ORDER BY sort") as any[];
  const pages = Math.max(1, Math.ceil(total / per));
  const qs = (p: number) => `${base}?${new URLSearchParams({ ...params, page: String(p) }).toString()}`;
  return <div className="max-w-6xl mx-auto px-4 py-8">
    <h1 className="text-3xl font-bold mb-4">{title}</h1>
    <form className="card p-4 grid md:grid-cols-4 gap-3 mb-6" action={base}>
      <input name="q" defaultValue={params.q || ""} placeholder="بحث بالعنوان أو المؤلف أو الوصف" />
      <select name="category" defaultValue={params.category || ""}><option value="">كل التصنيفات</option>
        {cats.map(c => <option key={c.id} value={c.slug}>{c.name}</option>)}</select>
      <input name="author" defaultValue={params.author || ""} placeholder="المؤلف" />
      <select name="sort" defaultValue={params.sort || "latest"}>
        <option value="latest">الأحدث</option><option value="reads">الأكثر قراءة</option>
        <option value="downloads">الأكثر تحميلًا</option><option value="rating">الأعلى تقييمًا</option></select>
      <button className="btn md:col-span-4">بحث وتصفية</button>
    </form>
    <p className="mb-4">{total} كتاب</p>
    {books.length ? <BookGrid books={books} /> : <p className="card p-8 text-center">لا توجد نتائج مطابقة.</p>}
    <div className="flex gap-2 mt-6 justify-center">
      {page > 1 && <Link className="btn2" href={qs(page - 1)}>السابق</Link>}
      <span className="p-2">صفحة {page} من {pages}</span>
      {page < pages && <Link className="btn2" href={qs(page + 1)}>التالي</Link>}
    </div>
  </div>;
}
