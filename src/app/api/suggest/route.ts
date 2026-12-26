import {searchBooks} from "@/lib/search";
export async function GET(req:Request){const q=new URL(req.url).searchParams.get("q")||"";
 const rows=(await searchBooks({q,per:6})).books.map((b:any)=>({id:b.id,title:b.title,slug:b.slug,author_name:b.author_name}));
 return Response.json(rows,{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=300"}})}
