/**
 * P-16 · /nova/api/professor/jornadas/{id}/misa/. GET: observações MISA com
 * as versões. POST (ESC-08): criar ou editar (só o autor)
 * `{ observacaoId?, chaveOperacao, versaoEsperada, data, referencia,
 * descricao, mediacao?, dimensoes?, proximoConvite? }`. Recusado até a
 * homologação B-02. Regras em src/server/servicos/professor/misa.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import {
  listarObservacoesMisa,
  registrarObservacaoMisa,
  type PedidoObservacaoMisa,
} from "@/server/servicos/professor/misa";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, (db, sessao) => listarObservacoesMisa(db, sessao, idValido(id)));
}

export async function POST(r: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return registrarObservacaoMisa(db, sessao, {
      ...(c as unknown as PedidoObservacaoMisa),
      ...(c.observacaoId ? { observacaoId: idValido(String(c.observacaoId)) } : {}),
      jornadaId: idValido(id),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada ?? 0),
    });
  });
}
