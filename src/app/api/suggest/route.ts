import {searchBooks} from "@/lib/search";
export async function GET(req:Request){const q=new URL(req.url).searchParams.get("q")||"";
 return Response.json((await searchBooks({q,per:6})).books.map((b:any)=>({id:b.id,title:b.title,slug:b.slug,author_name:b.author_name})))}
