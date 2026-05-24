import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { format } from "date-fns";
import { AppShell } from "@/components/layout/AppShell";
import { getExpenseStats, initDB } from "@/lib/db";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ReceiptIQ",
  description: "Receipt scanner and expense tracking dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  initDB();
  const month = format(new Date(), "yyyy-MM");
  const { total: monthTotalSpend } = getExpenseStats(month);

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <AppShell monthTotalSpend={monthTotalSpend}>{children}</AppShell>
      </body>
    </html>
  );
}
