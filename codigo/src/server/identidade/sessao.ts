/**
 * F1.3 · Sessão autenticada para a camada de serviços.
 *
 * `exigirSessao` é a porta de entrada de toda operação: sem sessão válida,
 * com conta não ativa ou sem o segundo fator, quando exigido, nega com E-AUT.
 * O ator das operações vem daqui, nunca do formulário (DV-06, DV-07). A
 * permissão por competência, núcleo e titularidade é da política central
 * (F1.4).
 */
import type pg from "pg";
import { erro } from "../erros.ts";
import type { Ator } from "../servicos/titularidade.ts";
import type { Autenticacao } from "./auth.ts";
import {
  competenciasVigentes,
  exigeSegundoFator,
  type Competencia,
} from "./competencias.ts";

export interface SessaoPortal {
  contaId: string;
  profissionalId: string;
  competencias: Competencia[];
  segundoFatorAtivo: boolean;
}

/** Lê a sessão do cookie. `null` quando não há sessão válida. */
export async function lerSessao(
  auth: Autenticacao,
  pool: pg.Pool,
  headers: Headers,
): Promise<SessaoPortal | null> {
  const s = await auth.api.getSession({ headers });
  if (!s) return null;
  const c = await pool.query<{
    profissional_id: string;
    situacao: string;
    segundo_fator_ativo: boolean;
  }>(
    `SELECT profissional_id, situacao, segundo_fator_ativo FROM conta WHERE id = $1`,
    [s.user.id],
  );
  const conta = c.rows[0];
  if (!conta || conta.situacao !== "ativa") return null;
  return {
    contaId: s.user.id,
    profissionalId: conta.profissional_id,
    competencias: await competenciasVigentes(pool, s.user.id),
    segundoFatorAtivo: conta.segundo_fator_ativo,
  };
}

/** Exige sessão válida e o segundo fator das competências que o exigem. */
export async function exigirSessao(
  auth: Autenticacao,
  pool: pg.Pool,
  headers: Headers,
): Promise<SessaoPortal> {
  const s = await lerSessao(auth, pool, headers);
  if (!s) throw erro("E-AUT", "Entre no Portal para continuar.");
  if (exigeSegundoFator(s.competencias) && !s.segundoFatorAtivo)
    throw erro(
      "E-AUT",
      "Ative o segundo fator de autenticação para continuar.",
    );
  return s;
}

/** Ator das operações institucionais: sempre o da sessão autenticada. */
export const atorDaSessao = (s: SessaoPortal): Ator => ({
  profissionalId: s.profissionalId,
});
