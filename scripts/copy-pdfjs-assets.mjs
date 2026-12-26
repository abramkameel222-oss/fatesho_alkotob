// ينسخ موارد pdf.js (خرائط الحروف cMap وخطوط PDF القياسية) إلى public/pdfjs
// حتى يعرض القارئ النص العربي والإنجليزي بشكل صحيح بدل ما يستبدل الخطوط.
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const pkg = path.join(root, "node_modules", "pdfjs-dist");
const dest = path.join(root, "public", "pdfjs");

for (const dir of ["cmaps", "standard_fonts"]) {
  const from = path.join(pkg, dir);
  const to = path.join(dest, dir);
  if (!fs.existsSync(from)) { console.warn(`[pdfjs] skipped ${dir}: not found`); continue; }
  fs.mkdirSync(to, { recursive: true });
  let n = 0;
  for (const f of fs.readdirSync(from)) {
    fs.copyFileSync(path.join(from, f), path.join(to, f));
    n++;
  }
  console.log(`[pdfjs] copied ${n} files to public/pdfjs/${dir}`);
}
