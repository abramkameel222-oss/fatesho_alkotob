import BookListPage from "@/components/BookListPage";
export const dynamic="force-dynamic";
export const metadata={robots:{index:false}};
export default async function Page({searchParams}:{searchParams:Promise<any>}){const p=await searchParams;return <BookListPage title={`نتائج البحث${p.q?`: ${p.q}`:""}`} params={p} base="/search"/>}
