/**
 * E8 · C-01 · Fluxos sensíveis liberados pela Direção em 11/12/2026
 * (ver `docs/DECISAO-LIBERACAO-FLUXOS-SENSIVEIS-C01-E-CONCESSOES.md`):
 * Histórico de Ocorrências Institucionais (CT-14), impedimento (CT-15),
 * designação excepcional (CT-21) e concessões extraordinárias (D14 / D-03).
 *
 * Mantemos `exigirValidacaoJuridica` como no-op documentado apenas para
 * compatibilidade de imports; a função não bloqueia mais as operações.
 */

export const FLUXOS_SENSIVEIS_ATIVOS = true;

export const VALIDACAO_PENDENTE =
  "Este fluxo aguarda a validação jurídica dos fluxos sensíveis (C-01). Nada foi registrado.";

export function exigirValidacaoJuridica(
  _ambiente?: Readonly<Record<string, string | undefined>>,
) {
  // Fluxos sensíveis liberados pela Direção em 11/12/2026.
}
