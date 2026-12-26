import { currentAdmin } from "@/lib/auth";
import { fileDelete } from "@/lib/db";

// حذف ملف مرفوع (للتنظيف أو لمسح ملف من كتاب)
export async function POST(req: Request) {
  const admin = await currentAdmin();
  if (!admin) return Response.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => ({} as any));
  const ids: string[] = Array.isArray(b.ids) ? b.ids.map(String) : b.id ? [String(b.id)] : [];
  if (!ids.length) return Response.json({ error: "لا معرّفات" }, { status: 400 });
  for (const id of ids) await fileDelete(id);
  return Response.json({ ok: true, deleted: ids.length });
}
