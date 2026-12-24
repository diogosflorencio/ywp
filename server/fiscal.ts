// Leitura e gravação da Central Fiscal. Não toca em pagamentos, notas nem custos: só lê.
import {
  bases, classes, custosPadrao, obrigacaoDe, perfilVazio, perguntasIniciais, situacoes, titulares,
  type CentralFiscal, type CustoFiscal, type Pago, type Perfil,
} from "../src/lib/fiscal";
import { custoNoMes } from "./metricas";
import { lerConfig, lerCustos, lerNotas, lerPagamentos, gravarConfig } from "./dados";
import type { Banco } from "./tipos";

type Corpo = Record<string, unknown>;
const texto = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);
const umDe = <T extends string>(v: unknown, opcoes: readonly T[], padrao: T): T => (opcoes.includes(v as T) ? (v as T) : padrao);
const data = (v: unknown) => (/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(String(v ?? "")) ? String(v) : "");
const centavos = (v: unknown) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 0 && n <= 1e11 ? n : null;
};
const chaves = <T extends object>(o: T) => Object.keys(o) as (keyof T & string)[];

const mascarar = (doc: string | null) => {
  const d = (doc ?? "").replace(/\D/g, "");
  if (d.length === 11) return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
  if (d.length === 14) return `**.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-**`;
  return null;
};

const json = <T>(t: string | undefined, padrao: T): T => {
  try {
    return t ? (JSON.parse(t) as T) : padrao;
  } catch {
    return padrao;
  }
};
const linhas = async <T>(db: Banco, sql: string) => (await db.prepare(sql).all<T>()).results;

export async function lerCentral(db: Banco, hoje: string): Promise<CentralFiscal> {
  const [config, pagamentos, notas, custosPainel, meses, registros, regras, ajustes, lancamentos, perguntas, anexos, historico] = await Promise.all([
    lerConfig(db), lerPagamentos(db), lerNotas(db), lerCustos(db),
    linhas<{ dados: string }>(db, "SELECT dados FROM fiscal_meses ORDER BY mes"),
    linhas<{ dados: string }>(db, "SELECT dados FROM fiscal_registros"),
    linhas<{ id: number; dados: string; ativa: number }>(db, "SELECT * FROM fiscal_regras ORDER BY id"),
    linhas<{ dados: string }>(db, "SELECT dados FROM fiscal_ajustes"),
    linhas<{ id: number; dados: string; anulado: number }>(db, "SELECT * FROM fiscal_lancamentos ORDER BY id"),
    linhas<{ chave: string; dados: string }>(db, "SELECT * FROM fiscal_perguntas"),
    linhas<CentralFiscal["anexos"][number]>(db, "SELECT id, alvo, nome, tipo, tamanho, criado FROM fiscal_anexos WHERE arquivado = 0 ORDER BY id DESC"),
    linhas<CentralFiscal["historico"][number]>(db, "SELECT quando, quem, acao, alvo, detalhe FROM fiscal_historico ORDER BY id DESC LIMIT 100"),
  ]);
  const nota = new Map(notas.map((n) => [n.pagamento_id, n.status]));
  const salvas = new Map(perguntas.map((p) => [p.chave, json<CentralFiscal["perguntas"][number] | null>(p.dados, null)]));
  const vazia = { resposta: "", decisao: "", respondidoPor: "", validadoEm: "" };
  return {
    hoje,
    perfil: { ...perfilVazio, ...json<Partial<Perfil>>(config.fiscal_perfil, {}) },
    custos: json<CustoFiscal[]>(config.fiscal_custos, custosPadrao),
    meses: meses.map((m) => JSON.parse(m.dados)),
    registros: registros.map((r) => JSON.parse(r.dados)),
    regras: regras.map((r) => ({ ...JSON.parse(r.dados), id: r.id, ativa: Boolean(r.ativa) })),
    ajustes: ajustes.map((a) => JSON.parse(a.dados)),
    lancamentos: lancamentos.map((l) => ({ ...JSON.parse(l.dados), id: l.id, anulado: Boolean(l.anulado) })),
    perguntas: [
      ...perguntasIniciais.map((p) => ({ ...vazia, ...salvas.get(p.chave), ...p })),
      ...[...salvas.values()].filter((p) => p && !perguntasIniciais.some((i) => i.chave === p.chave)).map((p) => p!),
    ],
    anexos,
    historico,
    pagamentos: pagamentos
      .filter((p) => !p.teste)
      .map((p): Pago => ({
        id: p.id, sistema: p.sistema, data: p.data, valor: p.valor, estornado: p.estornado, taxa: p.taxa, metodo: p.metodo, gateway: p.gateway,
        cliente: p.cliente.nome || p.cliente.email || "Sem nome", documento: mascarar(p.cliente.documento), nota: nota.get(p.id) ?? null,
      })),
    custosOperacionais: custosPainel.reduce((a, c) => a + custoNoMes(c, hoje.slice(0, 7)), 0),
  };
}

