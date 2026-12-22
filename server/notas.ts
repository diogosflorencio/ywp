// Emissão das notas. Um pagamento gera no máximo uma nota de verdade.
import { empresa, sistemas } from "../src/lib/empresa";
import { cancelarNoGoverno, emitirNoGoverno, xmlDaNota } from "./nfse/nacional";
import { ambienteDe, dataBrasil, digitos, producao, type Ambiente, type Retorno } from "./nfse/tipos";
import { lerConfig, lerPagamentos, lerNotas } from "./dados";
import type { Banco, Env, Nota, Pagamento } from "./tipos";

/** O que ainda falta configurar para emitir. Vazio quando está tudo certo. */
export function faltaParaEmitir(env: Env): string[] {
  const falta: string[] = [];
  if (!env.NFSE_MTLS?.fetch) falta.push("o certificado na Cloudflare (NFSE_MTLS)");
  if (!env.NFSE_CHAVE_PRIVADA) falta.push("NFSE_CHAVE_PRIVADA");
  if (!env.NFSE_CERTIFICADO) falta.push("NFSE_CERTIFICADO");
  if (digitos(env.NFSE_MUNICIPIO).length !== 7) falta.push("NFSE_MUNICIPIO (código IBGE)");
  if ((env.NFSE_OPCAO_SIMPLES || "3") === "3" && !(Number(env.NFSE_PERCENTUAL_SIMPLES) > 0)) falta.push("NFSE_PERCENTUAL_SIMPLES");
  return falta;
}

const comPadrao = (env: Env): Env => ({ ...env, NFSE_CNPJ: env.NFSE_CNPJ || empresa.cnpj });

async function guardar(db: Banco, id: string, ambiente: Ambiente, r: Retorno) {
  await db
    .prepare(
      `UPDATE notas SET status = ?, ambiente = ?, ref = COALESCE(?, ref), numero = COALESCE(?, numero),
         url = COALESCE(?, url), erro = ?, atualizado = ? WHERE pagamento_id = ?`
    )
    .bind(r.status, ambiente, r.ref, r.numero ?? null, r.url ?? null, r.erro ?? null, new Date().toISOString(), id)
    .run();
}

/** Trava a linha antes de falar com o governo: duas execuções juntas não emitem em dobro. */
async function reservar(db: Banco, id: string, ambiente: Ambiente): Promise<{ numero: number; jaEnviada: boolean } | null> {
  const agora = new Date().toISOString();
  const nova = await db
    .prepare("INSERT OR IGNORE INTO notas (pagamento_id, status, ambiente, atualizado) VALUES (?, 'processando', ?, ?)")
    .bind(id, ambiente, agora)
    .run();
  if (!nova.meta?.changes) {
    // "processando" há mais de 10 minutos é envio que ficou sem resposta: pode conferir e repetir
    const antigo = new Date(Date.now() - 10 * 60_000).toISOString();
    const retomada = await db
      .prepare(
        `UPDATE notas SET status = 'processando', ambiente = ?, atualizado = ?, erro = NULL,
           numero_dps = CASE WHEN ambiente = ? THEN numero_dps END,
           ref = CASE WHEN ambiente = 'teste' THEN NULL ELSE ref END,
           numero = CASE WHEN ambiente = 'teste' THEN NULL ELSE numero END,
           url = CASE WHEN ambiente = 'teste' THEN NULL ELSE url END
         WHERE pagamento_id = ? AND (status IN ('erro', 'testada') OR (ambiente = 'teste' AND ? = 'producao')
           OR (status = 'processando' AND atualizado < ?))`
      )
      .bind(ambiente, agora, ambiente, id, ambiente, antigo)
      .run();
    if (!retomada.meta?.changes) return null;
  }

  const linha = await db.prepare("SELECT numero_dps FROM notas WHERE pagamento_id = ?").bind(id).first<{ numero_dps: number | null }>();
  if (linha?.numero_dps) return { numero: linha.numero_dps, jaEnviada: true };
  const contador = await db
    .prepare("INSERT INTO config (chave, valor) VALUES (?, '1') ON CONFLICT (chave) DO UPDATE SET valor = CAST(valor AS INTEGER) + 1 RETURNING valor")
    .bind(`ultima_dps_${ambiente}`)
    .first<{ valor: string | number }>();
  const numero = Number(contador!.valor);
  // gravado antes do envio: a próxima tentativa usa o mesmo número
  await db.prepare("UPDATE notas SET numero_dps = ? WHERE pagamento_id = ?").bind(numero, id).run();
  return { numero, jaEnviada: false };
}

