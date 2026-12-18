import {q,one} from "@/lib/db"; import BookListPage from "@/components/BookListPage"; import {notFound} from "next/navigation";
export const dynamic="force-dynamic";
export default async function Page({params,searchParams}:{params:Promise<any>,searchParams:Promise<any>}){
 const {slug}=await params; const cat=await one("SELECT * FROM categories WHERE slug=? AND archived=0", [decodeURIComponent(slug)]) as any;
 if(!cat) notFound();
 return <BookListPage title={cat.name} params={{...(await searchParams),category:cat.slug}} base={`/category/${cat.slug}`}/>}
