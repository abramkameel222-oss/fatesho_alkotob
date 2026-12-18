import {one,run} from "@/lib/db"; import {rateLimit,visitorId} from "@/lib/auth";
export async function POST(req:Request){
 if(!rateLimit("report:"+visitorId(req),5)) return Response.json({error:"rate"},{status:429});
 const b=await req.json(); if(!b.message) return Response.json({error:"bad"},{status:400});
 await run("INSERT INTO reports(book_id,type,message,email) VALUES(?,?,?,?)", [b.bookId||null,b.type||"أخرى",String(b.message).slice(0,2000),b.email||""]);
 return Response.json({ok:true})}
