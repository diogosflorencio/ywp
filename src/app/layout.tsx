import type { Metadata } from "next";
import "./globals.css";
import { empresa } from "@/lib/empresa";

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

const themeScript = `(function(){try{var t=localStorage.getItem('ywp-theme');if(!t){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
