/**
 * B2.6 · Natureza, competência e origem dos atos (Governança v1.1: DI-01 e
 * matriz de competências atualizada).
 *
 * Classificação SÓ DE APRESENTAÇÃO, calculada a partir do que está gravado em
 * cada registro: tipo da entrada (`kind`), campo `decision`, transição de
 * situação registrada em `changes`, vínculo `inReplyTo`, origem (`origin`) e
 * autoria (`author`). Nada é gravado, migrado ou inferido pela tela, pelo nome
 * do autor, pelo cargo ou pela titularidade. Sem evidência registrada, o
 * rótulo é neutro.
 *
 * Naturezas de referência (DI-01): decisão institucional; acompanhamento
 * pedagógico; execução operacional; consulta; supervisão. Competência da
 * Direção: própria ou transversal (designação formal não existe no
 * protótipo).
 */
import type { ForwardingEvent, LogEntry, Support } from "./models.ts";
import { isComplementRequest } from "./support.ts";
import { ASSIGNMENT_LABEL } from "./support-queue.ts";

export type Nature =
  | "Decisão institucional"
  | "Acompanhamento pedagógico"
  | "Execução operacional"
  | "";

export interface ActInfo {
  /** Ato, conforme a distinção aprovada (seção 3 da autorização B2.6). */
  act: string;
  nature: Nature;
  /** Competência exercida (matriz de competências v1.1); "" sem evidência. */
  competence: string;
  /** Origem institucional registrada; "" quando não há registro. */
  origin: string;
  /** Autoria registrada, ou o rótulo neutro. */
  author: string;
  /** O registro é restrito (categoria C1 ou C2): nunca vai às telas P. */
  restricted: boolean;
}

export const NO_AUTHOR = "Autoria não informada";
/** B2.6.1 · DB26-03: atualização espontânea registrada explicitamente. */
export const SPONTANEOUS_LABEL = "Atualização espontânea sobre o pedido";
export const NO_COMPETENCE = "Competência não informada";
const ORIGIN: Record<string, string> = {
  coordenacao: "Coordenação",
  direcao: "Direção",
};

/** Transição registrada na própria entrada ("Situação: X → Y"); "" sem registro. */
export function registeredTransition(l: LogEntry): string {
  const c = (l.changes || []).find((x) => x.startsWith("Situação:"));
  return c ? c.split("→").at(-1)!.trim() : "";
}

/**
 * Competência na condução do pedido de apoio (matriz v1.1: "Pedido de apoio:
 * conduzir" e "Orientação ao professor"): própria da Coordenação; da Direção,
 * transversal (DI-01). Sem origem registrada, não se presume.
 */
const conduct = (origin?: string) =>
  origin === "coordenacao"
    ? "Coordenação"
    : origin === "direcao"
      ? "Direção · competência transversal"
      : NO_COMPETENCE;

