import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "B — حرفت رو بزن",
  description: "فضایی برای فکرها، گفتگوها و آدم‌ها.",
  applicationName: "B"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
