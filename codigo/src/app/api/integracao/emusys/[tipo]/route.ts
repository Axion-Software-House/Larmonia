/**
 * INT-01 · POST /api/integracao/emusys/<tipo>/: webhooks do Emusys.
 * 404 enquanto o conector não estiver ativado (produção e credencial no
 * cofre). Sem URL secreta, por decisão da Direção de 02/12/2026. Responde
 * logo; a sincronização da pessoa do evento (matrícula ou aula cancelada) roda
 * depois da resposta (`after`).
 * Regras em src/server/servicos/emusys/webhook-http.ts.
 */
import { after } from "next/server";
import { poolAplicacao } from "@/server/db/conexao";
import {
  processarWebhook,
  sincronizarAposWebhook,
} from "@/server/servicos/emusys/webhook-http";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(
  r: Request,
  ctx: { params: Promise<{ tipo: string }> },
) {
  const { tipo } = await ctx.params;
  const corpo = await r.text();
  const db = poolAplicacao();
  const resposta = await processarWebhook(db, process.env, tipo, corpo);
  const gatilho = resposta.gatilho;
  if (resposta.status === 200 && gatilho)
    after(() => sincronizarAposWebhook(db, process.env, gatilho));
  return Response.json(resposta.corpo, {
    status: resposta.status,
    headers: { "Cache-Control": "no-store" },
  });
}
