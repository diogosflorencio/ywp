import type { Metadata } from "next";
import Sidebar from "@/components/Sidebar";
import ProvedorPainel from "@/components/Painel";

export const metadata: Metadata = {
  title: "Operações",
  robots: { index: false, follow: false },
};

export default function PainelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <ProvedorPainel>{children}</ProvedorPainel>
      </main>
    </div>
  );
}
