import Link from "next/link";
import { notFound } from "next/navigation";
import { one, q, bookRow, getBooks } from "@/lib/db";
import { BookGrid } from "@/components/BookCard";
import { FavoriteButton, ShareButtons, RatingForm, ReportForm } from "@/components/ui";
export const dynamic = "force-dynamic";
async function getBook(slug: string) {
  const row = await one("SELECT * FROM books WHERE slug=? AND status='published'", [decodeURIComponent(slug)]) as any;
  return row ? await bookRow(row) : null;
}
export async function generateMetadata({ params }: { params: Promise<any> }) {
  const book = await getBook((await params).slug);
  if (!book) return {};
  return { title: `${book.title} — ${book.author_name} | فتشوا الكتب`, description: book.short_desc || book.description,
    openGraph: { title: book.title, description: book.short_desc, images: book.cover ? [book.cover] : [], type: "book" } };
}
export default async function Page({ params }: { params: Promise<any> }) {
  const book = await getBook((await params).slug);
  if (!book) notFound();
  const comments = await q("SELECT * FROM ratings WHERE book_id=? AND status='approved' ORDER BY created_at DESC", [book.id]) as any[];
  const catIds = book.categories.map((c: any) => c.id);
  const similar = catIds.length ? await getBooks(`status='published' AND id IN (SELECT book_id FROM book_categories WHERE category_id IN (${catIds.join(",")})) AND id<>?`, [book.id], "reads DESC", 4) : [];
  const ad = await one("SELECT * FROM ad_placements WHERE position='book' AND visible=1 AND code<>''") as any;
  const ld = { "@context": "https://schema.org", "@type": "Book", name: book.title, author: { "@type": "Person", name: book.author_name },
    description: book.short_desc, inLanguage: book.language, numberOfPages: book.pages || undefined,
    aggregateRating: book.ratings_count ? { "@type": "AggregateRating", ratingValue: book.rating, reviewCount: book.ratings_count } : undefined };
  return <div className="max-w-6xl mx-auto px-4 py-8">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    <script dangerouslySetInnerHTML={{ __html: `fetch('/api/track',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'view',bookId:${book.id}})})` }} />
    <div className="grid md:grid-cols-[300px_1fr] gap-8">
      <div>{book.cover && <img src={book.cover} alt={book.title} width={600} height={900} decoding="async" className="w-full rounded-2xl shadow" />}</div>
      <div>
        <h1 className="text-3xl font-bold">{book.title}</h1>
        <p className="text-lg mt-1">المؤلف: {book.author_name}</p>
        <p className="mt-3 leading-8">{book.description || book.short_desc}</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-5 text-sm">
          <div className="card p-3">التصنيف: {book.categories.map((c: any) => c.name).join("، ") || "—"}</div>
          <div className="card p-3">سنة النشر: {book.year || "غير متوفرة"}</div>
          <div className="card p-3">الصفحات: {book.pages || "غير متوفر"}</div>
          <div className="card p-3">اللغة: {book.language}</div>
          <div className="card p-3">مرات القراءة: {book.reads}</div>
          <div className="card p-3">مرات التحميل: {book.downloads}</div>
          <div className="card p-3">التقييم: {book.rating ? `★ ${book.rating} (${book.ratings_count})` : "بدون تقييم"}</div>
          <div className="card p-3">الترخيص: {book.license || "—"}</div>
          <div className="card p-3">المصدر: {book.source || "—"}</div>
        </div>
        {book.tags.length > 0 && <p className="mt-3">الكلمات المفتاحية: {book.tags.join("، ")}</p>}
        <div className="flex gap-3 mt-6 flex-wrap">
          {book.pdf ? <>
            <Link className="btn text-lg" href={`/read/${book.slug}`}>اقرأ الآن</Link>
            <a className="btn2 text-lg" href={`/api/download/${book.id}`}>تحميل PDF</a>
          </> : <div className="card p-4 leading-8">هذه صفحة تعريفية بالكتاب فقط. الكتاب محمي بحقوق النشر، ولا تتوفر هنا نسخة للقراءة أو التحميل.</div>}
          <FavoriteButton slug={book.slug} />
        </div>
        <div className="mt-4"><ShareButtons title={book.title} /></div>
      </div>
    </div>
    {ad && <div className="mt-8" dangerouslySetInnerHTML={{ __html: ad.code }} />}
    {similar.length > 0 && <section className="mt-10"><h2 className="text-2xl font-bold mb-4">كتب مشابهة</h2><BookGrid books={similar} /></section>}
    <section className="grid md:grid-cols-2 gap-8 mt-10">
      <div className="card p-5"><h2 className="text-xl font-bold mb-3">التقييمات والتعليقات</h2>
        {comments.length ? comments.map(c => <div key={c.id} className="border-b py-2"><b>{c.name}</b> {"★".repeat(c.stars)}<p>{c.comment}</p></div>) : <p>لا تعليقات بعد.</p>}
        <div className="mt-4"><RatingForm bookId={book.id} enabled={!!book.comments_enabled} /></div></div>
      <div className="card p-5"><h2 className="text-xl font-bold mb-3">الإبلاغ عن مشكلة</h2><ReportForm bookId={book.id} /></div>
    </section>
  </div>;
}
