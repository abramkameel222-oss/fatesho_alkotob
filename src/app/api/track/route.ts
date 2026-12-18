import {track} from "@/lib/db"; import {visitorId} from "@/lib/auth";
export async function POST(req:Request){const b=await req.json();
 if(!["view","read","download","visit"].includes(b.type)) return Response.json({error:"bad"},{status:400});
 await track(b.type,b.bookId||null,visitorId(req)); return Response.json({ok:true})}
