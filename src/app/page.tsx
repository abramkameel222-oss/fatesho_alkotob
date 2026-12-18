import Link from "next/link";
import { one, q, getBooks } from "@/lib/db";
import { BookGrid } from "@/components/BookCard";
import { SearchBox, ContinueReading } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function Home() {
  const sections = await q("SELECT * FROM homepage_sections WHERE visible=1 ORDER BY sort") as any[];
  const cats = await q("SELECT c.*, COUNT(bc.book_id) n FROM categories c LEFT JOIN book_categories bc ON bc.category_id=c.id LEFT JOIN books b ON b.id=bc.book_id AND b.status='published' WHERE c.archived=0 AND c.parent_id IS NULL GROUP BY c.id ORDER BY c.sort") as any[];
  const quote = await one("SELECT * FROM quotes WHERE active=1 AND (show_date='' OR show_date=date('now')) ORDER BY show_date DESC, id DESC LIMIT 1") as any;
  const ad = await one("SELECT * FROM ad_placements WHERE position='home' AND visible=1 AND code<>''") as any;
  const data: Record<string, any[]> = {
    book_of_day: await getBooks("status='published' AND book_of_day=1", [], "created_at DESC", 4),
    latest: await getBooks("status='published'", [], "created_at DESC", 8),
    most_read: await getBooks("status='published'", [], "reads DESC", 8),
    most_downloaded: await getBooks("status='published'", [], "downloads DESC", 8),
    selected: await getBooks("status='published'", [], "RANDOM()", 4),
    editors: await getBooks("status='published' AND editors_pick=1", [], "created_at DESC", 8),
    worth: await getBooks("status='published'", [], "views DESC", 4),
    featured: await getBooks("status='published' AND featured=1", [], "created_at DESC", 8),
  };
  return <div>
    <section className="bg-gradient-to-l from-[#4A2E1F] to-[#1F3864] text-[#FBF6EC]">
      <div className="max-w-6xl mx-auto px-4 py-14 text-center">
        <h1 className="text-4xl md:text-5xl font-bold text-[#FBF6EC]">فتشوا الكتب</h1>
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
