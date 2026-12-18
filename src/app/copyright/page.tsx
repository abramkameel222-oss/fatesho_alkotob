import {q,one} from "@/lib/db"; export const dynamic="force-dynamic";
export default async function Page(){const row=await one("SELECT value FROM site_settings WHERE key='page_copyright'") as any;
 return <div className="max-w-4xl mx-auto px-4 py-10"><h1 className="text-3xl font-bold mb-4">صفحة تعريفية</h1><div className="card p-6 leading-9 whitespace-pre-wrap">{row?.value||""}</div></div>}
