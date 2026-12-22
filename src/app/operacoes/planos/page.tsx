"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { progresso, type Cartao, type Coluna, type Quadro } from "@/lib/planos";

const data = (d: string) => d.split("-").reverse().join("/");

function Barra({ valor }: { valor: number }) {
  return (
    <div className="plano-progresso">
      <div role="progressbar" aria-valuenow={valor} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${valor}%` }} /></div>
      <b>{valor}%</b>
    </div>
  );
}

export default function Planos() {
  const [quadro, setQuadro] = useState<Quadro | null>(null);
  const [aviso, setAviso] = useState("");
  const [aberto, setAberto] = useState<number | null>(null);
  const [arrastando, setArrastando] = useState<number | null>(null);

  useEffect(() => {
    api<Quadro>("planos").then(setQuadro).catch((e) => setAviso(e.message));
  }, []);

  async function mudar(acao: string, body: object) {
    try {
      setQuadro(await api<Quadro>(`planos/${acao}`, { method: "POST", body }));
      setAviso("");
      return true;
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não deu certo.");
      return false;
    }
  }

  if (!quadro) return <p role="status">{aviso || "Carregando..."}</p>;

  const soltar = (coluna: Coluna, antes?: number) => {
    if (arrastando !== null && arrastando !== antes) void mudar("mover", { id: arrastando, coluna_id: coluna.id, antes });
    setArrastando(null);
  };
  const todas = quadro.cartoes.flatMap((c) => c.subtarefas);
  const geral = progresso(todas);

  return (
    <>
      <div className="page-head">
        <div><h1>Planos</h1><p>O que vem pela frente. Arraste os cartões entre as colunas ou use Mover para.</p></div>
        <button type="button" className="btn" onClick={() => { const nome = window.prompt("Nome da nova coluna"); if (nome) void mudar("coluna", { nome }); }}>Nova coluna</button>
      </div>
      {geral !== null && <div className="card plano-geral"><span>{todas.filter((s) => s.feito).length} de {todas.length} subtarefas feitas</span><Barra valor={geral} /></div>}
      {aviso && <div className="notice" role="alert">{aviso}</div>}

      <div className="quadro">
        {quadro.colunas.map((col, i) => {
          const cartoes = quadro.cartoes.filter((c) => c.coluna_id === col.id);
          return (
            <section key={col.id} className="coluna" aria-label={col.nome} onDragOver={(e) => e.preventDefault()} onDrop={() => soltar(col)}>
              <header>
                <h2>{col.nome} <small>{cartoes.length}</small></h2>
                <details className="menu">
                  <summary aria-label={`Opções da coluna ${col.nome}`}>•••</summary>
                  <button type="button" disabled={i === 0} onClick={() => mudar("ordenar-coluna", { id: col.id, lado: -1 })}>Mover para a esquerda</button>
                  <button type="button" disabled={i === quadro.colunas.length - 1} onClick={() => mudar("ordenar-coluna", { id: col.id, lado: 1 })}>Mover para a direita</button>
                  <button type="button" onClick={() => { const nome = window.prompt("Novo nome", col.nome); if (nome) void mudar("coluna", { id: col.id, nome }); }}>Renomear</button>
                  <button type="button" onClick={() => window.confirm(`Apagar a coluna "${col.nome}"?`) && mudar("apagar-coluna", { id: col.id })}>Apagar coluna</button>
                </details>
              </header>

              {cartoes.map((c) => (
                <article key={c.id} className="cartao" draggable={aberto !== c.id} onDragStart={(e) => { e.dataTransfer.setData("text/plain", String(c.id)); setArrastando(c.id); }} onDrop={(e) => { e.stopPropagation(); soltar(col, c.id); }}>
                  {aberto === c.id
                    ? <Editor cartao={c} colunas={quadro.colunas} mudar={mudar} fechar={() => setAberto(null)} />
                    : <Resumo cartao={c} mudar={mudar} abrir={() => setAberto(c.id)} />}
                </article>
              ))}

              <form onSubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; const titulo = new FormData(form).get("titulo"); if (titulo && (await mudar("cartao", { coluna_id: col.id, titulo }))) form.reset(); }}>
                <input className="input" name="titulo" maxLength={120} placeholder="Novo cartão e Enter" aria-label={`Novo cartão em ${col.nome}`} />
              </form>
            </section>
          );
        })}
      </div>
    </>
  );
}

type Mudar = (acao: string, body: object) => Promise<boolean>;

function Resumo({ cartao: c, mudar, abrir }: { cartao: Cartao; mudar: Mudar; abrir: () => void }) {
  const p = progresso(c.subtarefas);
  return (
    <>
      <h3>{c.titulo}</h3>
      {c.detalhes && <p>{c.detalhes}</p>}
      {c.prazo && <p>Prazo: {data(c.prazo)}</p>}
      {p !== null && <Barra valor={p} />}
      {c.subtarefas.map((s, i) => (
        <label key={i} className={s.feito ? "sub feito" : "sub"}>
          <input type="checkbox" checked={s.feito} onChange={() => mudar("cartao", { ...c, subtarefas: c.subtarefas.map((x, j) => (j === i ? { ...x, feito: !x.feito } : x)) })} />
          <span>{s.texto}</span>
        </label>
      ))}
      <button type="button" className="btn btn-pequeno" onClick={abrir}>Editar</button>
    </>
  );
}

function Editor({ cartao, colunas, mudar, fechar }: { cartao: Cartao; colunas: Coluna[]; mudar: Mudar; fechar: () => void }) {
  const [c, setC] = useState(cartao);
  const sub = (i: number, texto: string) => setC({ ...c, subtarefas: c.subtarefas.map((s, j) => (j === i ? { ...s, texto } : s)) });
  return (
    <form className="editor" onSubmit={async (e) => { e.preventDefault(); if (await mudar("cartao", c)) fechar(); }}>
      <label>Título<input className="input" required maxLength={120} value={c.titulo} onChange={(e) => setC({ ...c, titulo: e.target.value })} /></label>
      <label>Detalhes<textarea className="input" rows={3} maxLength={2000} value={c.detalhes ?? ""} onChange={(e) => setC({ ...c, detalhes: e.target.value })} /></label>
      <label>Prazo<input className="input" type="date" value={c.prazo ?? ""} onChange={(e) => setC({ ...c, prazo: e.target.value })} /></label>
      <label>Mover para<select className="input" value={c.coluna_id} onChange={async (e) => { if (await mudar("mover", { id: c.id, coluna_id: Number(e.target.value) })) fechar(); }}>{colunas.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select></label>
      {c.subtarefas.map((s, i) => (
        <div key={i} className="sub-editar">
          <input className="input" maxLength={160} aria-label={`Subtarefa ${i + 1}`} value={s.texto} onChange={(e) => sub(i, e.target.value)} />
          <button type="button" className="btn btn-pequeno" aria-label={`Remover subtarefa ${i + 1}`} onClick={() => setC({ ...c, subtarefas: c.subtarefas.filter((_, j) => j !== i) })}>×</button>
        </div>
      ))}
      <button type="button" className="btn btn-pequeno" onClick={() => setC({ ...c, subtarefas: [...c.subtarefas, { texto: "", feito: false }] })}>Adicionar subtarefa</button>
      <div className="editor-acoes">
        <button type="submit" className="btn btn-primary btn-pequeno">Salvar</button>
        <button type="button" className="btn btn-pequeno" onClick={fechar}>Cancelar</button>
        <button type="button" className="btn btn-pequeno" onClick={async () => { if (window.confirm(`Apagar "${c.titulo}"?`) && (await mudar("apagar-cartao", { id: c.id }))) fechar(); }}>Apagar</button>
      </div>
    </form>
  );
}
