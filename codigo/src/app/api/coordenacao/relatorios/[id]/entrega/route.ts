/** ESC-06 · POST /nova/api/coordenacao/relatorios/{jornadaId}/entrega/: `{ chaveOperacao, versaoEsperada, meio, data, responsavel, resultado, observacao }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { registrarEntrega } from "@/server/servicos/relatorio";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarEntrega(db, sessao, {
      ...(c as unknown as Parameters<typeof registrarEntrega>[2]),
      jornadaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
