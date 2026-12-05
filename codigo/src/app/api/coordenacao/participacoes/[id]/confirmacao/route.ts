/** ESC-63 · POST /nova/api/coordenacao/participacoes/{id}/confirmacao/: confirma a participação do professor (CT-05) `{ chaveOperacao, versaoEsperada, atuacao? }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { confirmarParticipacao } from "@/server/servicos/coordenacao/participacao";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return confirmarParticipacao(db, sessao, {
      ...(c as unknown as Parameters<typeof confirmarParticipacao>[2]),
      participacaoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
