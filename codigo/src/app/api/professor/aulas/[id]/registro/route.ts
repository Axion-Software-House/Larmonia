/**
 * ESC-01 e ESC-02 · /nova/api/professor/aulas/{id}/registro/ (P-04, P-10).
 * GET: ocorrência, registro vigente e histórico. POST: novo registro ou
 * correção pelo autor. Regras em src/server/servicos/professor/registro-aula.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import {
  lerRegistroAula,
  registrarAula,
  type PedidoRegistroAula,
} from "@/server/servicos/professor/registro-aula";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerRegistroAula(db, sessao, idValido(id)));
}

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarAula(db, sessao, {
      ...(c as unknown as PedidoRegistroAula),
      ocorrenciaId: idValido(id),
      versaoEsperada: Number(c.versaoEsperada),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      participacoes: Array.isArray(c.participacoes) ? c.participacoes : [],
    });
  });
}
