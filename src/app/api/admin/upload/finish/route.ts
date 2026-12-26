import { currentAdmin } from "@/lib/auth";
import { one } from "@/lib/db";

// نهاية الرفع: نتأكد إن الحجم المرفوع يطابق المطلوب ونرجّع رابط الملف
export async function POST(req: Request) {
  const admin = await currentAdmin();
  if (!admin) return Response.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => ({} as any));
  const id = String(b.id || new URL(req.url).searchParams.get("id") || "");
  if (!id) return Response.json({ error: "معرّف الرفع مفقود" }, { status: 400 });
  const row = await one("SELECT size, length(data) AS got FROM book_files WHERE id=?", [id]) as any;
  if (!row) return Response.json({ error: "الرفع غير موجود" }, { status: 404 });
  if (Number(row.got) !== Number(row.size))
    return Response.json({ error: `الملف ناقص: وصل ${row.got} من ${row.size} بايت` }, { status: 400 });
  return Response.json({ ok: true, url: `/api/files/db/${id}`, size: Number(row.got) });
}
