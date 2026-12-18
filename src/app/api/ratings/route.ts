import {one,run} from "@/lib/db"; import {rateLimit,visitorId} from "@/lib/auth"; import crypto from "node:crypto";
export async function POST(req:Request){
 if(!rateLimit("rating:"+visitorId(req),5)) return Response.json({error:"rate"}, {status:429});
 const b=await req.json();
 if(!b.bookId||!b.name||b.stars<1||b.stars>5) return Response.json({error:"bad"},{status:400});
 const ip=crypto.createHash("sha256").update(visitorId(req)).digest("hex");
 const dup=await one("SELECT id FROM ratings WHERE book_id=? AND ip_hash=? AND date(created_at)=date('now')", [b.bookId,ip]);
 if(dup) return Response.json({error:"duplicate"},{status:409});
 await run("INSERT INTO ratings(book_id,name,stars,comment,ip_hash) VALUES(?,?,?,?,?)", [b.bookId,String(b.name).slice(0,80),b.stars,String(b.comment||"").slice(0,1000),ip]);
 return Response.json({ok:true})}
