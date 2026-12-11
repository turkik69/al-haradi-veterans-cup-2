import type { Metadata } from "next";
import "./globals.css";
import "./identity.css";

export const metadata: Metadata = {
  title: "بطولة الشيخ الثانية | قدامى لاعبي الحرادي",
  description: "التسجيل ومتابعة بطولة الشيخ الثانية لقدامى لاعبي الحرادي: الفرق والمجموعات والمباريات والنتائج.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body className="antialiased">{children}</body>
    </html>
  );
}
