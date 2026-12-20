/**
 * BC-D-01 · /api/integracao/emusys/sincronizar/ (sessão; só Direção e
 * Coordenação). GET: última execução. POST `{ origem: "manual"|"automatica" }`:
 * sincroniza agora (mesmos passos do cron; Emusys só leitura).
 */
import { comSessao, corpoJson } from "@/server/http/rota";
import {
  estadoSincronizacao,
  exigirDirecaoOuCoordenacao,
  sincronizarAgora,
  validarOrigem,
} from "@/server/servicos/emusys/sincronizar-manual";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(r: Request) {
  return comSessao(r, async (db, sessao) => {
    exigirDirecaoOuCoordenacao(sessao);
    return estadoSincronizacao(db, process.env);
  });
}

export async function POST(r: Request) {
  return comSessao(r, async (db, sessao) => {
    const c = await corpoJson(r).catch(() => ({}) as Record<string, unknown>);
    const origem = validarOrigem(c.origem);
    return sincronizarAgora(db, process.env, sessao, origem);
  });
}
