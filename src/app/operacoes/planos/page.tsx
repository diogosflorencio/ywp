"use client";

import { useEffect, useRef, useState } from "react";
import {
  closestCorners, defaultDropAnimationSideEffects, DndContext, DragOverlay, KeyboardSensor, MouseSensor,
  TouchSensor, useDroppable, useSensor, useSensors, type DragEndEvent, type DragOverEvent, type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { api } from "@/lib/api";
import { progresso, type Cartao, type Coluna, type Quadro } from "@/lib/planos";

type Mudar = (acao: string, body: object) => Promise<boolean>;

const CORES = ["#8f93b8", "#5fc9ff", "#ffb454", "#6fe3b2", "#b49cff", "#ff7a8a"];
const diaMes = (d: string) => `${d.slice(8)}/${d.slice(5, 7)}`;
const hoje = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });

function Barra({ valor }: { valor: number }) {
  return (
    <div className="plano-progresso">
      <div role="progressbar" aria-valuenow={valor} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${valor}%` }} /></div>
      <b>{valor}%</b>
    </div>
  );
}

function Face({ cartao: c }: { cartao: Cartao }) {
  const p = progresso(c.subtarefas);
  const feitas = c.subtarefas.filter((s) => s.feito).length;
  return (
    <>
      <h3>{c.titulo}</h3>
      {c.detalhes && <p>{c.detalhes}</p>}
      {p !== null && <Barra valor={p} />}
      {(c.prazo || p !== null) && (
        <div className="cartao-pe">
          {p !== null && <span>{feitas} de {c.subtarefas.length} subtarefas</span>}
          {c.prazo && <span className={c.prazo < hoje() && p !== 100 ? "atrasado" : undefined}>Prazo {diaMes(c.prazo)}</span>}
        </div>
      )}
    </>
  );
}

function Item({ cartao, abrir }: { cartao: Cartao; abrir: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: cartao.id });
  return (
    <article
      ref={setNodeRef}
      className={`cartao${isDragging ? " fantasma" : ""}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...attributes}
      {...listeners}
      onClick={abrir}
      onKeyDown={(e) => (e.key === "Enter" ? abrir() : listeners?.onKeyDown?.(e))}
    >
      <Face cartao={cartao} />
    </article>
  );
}

function Lista({ coluna, cor, cartoes, total, mudar, abrir, i }: { coluna: Coluna; cor: string; cartoes: Cartao[]; total: number; mudar: Mudar; abrir: (id: number) => void; i: number }) {
  const { setNodeRef, isOver } = useDroppable({ id: `col-${coluna.id}` });
  const [nome, setNome] = useState<string | null>(null);
  const renomear = async () => {
    if (nome && nome !== coluna.nome) await mudar("coluna", { id: coluna.id, nome });
    setNome(null);
  };
  return (
    <section className={`coluna${isOver ? " alvo" : ""}`} style={{ "--cor": cor } as React.CSSProperties} aria-label={coluna.nome}>
      <header>
        {nome === null
          ? <h2><i />{coluna.nome} <small>{cartoes.length}</small></h2>
          : <input className="input" autoFocus value={nome} aria-label="Nome da coluna" onChange={(e) => setNome(e.target.value)} onBlur={renomear} onKeyDown={(e) => (e.key === "Enter" ? renomear() : e.key === "Escape" && setNome(null))} />}
        <details className="menu">
          <summary aria-label={`Opções da coluna ${coluna.nome}`}>•••</summary>
          <div onClick={(e) => e.currentTarget.parentElement?.removeAttribute("open")}>
            <button type="button" onClick={() => setNome(coluna.nome)}>Renomear</button>
            <button type="button" disabled={i === 0} onClick={() => mudar("ordenar-coluna", { id: coluna.id, lado: -1 })}>Mover para a esquerda</button>
            <button type="button" disabled={i === total - 1} onClick={() => mudar("ordenar-coluna", { id: coluna.id, lado: 1 })}>Mover para a direita</button>
            <button type="button" onClick={() => window.confirm(`Apagar a coluna "${coluna.nome}"?`) && mudar("apagar-coluna", { id: coluna.id })}>Apagar coluna</button>
          </div>
        </details>
      </header>
      <SortableContext items={cartoes.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <div ref={setNodeRef} className="pilha">
          {cartoes.map((c) => <Item key={c.id} cartao={c} abrir={() => abrir(c.id)} />)}
        </div>
      </SortableContext>
      <form onSubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; const titulo = new FormData(form).get("titulo"); if (titulo && (await mudar("cartao", { coluna_id: coluna.id, titulo }))) form.reset(); }}>
        <input className="novo" name="titulo" maxLength={120} placeholder="+ Novo cartão" aria-label={`Novo cartão em ${coluna.nome}`} />
      </form>
    </section>
  );
}

