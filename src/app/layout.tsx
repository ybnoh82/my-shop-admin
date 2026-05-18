import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";

import { NuqsAdapter } from "nuqs/adapters/next/app";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

import { DarkModeProvider } from "@/components/dark-mode/dark-mode-provider";
import { DarkModeToggle } from "@/components/dark-mode/dark-mode-toggle";
import { SwrProvider } from "@/components/swr-provider";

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
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col">
        <TooltipProvider>
          <DarkModeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <NuqsAdapter>
              <SwrProvider>
                <div>{children}</div>
                <div className="fixed right-4 bottom-4">
                  <DarkModeToggle />
                </div>
                <Toaster />
              </SwrProvider>
            </NuqsAdapter>
          </DarkModeProvider>
        </TooltipProvider>
      </body>
    </html>
  );
}
