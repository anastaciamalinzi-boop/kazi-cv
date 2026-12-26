import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import "./globals.css";
import { LangProvider } from "@/components/LangProvider";
import { HelpButton } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Tracker } from "@/components/Tracker";
import { siteMetadata } from "@/lib/site";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = siteMetadata;

export const viewport: Viewport = { themeColor: "#0b6e4f" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="sw" suppressHydrationWarning className={`${jakarta.variable} ${inter.variable} h-full antialiased`}>
      <head>
        {/* Apply the saved light/dark choice (or the phone's setting) before the page shows, so it never flashes. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("pk_theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans">
        <LangProvider>
          {children}
          <Footer />
          <HelpButton />
          <Suspense fallback={null}>
            <Tracker />
          </Suspense>
        </LangProvider>
      </body>
    </html>
  );
}
