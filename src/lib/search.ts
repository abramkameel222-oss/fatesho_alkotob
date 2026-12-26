import { q, hydrateBooks, normalizeAr } from "./db";
export async function searchBooks(opts: { q?: string; category?: string; author?: string; sort?: string; page?: number; per?: number }) {
  const per = opts.per || 12, page = Math.max(1, opts.page || 1);
  // استعلام واحد للكتب + 3 استعلامات مجمّعة للتصنيفات والوسوم والتقييمات،
  // بدل استعلامين لكل كتاب مع كل ضغطة حرف في البحث.
  const rows = await q("SELECT * FROM books WHERE status='published'") as any[];
  let list = await hydrateBooks(rows);
  if (opts.category) {
    const slug = opts.category;
    list = list.filter(r => r.categories.some((c: any) => c.slug === slug));
  }
  if (opts.q) {
    const needle = normalizeAr(opts.q);
    list = list.filter(r => normalizeAr([
      r.title, r.author_name, r.description, r.short_desc,
      r.tags.join(" "), r.categories.map((c: any) => c.name).join(" "),
    ].join(" ")).includes(needle));
  }
  if (opts.author) list = list.filter(r => normalizeAr(r.author_name).includes(normalizeAr(opts.author!)));
  const sort = opts.sort || "latest";
  const rated = list.slice().sort((a: any, b: any) =>
    sort === "reads" ? b.reads - a.reads : sort === "downloads" ? b.downloads - a.downloads :
    sort === "rating" ? b.rating - a.rating : String(b.created_at).localeCompare(String(a.created_at)));
  return { total: rated.length, page, per, books: rated.slice((page - 1) * per, page * per) };
}
