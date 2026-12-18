import Link from "next/link"; import {q,one} from "@/lib/db";
export const dynamic="force-dynamic";
export default async function Page(){
 const cats=await q("SELECT c.*,COUNT(b.id) n FROM categories c LEFT JOIN book_categories bc ON bc.category_id=c.id LEFT JOIN books b ON b.id=bc.book_id AND b.status='published' WHERE c.archived=0 GROUP BY c.id ORDER BY c.sort") as any[];
 return <div className="max-w-6xl mx-auto px-4 py-8"><h1 className="text-3xl font-bold mb-6">التصنيفات</h1>
 <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">{cats.map(c=>
  <Link key={c.id} href={`/category/${c.slug}`} className="card p-5 text-center"><div className="text-4xl">{c.icon}</div>
  <div className="font-bold mt-2">{c.name}</div><div className="text-sm">{c.n} كتاب</div></Link>)}</div></div>}
