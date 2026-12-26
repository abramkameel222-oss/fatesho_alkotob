import "./globals.css";
import Link from "next/link";
import localFont from "next/font/local";
import { SearchBox, SiteNav } from "@/components/ui";

const cairo = localFont({
  src: "./fonts/cairo-var.ttf",
  weight: "200 900",
  display: "swap",
  variable: "--font-cairo",
});

export const metadata = { title: "فتشوا الكتب — مكتبتك العربية لاكتشاف المعرفة والقراءة", description: "مكتبة إلكترونية عربية: تصفح وابحث واقرأ وحمّل كتبًا مجانية وملكية عامة." };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ar" dir="rtl" className={cairo.variable}><head>
    <link rel="manifest" href="/manifest.webmanifest" />
    <meta name="theme-color" content="#F9F0DF" />
    <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
    <meta name="google-site-verification" content="1tCaQprfZVfMSO0RdiYk--GkVS19rLhivmLUkEj7BBE" />
    <script dangerouslySetInnerHTML={{ __html: "if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')" }} />
  </head><body>
    <header className="site-header">
      <div className="mx-auto flex max-w-6xl justify-center px-4 pt-5 pb-1">
        <Link href="/" aria-label="فتشوا الكتب"><img src="/logo.png" alt="فتشوا الكتب" className="site-logo" /></Link>
      </div>
      <p className="site-tag">مكتبة عربية لاكتشاف المعرفة والقراءة</p>
      <div className="mx-auto max-w-[720px] px-4"><SearchBox withButton /></div>
      <SiteNav />
      <div className="site-rule" />
    </header>
    <main className="min-h-[70vh]">{children}</main>
    <footer className="site-footer">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-7 gap-y-3 px-4 py-7 text-[13px]">
        <img src="/logo.png" alt="فتشوا الكتب" className="h-12 w-auto" />
        <p className="text-[#7B6A55]">مكتبتك العربية لاكتشاف المعرفة والقراءة.</p>
        <nav className="ms-auto flex flex-wrap gap-5 text-[#5E4E3B]">
          <Link href="/privacy">سياسة الخصوصية</Link><Link href="/terms">شروط الاستخدام</Link>
          <Link href="/copyright">سياسة حقوق النشر</Link><Link href="/cookies">ملفات الارتباط</Link>
          <Link href="/report">الإبلاغ عن مشكلة</Link><Link href="/contact">اتصل بنا</Link>
        </nav>
        <div className="w-full border-t border-[#E1D3B9] pt-4 text-[12px] text-[#8A7862]">© 2026 فتشوا الكتب — جميع الحقوق محفوظة.</div>
      </div>
    </footer>
  </body></html>;
}
