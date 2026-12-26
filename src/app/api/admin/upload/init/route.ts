import { currentAdmin } from "@/lib/auth";
import { fileInit } from "@/lib/db";

// بداية رفع مجزّأ: ننشئ صفًا فارغًا في book_files ونرجّع معرّفه
export async function POST(req: Request) {
  const admin = await currentAdmin();
  if (!admin) return Response.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => ({} as any));
  const name = String(b.name || "file.pdf").slice(0, 200);
  const mime = String(b.mime || "application/pdf");
  const size = Number(b.size || 0);
  if (!size || size > 200 * 1024 * 1024) return Response.json({ error: "حجم غير مقبول" }, { status: 400 });
  const id = await fileInit(name, mime, size);
  return Response.json({ ok: true, id });
}
