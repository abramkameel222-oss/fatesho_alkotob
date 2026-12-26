import Link from "next/link";
export default function BookCard({ book }: { book: any }) {
  return <div className="card p-3 flex flex-col gap-2">
    <Link href={`/book/${book.slug}`}>
      {book.cover ? <img src={book.cover} alt={book.title} loading="lazy" decoding="async" width={400} height={560} className="w-full h-56 object-cover rounded-xl" />
        : <div className="w-full h-56 rounded-xl bg-[#1F3864] text-[#FBF6EC] flex items-center justify-center text-xl p-4 text-center">{book.title}</div>}
    </Link>
    <Link href={`/book/${book.slug}`} className="font-bold text-[#1F3864]">{book.title}</Link>
    <div className="text-sm text-[#6b5844]">{book.author_name}</div>
    <div className="text-sm">{book.rating ? `★ ${book.rating}` : "بدون تقييم بعد"} · 👁 {book.reads} · ⬇ {book.downloads}</div>
    <div className="mt-auto flex gap-2">
      <Link className="btn flex-1 text-center" href={`/read/${book.slug}`}>اقرأ الآن</Link>
      <Link className="btn2 flex-1 text-center" href={`/book/${book.slug}`}>التفاصيل</Link>
    </div>
  </div>;
}
export function BookGrid({ books }: { books: any[] }) {
  if (!books.length) return null;
  return <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">{books.map(b => <BookCard key={b.id} book={b} />)}</div>;
}
