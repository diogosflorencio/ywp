// Todas as rotas /api/*. Fora do login e da sincronização agendada, só com sessão do operador.
import { aConfirmar, calcular, proximoMes } from "./metricas";
import { limparSite, padrao } from "../src/lib/site";
import { limparFicha } from "../src/lib/ficha";
import { lerQuadro, mudarQuadro } from "./planos";
import { lerFunil } from "./funil";
import { lerAnexo, lerCentral, mudarCentral } from "./fiscal";
import { alertas, diaAntes } from "../src/lib/funil";
import { notasDoCliente, xmlDoCliente, sistemaDaChave } from "./clientes";
import { conferirGoogle, criarSessao, encerrarSessao, lerSessao, loginConfigurado } from "./sessao";
import { fontes, sincronizar } from "./sincronizar";
import { cancelar, emitir, faltaParaEmitir, prontaParaConfirmar, rodada, xml } from "./notas";
import { gravarConfig, lerConfig, lerCustos, lerNotas, lerPagamento, lerPagamentos, lerResumos, lerSincronizacoes } from "./dados";
import { producao } from "./nfse/tipos";
import type { Env, Nota } from "./tipos";

const json = (dados: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(dados), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...headers },
  });
const erro = (mensagem: string, status = 400) => json({ erro: mensagem }, status);
/** O corpo em JSON, sempre um objeto. */
const corpoDe = async (request: Request): Promise<object> => {
  const c: unknown = await request.json().catch(() => null);
  return c && typeof c === "object" && !Array.isArray(c) ? c : {};
};
const resposta = (r: { ok: boolean; erro?: string }) => (r.ok ? json({ ok: true }) : erro(r.erro ?? "Não deu certo."));

const mascarar = (doc: string | null) => {
  const d = (doc ?? "").replace(/\D/g, "");
  if (d.length === 11) return `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**`;
  if (d.length === 14) return `**.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-**`;
  return null;
};

