import "./globals.css";
import Link from "next/link";
import { SearchBox } from "@/components/ui";
export const metadata = { title: "فتشوا الكتب — مكتبتك العربية لاكتشاف المعرفة والقراءة", description: "مكتبة إلكترونية عربية: تصفح وابحث واقرأ وحمّل كتبًا مجانية وملكية عامة." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ar" dir="rtl"><head>
    <link rel="manifest" href="/manifest.webmanifest" />
    <meta name="theme-color" content="#4A2E1F" />
    <meta name="google-site-verification" content="1tCaQprfZVfMSO0RdiYk--GkVS19rLhivmLUkEj7BBE" />
    <script dangerouslySetInnerHTML={{ __html: "if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')" }} />
  </head><body>
    <header className="bg-[#4A2E1F] text-[#FBF6EC] sticky top-0 z-30 shadow">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4 flex-wrap">
        <Link href="/" className="text-2xl font-bold">📚 فتشوا الكتب</Link>
        <nav className="flex gap-3 text-sm">
          <Link href="/books">جميع الكتب</Link><Link href="/categories">التصنيفات</Link>
          <Link href="/favorites">المفضلة</Link><Link href="/about">من نحن</Link><Link href="/contact">اتصل بنا</Link>
        </nav>
        <div className="flex-1 min-w-48 text-black"><SearchBox /></div>
      </div>
    </header>
    <main className="min-h-[70vh]">{children}</main>
    <footer className="bg-[#1F3864] text-[#EDE3D2] mt-12">
      <div className="max-w-6xl mx-auto px-4 py-8 flex gap-6 flex-wrap text-sm">
        <div><div className="text-xl font-bold">فتشوا الكتب</div><p>مكتبتك العربية لاكتشاف المعرفة والقراءة.</p></div>
        <Link href="/privacy">سياسة الخصوصية</Link><Link href="/terms">شروط الاستخدام</Link>
        <Link href="/copyright">سياسة حقوق النشر</Link><Link href="/cookies">ملفات الارتباط</Link>
        <Link href="/report">الإبلاغ عن مشكلة</Link><Link href="/contact">اتصل بنا</Link>
      </div>
    </footer>
  </body></html>;
}
