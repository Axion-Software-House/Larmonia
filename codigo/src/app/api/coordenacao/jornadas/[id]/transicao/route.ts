/**
 * C-14 · ESC-36 · POST /nova/api/coordenacao/jornadas/{id}/transicao/:
 * substituição pontual ou troca definitiva de professor
 * `{ chaveOperacao, versaoEsperada, tipo, profissionalId, inicio, fim?, motivo? }`.
 * Direção ou Coordenação com o núcleo da Jornada. No Nível 3 do Singular, a
 * troca efetiva é este ato (CT-10). Regras em src/server/servicos/titularidade.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { registrarTransicaoAutorizada, type PedidoTransicao } from "@/server/servicos/titularidade";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Ctx = { params: Promise<{ id: string }> };

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarTransicaoAutorizada(db, sessao, {
      ...(c as unknown as PedidoTransicao),
      jornadaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
      // Ausente ou fora do formato: o serviço responde "Informe o professor".
      profissionalId: UUID.test(String(c.profissionalId ?? "")) ? String(c.profissionalId) : "",
    });
  });
}
