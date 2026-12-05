/**
 * ESC-13 · POST /nova/api/professor/jornadas/{id}/orientacoes/leitura/:
 * registra a leitura da versão vigente `{ orientacaoId, versao }`.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { registrarLeituraOrientacao } from "@/server/servicos/professor/orientacoes";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarLeituraOrientacao(db, sessao, {
      jornadaId: idValido(id),
      orientacaoId: idValido(String(c.orientacaoId ?? "")),
      versao: Number(c.versao),
    });
  });
}
