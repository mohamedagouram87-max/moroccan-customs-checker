import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "فاحص الديوانة المغربية | Moroccan Customs & Import Checker (ADII)",
  description:
    "تحليل ذكي للمنتجات قبل الاستيراد أو الشراء من الخارج وفق قوانين إدارة الجمارك والضرائب غير المباشرة المغربية (ADII) وقانون المالية: البند الجمركي Code SH، التراخيص (ONSSA, ANRT, COC)، والرسوم التقديرية.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} h-full`} suppressHydrationWarning>
      <body className="min-h-full bg-slate-50 text-slate-900 dark:bg-[#060f1d] dark:text-slate-100 antialiased transition-colors duration-200">
        {children}
      </body>
    </html>
  );
}
