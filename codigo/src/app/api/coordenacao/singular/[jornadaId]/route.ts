/**
 * C-11 · /nova/api/coordenacao/singular/{jornadaId}/. GET: acompanhamento
 * com as versões e os campos restritos (C1; leitura da Direção registrada).
 * POST (ESC-35): decisão `{ chaveOperacao, versaoEsperada, decisao,
 * barreira?, foco?, nivel?, especialista?, decisaoConjunta?,
 * comunicacaoFamilia?, estrategias?, responsavel?, revisao?, sintese,
 * finalidade?, historicoPedidoEsperado?, atuacao? }`.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import {
  lerSingular,
  registrarDecisaoSingular,
  type PedidoDecisaoSingular,
} from "@/server/servicos/coordenacao/singular";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ jornadaId: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { jornadaId } = await ctx.params;
  return comSessao(r, (db, sessao) => lerSingular(db, sessao, idValido(jornadaId)));
}

export async function POST(r: Request, ctx: Ctx) {
  const { jornadaId } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarDecisaoSingular(db, sessao, {
      ...(c as unknown as PedidoDecisaoSingular),
      jornadaId: idValido(jornadaId),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada),
      ...(c.historicoPedidoEsperado !== undefined
        ? { historicoPedidoEsperado: Number(c.historicoPedidoEsperado) }
        : {}),
    });
  });
}
