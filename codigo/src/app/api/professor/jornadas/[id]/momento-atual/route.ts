/**
 * ESC-03 · /nova/api/professor/jornadas/{id}/momento-atual/ (P-05).
 * GET: versão vigente e histórico. POST: nova versão, só pelo titular
 * vigente, com `{ versaoEsperada, chaveOperacao, campos }`. Regras em
 * src/server/servicos/professor/momento-atual.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import {
  lerMomentoAtual,
  registrarMomentoAtual,
  type CamposMomento,
} from "@/server/servicos/professor/momento-atual";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerMomentoAtual(db, sessao, idValido(id)));
}

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarMomentoAtual(db, sessao, {
      jornadaId: idValido(id),
      versaoEsperada: Number(c.versaoEsperada),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      campos: (c.campos ?? {}) as CamposMomento,
    });
  });
}
