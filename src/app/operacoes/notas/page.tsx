"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import Fonte from "@/components/Fonte";
import Pendencias from "./Pendencias";
import { dia, metodos, reais } from "@/lib/format";
import type { Nota } from "../../../../server/tipos";

type Item = {
  id: string; sistema: string; data: string; valor: number; estornado: number; metodo: string;
  cliente: string; documento: string | null; nota: Nota | null; pronta: boolean;
};
type Resposta = {
  emissor: { ambiente: string; falta: string[]; automatica: boolean; desde: string | null; notasDesde: string | null; descricao: string };
  itens: Item[];
};

const ROTULOS: Record<string, string> = {
  processando: "Em andamento", emitida: "Emitida", testada: "Teste aprovado", erro: "Recusada", cancelada: "Cancelada", dispensada: "Dispensada",
};
const FILTROS = [
  { id: "pendentes", nome: "Falta emitir" },
  { id: "emitidas", nome: "Emitidas" },
  { id: "todas", nome: "Todas" },
] as const;

/** Sem nota de verdade: nunca enviada, recusada, ou só testada. */
const semNota = (i: Item) => i.valor > i.estornado && (!i.nota || i.nota.status === "erro" || i.nota.status === "testada" || (i.nota.status === "processando" && !i.nota.ref) || i.nota.ambiente === "teste");

