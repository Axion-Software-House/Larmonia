/** ESC-77 · POST /nova/api/professor/jornadas/{id}/relatorio/retificacao/: solicitar retificação `{ chaveOperacao, versaoEsperada, justificativa }` (CT-19). */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { solicitarRetificacao } from "@/server/servicos/relatorio";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return solicitarRetificacao(db, sessao, {
      ...(c as unknown as Parameters<typeof solicitarRetificacao>[2]),
      jornadaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
