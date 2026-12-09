import type { Metadata } from "next";
import Sidebar from "@/components/Sidebar";

export const metadata: Metadata = {
  title: "Operações",
  robots: { index: false, follow: false },
};

export default function PainelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <div className="notice">Dados de exemplo. A integração com os sistemas e o login ainda não foram ligados.</div>
        {children}
      </main>
    </div>
  );
}
