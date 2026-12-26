import fs from "node:fs"; import path from "node:path";
import { one } from "@/lib/db";
export async function GET(req:Request,{params}:{params:Promise<any>}){
 const parts=(await params).path as string[];
 // ملفات محفوظة في قاعدة البيانات (وضع Vercel بلا تخزين خارجي)
 if(parts[0]==="db"&&parts[1]){
  const row=await one("SELECT name,mime,size,data FROM book_files WHERE id=?",[parts[1]]) as any;
  if(!row) return new Response("Not found",{status:404});
  const bytes=Buffer.isBuffer(row.data)?row.data:Buffer.from(row.data);
  return new Response(bytes as any,{headers:{"Content-Type":row.mime||"application/pdf","Content-Length":String(bytes.length),"Cache-Control":"public, max-age=31536000, immutable"}});
 }
 const file=path.join(process.cwd(),"data","uploads",...parts.map(decodeURIComponent));
 if(!file.startsWith(path.join(process.cwd(),"data","uploads"))||!fs.existsSync(file)) return new Response("Not found",{status:404});
 const ext=path.extname(file).toLowerCase();
 const type=ext===".pdf"?"application/pdf":ext===".png"?"image/png":ext===".webp"?"image/webp":"image/jpeg";
 return new Response(fs.readFileSync(file) as any,{headers:{"Content-Type":type,"Cache-Control":"public, max-age=86400"}})}
