/**
 * INT-01 · POST /nova/api/integracao/emusys/<segredo>/<tipo>/: webhooks do
 * Emusys. 404 enquanto o conector não estiver ativado (produção, autorização
 * registrada e credencial no cofre). Responde logo; a releitura, quando
 * devida, roda depois da resposta (`after`). Regras em
 * src/server/servicos/emusys/webhook-http.ts.
 */
import { after } from "next/server";
import { poolAplicacao } from "@/server/db/conexao";
import {
  processarWebhook,
  releituraSeDevida,
} from "@/server/servicos/emusys/webhook-http";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function POST(
  r: Request,
  ctx: { params: Promise<{ segredo: string; tipo: string }> },
) {
  const { segredo, tipo } = await ctx.params;
  const corpo = await r.text();
  const db = poolAplicacao();
  const resposta = await processarWebhook(
    db,
    process.env,
    segredo,
    tipo,
    corpo,
  );
  if (resposta.status === 200) after(() => releituraSeDevida(db, process.env));
  return Response.json(resposta.corpo, {
    status: resposta.status,
    headers: { "Cache-Control": "no-store" },
  });
}
