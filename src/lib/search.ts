import { q, bookRow, normalizeAr } from "./db";
export async function searchBooks(opts: { q?: string; category?: string; author?: string; sort?: string; page?: number; per?: number }) {
  const per = opts.per || 12, page = Math.max(1, opts.page || 1);
  let rows = await q("SELECT * FROM books WHERE status='published'") as any[];
  if (opts.category) {
    const ids = new Set((await q("SELECT bc.book_id FROM book_categories bc JOIN categories c ON c.id=bc.category_id WHERE c.slug=?", [opts.category]) as any[]).map(r => r.book_id));
    rows = rows.filter(r => ids.has(r.id));
  }
  if (opts.q) {
    const needle = normalizeAr(opts.q);
    const matched: any[] = [];
    for (const r of rows) {
      const tags = (await q("SELECT t.name FROM tags t JOIN book_tags bt ON bt.tag_id=t.id WHERE bt.book_id=?", [r.id]) as any[]).map(x => x.name).join(" ");
      const cats = (await q("SELECT c.name FROM categories c JOIN book_categories bc ON bc.category_id=c.id WHERE bc.book_id=?", [r.id]) as any[]).map(x => x.name).join(" ");
      if (normalizeAr([r.title, r.author_name, r.description, r.short_desc, tags, cats].join(" ")).includes(needle)) matched.push(r);
    }
    rows = matched;
  }
  if (opts.author) rows = rows.filter(r => normalizeAr(r.author_name).includes(normalizeAr(opts.author!)));
  const rated = await Promise.all(rows.map(bookRow));
  const sort = opts.sort || "latest";
  rated.sort((a: any, b: any) =>
    sort === "reads" ? b.reads - a.reads : sort === "downloads" ? b.downloads - a.downloads :
    sort === "rating" ? b.rating - a.rating : String(b.created_at).localeCompare(String(a.created_at)));
  return { total: rated.length, page, per, books: rated.slice((page - 1) * per, page * per) };
}
