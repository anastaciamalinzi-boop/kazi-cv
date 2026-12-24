import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Inter } from "next/font/google";
import "./globals.css";
import { LangProvider } from "@/components/LangProvider";
import { HelpButton } from "@/components/Header";
import { Tracker } from "@/components/Tracker";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Pata Ajira: Pata kazi nzuri, kwa kutumia CV sahihi",
  description:
    "Tengeneza CV ya kitaalamu kwa Kiswahili au Kiingereza, iliyolengwa kwa kampuni unayoiomba. Angalia Wasifu wako bure, kisha lipa TZS 4,900 kwa M-Pesa, Mixx by Yas, Airtel Money au HaloPesa.",
};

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
          <HelpButton />
          <Suspense fallback={null}>
            <Tracker />
          </Suspense>
        </LangProvider>
      </body>
    </html>
  );
}
