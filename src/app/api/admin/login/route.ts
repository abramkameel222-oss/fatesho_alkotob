import {one,verifyPassword} from "@/lib/db"; import {signSession,rateLimit,visitorId} from "@/lib/auth"; import {cookies} from "next/headers";
export async function POST(req:Request){
 if(!rateLimit("login:"+visitorId(req),10,300000)) return Response.json({error:"محاولات كثيرة"},{status:429});
 const b=await req.json();
 const admin=await one("SELECT * FROM admin_users WHERE email=?", [b.email]) as any;
 if(!admin||!verifyPassword(b.password||"",admin.password_hash)) return Response.json({error:"بيانات الدخول غير صحيحة"},{status:401});
 (await cookies()).set("admin_session",signSession(admin.email),{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",path:"/",maxAge:7*86400});
 return Response.json({ok:true})}
