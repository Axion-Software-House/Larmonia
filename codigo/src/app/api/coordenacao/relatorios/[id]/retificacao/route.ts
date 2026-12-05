/** ESC-78 · POST /nova/api/coordenacao/relatorios/{jornadaId}/retificacao/: `{ chaveOperacao, versaoEsperada, acao: "Autorizar retificação" | "Recusar retificação", comentario? }` (CT-19). */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { decidirRetificacao } from "@/server/servicos/relatorio";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return decidirRetificacao(db, sessao, {
      ...(c as unknown as Parameters<typeof decidirRetificacao>[2]),
      jornadaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
