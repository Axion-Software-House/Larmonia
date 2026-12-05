/**
 * Utilidades das rotas autenticadas (Route Handlers).
 *
 * - Sessão obrigatória (`exigirSessao`): conta ativa e, para Direção e
 *   Coordenação, segundo fator. Identidade e competências vêm só da sessão.
 * - Erros de serviço viram HTTP sem detalhe técnico: E-AUT 401, E-PERM 403,
 *   E-VAL 422, E-VER e E-DUP 409, E-TMP 503. Corpo inválido: 400.
 * - Identificador fora do formato devolve E-PERM, como registro inexistente
 *   ou fora do escopo (RQ-30: não revelar existência).
 * - `Cache-Control: no-store` em todas as respostas.
 */
import type pg from "pg";
import { poolAplicacao } from "../db/conexao.ts";
import { erro, ErroServico } from "../erros.ts";
import { autenticacao } from "../identidade/instancia.ts";
import { exigirSessao, type SessaoPortal } from "../identidade/sessao.ts";

const STATUS: Record<string, number> = {
  "E-AUT": 401,
  "E-PERM": 403,
  "E-VAL": 422,
  "E-VER": 409,
  "E-DUP": 409,
  "E-TMP": 503,
};
const SEM_CACHE = { "Cache-Control": "no-store" };

export class CorpoInvalido extends Error {}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function idValido(v: string | undefined): string {
  if (!v || !UUID.test(v)) throw erro("E-PERM", "Acesso não autorizado.");
  return v;
}

export async function corpoJson(r: Request): Promise<Record<string, unknown>> {
  try {
    const c: unknown = await r.json();
    if (!c || typeof c !== "object" || Array.isArray(c)) throw new Error();
    return c as Record<string, unknown>;
  } catch {
    throw new CorpoInvalido();
  }
}

export async function comSessao(
  r: Request,
  fn: (db: pg.Pool, sessao: SessaoPortal) => Promise<unknown>,
): Promise<Response> {
  const db = poolAplicacao();
  try {
    const sessao = await exigirSessao(autenticacao(), db, r.headers);
    return Response.json(await fn(db, sessao), { headers: SEM_CACHE });
  } catch (e) {
    if (e instanceof CorpoInvalido)
      return Response.json({ codigo: "E-VAL", mensagem: "Pedido inválido." }, { status: 400, headers: SEM_CACHE });
    if (e instanceof ErroServico && STATUS[e.codigo])
      return Response.json(
        { codigo: e.codigo, mensagem: e.message },
        { status: STATUS[e.codigo], headers: SEM_CACHE },
      );
    throw e;
  }
}
