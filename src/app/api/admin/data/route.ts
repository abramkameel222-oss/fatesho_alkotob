import {q,one} from "@/lib/db"; import {currentAdmin} from "@/lib/auth";
export async function GET(){
 const admin=await currentAdmin(); if(!admin) return Response.json({error:"unauthorized"},{status:401});
 const all=async(t:string,o="id DESC")=>await q(`SELECT * FROM ${t} ORDER BY ${o}`);
 // تصنيفات كل كتاب مع صفوف الكتب، حتى يحتفظ فورم التعديل بها بدل ما يمسحها
 const books=(await all("books")) as any[];
 const bc=(await q("SELECT book_id,category_id FROM book_categories")) as any[];
 const catMap:Record<string,number[]>={};
 for(const r of bc){ (catMap[String(r.book_id)] ||= []).push(r.category_id); }
 for(const b of books){ b.category_ids = catMap[String(b.id)] || []; }
 return Response.json({admin:{email:admin.email,role:admin.role},books,categories:await all("categories","sort"),
  quotes:await all("quotes"),comments:await all("ratings"),reports:await all("reports"),sections:await all("homepage_sections","sort"),
  ads:await all("ad_placements"),messages:await all("contact_messages"),audit:await all("audit_logs"),
  settings:Object.fromEntries((await q("SELECT * FROM site_settings") as any[]).map(r=>[r.key,r.value])),
  admins:await q("SELECT a.id,a.email,a.name,r.name role FROM admin_users a LEFT JOIN roles r ON r.id=a.role_id"),
  stats:{
   views:(await one("SELECT COUNT(*) c FROM analytics_events WHERE type='view'") as any).c,
   visitors:(await one("SELECT COUNT(DISTINCT visitor_hash) c FROM analytics_events") as any).c,
   reads:(await one("SELECT COUNT(*) c FROM analytics_events WHERE type='read'") as any).c,
   downloads:(await one("SELECT COUNT(*) c FROM analytics_events WHERE type='download'") as any).c,
   topRead:await q("SELECT title,reads FROM books ORDER BY reads DESC LIMIT 5"),
   topDownload:await q("SELECT title,downloads FROM books ORDER BY downloads DESC LIMIT 5"),
   topCategories:await q("SELECT c.name,COUNT(b.id) n FROM categories c LEFT JOIN book_categories bc ON bc.category_id=c.id LEFT JOIN books b ON b.id=bc.book_id GROUP BY c.id ORDER BY n DESC LIMIT 5"),
   avgRating:(await one("SELECT AVG(stars) a FROM ratings WHERE status='approved'") as any).a||0,
   comments:(await one("SELECT COUNT(*) c FROM ratings") as any).c,
   reports:(await one("SELECT COUNT(*) c FROM reports WHERE status='open'") as any).c,
  }})}
