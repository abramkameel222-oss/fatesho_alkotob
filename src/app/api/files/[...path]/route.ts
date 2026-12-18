import fs from "node:fs"; import path from "node:path";
export async function GET(req:Request,{params}:{params:Promise<any>}){
 const parts=(await params).path as string[];
 const file=path.join(process.cwd(),"data","uploads",...parts.map(decodeURIComponent));
 if(!file.startsWith(path.join(process.cwd(),"data","uploads"))||!fs.existsSync(file)) return new Response("Not found",{status:404});
 const ext=path.extname(file).toLowerCase();
 const type=ext===".pdf"?"application/pdf":ext===".png"?"image/png":ext===".webp"?"image/webp":"image/jpeg";
 return new Response(fs.readFileSync(file) as any,{headers:{"Content-Type":type,"Cache-Control":"public, max-age=86400"}})}
