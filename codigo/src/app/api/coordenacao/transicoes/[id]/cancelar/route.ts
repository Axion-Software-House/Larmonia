/**
 * C-14 · BC-C-05 · POST /api/coordenacao/transicoes/{id}/cancelar/:
 * desfaz uma substituição pontual vinda do Emusys `{ chaveOperacao, versaoEsperada }`.
 * O período fica no histórico (tipo "substituição cancelada"), sem apagar nada.
 * Direção ou Coordenação com o núcleo da Jornada. Regras em
 * src/server/servicos/titularidade.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { cancelarSubstituicaoAutorizada } from "@/server/servicos/titularidade";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return cancelarSubstituicaoAutorizada(db, sessao, {
      periodoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