const historiar = (db: Banco, quem: string, acao: string, alvo: string, detalhe: unknown) =>
  db
    .prepare("INSERT INTO fiscal_historico (quando, quem, acao, alvo, detalhe) VALUES (?, ?, ?, ?, ?)")
    .bind(new Date().toISOString(), quem, acao, alvo, JSON.stringify(detalhe).slice(0, 2000))
    .run();

const MAX_ANEXO = 700_000; // cabe em uma linha do D1 já em base64
const MAX_TOTAL = 50_000_000; // para o banco do painel não crescer sem ninguém ver
// extensão -> [tipo, como o conteúdo começa em base64]
const formatos: Record<string, [string, string]> = {
  pdf: ["application/pdf", "JVBERi"], png: ["image/png", "iVBORw0KGgo"], jpg: ["image/jpeg", "/9j/"], jpeg: ["image/jpeg", "/9j/"],
  xml: ["application/xml", ""], txt: ["text/plain", ""], csv: ["text/csv", ""],
};

/** Aplica uma mudança. Devolve a mensagem do erro, se houver. */
export async function mudarCentral(db: Banco, quem: string, acao: string, c: Corpo): Promise<string | null> {
  if (acao === "perfil") {
    const perfil: Perfil = {
      abertura: data(c.abertura),
      natureza: umDe(c.natureza, ["", "inova", "me", "epp", "mei", "outra"], ""),
      cnae: texto(c.cnae, 20),
      municipio: texto(c.municipio, 80),
      uf: texto(c.uf, 2).toUpperCase(),
      simples: umDe(c.simples, ["desconhecido", "sim", "nao"], "desconhecido"),
      simplesDesde: data(c.simplesDesde),
      contaPJ: umDe(c.contaPJ, ["desconhecido", "sim", "nao"], "desconhecido"),
      certificado: umDe(c.certificado, ["desconhecido", "sim", "nao"], "desconhecido"),
      proLabore: centavos(c.proLabore) ?? 0,
      funcionarios: umDe(c.funcionarios, ["desconhecido", "sim", "nao"], "desconhecido"),
      cnpj: texto(c.cnpj, 30).toUpperCase().replace(/[.\/\-\s]/g, ""),
      razaoSocial: texto(c.razaoSocial, 160),
      naturezaJuridica: texto(c.naturezaJuridica, 100),
      porte: texto(c.porte, 40),
      cnaesSecundarios: texto(c.cnaesSecundarios, 300),
      inscricaoMunicipal: texto(c.inscricaoMunicipal, 30),
      cartaoEm: data(c.cartaoEm),
      regimeReceita: umDe(c.regimeReceita, ["desconhecido", "competencia", "caixa"], "desconhecido"),
    };
    // o CNPJ pode ter letras nas doze primeiras posições desde 2026
    if (perfil.cnpj && !/^[A-Z0-9]{12}\d{2}$/.test(perfil.cnpj)) return "O CNPJ precisa ter 14 posições.";
    await gravarConfig(db, "fiscal_perfil", JSON.stringify(perfil));
    await historiar(db, quem, "cadastro fiscal", "empresa", perfil);
    return null;
  }

  if (acao === "custos") {
    if (!Array.isArray(c.custos)) return "Lista de custos inválida.";
    const custos = (c.custos as Corpo[]).slice(0, 30).map((x) => ({
      nome: texto(x?.nome, 80),
      mensal: centavos(x?.mensal) ?? 0,
      tipo: umDe(x?.tipo, ["obrigatório", "opcional", "eventual"], "opcional"),
      base: umDe(x?.base, chaves(bases), "inferencia"),
      observacao: texto(x?.observacao, 200),
    })).filter((x) => x.nome);
    await gravarConfig(db, "fiscal_custos", JSON.stringify(custos));
    await historiar(db, quem, "custos do CNPJ", "empresa", custos);
    return null;
  }

  if (acao === "registro") {
    const obrigacao = texto(c.obrigacao, 30);
    const competencia = texto(c.competencia, 7);
    if (!obrigacaoDe(obrigacao) || !/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(competencia)) return "Obrigação ou competência inválida.";
    const situacao = umDe(c.situacao, chaves(situacoes), "desconhecida");
    const validadoPor = texto(c.validadoPor, 80);
    const observacao = texto(c.observacao, 1000);
    // cumprido e regularizado pedem uma prova ou uma explicação
    if (situacao === "cumprida" || situacao === "regularizada") {
      const anexo = await db.prepare("SELECT id FROM fiscal_anexos WHERE alvo = ? AND arquivado = 0").bind(`${obrigacao}:${competencia}`).first();
      if (!anexo && !observacao) return "Anexe o comprovante ou escreva onde ele está.";
    }
    const registro = {
      obrigacao, competencia, situacao,
      base: umDe(c.base, chaves(bases), "inferencia"),
      valorEstimado: centavos(c.valorEstimado),
      valorEfetivo: centavos(c.valorEfetivo),
      observacao, validadoPor,
      validadoEm: validadoPor ? data(c.validadoEm) : "",
    };
    await db.prepare("INSERT INTO fiscal_registros (obrigacao, competencia, dados) VALUES (?, ?, ?) ON CONFLICT (obrigacao, competencia) DO UPDATE SET dados = excluded.dados")
      .bind(obrigacao, competencia, JSON.stringify(registro)).run();
    await historiar(db, quem, "obrigação", `${obrigacao}:${competencia}`, registro);
    return null;
  }

  if (acao === "mes") {
    const mes = texto(c.mes, 7);
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) return "Mês inválido.";
    const registro = {
      mes,
      faturamento: umDe(c.faturamento, ["desconhecido", "com", "sem"], "desconhecido"),
      movimentacao: umDe(c.movimentacao, ["desconhecido", "com", "sem"], "desconhecido"),
      atividade: umDe(c.atividade, ["desconhecido", "ativa", "inativa"], "desconhecido"),
      observacao: texto(c.observacao, 500),
      validadoPor: texto(c.validadoPor, 80),
    };
    await db.prepare("INSERT INTO fiscal_meses (mes, dados) VALUES (?, ?) ON CONFLICT (mes) DO UPDATE SET dados = excluded.dados").bind(mes, JSON.stringify(registro)).run();
    await historiar(db, quem, "competência", mes, registro);
    return null;
  }

  if (acao === "regra" || acao === "ajuste") {
    const titular = umDe(c.titular, chaves(titulares), "");
    const classe = umDe(c.classe, chaves(classes), "");
    const validadoPor = texto(c.validadoPor, 80);
    const observacao = texto(c.observacao, 500);
    if (classe && !validadoPor) return "Diga quem validou a classificação.";
    if (acao === "ajuste") {
      const pagamentoId = texto(c.pagamentoId, 120);
      if (!pagamentoId) return "Pagamento inválido.";
      const ajuste = { pagamentoId, titular, classe, validadoPor, observacao };
      await db.prepare("INSERT INTO fiscal_ajustes (pagamento_id, dados) VALUES (?, ?) ON CONFLICT (pagamento_id) DO UPDATE SET dados = excluded.dados").bind(pagamentoId, JSON.stringify(ajuste)).run();
      await historiar(db, quem, "classificação", pagamentoId, ajuste);
      return null;
    }
    if (!titular && !classe) return "Escolha quem recebeu ou a classificação.";
    const regra = { sistema: texto(c.sistema, 30), metodo: texto(c.metodo, 30), gateway: texto(c.gateway, 30), de: data(c.de), ate: data(c.ate), titular, classe, validadoPor, observacao };
    await db.prepare("INSERT INTO fiscal_regras (dados) VALUES (?)").bind(JSON.stringify(regra)).run();
    await historiar(db, quem, "regra criada", "receitas", regra);
    return null;
  }
  if (acao === "desativar-regra") {
    await db.prepare("UPDATE fiscal_regras SET ativa = 0 WHERE id = ?").bind(Number(c.id) || 0).run();
    await historiar(db, quem, "regra desativada", String(Number(c.id) || 0), {});
    return null;
  }

  if (acao === "lancamento") {
    const lancamento = {
      data: data(c.data),
      valor: centavos(c.valor) ?? 0,
      descricao: texto(c.descricao, 120),
      meio: umDe(c.meio, ["pix", "transferencia", "outro"], "pix"),
      sistema: texto(c.sistema, 30),
      titular: umDe(c.titular, chaves(titulares), ""),
      tipo: umDe(c.tipo, ["venda", "transferencia_propria", "outro"], "venda"),
      pagamentoId: texto(c.pagamentoId, 120),
    };
    if (!lancamento.data || !lancamento.valor || !lancamento.descricao) return "Preencha data, valor e descrição.";
    await db.prepare("INSERT INTO fiscal_lancamentos (dados) VALUES (?)").bind(JSON.stringify(lancamento)).run();
    await historiar(db, quem, "lançamento", "receitas", lancamento);
    return null;
  }
  if (acao === "anular-lancamento") {
    await db.prepare("UPDATE fiscal_lancamentos SET anulado = 1 WHERE id = ?").bind(Number(c.id) || 0).run();
    await historiar(db, quem, "lançamento anulado", String(Number(c.id) || 0), {});
    return null;
  }

  if (acao === "pergunta") {
    const pergunta = texto(c.texto, 300);
    const chave = /^[a-z0-9-]{1,40}$/.test(String(c.chave ?? "")) ? String(c.chave) : `propria-${Date.now()}`;
    const fixa = perguntasIniciais.find((p) => p.chave === chave);
    if (!fixa && !pergunta) return "Escreva a pergunta.";
    const registro = {
      chave,
      prioridade: fixa?.prioridade ?? Math.min(3, Math.max(1, Number(c.prioridade) || 2)),
      texto: fixa?.texto ?? pergunta,
      resposta: texto(c.resposta, 3000),
      decisao: texto(c.decisao, 1000),
      respondidoPor: texto(c.respondidoPor, 80),
      validadoEm: data(c.validadoEm),
    };
    await db.prepare("INSERT INTO fiscal_perguntas (chave, dados) VALUES (?, ?) ON CONFLICT (chave) DO UPDATE SET dados = excluded.dados").bind(chave, JSON.stringify(registro)).run();
    await historiar(db, quem, "pergunta", chave, registro);
    return null;
  }

  if (acao === "anexo") {
    const alvo = texto(c.alvo, 80);
    const nome = texto(c.nome, 120).replace(/[\u0000-\u001f\\/]/g, "_");
    const dados = String(c.dados ?? "");
    if (!/^(pergunta:[a-z0-9-]{1,40}|[a-z]+:\d{4}(-\d{2})?)$/.test(alvo) || !nome) return "Arquivo inválido.";
    // o tipo sai da extensão, e PDF e imagem precisam começar como tal
    const formato = formatos[nome.split(".").pop()!.toLowerCase()];
    if (!formato) return "Envie PDF, PNG, JPG, XML, TXT ou CSV.";
    const [tipo, inicio] = formato;
    if (dados.length > (MAX_ANEXO * 4) / 3 + 4) return "O arquivo passa de 700 KB. Envie uma versão menor.";
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(dados) || dados.length % 4 || !dados.startsWith(inicio)) return "O arquivo não confere com a extensão.";
    const tamanho = (dados.length * 3) / 4 - (dados.match(/=+$/)?.[0].length ?? 0);
    if (tamanho > MAX_ANEXO) return "O arquivo passa de 700 KB. Envie uma versão menor.";
    const guardado = await db.prepare("SELECT COALESCE(SUM(tamanho), 0) AS total FROM fiscal_anexos").first<{ total: number }>();
    if ((guardado?.total ?? 0) + tamanho > MAX_TOTAL) return "Os comprovantes chegaram a 50 MB. Hora de movê-los para outro armazenamento.";
    await db.prepare("INSERT INTO fiscal_anexos (alvo, nome, tipo, tamanho, dados, criado) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(alvo, nome, tipo, tamanho, dados, new Date().toISOString()).run();
    await historiar(db, quem, "comprovante anexado", alvo, { nome, tamanho });
    return null;
  }
  if (acao === "arquivar-anexo") {
    await db.prepare("UPDATE fiscal_anexos SET arquivado = 1 WHERE id = ?").bind(Number(c.id) || 0).run();
    await historiar(db, quem, "comprovante arquivado", String(Number(c.id) || 0), {});
    return null;
  }
  return "Ação desconhecida.";
}

export const lerAnexo = (db: Banco, id: number) =>
  db.prepare("SELECT nome, tipo, dados FROM fiscal_anexos WHERE id = ?").bind(id).first<{ nome: string; tipo: string; dados: string }>();
