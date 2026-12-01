/**
 * VC-06 · Contas da Coordenação para a fila compartilhada (DEMONSTRAÇÃO).
 *
 * Dados FICTÍCIOS, com nomes já usados no repositório ("Ana Lima ·
 * Coordenação" na fixture; "Coordenação Fictícia B/C" nos testes da Fase 1).
 * As atribuições de núcleo abaixo só existem para demonstrar a regra
 * (destino com e sem o núcleo); não são atribuições institucionais.
 * Em produção, a conta vem da sessão autenticada e os núcleos da atribuição
 * vigente registrada (`atribuicao_nucleo`, F1.3/F1.4).
 */
import type { CoordinationAccount } from "@/domain/support-queue";

export const COORDINATION_ACCOUNTS: readonly CoordinationAccount[] = [
  {
    id: "ana-lima",
    name: "Ana Lima · Coordenação",
    nuclei: ["KIDS", "Base Musical", "Formação Musical 7+"],
  },
  {
    id: "coordenacao-ficticia-b",
    name: "Coordenação Fictícia B",
    nuclei: ["KIDS", "Base Musical"],
  },
  {
    id: "coordenacao-ficticia-c",
    name: "Coordenação Fictícia C",
    nuclei: ["Formação Musical 7+"],
  },
];
/** Conta em uso na demonstração da Coordenação (sem sessão no protótipo). */
export const DEMO_COORDINATION_ACCOUNT = "ana-lima";
