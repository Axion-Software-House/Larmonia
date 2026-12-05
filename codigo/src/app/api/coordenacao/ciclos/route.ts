/**
 * C-06 · /nova/api/coordenacao/ciclos/. GET: ciclos com tarefas nos núcleos
 * da sessão (Direção: todos). POST (ESC-26): abrir
 * `{ chaveOperacao, tipo, nome, prazo, jornadaId? }`. Regras em
 * src/server/servicos/coordenacao/ciclos.ts.
 */
import { comSessao, corpoJson, idValido } from "@/server/http/rota";
import { abrirCiclo, listarCiclos } from "@/server/servicos/coordenacao/ciclos";

export const dynamic = "force-dynamic";

export function GET(r: Request) {
  return comSessao(r, (db, sessao) => listarCiclos(db, sessao));
}

export function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r);
    return abrirCiclo(db, sessao, {
      chaveOperacao: String(c.chaveOperacao ?? ""),
      tipo: String(c.tipo ?? ""),
      nome: String(c.nome ?? ""),
      prazo: String(c.prazo ?? ""),
      ...(c.jornadaId ? { jornadaId: idValido(String(c.jornadaId)) } : {}),
    });
  });
}
