"use client";
/**
 * Chamados de suporte de funcionamento lidos do servidor (`/api/chamados/`),
 * no formato de chamado que as telas já usam (`chamadoComoTicket`). Usado
 * pela T-04 (todos, Técnico e Direção), pela P-15 e pela S-11 (os da
 * própria sessão, na área de quem abriu).
 */
import { useMemo } from "react";
import { useLeitura } from "@/infrastructure/api-portal";
import {
  chamadoComoTicket,
  type RespostaChamadosServidor,
} from "@/domain/atendimento-tecnico-servidor";

export function useChamados(filtro: { todos?: boolean; area?: string }) {
  const caminho = filtro.todos
    ? "/api/chamados/?todos=1"
    : `/api/chamados/?area=${encodeURIComponent(filtro.area || "professor")}`;
  const l = useLeitura<RespostaChamadosServidor>(caminho);
  const tickets = useMemo(() => (l.dados?.chamados ?? []).map(chamadoComoTicket), [l.dados]);
  return { ...l, tickets, podeResponder: !!l.dados?.podeResponder };
}

/** Assuntos do formulário (os mesmos que o servidor aceita). */
export const ASSUNTOS_CHAMADO_TELA = [
  "Navegação ou botão",
  "Registro ou rascunho não salvo",
  "Pedido ou resposta não chegou",
  "Acesso ou permissão",
  "Integração com Emusys",
  "Relatório ou exportação",
  "Formação MIL",
  "Outro problema",
] as const;
