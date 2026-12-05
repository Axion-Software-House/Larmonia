/** ESC-28 · POST /nova/api/coordenacao/ciclos/tarefas/{id}/analise/: `{ chaveOperacao, versaoEsperada, decisao, nota, dimensao? }`. */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { analisarTarefa } from "@/server/servicos/coordenacao/ciclos";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return analisarTarefa(db, sessao, {
      ...(c as unknown as Parameters<typeof analisarTarefa>[2]),
      tarefaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
