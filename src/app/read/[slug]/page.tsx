import {q,one} from "@/lib/db"; import {notFound} from "next/navigation"; import Reader from "@/components/Reader";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<any>}){
 const {slug}=await params;
 const book=await one("SELECT * FROM books WHERE slug=? AND status='published'", [decodeURIComponent(slug)]) as any;
 if(!book||!book.pdf) notFound();
 return <Reader slug={book.slug} title={book.title} pdf={book.pdf} bookId={book.id}/>}
