/** ESC-25 · POST /nova/api/coordenacao/nivelamento/{jornadaId}/orientacao/: `{ chaveOperacao, texto, prazo, finalidade: "reply" | "info", historicoEsperado, atuacao? }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { orientarLeitura } from "@/server/servicos/nivelamento";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return orientarLeitura(db, sessao, {
      ...(c as unknown as Parameters<typeof orientarLeitura>[2]),
      jornadaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      historicoEsperado: Number(c.historicoEsperado),
    });
  });
}
