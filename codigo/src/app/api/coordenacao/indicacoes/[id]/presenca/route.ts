/** ESC-33 · POST /nova/api/coordenacao/indicacoes/{id}/presenca/: `{ chaveOperacao, versaoEsperada, presenca: "Presente" | "Ausente", observacao, atuacao? }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { registrarPresenca } from "@/server/servicos/coordenacao/indicacoes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarPresenca(db, sessao, {
      ...(c as unknown as Parameters<typeof registrarPresenca>[2]),
      indicacaoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
