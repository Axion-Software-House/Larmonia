/**
 * P-08 · /nova/api/professor/jornadas/{id}/mapa/. GET: matriz publicada do
 * instrumento, mapa vigente e situação das exceções. POST (ESC-07): revisão
 * do mapa `{ chaveOperacao, versaoEsperada, conteudos, notas?, revisados }`.
 * Regras em src/server/servicos/nivelamento.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { lerMapa, registrarMapa, type PedidoMapa } from "@/server/servicos/nivelamento";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerMapa(db, sessao, idValido(id)));
}

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarMapa(db, sessao, {
      ...(c as unknown as PedidoMapa),
      jornadaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
