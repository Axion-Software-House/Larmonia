/**
 * INT-01 · POST /nova/api/integracao/emusys/<segredo>/<tipo>/: webhooks do
 * Emusys. 404 enquanto o conector não estiver ativado (produção, autorização
 * registrada e credencial no cofre). Regras em
 * src/server/servicos/emusys/webhook-http.ts.
 */
import { poolAplicacao } from "@/server/db/conexao";
import { processarWebhook } from "@/server/servicos/emusys/webhook-http";

export const dynamic = "force-dynamic";

export async function POST(
  r: Request,
  ctx: { params: Promise<{ segredo: string; tipo: string }> },
) {
  const { segredo, tipo } = await ctx.params;
  const corpo = await r.text();
  const resposta = await processarWebhook(poolAplicacao(), process.env, segredo, tipo, corpo);
  return Response.json(resposta.corpo, {
    status: resposta.status,
    headers: { "Cache-Control": "no-store" },
  });
}