export default function Notas() {
  const [dados, setDados] = useState<Resposta | null>(null);
  const [filtro, setFiltro] = useState<(typeof FILTROS)[number]["id"]>("pendentes");
  const [ocupado, setOcupado] = useState("");
  const [aviso, setAviso] = useState("");
  const [andamento, setAndamento] = useState("");
  const [resultado, setResultado] = useState("");

  const carregar = useCallback(async () => setDados(await api<Resposta>("notas")), []);
  useEffect(() => {
    carregar().catch((e) => setAviso(e.message));
  }, [carregar]);

  async function agir(chave: string, caminho: string, body: unknown = {}) {
    setOcupado(chave);
    setAviso("");
    try {
      await api(caminho, { method: "POST", body });
      await carregar();
    } catch (e) {
      setAviso(e instanceof Error ? e.message : "Não deu certo.");
    } finally {
      setOcupado("");
    }
  }
  /** Uma por vez, para uma recusa não derrubar as outras. Três seguidas param o lote. */
  async function emitirTodas(lista: Item[]) {
    setOcupado("lote");
    setAviso("");
    setResultado("");
    let feitas = 0;
    let seguidas = 0;
    let motivo = "";
    let falhas = 0;
    for (const [n, i] of lista.entries()) {
      setAndamento(`Emitindo ${n + 1} de ${lista.length}...`);
      try {
        await api(`notas/${encodeURIComponent(i.id)}/emitir`, { method: "POST", body: {} });
        feitas++;
        seguidas = 0;
      } catch (e) {
        falhas++;
        motivo = e instanceof Error ? e.message : "Não deu certo.";
        if (++seguidas === 3) break;
      }
    }
    await carregar().catch(() => {});
    setAndamento("");
    setOcupado("");
    setResultado(feitas === 1 ? "1 nota emitida." : `${feitas} notas emitidas.`);
    if (falhas) setAviso(`${falhas} não saíram${seguidas === 3 ? " e o envio parou" : ""}. Último motivo: ${motivo}`);
  }
  const acao = (i: Item, nome: string, body?: unknown) => agir(i.id, `notas/${encodeURIComponent(i.id)}/${nome}`, body);

  if (!dados) return <p role="status">{aviso || "Carregando..."}</p>;
  const { emissor, itens } = dados;
  const pronto = emissor.falta.length === 0;
  // o que entrou antes de a empresa começar a emitir não aparece como pendência
  const pendente = (i: Item) => semNota(i) && !(emissor.notasDesde && new Date(i.data).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" }) < emissor.notasDesde);
  const lista = itens.filter((i) => (filtro === "todas" ? true : filtro === "emitidas" ? i.nota?.status === "emitida" : pendente(i)));
  const prontas = itens.filter((i) => i.pronta);
  const total = prontas.reduce((s, i) => s + i.valor - i.estornado, 0);
  const semDocumento = itens.filter((i) => pendente(i) && !i.documento).length;
  // sem a data de início, o lote pegaria pagamentos de antes do CNPJ
  const faltaData = emissor.ambiente === "producao" && !emissor.notasDesde;
  const devolvidasComNota = itens.filter((i) => i.nota?.status === "emitida" && i.estornado > 0);

  return (
    <>
      <div className="page-head">
        <div><h1>Notas fiscais</h1><p>Uma NFS-e por pagamento recebido, no CNPJ da empresa.</p></div>
      </div>

      {!pronto && <Pendencias falta={emissor.falta} />}
      <Fonte itens={[
        ["A lista", "São os pagamentos que o Catallogo e o Agenndo entregam ao painel. Cada linha é um pagamento."],
        ["Nome e CPF ou CNPJ", "O que o cliente informou no sistema em que pagou. Quem não informou aparece sem documento."],
        ["Situação da nota", "Guardada no banco do painel, conforme a resposta do governo."],
        ["Não precisa", "Só tira o pagamento da lista de pendências. Dá para reabrir. Não muda o imposto: ele é calculado sobre o que entrou, com ou sem nota."],
        ["Clientes", "Cada cliente passa a ver no sistema dele as notas emitidas de verdade."],
      ]} />
      {pronto && emissor.ambiente !== "producao" && <div className="notice">Modo de teste: as notas vão para o ambiente de testes do governo e não valem. Para valer, use NFSE_AMBIENTE=producao.</div>}
      {devolvidasComNota.length > 0 && <div className="notice">{devolvidasComNota.length} pagamento(s) devolvido(s) ainda têm nota emitida. Cancele a nota ou fale com a contabilidade.</div>}
      {aviso && <div className="notice" role="alert">{aviso}</div>}

      {resultado && <p role="status" style={{ marginBottom: 14 }}>{resultado}</p>}

      {pronto && (prontas.length > 0 || andamento) && (
        <div className="card" style={{ marginBottom: 14 }}>
          <h3>{prontas.length === 1 ? "1 nota esperando sua confirmação" : `${prontas.length} notas esperando sua confirmação`}</h3>
          <p style={{ marginBottom: 12 }}>
            Total de {reais(total)}.
            {semDocumento > 0 && ` Fora disso, ${semDocumento} sem CPF ou CNPJ: decida uma a uma na lista.`}
          </p>
          <button type="button" className="btn btn-primary" disabled={ocupado !== "" || faltaData}
            onClick={() => {
              if (emissor.ambiente === "producao" && !window.confirm(`Emitir ${prontas.length} nota(s), no total de ${reais(total)}?`)) return;
              void emitirTodas(prontas);
            }}>{andamento || "Confirmar e emitir"}</button>
          {faltaData && <p className="nota-rodape">Antes, preencha abaixo a data a partir de quando emitir.</p>}
        </div>
      )}

      <div className="card" style={{ marginBottom: 14 }}>
        <label className="chave-linha">
          <input type="checkbox" checked={emissor.automatica} disabled={ocupado === "auto" || (!emissor.automatica && (!pronto || emissor.ambiente !== "producao"))} onChange={(e) => agir("auto", "config", { automatica: e.target.checked })} />
          <span>Emitir sem pedir minha confirmação os próximos pagamentos{emissor.automatica && emissor.desde ? ` (ligado desde ${dia(emissor.desde)})` : ""}</span>
        </label>
        <div className="field" style={{ maxWidth: 240, marginTop: 14, marginBottom: 0 }}>
          <label htmlFor="notas-desde">Emitir só de pagamentos a partir de</label>
          <input id="notas-desde" className="input" type="date" defaultValue={emissor.notasDesde ?? ""} onBlur={(e) => e.target.value !== (emissor.notasDesde ?? "") && void agir("desde", "config", { notasDesde: e.target.value })} />
        </div>
        <p className="nota-rodape">Use o dia em que o CNPJ passou a receber. Pagamentos antigos e clientes sem CPF ficam aqui para você decidir. Texto da nota: {emissor.descricao}.</p>
      </div>

      <div className="acoes" style={{ marginBottom: 12 }} role="group" aria-label="Filtrar notas">
        {FILTROS.map((f) => (
          <button key={f.id} type="button" className="btn btn-pequeno" aria-pressed={filtro === f.id} onClick={() => setFiltro(f.id)}>
            {f.nome}{f.id === "pendentes" ? ` (${itens.filter(pendente).length})` : ""}
          </button>
        ))}
      </div>

      <div className="card table-wrap">
        <table className="t">
          <thead><tr><th>Data</th><th>Cliente</th><th className="num">Valor</th><th>Nota</th><th>Ações</th></tr></thead>
          <tbody>
            {lista.map((i) => (
              <tr key={i.id}>
                <td>{dia(i.data)}<br /><small>{i.sistema}</small></td>
                <td>{i.cliente}<br /><small>{i.documento ?? "Sem CPF ou CNPJ"}</small></td>
                <td className="num">{reais(i.valor - i.estornado)}<br /><small>{metodos[i.metodo] ?? i.metodo}</small></td>
                <td>
                  {i.nota ? <span className={i.nota.status === "erro" || i.nota.status === "processando" ? "tag warn" : "tag"}>{ROTULOS[i.nota.status]}</span> : "Não emitida"}
                  {i.nota?.numero ? <><br /><small>nº {i.nota.numero}</small></> : null}
                  {i.nota?.erro ? <><br /><small>{i.nota.erro}</small></> : null}
                </td>
                <td className="acoes">
                  {pendente(i) && (
                    <>
                      <button type="button" className="btn btn-pequeno" disabled={!pronto || ocupado === i.id || ocupado === "lote"}
                        onClick={() => {
                          const semIdentificar = !i.documento;
                          if (semIdentificar && !window.confirm("Esse cliente não tem CPF ou CNPJ. Emitir a nota sem identificar quem pagou?")) return;
                          if (emissor.ambiente === "producao" && !window.confirm(`Emitir nota de ${reais(i.valor - i.estornado)} para ${i.cliente}?`)) return;
                          void acao(i, "emitir", { semIdentificar });
                        }}>Emitir</button>
                      {i.nota?.status !== "testada" && i.nota?.status !== "processando" && <button type="button" className="btn btn-pequeno" disabled={ocupado === i.id} onClick={() => void acao(i, "dispensar")}>Não precisa</button>}
                    </>
                  )}
                  {i.nota?.status === "dispensada" && <button type="button" className="btn btn-pequeno" onClick={() => void acao(i, "reabrir")}>Reabrir</button>}
                  {i.nota?.ref && (i.nota.status === "emitida" || i.nota.status === "testada") && (
                    <>
                      {i.nota.url && <a className="btn btn-pequeno" href={i.nota.url} target="_blank" rel="noopener noreferrer">Ver nota</a>}
                      <a className="btn btn-pequeno" href={`/api/notas/${encodeURIComponent(i.id)}/xml`}>XML</a>
                      <button type="button" className="btn btn-pequeno" disabled={ocupado === i.id}
                        onClick={() => {
                          const motivo = window.prompt("Motivo do cancelamento (pelo menos 15 letras):");
                          if (motivo) void acao(i, "cancelar", { motivo });
                        }}>Cancelar nota</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {!lista.length && <tr><td colSpan={5}>{filtro === "pendentes" ? "Nada para emitir." : "Nenhum pagamento aqui."}</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
