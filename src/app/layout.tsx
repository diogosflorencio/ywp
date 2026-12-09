import type { Metadata } from "next";
import "./globals.css";
import { Unbounded, Sora } from "next/font/google";
import { empresa } from "@/lib/empresa";

const fontDisplay = Unbounded({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-display-var", display: "swap" });
const fontSans = Sora({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(empresa.url),
  title: { default: "YWP | Your Webplace", template: "%s | YWP" },
  description: empresa.descricao,
  alternates: { canonical: "/" },
  openGraph: {
    title: "YWP | Your Webplace",
    description: empresa.descricao,
    url: empresa.url,
    siteName: "YWP",
    locale: "pt_BR",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${fontDisplay.variable} ${fontSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
