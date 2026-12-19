import {q,one} from "@/lib/db";
export const dynamic="force-dynamic";
export default async function sitemap(){const base=process.env.NEXT_PUBLIC_SITE_URL||"http://localhost:3000";
 const books=await q("SELECT slug,updated_at FROM books WHERE status='published'") as any[];
 const cats=await q("SELECT slug FROM categories WHERE archived=0") as any[];
 return [{url:base},{url:base+"/books"},{url:base+"/categories"},
  ...cats.map(c=>({url:`${base}/category/${encodeURIComponent(c.slug)}`})),
  ...books.map(b=>({url:`${base}/book/${encodeURIComponent(b.slug)}`,lastModified:b.updated_at?new Date(String(b.updated_at).replace(" ","T")).toISOString():undefined}))]}
