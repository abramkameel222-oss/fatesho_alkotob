import {one,run} from "@/lib/db"; import {rateLimit,visitorId} from "@/lib/auth";
export async function POST(req:Request){
 if(!rateLimit("contact:"+visitorId(req),3)) return Response.json({error:"rate"},{status:429});
 const b=await req.json(); if(!b.name||!b.email||!b.message) return Response.json({error:"bad"},{status:400});
 await run("INSERT INTO contact_messages(name,email,subject,message) VALUES(?,?,?,?)", [b.name,b.email,b.subject||"",String(b.message).slice(0,3000)]);
 return Response.json({ok:true})}
