import {currentAdmin} from "@/lib/auth"; import {storeFile} from "@/lib/db"; import path from "node:path"; import crypto from "node:crypto";
export async function POST(req:Request){
 const admin=await currentAdmin(); if(!admin) return Response.json({error:"unauthorized"},{status:401});
 const form=await req.formData(); const file=form.get("file") as File; const kind=String(form.get("kind")||"pdf");
 if(!file) return Response.json({error:"لا ملف"},{status:400});
 const ext=path.extname(file.name).toLowerCase();
 if(kind==="pdf"&&ext!==".pdf") return Response.json({error:"يجب أن يكون الملف PDF"},{status:400});
 if(kind==="cover"&&![".jpg",".jpeg",".png",".webp",".svg"].includes(ext)) return Response.json({error:"صورة غير مدعومة"},{status:400});
 if(file.size>200*1024*1024) return Response.json({error:"الملف أكبر من 200MB"},{status:400});
 const name=crypto.randomUUID()+ext;
 const type=ext===".pdf"?"application/pdf":ext===".png"?"image/png":ext===".webp"?"image/webp":ext===".svg"?"image/svg+xml":"image/jpeg";
 try{
  const url=await storeFile(kind,name,Buffer.from(await file.arrayBuffer()),type);
  return Response.json({ok:true,url,size:file.size});
 }catch(e:any){return Response.json({error:e.message},{status:500})}}
