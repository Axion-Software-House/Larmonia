/**
 * C-12 · /nova/api/coordenacao/recital/edicoes/. GET: edições do Recital.
 * POST (ESC-70): criar `{ chaveOperacao, nome, periodo?, local? }`. Regras em
 * src/server/servicos/coordenacao/recital-edicoes.ts.
 */
import { comSessao, corpoJson } from "@/server/http/rota";
import { criarEdicao, listarEdicoes } from "@/server/servicos/coordenacao/recital-edicoes";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarEdicoes(db, sessao));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return criarEdicao(db, sessao, {
      chaveOperacao: String(c.chaveOperacao ?? ""),
      nome: String(c.nome ?? ""),
      periodo: typeof c.periodo === "string" ? c.periodo : undefined,
      local: typeof c.local === "string" ? c.local : undefined,
    });
  });
}