function Detalhe({ cartao, colunas, mudar, fechar }: { cartao: Cartao; colunas: Coluna[]; mudar: Mudar; fechar: () => void }) {
  const janela = useRef<HTMLDialogElement>(null);
  const [c, setC] = useState(cartao);
  const [nova, setNova] = useState("");
  useEffect(() => janela.current?.showModal(), []);

  // cada mudança já salva: sem botão de salvar
  const salvar = (mais: Partial<Cartao> = {}) => {
    const depois = { ...c, ...mais };
    setC(depois);
    if (depois.titulo.trim()) void mudar("cartao", depois);
  };
  const p = progresso(c.subtarefas);
  const incluir = () => {
    if (!nova.trim()) return;
    salvar({ subtarefas: [...c.subtarefas, { texto: nova.trim(), feito: false }] });
    setNova("");
  };

  return (
    <dialog ref={janela} className="detalhe-cartao" onClose={fechar} onClick={(e) => e.target === janela.current && janela.current.close()}>
      <div>
        <input className="titulo" value={c.titulo} maxLength={120} aria-label="Título" onChange={(e) => setC({ ...c, titulo: e.target.value })} onBlur={() => salvar()} />
        <div className="duas">
          <label>Coluna
            <select className="input" value={c.coluna_id} onChange={async (e) => { const coluna_id = Number(e.target.value); setC({ ...c, coluna_id }); await mudar("mover", { id: c.id, coluna_id }); }}>
              {colunas.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}
            </select>
          </label>
          <label>Prazo<input className="input" type="date" value={c.prazo ?? ""} onChange={(e) => salvar({ prazo: e.target.value })} /></label>
        </div>
        <label>Detalhes<textarea className="input" rows={4} maxLength={2000} value={c.detalhes ?? ""} onChange={(e) => setC({ ...c, detalhes: e.target.value })} onBlur={() => salvar()} /></label>

        <h4>Subtarefas</h4>
        {p !== null && <Barra valor={p} />}
        {c.subtarefas.map((s, i) => (
          <div key={i} className={s.feito ? "sub feito" : "sub"}>
            <input type="checkbox" checked={s.feito} aria-label={`Feita: ${s.texto}`} onChange={() => salvar({ subtarefas: c.subtarefas.map((x, j) => (j === i ? { ...x, feito: !x.feito } : x)) })} />
            <input value={s.texto} maxLength={160} aria-label={`Subtarefa ${i + 1}`} onChange={(e) => setC({ ...c, subtarefas: c.subtarefas.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)) })} onBlur={() => salvar()} />
            <button type="button" aria-label={`Remover ${s.texto}`} onClick={() => salvar({ subtarefas: c.subtarefas.filter((_, j) => j !== i) })}>×</button>
          </div>
        ))}
        <input className="input" value={nova} maxLength={160} placeholder="Nova subtarefa e Enter" aria-label="Nova subtarefa" onChange={(e) => setNova(e.target.value)} onBlur={incluir} onKeyDown={(e) => e.key === "Enter" && incluir()} />

        <footer>
          <button type="button" className="btn btn-pequeno" onClick={async () => { if (window.confirm(`Apagar "${c.titulo}"?`) && (await mudar("apagar-cartao", { id: c.id }))) janela.current?.close(); }}>Apagar cartão</button>
          <button type="button" className="btn btn-primary btn-pequeno" onClick={() => janela.current?.close()}>Pronto</button>
        </footer>
      </div>
    </dialog>
  );
}

