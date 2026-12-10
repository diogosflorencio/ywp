import type { Metadata } from "next";
import "./globals.css";
import { Unbounded, Sora } from "next/font/google";
import { empresa } from "@/lib/empresa";

const fontDisplay = Unbounded({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-display-var", display: "swap" });
const fontSans = Sora({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-sans", display: "swap" });

const titulo = "YWP | YourWebPlace, a empresa do Agenndo e do Catallogo";
const resumo =
  "A YWP (YourWebPlace) cria e opera sistemas online. É a empresa do Agenndo, de agendamento online, e do Catallogo, de catálogo e vendas pelo WhatsApp.";

export const metadata: Metadata = {
  metadataBase: new URL(empresa.url),
  title: { default: titulo, template: "%s | YWP" },
  description: resumo,
  applicationName: "YourWebPlace",
  keywords: ["YWP", "YourWebPlace", "Agenndo", "Catallogo", "agendamento online", "catálogo online", "empresa de software", "sistemas online"],
  alternates: { canonical: "/" },
  openGraph: {
    title: titulo,
    description: resumo,
    url: "/",
    siteName: "YourWebPlace",
    locale: "pt_BR",
    type: "website",
    images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "YourWebPlace: onde boas ideias viram sistemas" }],
  },
  twitter: { card: "summary_large_image", title: titulo, description: resumo, images: ["/og.jpg"] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${fontDisplay.variable} ${fontSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
