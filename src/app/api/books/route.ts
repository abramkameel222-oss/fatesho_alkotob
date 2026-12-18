import {q,bookRow} from "@/lib/db";
export async function GET(req:Request){const slugs=(new URL(req.url).searchParams.get("slugs")||"").split(",").filter(Boolean);
 if(!slugs.length) return Response.json([]);
 const rows=await q(`SELECT * FROM books WHERE status='published' AND slug IN (${slugs.map(()=>"?").join(",")})`, [...slugs]) as any[];
 return Response.json(await Promise.all(rows.map(bookRow)))}