export default function Planejamento() {
  const [quadro, setQuadro] = useState<Quadro | null>(null);
  const [aviso, setAviso] = useState("");
  const [aberto, setAberto] = useState<number | null>(null);
  const [arrastando, setArrastando] = useState<number | null>(null);
  const [novaColuna, setNovaColuna] = useState(false);
  const antesDeArrastar = useRef<Quadro | null>(null);
  const sensores = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    // no celular, segurar um instante para arrastar; deslizar continua rolando a tela
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates, keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] } }),
  );

  useEffect(() => {
    api<Quadro>("planos").then(setQuadro).catch((e) => setAviso(e.message));
  }, []);

  const mudar: Mudar = async (acao, body) => {
    try {
      setQuadro(await api<Quadro>(`planos/${acao}`, { method: "POST", body }));
      setAviso("");
      return true;
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não deu certo.");
      return false;
    }
  };

  if (!quadro) return <p role="status">{aviso || "Carregando..."}</p>;

  const colunaDe = (id: number | string) => (typeof id === "string" ? Number(id.slice(4)) : quadro.cartoes.find((c) => c.id === id)?.coluna_id);

  /** Põe o cartão na coluna, antes de outro ou no fim, já na tela. */
  const posicionar = (id: number, coluna: number, sobre: number | string) =>
    setQuadro((q) => {
      if (!q) return q;
      const de = q.cartoes.findIndex((c) => c.id === id);
      const para = q.cartoes.findIndex((c) => c.id === sobre);
      if (de < 0) return q;
      const cartoes = [...q.cartoes];
      const [cartao] = cartoes.splice(de, 1);
      cartoes.splice(para < 0 ? cartoes.length : para, 0, { ...cartao!, coluna_id: coluna });
      return { ...q, cartoes };
    });

  const comecar = (e: DragStartEvent) => {
    antesDeArrastar.current = quadro;
    setArrastando(Number(e.active.id));
  };
  // enquanto arrasta, os outros cartões já abrem espaço na coluna de destino
  const passar = (e: DragOverEvent) => {
    if (!e.over) return;
    const coluna = colunaDe(e.over.id);
    if (coluna && coluna !== colunaDe(e.active.id)) posicionar(Number(e.active.id), coluna, e.over.id);
  };
  const soltar = (e: DragEndEvent) => {
    const id = Number(e.active.id);
    setArrastando(null);
    const coluna = e.over && colunaDe(e.over.id);
    if (!coluna) return setQuadro(antesDeArrastar.current);
    if (e.over!.id !== id) posicionar(id, coluna, e.over!.id);
    setQuadro((q) => {
      if (!q) return q;
      const lista = q.cartoes.filter((c) => c.coluna_id === coluna);
      const antes = lista[lista.findIndex((c) => c.id === id) + 1]?.id;
      // grava fora da atualização do estado
      queueMicrotask(async () => {
        if (!(await mudar("mover", { id, coluna_id: coluna, antes }))) setQuadro(antesDeArrastar.current);
      });
      return q;
    });
  };

  const todas = quadro.cartoes.flatMap((c) => c.subtarefas);
  const geral = progresso(todas);
  const emMaos = quadro.cartoes.find((c) => c.id === arrastando);
  const cartaoAberto = quadro.cartoes.find((c) => c.id === aberto);

  return (
    <>
      <div className="page-head">
        <div><h1>Planejamento</h1><p>Arraste os cartões entre as colunas. Clique em um para ver e editar.</p></div>
      </div>
      {geral !== null && <div className="plano-geral"><span><b>{todas.filter((s) => s.feito).length}</b> de {todas.length} subtarefas feitas</span><Barra valor={geral} /></div>}
      {aviso && <div className="notice" role="alert">{aviso}</div>}

      <DndContext id="quadro" sensors={sensores} collisionDetection={closestCorners} onDragStart={comecar} onDragOver={passar} onDragEnd={soltar} onDragCancel={() => { setArrastando(null); setQuadro(antesDeArrastar.current); }}>
        <div className="quadro">
          {quadro.colunas.map((col, i) => (
            <Lista key={col.id} coluna={col} i={i} total={quadro.colunas.length} cor={CORES[(col.id - 1) % CORES.length]!} cartoes={quadro.cartoes.filter((c) => c.coluna_id === col.id)} mudar={mudar} abrir={setAberto} />
          ))}
          {novaColuna
            ? <form className="nova-coluna" onSubmit={async (e) => { e.preventDefault(); const nome = new FormData(e.currentTarget).get("nome"); if (nome) await mudar("coluna", { nome }); setNovaColuna(false); }}>
                <input className="input" name="nome" autoFocus maxLength={60} placeholder="Nome e Enter" aria-label="Nome da nova coluna" onBlur={(e) => !e.target.value && setNovaColuna(false)} onKeyDown={(e) => e.key === "Escape" && setNovaColuna(false)} />
              </form>
            : <button type="button" className="nova-coluna" onClick={() => setNovaColuna(true)}>+ Nova coluna</button>}
        </div>
        <DragOverlay dropAnimation={{ duration: 220, easing: "cubic-bezier(.2,.8,.3,1)", sideEffects: defaultDropAnimationSideEffects({ styles: { active: { opacity: "0.35" } } }) }}>
          {emMaos && <article className="cartao na-mao"><Face cartao={emMaos} /></article>}
        </DragOverlay>
      </DndContext>

      {cartaoAberto && <Detalhe key={cartaoAberto.id} cartao={cartaoAberto} colunas={quadro.colunas} mudar={mudar} fechar={() => setAberto(null)} />}
    </>
  );
}
