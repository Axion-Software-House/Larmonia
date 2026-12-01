/**
 * CT-18 · Devolução de demandas por perda de atribuição do núcleo (P-R4; D3;
 * D7). VC-17: a Direção identifica as demandas pendentes de atribuição
 * institucional (E5 v1.6: Direção "L (identifica)"). O local é escolha
 * visual; no Portal, a indicação fica na D-01 (Atenção institucional).
 *
 * Regras:
 * - não há operação de tela: a devolução é efeito do encerramento da
 *   atribuição (PROC-01), autorizado pela Direção, na MESMA transação que
 *   encerra as permissões (servidor, F2). Aqui fica a regra pura;
 * - só demandas abertas do coordenador naquele núcleo; encerradas continuam
 *   encerradas (nada é reaberto);
 * - com outro coordenador vigente no núcleo: a demanda volta à fila
 *   ("Disponível na fila"); sem outro: "Pendente de atribuição
 *   institucional", visível à Direção;
 * - histórico: responsável anterior, data e motivo ("encerramento da
 *   atribuição"); a autoria dos registros pedagógicos não muda;
 * - nunca há atribuição automática a quem não tem competência: a demanda
 *   fica sem responsável até outro coordenador do núcleo assumir (CT-06) ou
 *   a Direção reatribuir (CT-07) quando houver coordenador com o núcleo.
 *
 * O núcleo da demanda é o da Jornada (`nucleusOfJourney`), nunca do nome.
 */
import { personById } from "../data/catalog.ts";
import { nucleusOfJourney } from "./encounter-flow.ts";
import type { PortalState, Support } from "./models.ts";
import { closed } from "./support.ts";

export const PENDING_ATTRIBUTION = "Pendente de atribuição institucional";
export const BACK_TO_QUEUE = "Disponível na fila";
export const RETURN_REASON = "Encerramento da atribuição";

export interface AttributionReturn {
  previousResponsible: string;
  nucleus: string;
  at: string;
  reason: typeof RETURN_REASON;
  result: typeof PENDING_ATTRIBUTION | typeof BACK_TO_QUEUE;
}

/** Núcleo da Jornada da demanda ("" sem mapeamento). */
export const supportNucleus = (s: Support) =>
  nucleusOfJourney(personById(s.person)?.nucleus || "");

const returns = (s: Support): AttributionReturn[] =>
  Array.isArray(s.attributionReturns)
    ? (s.attributionReturns as AttributionReturn[])
    : [];
export const lastReturn = (s: Support) => returns(s).at(-1);

/**
 * Pendente de atribuição institucional: aberta, sem responsável e com a
 * última devolução registrada como pendente. Quando alguém assume (CT-06) ou
 * a Direção reatribui (CT-07), o responsável volta a existir e deixa de ser
 * pendente, sem apagar o histórico.
 */
export const isPendingAttribution = (s: Support) =>
  !closed(s) && !s.responsible && lastReturn(s)?.result === PENDING_ATTRIBUTION;

export const pendingAttribution = (state: PortalState) =>
  state.supports.filter(isPendingAttribution);

/**
 * Efeito do encerramento da atribuição (PROC-01) sobre as demandas abertas
 * do coordenador no núcleo. `coordinatorsInForce` são os coordenadores com o
 * núcleo vigente DEPOIS do encerramento (lidos da atribuição registrada).
 */
export function returnOnAttributionEnd(
  state: PortalState,
  input: {
    coordinator: string;
    nucleus: string;
    coordinatorsInForce: string[];
    at: string;
  },
): PortalState {
  if (!input.coordinator.trim() || !input.nucleus)
    throw Error(
      "E-VAL · Informe o coordenador e o núcleo da atribuição encerrada.",
    );
  const others = input.coordinatorsInForce.filter(
    (c) => c && c !== input.coordinator,
  );
  const result = others.length ? BACK_TO_QUEUE : PENDING_ATTRIBUTION;
  return {
    ...state,
    supports: state.supports.map((s) =>
      closed(s) ||
      s.responsible !== input.coordinator ||
      supportNucleus(s) !== input.nucleus
        ? s
        : {
            ...s,
            responsible: "",
            attributionReturns: [
              ...returns(s),
              {
                previousResponsible: input.coordinator,
                nucleus: input.nucleus,
                at: input.at,
                reason: RETURN_REASON,
                result,
              },
            ],
          },
    ),
  };
}
