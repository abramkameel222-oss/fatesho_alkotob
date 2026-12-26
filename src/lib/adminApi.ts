import { one, run, slugify, audit, hashPassword } from "./db";
import { currentAdmin } from "./auth";

export async function handleAdmin(req: Request, resource: string) {
  const admin = await currentAdmin();
  if (!admin) return Response.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json().catch(() => ({}));
  const action = b.action || "save";
  try {
    if (resource === "books") {
      if (action === "delete") { await run("DELETE FROM books WHERE id=?", [b.id]); }
      else {
        const hasPdf = typeof b.pdf === "string" ? b.pdf.trim() !== "" : !!b.pdf;
        if (b.status === "published" && hasPdf && (!b.source || !b.license || b.rights_status !== "approved"))
          return Response.json({ error: "لا يمكن النشر دون مصدر وترخيص واعتماد حقوق" }, { status: 400 });
        if (b.author_name) await run("INSERT OR IGNORE INTO authors(name) VALUES(?)", [b.author_name]);
        const authorId = b.author_name ? (await one("SELECT id FROM authors WHERE name=?", [b.author_name]) as any).id : null;
        const fields = ["title","author_name","short_desc","description","cover","pdf","pdf_size","pages","language","publisher","year","status","source","rights_owner","license","source_url","rights_proof","rights_status","featured","editors_pick","book_of_day","comments_enabled"];
        const numericFields = ["pdf_size", "pages", "year"];
        const vals = fields.map(f => {
          const v = b[f];
          if (numericFields.includes(f)) return v === "" || v === null || v === undefined ? null : Number(v);
          if (["featured", "editors_pick", "book_of_day"].includes(f)) return v === "" || v === null || v === undefined ? 0 : Number(v);
          if (f === "comments_enabled") return v === "" || v === null || v === undefined ? 1 : Number(v);
          return v ?? (f === "status" ? "draft" : f === "language" ? "العربية" : "");
        });
        let id = b.id;
        if (id) {
          await run(`UPDATE books SET ${fields.map(f => f + "=?").join(",")},author_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=?`, [...vals, authorId, id]);
        } else {
          const info = await run(`INSERT INTO books(${fields.join(",")},slug,author_id) VALUES(${fields.map(() => "?").join(",")},?,?)`, [...vals, slugify(b.title) + "-" + Date.now().toString(36), authorId]);
          id = info.lastInsertRowid;
        }
        if (Array.isArray(b.category_ids)) {
          await run("DELETE FROM book_categories WHERE book_id=?", [id]);
          for (const c of b.category_ids) await run("INSERT OR IGNORE INTO book_categories VALUES(?,?)", [id, c]);
        }
        if (typeof b.tags === "string") {
          await run("DELETE FROM book_tags WHERE book_id=?", [id]);
          for (const t of b.tags.split(/[،,]/).map((t: string) => t.trim()).filter(Boolean)) {
            await run("INSERT OR IGNORE INTO tags(name) VALUES(?)", [t]);
            const tid = (await one("SELECT id FROM tags WHERE name=?", [t]) as any).id;
            await run("INSERT OR IGNORE INTO book_tags VALUES(?,?)", [id, tid]);
          }
        }
        await run("INSERT INTO copyright_records(book_id,source,owner,license,source_url,proof,status) VALUES(?,?,?,?,?,?,?)", [id, b.source || "", b.rights_owner || "", b.license || "", b.source_url || "", b.rights_proof || "", b.rights_status || "pending"]);
        await audit(admin.email, "book_save", String(id));
        return Response.json({ ok: true, id });
      }
    }
    if (resource === "categories") {
      if (action === "delete") await run("UPDATE categories SET archived=1 WHERE id=?", [b.id]);
      else if (b.id) await run("UPDATE categories SET name=?,parent_id=?,icon=?,image=?,sort=?,archived=? WHERE id=?", [b.name, b.parent_id || null, b.icon || "📚", b.image || "", b.sort || 0, b.archived || 0, b.id]);
      else await run("INSERT INTO categories(name,slug,parent_id,icon,image,sort) VALUES(?,?,?,?,?,?)", [b.name, slugify(b.name) + "-" + Date.now().toString(36), b.parent_id || null, b.icon || "📚", b.image || "", b.sort || 0]);
    }
    if (resource === "quotes") {
      if (action === "delete") await run("DELETE FROM quotes WHERE id=?", [b.id]);
      else if (b.id) await run("UPDATE quotes SET text=?,book_title=?,author=?,page=?,source=?,show_date=?,active=? WHERE id=?", [b.text, b.book_title || "", b.author || "", b.page || null, b.source || "", b.show_date || "", b.active ?? 1, b.id]);
      else await run("INSERT INTO quotes(text,book_title,author,page,source,show_date,active) VALUES(?,?,?,?,?,?,?)", [b.text, b.book_title || "", b.author || "", b.page || null, b.source || "", b.show_date || "", b.active ?? 1]);
    }
    if (resource === "comments") {
      if (action === "delete") await run("DELETE FROM ratings WHERE id=?", [b.id]);
      else await run("UPDATE ratings SET status=? WHERE id=?", [b.status, b.id]);
    }
    if (resource === "reports") {
      await run("UPDATE reports SET status=? WHERE id=?", [b.status, b.id]);
      if (b.unpublish_book && b.book_id) await run("UPDATE books SET status='archived' WHERE id=?", [b.book_id]);
    }
    if (resource === "sections") await run("UPDATE homepage_sections SET title=?,sort=?,visible=? WHERE id=?", [b.title, b.sort, b.visible, b.id]);
    if (resource === "ads") await run("UPDATE ad_placements SET code=?,visible=? WHERE id=?", [b.code || "", b.visible || 0, b.id]);
    if (resource === "pages") await run("INSERT INTO site_settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", ["page_" + b.key, b.value]);
    if (resource === "admins") {
      if (admin.role !== "admin") return Response.json({ error: "forbidden" }, { status: 403 });
      const roleId = b.role === "editor" ? 2 : 1;
      await run("INSERT INTO admin_users(email,name,password_hash,role_id) VALUES(?,?,?,?)", [b.email, b.name || "", hashPassword(b.password), roleId]);
    }
    await audit(admin.email, resource + "_" + action, JSON.stringify(b).slice(0, 300));
    return Response.json({ ok: true });
  } catch (e: any) { return Response.json({ error: e.message }, { status: 400 }); }
}
