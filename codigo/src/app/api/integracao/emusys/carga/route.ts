/**
 * G-03 · /nova/api/integracao/emusys/carga/: carga inicial controlada.
 * GET devolve a planilha do mapeamento (CSV); POST executa a carga. 404 sem
 * o conector ativado ou sem `LARMONIA_CARGA_SEGREDO`. Regras em
 * src/server/servicos/emusys/carga-http.ts.
 */
import { poolAplicacao } from "@/server/db/conexao";
import {
  executarCargaHttp,
  obterPlanilha,
  type RespostaCarga,
} from "@/server/servicos/emusys/carga-http";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const responder = (r: RespostaCarga) =>
  typeof r.corpo === "string"
    ? new Response(r.corpo, {
        status: r.status,
        headers: {
          "Content-Type": r.tipo ?? "text/plain; charset=utf-8",
          "Content-Disposition": 'attachment; filename="mapeamento-disciplinas.csv"',
          "Cache-Control": "no-store",
        },
      })
    : Response.json(r.corpo, {
        status: r.status,
        headers: { "Cache-Control": "no-store" },
      });

export async function GET(r: Request) {
  return responder(
    await obterPlanilha(poolAplicacao(), process.env, r.headers.get("authorization")),
  );
}

export async function POST(r: Request) {
  return responder(
    await executarCargaHttp(
      poolAplicacao(),
      process.env,
      r.headers.get("authorization"),
      await r.text(),
    ),
  );
}
