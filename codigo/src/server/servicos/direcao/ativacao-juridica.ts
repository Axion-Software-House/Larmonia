/**
 * E8 · C-01 · Fluxos sensíveis só depois da validação jurídica (regra 10 do
 * AGENTS.md; E9 v1.6): Histórico de Ocorrências Institucionais (CT-14),
 * impedimento (CT-15), designação excepcional (CT-21) e restrições de acesso
 * (concessão extraordinária, D14). As operações estão implementadas e
 * testadas no servidor; a ativação depende do ato registrado em
 * `LARMONIA_VALIDACAO_JURIDICA_C01` (referência da validação). Sem ele, a
 * operação é recusada com mensagem explícita, sem gravar nada.
 */
import { erro } from "../../erros.ts";

export const VALIDACAO_PENDENTE =
  "Este fluxo aguarda a validação jurídica dos fluxos sensíveis (C-01). Nada foi registrado.";

export function exigirValidacaoJuridica(
  ambiente: Readonly<Record<string, string | undefined>> = process.env as Record<string, string | undefined>,
) {
  if (!ambiente.LARMONIA_VALIDACAO_JURIDICA_C01?.trim()) throw erro("E-VAL", VALIDACAO_PENDENTE);
}
