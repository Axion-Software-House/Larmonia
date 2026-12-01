/**
 * F1.3 · Mensagens de acesso (convite e recuperação).
 *
 * Nenhum envio real nesta fase: não há provedor de e-mail contratado
 * (AGENTS.md, regra 12). Em desenvolvimento as mensagens ficam numa caixa
 * local em memória, consultada pelo comando LF-01B e pelos testes. O conteúdo
 * não vai para log nem para a auditoria, e o pedido de recuperação não gera
 * registro institucional (D1, ESC-51).
 */
import { erro } from "../erros.ts";

export interface MensagemAcesso {
  tipo: "acesso";
  /** Destinatário (e-mail da conta). */
  para: string;
  /** Link com o valor temporário para criar ou redefinir a senha. */
  link: string;
}

export interface Correio {
  enviar(m: MensagemAcesso): Promise<void>;
}

/** Caixa local de desenvolvimento. Nunca usar em produção. */
export function caixaLocal(): Correio & {
  mensagens(): MensagemAcesso[];
  ultimaPara(email: string): MensagemAcesso | undefined;
} {
  const caixa: MensagemAcesso[] = [];
  return {
    async enviar(m) {
      caixa.push({ ...m });
    },
    mensagens: () => caixa.map((m) => ({ ...m })),
    ultimaPara: (email) =>
      [...caixa].reverse().find((m) => m.para === email.toLowerCase()),
  };
}

/** Correio de produção ainda não existe: recusa em vez de fingir envio. */
export const correioIndisponivel: Correio = {
  async enviar() {
    throw erro(
      "E-TMP",
      "Envio de mensagens de acesso não configurado neste ambiente.",
    );
  },
};
