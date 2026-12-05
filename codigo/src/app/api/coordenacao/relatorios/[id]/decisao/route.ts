/** ESC-05 · POST /nova/api/coordenacao/relatorios/{jornadaId}/decisao/: `{ chaveOperacao, versaoEsperada, acao: "Aprovar" | "Solicitar ajuste", bloco?, comentario?, atuacao? }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { decidirRelatorio } from "@/server/servicos/relatorio";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return decidirRelatorio(db, sessao, {
      ...(c as unknown as Parameters<typeof decidirRelatorio>[2]),
      jornadaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
