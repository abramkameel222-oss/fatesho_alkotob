"use client"; import {useState} from "react";
export default function Page(){const [msg,setMsg]=useState("");
 return <div className="max-w-2xl mx-auto px-4 py-10"><h1 className="text-3xl font-bold mb-4">اتصل بنا</h1>
 <form className="card p-6 space-y-3" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);if(f.get("website"))return;
  const r=await fetch("/api/contact",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:f.get("name"),email:f.get("email"),subject:f.get("subject"),message:f.get("message")})});
  setMsg(r.ok?"تم استلام رسالتك، شكرًا.":"حدث خطأ، حاول لاحقًا.")}}>
 <input name="website" className="hidden" tabIndex={-1}/><input name="name" required placeholder="الاسم"/>
 <input name="email" type="email" required placeholder="البريد الإلكتروني"/><input name="subject" required placeholder="عنوان الرسالة"/>
 <textarea name="message" required placeholder="نص الرسالة" rows={6}/><button className="btn">إرسال</button>{msg&&<p>{msg}</p>}</form></div>}
