import {one,track} from "@/lib/db"; import {visitorId} from "@/lib/auth"; import fs from "node:fs"; import path from "node:path";
export async function GET(req:Request,{params}:{params:Promise<any>}){
 const {id}=await params;
 const book=await one("SELECT * FROM books WHERE id=? AND status='published'", [id]) as any;
 if(!book||!book.pdf) return new Response("Not found",{status:404});
 await track("download",book.id,visitorId(req));
 if(book.pdf.startsWith("/api/files/db/")){
   const row=await one("SELECT mime,data FROM book_files WHERE id=?",[book.pdf.split("/").pop()]) as any;
   if(!row) return new Response("File missing",{status:404});
   const bytes=Buffer.isBuffer(row.data)?row.data:Buffer.from(row.data);
   return new Response(bytes as any,{headers:{"Content-Type":"application/pdf","Content-Length":String(bytes.length),"Content-Disposition":`attachment; filename="book-${book.id}.pdf"`}});
 }
 if(book.pdf.startsWith("/samples/")||book.pdf.startsWith("/uploads/")){
   const file=book.pdf.startsWith("/samples/")?path.join(process.cwd(),"public",book.pdf):path.join(process.cwd(),"data",book.pdf);
   if(!fs.existsSync(file)) return new Response("File missing",{status:404});
   return new Response(fs.readFileSync(file) as any,{headers:{"Content-Type":"application/pdf","Content-Disposition":`attachment; filename="book-${book.id}.pdf"`}});
 }
 return Response.redirect(book.pdf)}
