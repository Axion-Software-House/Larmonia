/**
 * ESC-34 · POST /nova/api/coordenacao/inconsistencias/{id}/acao/:
 * `{ chaveOperacao, versaoEsperada, acao, texto, conferidaNoPortal?, atuacao? }`.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import {
  registrarAcaoInconsistencia,
  type PedidoAcaoInconsistencia,
} from "@/server/servicos/coordenacao/inconsistencias";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarAcaoInconsistencia(db, sessao, {
      ...(c as unknown as PedidoAcaoInconsistencia),
      inconsistenciaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
      conferidaNoPortal: c.conferidaNoPortal === true,
    });
  });
}
