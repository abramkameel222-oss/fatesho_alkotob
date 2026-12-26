"use client";
import { useEffect, useRef, useState } from "react";
export default function Reader({ slug, title, pdf, bookId }: { slug: string; title: string; pdf: string; bookId: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const docRef = useRef<any>(null);
  const [page, setPage] = useState(1); const [total, setTotal] = useState(0);
  const [zoom, setZoom] = useState(1.2); const [dark, setDark] = useState(false);
  const [query, setQuery] = useState(""); const [msg, setMsg] = useState("جارٍ تحميل الكتاب…");
  useEffect(() => {
    (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
        const doc = await pdfjs.getDocument({
          url: pdf,
          cMapUrl: "/pdfjs/cmaps/",
          cMapPacked: true,
          standardFontDataUrl: "/pdfjs/standard_fonts/",
        }).promise;
        docRef.current = doc; setTotal(doc.numPages);
        const prog = JSON.parse(localStorage.getItem("reading-progress") || "{}");
        setPage(Math.min(prog[slug]?.page || 1, doc.numPages));
        setMsg("");
        fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "read", bookId }) });
      } catch (e) { setMsg("تعذر تحميل ملف PDF. يمكنك تحميله من صفحة الكتاب."); }
    })();
  }, [pdf, slug, bookId]);
  useEffect(() => {
    (async () => {
      const doc = docRef.current; if (!doc || !canvasRef.current) return;
      const p = await doc.getPage(page);
      const viewport = p.getViewport({ scale: zoom });
      const canvas = canvasRef.current;
      canvas.width = viewport.width; canvas.height = viewport.height;
      await p.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
      const prog = JSON.parse(localStorage.getItem("reading-progress") || "{}");
      prog[slug] = { page, title, at: Date.now() };
      localStorage.setItem("reading-progress", JSON.stringify(prog));
    })();
  }, [page, zoom, total, slug, title]);
  async function search() {
    const doc = docRef.current; if (!doc || !query) return;
    for (let i = 1; i <= doc.numPages; i++) {
      const p = await doc.getPage(i); const tc = await p.getTextContent();
      const text = tc.items.map((it: any) => it.str).join(" ");
      if (text.toLowerCase().includes(query.toLowerCase())) { setPage(i); setMsg(`وجدنا النص في صفحة ${i}`); return; }
    }
    setMsg("لم نجد النص. قد يكون الملف ممسوحًا ضوئيًا ويحتاج OCR.");
  }
  return <div className={dark ? "bg-[#14100d] text-[#F0E3CC] min-h-screen" : ""}>
    <div className="max-w-5xl mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-4" style={dark ? { color: "#F0E3CC" } : {}}>{title}</h1>
      <div className="flex gap-2 flex-wrap items-center mb-4">
        <button className="btn2" onClick={() => setPage(Math.max(1, page - 1))}>السابق</button>
        <span>صفحة <input style={{ width: 70, display: "inline-block" }} type="number" value={page} min={1} max={total || 1}
          onChange={e => setPage(Math.min(total || 1, Math.max(1, Number(e.target.value) || 1)))} /> من {total}</span>
        <button className="btn2" onClick={() => setPage(Math.min(total || 1, page + 1))}>التالي</button>
        <button className="btn2" onClick={() => setZoom(z => Math.min(3, z + 0.2))}>تكبير +</button>
        <button className="btn2" onClick={() => setZoom(z => Math.max(0.5, z - 0.2))}>تصغير −</button>
        <button className="btn2" onClick={() => document.documentElement.requestFullscreen?.()}>ملء الشاشة</button>
        <button className="btn2" onClick={() => setDark(!dark)}>{dark ? "وضع نهاري" : "وضع ليلي"}</button>
        <span className="flex gap-1"><input placeholder="بحث داخل الكتاب" value={query} onChange={e => setQuery(e.target.value)} />
        <button className="btn" onClick={search}>بحث</button></span>
      </div>
      {msg && <p className="mb-3">{msg}</p>}
      <div className="overflow-auto text-center"><canvas ref={canvasRef} className="max-w-full h-auto shadow bg-white" /></div>
      <p className="text-sm mt-4">يُحفظ تقدمك على هذا الجهاز فقط، وقد لا ينتقل عند تغيير الجهاز أو مسح بيانات التصفح.</p>
    </div>
  </div>;
}
