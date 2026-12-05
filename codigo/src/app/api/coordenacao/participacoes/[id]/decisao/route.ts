/** ESC-76 · POST /nova/api/coordenacao/participacoes/{id}/decisao/: manter, alterar ou cancelar (CT-17) `{ chaveOperacao, versaoEsperada, decisao, justificativa, atuacao? }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { decidirSinalizacao } from "@/server/servicos/coordenacao/participacao";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return decidirSinalizacao(db, sessao, {
      ...(c as unknown as Parameters<typeof decidirSinalizacao>[2]),
      participacaoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