/** Ato de uma entrada do histórico do pedido. */
export function actOf(s: Support, l: LogEntry): ActInfo {
  const origin = ORIGIN[String(l.origin)] || "";
  const author = l.author || NO_AUTHOR;
  const base = { origin, author, restricted: !!l.internal };
  if (l.kind === "request")
    return {
      ...base,
      act: "Pedido de apoio",
      nature: "Acompanhamento pedagógico",
      competence: "Professor · registro do pedido",
    };
  if (l.kind === "orientation")
    return {
      ...base,
      act: "Orientação pedagógica",
      nature: "Acompanhamento pedagógico",
      competence: conduct(l.origin),
    };
  if (l.kind === "teacher-return") {
    const target = l.inReplyTo
      ? s.log.find((x) => x.id === l.inReplyTo)
      : undefined;
    return {
      ...base,
      // B2.6.1 · DB26-03: só com `returnKind` gravado; nunca pela ausência de vínculo.
      act: !target
        ? l.returnKind === "atualizacao"
          ? SPONTANEOUS_LABEL
          : "Retorno do professor"
        : isComplementRequest(target)
          ? "Envio de complemento"
          : "Resposta à orientação",
      nature: "Acompanhamento pedagógico",
      competence: "Professor · retorno ao pedido",
    };
  }
  if (l.kind === "decision-record")
    return {
      ...base,
      act: "Justificativa da decisão (restrita)",
      nature: "Acompanhamento pedagógico",
      competence: conduct(l.origin),
    };
  // VC-06 · CT-06/CT-07/CT-18: condução da demanda na fila (ato gravado).
  if (l.kind === "assignment")
    return {
      ...base,
      act: l.assignment
        ? ASSIGNMENT_LABEL[l.assignment]
        : "Condução da demanda",
      nature: "",
      competence: conduct(l.origin),
    };
  if (l.kind === "decision" && l.internal)
    return {
      ...base,
      act: "Registro institucional anterior (restrito)",
      nature: "",
      competence: NO_COMPETENCE,
    };
  if (l.kind === "decision") {
    const to = registeredTransition(l);
    const act =
      isComplementRequest(l) || to === "Precisa de complemento"
        ? "Solicitação de complemento"
        : to === "Reaberto"
          ? "Reabertura de pedido"
          : to === "Concluído" || to === "Cancelado"
            ? "Encerramento de pedido"
            : to
              ? "Decisão sobre o pedido"
              : "Registro institucional";
    return {
      ...base,
      act,
      nature: to || isComplementRequest(l) ? "Acompanhamento pedagógico" : "",
      competence: conduct(l.origin),
    };
  }
  return {
    ...base,
    act: "Registro institucional",
    nature: "",
    competence: NO_COMPETENCE,
  };
}

/**
 * Evento do encaminhamento institucional (B2.2). A Direção decide e envia
 * (competência própria; natureza decisão institucional); a Coordenação
 * confirma, registra providências, conclui ou devolve (execução operacional).
 * O encerramento pela Direção depois da devolução também é ato próprio.
 */
export function forwardingActOf(e: ForwardingEvent): ActInfo {
  const origin = ORIGIN[e.origin] || "";
  const author = e.author || NO_AUTHOR;
  const byDirection = e.origin === "direcao";
  const decides = ["envio", "atualizacao", "ajuste", "reenvio"].includes(
    e.type,
  );
  return {
    act: decides
      ? "Encaminhamento institucional"
      : byDirection && e.type === "conclusao"
        ? "Encerramento do encaminhamento pela Direção"
        : "Execução do encaminhamento",
    nature:
      decides || (byDirection && e.type === "conclusao")
        ? "Decisão institucional"
        : "Execução operacional",
    competence: byDirection
      ? "Direção · competência própria"
      : e.origin === "coordenacao"
        ? "Coordenação"
        : NO_COMPETENCE,
    origin,
    author,
    restricted: false,
  };
}

/**
 * B2.7 · versão do plano do Núcleo Singular (C-11). Ato "Atualização do Núcleo
 * Singular" da matriz do B2.6; competência pela origem registrada na versão:
 * Coordenação, ou Direção com participação plena (Governança v1.1, §14). Sem
 * origem registrada (versões anteriores ao B2.7), rótulos neutros.
 */
export function singularDecisionAct(v: {
  origin?: unknown;
  author?: unknown;
}): ActInfo {
  const origin = ORIGIN[String(v.origin)] || "";
  return {
    act: "Atualização do Núcleo Singular",
    nature: "Acompanhamento pedagógico",
    competence:
      v.origin === "coordenacao"
        ? "Coordenação"
        : v.origin === "direcao"
          ? "Direção · participação plena"
          : NO_COMPETENCE,
    origin,
    author: (typeof v.author === "string" && v.author) || NO_AUTHOR,
    restricted: false,
  };
}
/** Decisão institucional versionada da D-02 (competência própria da Direção). */
export const institutionalDecisionAct = (author?: string): ActInfo => ({
  act: "Decisão institucional",
  nature: "Decisão institucional",
  competence: "Direção · competência própria",
  origin: "Direção",
  author: author || NO_AUTHOR,
  restricted: true,
});

/** Linha curta para as telas C e D: natureza e competência, só o que há. */
export const natureLine = (a: ActInfo) =>
  [
    a.nature ? "Natureza: " + a.nature : "Natureza não informada",
    a.competence,
  ].join(" · ");
