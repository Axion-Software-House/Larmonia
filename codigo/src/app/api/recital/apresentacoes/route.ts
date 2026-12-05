/**
 * C-12 e P-07 · /nova/api/recital/apresentacoes/. GET (`?edicao=`):
 * apresentações no escopo da sessão. POST (ESC-16): preparar ou alterar
 * `{ apresentacaoId?, chaveOperacao, versaoEsperada, edicaoId, musica,
 * autoria, arranjo?, duracao, formacao, dataApresentacao?, preparacao,
 * acompanhamento?, cuidados?, participantes: [{ jornadaId, funcao? }],
 * motivo?, atuacao? }`. Professor titular e Coordenação usam a mesma rota;
 * as regras estão em src/server/servicos/coordenacao/recital-apresentacoes.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import {
  listarApresentacoes,
  salvarApresentacao,
  type PedidoApresentacao,
} from "@/server/servicos/coordenacao/recital-apresentacoes";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  const e = new URL(r.url).searchParams.get("edicao");
  return comSessao(r, (db, sessao) => listarApresentacoes(db, sessao, e ? idValido(e) : undefined));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return salvarApresentacao(db, sessao, {
      ...(c as unknown as PedidoApresentacao),
      ...(c.apresentacaoId ? { apresentacaoId: idValido(String(c.apresentacaoId)) } : {}),
      edicaoId: idValido(String(c.edicaoId ?? "")),
      chaveOperacao: String(c.chaveOperacao ?? ""),
      versaoEsperada: Number(c.versaoEsperada ?? 0),
    });
  });
}
