import SiteHeader from "./SiteHeader";
import SiteFooter from "./SiteFooter";

export type Secao = { titulo: string; corpo: React.ReactNode };

// Página de texto legal: índice no topo e seções numeradas.
export default function Documento({ titulo, resumo, atualizado, secoes }: { titulo: string; resumo: string; atualizado: string; secoes: Secao[] }) {
  return (
    <>
      <SiteHeader />
      <main className="container page-top">
        <h1 className="page-title">{titulo}</h1>
        <p className="page-lead">{resumo}</p>
        <p className="doc-data">Atualizado em {atualizado}</p>
        <nav className="doc-indice" aria-label="Seções">
          {secoes.map((s, i) => <a key={s.titulo} href={`#s${i + 1}`}>{s.titulo}</a>)}
        </nav>
        <div className="doc">
          {secoes.map((s, i) => (
            <section key={s.titulo} id={`s${i + 1}`}>
              <h2>{i + 1}. {s.titulo}</h2>
              {s.corpo}
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
