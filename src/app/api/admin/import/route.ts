import {one,run,slugify,audit} from "@/lib/db"; import {currentAdmin} from "@/lib/auth"; import * as XLSX from "xlsx";
export async function POST(req:Request){
 const admin=await currentAdmin(); if(!admin) return Response.json({error:"unauthorized"},{status:401});
 const form=await req.formData(); const file=form.get("file") as File; const mode=String(form.get("mode")||"preview");
 if(!file) return Response.json({error:"لا ملف"},{status:400});
 const wb=XLSX.read(Buffer.from(await file.arrayBuffer()));
 const rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]) as any[];
 const errors:string[]=[]; const valid:any[]=[];
 for(let i=0;i<rows.length;i++){const r=rows[i];
   const title=r.title||r["العنوان"]; const author=r.author||r["المؤلف"]||"";
   if(!title){errors.push(`صف ${i+2}: العنوان مطلوب`);continue}
   const dup=await one("SELECT id FROM books WHERE title=? AND author_name=?", [title,author]);
   if(dup){errors.push(`صف ${i+2}: كتاب مكرر (${title})`);continue}
   valid.push({...r,title,author})}
 if(mode==="preview") return Response.json({ok:true,total:rows.length,valid:valid.length,errors,preview:valid.slice(0,10)});
 let inserted=0;
 for(const r of valid){
   const info=await run(`INSERT INTO books(title,slug,author_name,short_desc,description,cover,pdf,language,publisher,year,pages,status,source,license,rights_status)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,'draft',?,?, 'pending')`, [r.title,slugify(r.title)+"-"+Date.now().toString(36)+inserted,r.author,r.short_desc||"",r.description||"",r.cover||"",r.pdf||"",r.language||"العربية",r.publisher||"",r.year||null,r.pages||0,r.source||"",r.license||""]);
   const catName=r.category||r["التصنيف"];
   if(catName){const cat=await one("SELECT id FROM categories WHERE name=?", [catName]) as any;
     if(cat) await run("INSERT OR IGNORE INTO book_categories VALUES(?,?)", [info.lastInsertRowid,cat.id])}
   inserted++}
 await audit(admin.email,"import",`${inserted} books`);
 return Response.json({ok:true,inserted,errors})}
