/**
 * ESC-44 · POST /api/atendimento/inconsistencias/{id}/retorno/:
 * `{ chaveOperacao, versaoEsperada, situacao, texto }`.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import {
  registrarRetornoAtendimento,
  type SituacaoAtendimento,
} from "@/server/servicos/atendimento/fila";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarRetornoAtendimento(db, sessao, {
      inconsistenciaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
      situacao: String(c.situacao ?? "") as SituacaoAtendimento,
      texto: String(c.texto ?? ""),
    });
  });
}
