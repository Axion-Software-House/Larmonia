/**
 * P-09 · /nova/api/professor/jornadas/{id}/relatorio/. GET: relatório com
 * versões, decisões, retificações e entregas. POST (ESC-04): enviar
 * `{ chaveOperacao, versaoEsperada, blocos: [5 textos] }`, inclusive a nova
 * versão durante a retificação. Regras em src/server/servicos/relatorio.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { enviarRelatorio, lerRelatorio } from "@/server/servicos/relatorio";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerRelatorio(db, sessao, idValido(id)));
}

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return enviarRelatorio(db, sessao, {
      jornadaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
      blocos: Array.isArray(c.blocos) ? (c.blocos as string[]) : [],
    });
  });
}
