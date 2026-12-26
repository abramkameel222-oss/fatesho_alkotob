import Link from "next/link";
import { one, q, getBooks } from "@/lib/db";
import { BookGrid } from "@/components/BookCard";
import { SearchBox, ContinueReading } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Home() {
  // كل الاستعلامات المتوازية في وقت واحد، وكل الكتب المنشورة بجلب واحد
  // (كانت 8 نداءات getBooks × 3 استعلامات لكل كتاب = ~72 استعلامًا متسلسلًا).
  const [sections, cats, quote, ad, allBooks] = await Promise.all([
    q("SELECT * FROM homepage_sections WHERE visible=1 ORDER BY sort"),
    q("SELECT c.*, COUNT(bc.book_id) n FROM categories c LEFT JOIN book_categories bc ON bc.category_id=c.id LEFT JOIN books b ON b.id=bc.book_id AND b.status='published' WHERE c.archived=0 AND c.parent_id IS NULL GROUP BY c.id ORDER BY c.sort"),
    one("SELECT * FROM quotes WHERE active=1 AND (show_date='' OR show_date=date('now')) ORDER BY show_date DESC, id DESC LIMIT 1"),
    one("SELECT * FROM ad_placements WHERE position='home' AND visible=1 AND code<>''"),
    getBooks("status='published'", [], "created_at DESC", 1000),
  ]) as [any[], any[], any, any, any[]];
  const pick = (filter: ((b: any) => boolean) | null, sort: ((a: any, b: any) => number) | "random" | null, limit: number) => {
    let list = filter ? allBooks.filter(filter) : allBooks.slice();
    if (sort === "random") list.sort(() => Math.random() - 0.5);
    else if (sort) list.sort(sort);
    return list.slice(0, limit);
  };
  const data: Record<string, any[]> = {
    book_of_day: pick(b => !!b.book_of_day, null, 4),
    latest: pick(null, null, 8),
    most_read: pick(null, (a, b) => b.reads - a.reads, 8),
    most_downloaded: pick(null, (a, b) => b.downloads - a.downloads, 8),
    selected: pick(null, "random", 4),
    editors: pick(b => !!b.editors_pick, null, 8),
    worth: pick(null, (a, b) => b.views - a.views, 4),
    featured: pick(b => !!b.featured, null, 8),
  };
  return <div>
    <section className="bg-gradient-to-l from-[#45210B] to-[#45210B] text-[#FFFDF7]">
      <div className="max-w-6xl mx-auto px-4 py-14 text-center">
        <h1 className="text-4xl md:text-5xl font-bold text-[#FFFDF7]">فتشوا الكتب</h1>
        <p className="mt-3 text-lg">مكتبتك العربية لاكتشاف المعرفة والقراءة — تصفح، ابحث، اقرأ وحمّل.</p>
        <div className="max-w-xl mx-auto mt-6 text-black"><SearchBox big /></div>
      </div>
    </section>
    <ContinueReading />
    {ad && <div className="max-w-6xl mx-auto px-4 mt-6" dangerouslySetInnerHTML={{ __html: ad.code }} />}
    {sections.map(s => {
      if (s.key === "categories") return <section key={s.id} className="max-w-6xl mx-auto px-4 mt-10">
        <h2 className="text-2xl font-bold mb-4">{s.title}</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {cats.map(c => <Link key={c.id} href={`/category/${c.slug}`} className="card p-5 text-center hover:shadow-md">
            <div className="text-4xl">{c.icon || "📚"}</div><div className="font-bold mt-2">{c.name}</div>
            <div className="text-sm text-[#6b5844]">{c.n} كتاب</div></Link>)}
        </div></section>;
      if (s.key === "quote") return quote ? <section key={s.id} className="max-w-4xl mx-auto px-4 mt-10">
        <div className="card p-8 text-center"><h2 className="text-2xl font-bold mb-3">{s.title}</h2>
        <blockquote className="text-2xl leading-relaxed">«{quote.text}»</blockquote>
        <p className="mt-3 text-[#6b5844]">{quote.author}{quote.book_title ? ` — ${quote.book_title}` : ""}{quote.page ? `، ص ${quote.page}` : ""}</p></div></section> : null;
      const books = data[s.key] || [];
      if (!books.length) return null;
      return <section key={s.id} className="max-w-6xl mx-auto px-4 mt-10">
        <h2 className="text-2xl font-bold mb-4">{s.title}</h2><BookGrid books={books} /></section>;
    })}
  </div>;
}
