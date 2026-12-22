import { atender } from "../../server/api";
import type { Env } from "../../server/tipos";

export const onRequest = async ({ request, env }: { request: Request; env: Env }) => {
  try {
    return await atender(request, env);
  } catch (e) {
    console.error("[painel]", e);
    return new Response(JSON.stringify({ erro: "Falha no servidor do painel." }), { status: 500, headers: { "content-type": "application/json" } });
  }
};
