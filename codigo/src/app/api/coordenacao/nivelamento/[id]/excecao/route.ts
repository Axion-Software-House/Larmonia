/** ESC-29 · POST /nova/api/coordenacao/nivelamento/{jornadaId}/excecao/: `{ chaveOperacao, versaoEsperada, chave, decisao: "Validado" | "Devolvido para ajuste", nota, atuacao? }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { validarExcecao } from "@/server/servicos/nivelamento";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return validarExcecao(db, sessao, {
      ...(c as unknown as Parameters<typeof validarExcecao>[2]),
      jornadaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
