import { currentAdmin } from "@/lib/auth";
import { fileAppend } from "@/lib/db";

// جزء من الملف (حتى 4 ميجا) — يُضاف لصف الرفع
export async function POST(req: Request) {
  const admin = await currentAdmin();
  if (!admin) return Response.json({ error: "unauthorized" }, { status: 401 });
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return Response.json({ error: "معرّف الرفع مفقود" }, { status: 400 });
  const buf = Buffer.from(await req.arrayBuffer());
  if (!buf.length) return Response.json({ error: "جزء فارغ" }, { status: 400 });
  if (buf.length > 4 * 1024 * 1024) return Response.json({ error: "الجزء أكبر من 4 ميجا" }, { status: 413 });
  await fileAppend(id, buf);
  return Response.json({ ok: true, received: buf.length });
}