export async function emitir(env: Env, db: Banco, p: Pagamento, opcoes: { semIdentificar?: boolean } = {}): Promise<{ ok: boolean; erro?: string }> {
  const falta = faltaParaEmitir(env);
  if (falta.length) return { ok: false, erro: `Falta configurar: ${falta.join(", ")}` };
  const valor = p.valor - p.estornado;
  if (p.teste) return { ok: false, erro: "Pagamento de teste não gera nota." };
  const config = await lerConfig(db);
  if (config.notas_desde && dataBrasil(p.data) < config.notas_desde) return { ok: false, erro: "Esse pagamento é anterior à data de início das notas." };
  if (valor <= 0) return { ok: false, erro: "Pagamento devolvido não gera nota." };
  if (!opcoes.semIdentificar && ![11, 14].includes(digitos(p.cliente.documento).length)) {
    return { ok: false, erro: "Cliente sem CPF ou CNPJ. Peça o documento ou emita sem identificar." };
  }
  const ambiente = ambienteDe(env);
  const reserva = await reservar(db, p.id, ambiente);
  if (!reserva) return { ok: false, erro: "Essa nota já foi emitida ou está em andamento." };

  const produto = sistemas.find((s) => s.slug === p.sistema)?.nome ?? p.sistema;
  let r: Retorno;
  try {
    r = await emitirNoGoverno(
      comPadrao(env),
      {
        pagamento: p,
        valorCentavos: valor,
        descricao: `${config.descricao_servico || "Assinatura de software"} ${produto}, pagamento de ${dataBrasil(p.data).split("-").reverse().join("/")}`,
        semIdentificar: Boolean(opcoes.semIdentificar),
        numero: reserva.numero,
      },
      ambiente,
      reserva.jaEnviada
    );
  } catch (e) {
    // sem resposta não dá para saber se chegou: fica em andamento, e a próxima tentativa consulta antes de reenviar
    const motivo = e instanceof Error ? e.message : "O governo não respondeu.";
    await db.prepare("UPDATE notas SET erro = ? WHERE pagamento_id = ?").bind(motivo.slice(0, 500), p.id).run();
    return { ok: false, erro: motivo };
  }
  await guardar(db, p.id, ambiente, r);
  return r.status === "erro" ? { ok: false, erro: r.erro ?? "Recusada pelo governo." } : { ok: true };
}

/** Entra no "Confirmar e emitir": dá para emitir agora, sem nenhuma decisão a mais. */
export function prontaParaConfirmar(env: Env, p: Pagamento, n: Nota | undefined, config: Record<string, string | undefined>): boolean {
  if (p.teste || p.valor <= p.estornado || ![11, 14].includes(digitos(p.cliente.documento).length)) return false;
  if (config.notas_desde && dataBrasil(p.data) < config.notas_desde) return false;
  if (!n || n.status === "erro" || (n.ambiente === "teste" && producao(env))) return true;
  // envio sem resposta: depois de 10 minutos pode conferir de novo
  return n.status === "processando" && !n.ref && Date.now() - new Date(n.atualizado).getTime() > 10 * 60_000;
}

/** Se a emissão automática estiver ligada, emite o que foi pago desde então. */
export async function rodada(env: Env, db: Banco) {
  const saida = { emitidas: 0, erros: 0 };
  const config = await lerConfig(db);
  // automático só em produção, e só daquilo que foi pago depois que você ligou
  if (faltaParaEmitir(env).length || !producao(env) || config.emissao_automatica !== "1" || !config.emitir_desde) return saida;
  const porId = new Map((await lerNotas(db)).map((n) => [n.pagamento_id, n]));
  const pendentes = (await lerPagamentos(db)).filter((p) => {
    const n = porId.get(p.id);
    const semNota = !n || n.ambiente === "teste" || (n.status === "processando" && !n.ref);
    return semNota && !p.teste && !(config.notas_desde && dataBrasil(p.data) < config.notas_desde) && p.data >= config.emitir_desde! && p.valor > p.estornado && Boolean(digitos(p.cliente.documento));
  });
  // o plano grátis do D1 aceita 50 consultas por chamada, e cada nota usa umas 7
  for (const p of pendentes.slice(0, 4)) {
    if ((await emitir(env, db, p)).ok) saida.emitidas++;
    else saida.erros++;
  }
  return saida;
}

export async function cancelar(env: Env, db: Banco, nota: Nota, motivo: string) {
  if (!["emitida", "testada"].includes(nota.status) || !nota.ref) return { ok: false, erro: "Só dá para cancelar nota emitida." };
  if (motivo.trim().length < 15) return { ok: false, erro: "Explique o motivo com pelo menos 15 letras." };
  if (faltaParaEmitir(env).length) return { ok: false, erro: "Emissor não configurado." };
  const ambiente = nota.ambiente as Ambiente;
  let r: Retorno;
  try {
    r = await cancelarNoGoverno(comPadrao(env), ambiente, nota.ref, motivo.trim());
  } catch (e) {
    return { ok: false, erro: e instanceof Error ? e.message : "O governo não respondeu." };
  }
  if (r.status !== "cancelada") return { ok: false, erro: r.erro ?? "O governo recusou o cancelamento." };
  await guardar(db, nota.pagamento_id, ambiente, r);
  return { ok: true };
}

export async function xml(env: Env, nota: Nota): Promise<string | null> {
  if (!nota.ref || !env.NFSE_MTLS?.fetch) return null;
  return xmlDaNota(env, nota.ambiente as Ambiente, nota.ref).catch(() => null);
}
