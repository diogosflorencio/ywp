/** Chamada às rotas do painel. Sessão vencida volta para o login. */
export async function api<T = unknown>(caminho: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`/api/${caminho}`, {
    method: init?.method ?? "GET",
    headers: init?.body ? { "content-type": "application/json" } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
  });
  const dados = (await res.json().catch(() => ({}))) as T & { erro?: string };
  if (res.status === 401) window.location.assign("/login/");
  if (!res.ok) throw new Error(dados.erro ?? "O servidor do painel não respondeu.");
  return dados;
}
