import {handleAdmin} from "@/lib/adminApi";
export async function POST(req:Request){return handleAdmin(req,"categories")}