export async function atender(request: Request, env: Env, buscar: typeof fetch = fetch): Promise<Response> {
  const url = new URL(request.url);
  let rota: string[];
  try {
    rota = url.pathname.replace(/^\/api\/?/, "").replace(/\/$/, "").split("/").map(decodeURIComponent);
  } catch {
    return erro("Endereço inválido.");
  }
  const metodo = request.method;
  const caminho = rota.join("/");

  // pública: o que o painel trocou na página inicial
  if (caminho === "site" && metodo === "GET") {
    const salvo = env.DB ? (await lerConfig(env.DB).catch(() => ({}) as Record<string, string | undefined>)).site : undefined;
    return json(salvo ? limparSite(JSON.parse(salvo)) : padrao, 200, { "cache-control": "public, max-age=60" });
  }

  // os sistemas buscam as notas dos próprios clientes, de servidor para servidor, com a chave de cada um
  if (rota[0] === "clientes" && metodo === "POST") {
    const sistema = sistemaDaChave(env, request.headers.get("authorization"));
    if (!sistema) return erro("Chave não aceita.", 401);
    if (!env.DB) return erro("Banco do painel não configurado.", 503);
    const corpo = (await corpoDe(request)) as { email?: unknown; pagamento?: unknown };
    const email = typeof corpo.email === "string" ? corpo.email.trim().toLowerCase() : "";
    if (!email.includes("@")) return erro("Informe o e-mail do cliente.");
    if (caminho === "clientes/notas") return json({ notas: await notasDoCliente(env.DB, sistema, email) });
    if (caminho === "clientes/notas/xml") {
      const conteudo = await xmlDoCliente(env, env.DB, sistema, email, String(corpo.pagamento ?? ""));
      if (!conteudo) return erro("Nota não encontrada.", 404);
      return new Response(conteudo, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "no-store" } });
    }
    return erro("Não encontrado", 404);
  }

  // o "Entrar com Google" em tela cheia volta por aqui, num formulário enviado pelo Google
  if (caminho === "auth/google/retorno" && metodo === "POST") {
    const voltar = (destino: string, cookie?: string) => new Response(null, { status: 303, headers: { location: destino, "cache-control": "no-store", ...(cookie ? { "set-cookie": cookie } : {}) } });
    if (!loginConfigurado(env)) return voltar("/login/?erro=config");
    const form = new URLSearchParams(await request.text());
    const csrf = (request.headers.get("cookie") ?? "").split(/;\s*/).find((c) => c.startsWith("g_csrf_token="))?.slice("g_csrf_token=".length);
    if (!csrf || csrf !== form.get("g_csrf_token")) return voltar("/login/?erro=tente");
    const quem = await conferirGoogle(env, form.get("credential") ?? "", buscar);
    return quem ? voltar("/operacoes/", await criarSessao(env, quem)) : voltar("/login/?erro=conta");
  }

  // quem grava precisa vir da própria página
  const origem = request.headers.get("origin");
  if (metodo !== "GET" && origem && origem !== url.origin) return erro("Origem não permitida", 403);

  if (caminho === "auth/config" && metodo === "GET") {
    return json({ configurado: loginConfigurado(env), clientId: loginConfigurado(env) ? env.GOOGLE_CLIENT_ID : null });
  }
  if (caminho === "auth/google" && metodo === "POST") {
    if (!loginConfigurado(env)) return erro("Login ainda não configurado", 503);
    const { credential } = (await corpoDe(request)) as { credential?: string };
    const email = credential ? await conferirGoogle(env, credential, buscar) : null;
    if (!email) return erro("Essa conta não tem acesso.", 401);
    return json({ ok: true }, 200, { "set-cookie": await criarSessao(env, email) });
  }
  if (caminho === "auth/sair" && metodo === "POST") return json({ ok: true }, 200, { "set-cookie": encerrarSessao });

  const email = await lerSessao(env, request);
  const agendado =
    caminho === "sincronizar" &&
    metodo === "POST" &&
    (env.CRON_SEGREDO?.length ?? 0) >= 32 &&
    request.headers.get("authorization") === `Bearer ${env.CRON_SEGREDO}`;
  if (!email && !agendado) return erro("Entre para continuar.", 401);
  if (caminho === "auth/eu") return json({ email });

  const db = env.DB;
  if (!db) return erro("Banco do painel não configurado (binding DB).", 503);

  if (caminho === "sincronizar" && metodo === "POST") {
    const sistemas = await sincronizar(env, db, buscar);
    return json({ sistemas, notas: await rodada(env, db) });
  }

  const hoje = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });
  if (caminho === "funil" && metodo === "GET") return json({ hoje: hoje(), ...(await lerFunil(db, diaAntes(hoje(), 400))) });

  if (caminho === "painel" && metodo === "GET") {
    const [pagamentos, custos, resumos, config, sincronizacoes, notas] = await Promise.all([
      lerPagamentos(db), lerCustos(db), lerResumos(db), lerConfig(db), lerSincronizacoes(db), lerNotas(db),
    ]);
    const porId = new Map(notas.map((n) => [n.pagamento_id, n]));
    return json({
      ...calcular({ pagamentos, custos, resumos, config, agora: new Date() }),
      notasPendentes: faltaParaEmitir(env).length ? 0 : pagamentos.filter((p) => prontaParaConfirmar(env, p, porId.get(p.id), config)).length,
      sincronizacoes,
      conectados: fontes(env).map((f) => f.slug),
      custosAConfirmar: aConfirmar(custos, hoje().slice(0, 7)).length,
      alertasFunil: alertas((await lerFunil(db, diaAntes(hoje(), 1))).linhas, hoje()),
    });
  }

  // a carteira antiga da Stripe, para o contador
  if (caminho === "carteira.csv" && metodo === "GET") {
    const celula = (v: unknown) => {
      const t = String(v ?? "");
      // planilha não pode ler como fórmula o que veio de fora
      return `"${(/^[=+\-@\t\r]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`;
    };
    const dinheiro = (c: number | null) => (c === null ? "desconhecida" : (c / 100).toFixed(2).replace(".", ","));
    const linhas = (await lerPagamentos(db))
      .filter((p) => !p.teste && p.gateway === "stripe")
      .map((p) => [p.data.slice(0, 10), p.sistema, p.id, dinheiro(p.valor), dinheiro(p.estornado), dinheiro(p.taxa), p.cliente.nome ?? p.cliente.email ?? "", p.cliente.documento ?? ""]);
    const csv = [["data (UTC)", "sistema", "código", "cobrado", "devolvido", "tarifa", "cliente", "documento"], ...linhas].map((l) => l.map(celula).join(";")).join("\r\n");
    return new Response(`\ufeff${csv}`, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="carteira-stripe.csv"', "cache-control": "no-store" } });
  }

  if (caminho === "fiscal" && metodo === "GET") return json(await lerCentral(db, hoje()));
  if (rota[0] === "fiscal" && rota[1] === "anexo" && rota[2] && metodo === "GET") {
    const a = await lerAnexo(db, Number(rota[2]) || 0);
    if (!a) return erro("Comprovante não encontrado.", 404);
    const bytes = Uint8Array.from(atob(a.dados), (ch) => ch.charCodeAt(0));
    // sempre baixa, nunca abre dentro do painel
    return new Response(bytes, { headers: { "content-type": a.tipo, "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(a.nome)}`, "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox", "cache-control": "no-store" } });
  }
  if (rota[0] === "fiscal" && rota[1] && metodo === "POST") {
    if (Number(request.headers.get("content-length") ?? 0) > 1_200_000) return erro("Arquivo grande demais.", 413);
    const problema = await mudarCentral(db, email ?? "rotina", rota[1], (await corpoDe(request)) as Record<string, unknown>);
    return problema ? erro(problema) : json(await lerCentral(db, hoje()));
  }

  if (caminho === "planos" && metodo === "GET") return json(await lerQuadro(db));
  if (rota[0] === "planos" && rota[1] && metodo === "POST") {
    const problema = await mudarQuadro(db, rota[1], (await corpoDe(request)) as Record<string, unknown>);
    return problema ? erro(problema) : json(await lerQuadro(db));
  }

  if (caminho === "empresa" && metodo === "GET") return json(limparFicha(JSON.parse((await lerConfig(db)).empresa ?? "{}")));
  if (caminho === "empresa" && metodo === "POST") {
    const ficha = limparFicha(await corpoDe(request));
    await gravarConfig(db, "empresa", JSON.stringify(ficha));
    return json(ficha);
  }

  if (caminho === "site" && metodo === "POST") {
    const site = limparSite(await corpoDe(request));
    await gravarConfig(db, "site", JSON.stringify(site));
    return json(site);
  }

  if (caminho === "notas" && metodo === "GET") {
    const [pagamentos, notas, config] = await Promise.all([lerPagamentos(db), lerNotas(db), lerConfig(db)]);
    const porId = new Map(notas.map((n) => [n.pagamento_id, n]));
    return json({
      emissor: {
        ambiente: producao(env) ? "producao" : "teste",
        falta: faltaParaEmitir(env),
        automatica: config.emissao_automatica === "1",
        desde: config.emitir_desde ?? null,
        notasDesde: config.notas_desde ?? null,
        descricao: config.descricao_servico ?? "Assinatura de software",
      },
      itens: pagamentos
        .filter((p) => !p.teste)
        .slice(0, 500)
        .map((p) => ({
          id: p.id,
          sistema: p.sistema,
          data: p.data,
          valor: p.valor,
          estornado: p.estornado,
          metodo: p.metodo,
          cliente: p.cliente.nome || p.cliente.email || "Sem nome",
          documento: mascarar(p.cliente.documento),
          nota: porId.get(p.id) ?? null,
          pronta: prontaParaConfirmar(env, p, porId.get(p.id), config),
        })),
    });
  }

  if (rota[0] === "notas" && rota[1] && rota[2]) {
    const [, id, acao] = rota as [string, string, string];
    const pagamento = await lerPagamento(db, id);
    if (!pagamento) return erro("Pagamento não encontrado", 404);
    const nota = await db.prepare("SELECT * FROM notas WHERE pagamento_id = ?").bind(id).first<Nota>();

    if (acao === "xml" && metodo === "GET") {
      const conteudo = nota ? await xml(env, nota) : null;
      if (!conteudo) return erro("Não foi possível baixar o XML agora.", 404);
      return new Response(conteudo, {
        headers: { "content-type": "application/xml; charset=utf-8", "content-disposition": `attachment; filename="nfse-${nota!.ref}.xml"`, "cache-control": "no-store" },
      });
    }
    if (metodo !== "POST") return erro("Não encontrado", 404);
    const corpo = (await corpoDe(request)) as { semIdentificar?: boolean; motivo?: string };

    if (acao === "emitir") return resposta(await emitir(env, db, pagamento, { semIdentificar: corpo.semIdentificar === true }));
    if (acao === "cancelar") {
      if (!nota) return erro("Não há nota para cancelar.");
      return resposta(await cancelar(env, db, nota, corpo.motivo ?? ""));
    }
    if (acao === "dispensar") {
      if (nota && !["erro", "testada"].includes(nota.status)) return erro("Essa nota já foi enviada.");
      await db
        .prepare("INSERT INTO notas (pagamento_id, status, ambiente, atualizado) VALUES (?, 'dispensada', 'producao', ?) ON CONFLICT (pagamento_id) DO UPDATE SET status = 'dispensada', ambiente = 'producao', erro = NULL")
        .bind(id, new Date().toISOString())
        .run();
      return json({ ok: true });
    }
    if (acao === "reabrir") {
      await db.prepare("DELETE FROM notas WHERE pagamento_id = ? AND status = 'dispensada'").bind(id).run();
      return json({ ok: true });
    }
    return erro("Não encontrado", 404);
  }

  if (caminho === "custos" && metodo === "GET") return json({ custos: await lerCustos(db) });
  if (caminho === "custos" && metodo === "POST") {
    const c = (await corpoDe(request)) as Record<string, unknown>;
    const nome = String(c.nome ?? "").trim().slice(0, 80);
    const categoria = String(c.categoria ?? "").trim().slice(0, 40);
    const valor = Math.round(Number(c.valor));
    const periodo = String(c.periodo);
    const mes = /^\d{4}-(0[1-9]|1[0-2])$/;
    const inicio = String(c.inicio ?? "");
    const fim = c.fim ? String(c.fim) : null;
    const detalhes = String(c.detalhes ?? "").trim().slice(0, 500) || null;
    if (!nome || !categoria || !(valor > 0) || !["mensal", "anual", "unico"].includes(periodo) || !mes.test(inicio) || (fim && (!mes.test(fim) || fim < inicio))) {
      return erro("Preencha nome, categoria, valor, frequência e mês de início.");
    }
    if (c.id) {
      await db.prepare("UPDATE custos SET nome = ?, categoria = ?, valor = ?, periodo = ?, inicio = ?, fim = ?, detalhes = ? WHERE id = ?")
        .bind(nome, categoria, valor, periodo, inicio, fim, detalhes, Number(c.id)).run();
    } else {
      await db.prepare("INSERT INTO custos (nome, categoria, valor, periodo, inicio, fim, detalhes) VALUES (?, ?, ?, ?, ?, ?, ?)")
        .bind(nome, categoria, valor, periodo, inicio, fim, detalhes).run();
    }
    return json({ ok: true });
  }
  if (rota[0] === "custos" && rota[1] && rota[2] === "confirmar" && metodo === "POST") {
    const c = (await corpoDe(request)) as { mes?: unknown; pago?: unknown; valor?: unknown };
    const id = Number(rota[1]);
    const mes = String(c.mes ?? "");
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) return erro("Mês inválido.");
    if (c.pago === false) {
      // parou de pagar: vale até o mês anterior à cobrança que não houve
      await db.prepare("UPDATE custos SET fim = ? WHERE id = ?").bind(proximoMes(mes, -1), id).run();
    } else {
      const valor = Math.round(Number(c.valor));
      if (!(valor >= 0)) return erro("Valor inválido.");
      await db.prepare("INSERT INTO custos_meses (custo_id, mes, valor) VALUES (?, ?, ?) ON CONFLICT (custo_id, mes) DO UPDATE SET valor = excluded.valor").bind(id, mes, valor).run();
    }
    return json({ ok: true });
  }
  if (rota[0] === "custos" && rota[1] && metodo === "DELETE") {
    await db.prepare("DELETE FROM custos_meses WHERE custo_id = ?").bind(Number(rota[1])).run();
    await db.prepare("DELETE FROM custos WHERE id = ?").bind(Number(rota[1])).run();
    return json({ ok: true });
  }

  if (caminho === "config" && metodo === "POST") {
    const c = (await corpoDe(request)) as Record<string, unknown>;
    if (c.aliquota !== undefined) {
      const v = Number(c.aliquota);
      if (!(v >= 0 && v <= 100)) return erro("Alíquota inválida.");
      await gravarConfig(db, "aliquota_imposto", String(v));
    }
    if (c.limiteAnual !== undefined) {
      const v = Math.round(Number(c.limiteAnual));
      if (!(v > 0)) return erro("Limite inválido.");
      await gravarConfig(db, "limite_anual", String(v));
    }
    if (typeof c.descricao === "string" && c.descricao.trim()) await gravarConfig(db, "descricao_servico", c.descricao.trim().slice(0, 120));
    if (typeof c.notasDesde === "string") {
      if (c.notasDesde && !/^\d{4}-\d{2}-\d{2}$/.test(c.notasDesde)) return erro("Data inválida.");
      await gravarConfig(db, "notas_desde", c.notasDesde);
    }
    if (typeof c.automatica === "boolean") {
      if (c.automatica) {
        if (!producao(env) || faltaParaEmitir(env).length) return erro("A emissão automática só liga com o emissor configurado em produção.");
        await gravarConfig(db, "emitir_desde", new Date().toISOString());
      }
      await gravarConfig(db, "emissao_automatica", c.automatica ? "1" : "0");
    }
    return json({ ok: true });
  }

  return erro("Não encontrado", 404);
}
