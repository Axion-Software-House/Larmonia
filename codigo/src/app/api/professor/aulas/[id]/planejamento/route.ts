/**
 * ESC-09 · /nova/api/professor/aulas/{id}/planejamento/ (P-19). Categoria E:
 * só o professor autor lê e grava. Regras em
 * src/server/servicos/professor/planejamento.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import {
  lerPlanejamento,
  registrarPlanejamento,
  type PedidoPlano,
} from "@/server/servicos/professor/planejamento";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => lerPlanejamento(db, sessao, idValido(id)));
}

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarPlanejamento(db, sessao, {
      ...(c as unknown as PedidoPlano),
      ocorrenciaId: idValido(id),
      versaoEsperada: Number(c.versaoEsperada),
      chaveOperacao: String(c.chaveOperacao ?? ""),
    });
  });
}
