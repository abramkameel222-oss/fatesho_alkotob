"use client"; import {useEffect,useState} from "react"; import {BookGrid} from "@/components/BookCard";
export default function Page(){
 const [books,setBooks]=useState<any[]>([]); const [done,setDone]=useState(false);
 useEffect(()=>{const favs=JSON.parse(localStorage.getItem("favorites")||"[]");
  fetch("/api/books?slugs="+encodeURIComponent(favs.join(","))).then(r=>r.json()).then(b=>{setBooks(b);setDone(true)}).catch(()=>setDone(true))},[]);
 return <div className="max-w-6xl mx-auto px-4 py-8"><h1 className="text-3xl font-bold mb-4">المفضلة</h1>
 <p className="mb-4">تُحفظ المفضلة على هذا الجهاز فقط، وقد لا تنتقل عند تغيير الجهاز أو المتصفح أو مسح بيانات التصفح.</p>
 {done&&!books.length?<p className="card p-8 text-center">لا كتب محفوظة بعد.</p>:<BookGrid books={books}/>}</div>}
