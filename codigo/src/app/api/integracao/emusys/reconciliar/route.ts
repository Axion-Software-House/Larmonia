/**
 * INT-01 · GET /nova/api/integracao/emusys/reconciliar/: execução agendada
 * (Vercel Cron, ver vercel.json) ou chamada técnica com
 * `Authorization: Bearer <CRON_SECRET>`. 404 sem ativação ou sem o segredo.
 * Regras em src/server/servicos/emusys/execucao-http.ts.
 */
import { poolAplicacao } from "@/server/db/conexao";
import { executarAgendada } from "@/server/servicos/emusys/execucao-http";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(r: Request) {
  const resposta = await executarAgendada(
    poolAplicacao(),
    process.env,
    r.headers.get("authorization"),
  );
  return Response.json(resposta.corpo, {
    status: resposta.status,
    headers: { "Cache-Control": "no-store" },
  });
}
