/** ESC-30 · POST /nova/api/coordenacao/indicacoes/{id}/decisao/: `{ chaveOperacao, versaoEsperada, decisao, disponibilidade?, motivoEspera?, familia, condicoes, participacao, devolutiva, justificativaInterna?, ofertaId?, planoAcompanhamento?, atuacao? }` (CT-01). */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { decidirIndicacao } from "@/server/servicos/coordenacao/indicacoes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return decidirIndicacao(db, sessao, {
      ...(c as unknown as Parameters<typeof decidirIndicacao>[2]),
      indicacaoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
