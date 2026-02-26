import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { Toaster } from "sonner";
import { SWRProvider } from "@/components/providers/SWRProvider";
import { ThemeProvider } from "@/components/providers/ThemeProvider";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });

export const metadata: Metadata = {
  title: {
    template: "%s — AutoSNS",
    default: "AutoSNS — 소셜 미디어 자동화",
  },
  description: "인스타그램 포스팅을 자동화하는 SaaS 서비스",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body className={`${geist.variable} font-sans antialiased`}>
        <ThemeProvider>
          <SWRProvider>
            {children}
            <Toaster position="top-right" richColors closeButton />
          </SWRProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
