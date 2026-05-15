import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";

import { gmarket, pretendard } from "@/fonts";

import "./globals.css";

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "플랜닥스 샵 어드민",
  description: "플랜닥스 샵 어드민",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ko"
      className={`${pretendard.variable} ${gmarket.variable} ${geistMono.variable} nice-scroll h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
