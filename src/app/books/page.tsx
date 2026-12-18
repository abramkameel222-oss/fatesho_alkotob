import BookListPage from "@/components/BookListPage";
export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<any>}){return <BookListPage title="جميع الكتب" params={await searchParams} base="/books"/>}
