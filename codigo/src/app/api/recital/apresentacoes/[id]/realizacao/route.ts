/**
 * ESC-17 · POST /nova/api/recital/apresentacoes/{id}/realizacao/: registro
 * único da realização `{ chaveOperacao, versaoEsperada, texto,
 * participantes: [{ jornadaId, presenca, observacao? }] }` (Coordenação).
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { registrarRealizacao } from "@/server/servicos/coordenacao/recital-apresentacoes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarRealizacao(db, sessao, {
      ...(c as unknown as Parameters<typeof registrarRealizacao>[2]),
      apresentacaoId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
    });
  });
}
