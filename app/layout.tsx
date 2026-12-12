import type { Metadata } from "next";
import "./globals.css";
import "./identity.css";

export const metadata: Metadata = {
  title: "بطولة الشيخ الثانية | قدامى لاعبي الحرادي",
  description: "التسجيل ومتابعة بطولة الشيخ الثانية لقدامى لاعبي الحرادي: الفرق والمجموعات والمباريات والنتائج.",
  icons: {
    icon: [{url:"/icon-32.png",sizes:"32x32",type:"image/png"},{url:"/icon-192.png",sizes:"192x192",type:"image/png"}],
    shortcut: "/icon-32.png",
    apple: [{url:"/apple-touch-icon.png",sizes:"180x180",type:"image/png"}],
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {capable:true,title:"بطولة الشيخ ٢",statusBarStyle:"black-translucent"},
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
