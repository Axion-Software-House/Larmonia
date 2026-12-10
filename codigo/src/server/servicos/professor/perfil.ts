/**
 * P-15 · Perfil do professor: nome de exibição e e-mail da própria conta da
 * sessão (só leitura). Nenhum dado de outra pessoa; nada é editável aqui
 * (vínculos e cadastro são da secretaria e da Coordenação).
 */
import type pg from "pg";
import { garantirSessaoApta, temCompetencia } from "../../autorizacao/politica.ts";
import { erro } from "../../erros.ts";
import type { SessaoPortal } from "../../identidade/sessao.ts";

export interface MeuPerfil {
  nome: string;
  email: string;
}

export async function lerMeuPerfil(db: pg.Pool, sessao: SessaoPortal): Promise<MeuPerfil> {
  garantirSessaoApta(sessao);
  if (!temCompetencia(sessao, "professor")) throw erro("E-PERM", "Acesso não autorizado.");
  const r = (
    await db.query<MeuPerfil>(
      `SELECT p.nome_exibicao AS nome, c.email
         FROM conta c JOIN profissional p ON p.id = c.profissional_id
        WHERE c.id = $1 AND c.profissional_id = $2`,
      [sessao.contaId, sessao.profissionalId],
    )
  ).rows[0];
  if (!r) throw erro("E-PERM", "Acesso não autorizado.");
  return r;
}
