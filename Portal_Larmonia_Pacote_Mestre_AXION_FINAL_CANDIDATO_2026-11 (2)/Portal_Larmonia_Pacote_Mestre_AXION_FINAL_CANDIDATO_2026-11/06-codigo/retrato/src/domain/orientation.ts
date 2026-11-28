/**
 * B2.3 · Situação das orientações (VIS-03, DV-01 a DV-08).
 *
 * A situação é CALCULADA a partir da finalidade gravada na entrada
 * (`expectsReply`) e da situação do pedido; nunca é gravada.
 *
 * - `expectsReply === true`, pedido aberto: "Aguardando resposta".
 * - `expectsReply === false`: "Informativa".
 * - Pedido encerrado com orientação que requer resposta: sem pendência
 *   (nunca "Aguardando sua resposta" em pedido encerrado).
 * - Sem `expectsReply` (registro anterior ao B2.3): sem situação própria;
 *   nada é presumido e vale a regra anterior do pedido.
 *
 * B2.4 · "Respondida": orientação que requer resposta e tem um retorno
 * vinculado pelo `inReplyTo` (identificador real). Um retorno sem vínculo
 * (anterior ao B2.4 ou atualização espontânea) nunca é tratado como resposta
 * a uma orientação específica. Orientação sem `id` não recebe vínculo e
 * mantém o tratamento anterior.
 */
import type { LogEntry, Support } from "./models.ts";
import {
  awaitingReply,
  isComplementRequest,
  linkedReturn,
  originName,
  pertinenceDecision,
  pertinenceOf,
  publicLog,
  withdrawn,
} from "./support.ts";

export type OrientationSituation =
  | "Aguardando resposta"
  | "Respondida"
  | "Informativa"
  | "Sem efeito"
  | "";
/** B2.6.1 · DB26-01: rótulo da situação dispensada na reabertura. */
export const WITHDRAWN_LABEL = "Sem efeito após reabertura";

/** Orientações visíveis ao professor, na ordem do histórico. */
export const orientationsOf = (s: Support) =>
  publicLog(s).filter((l) => l.kind === "orientation");

/** Finalidade registrada; vazia quando o registro não a tem. */
export const purposeLabel = (l: LogEntry) =>
  l.expectsReply === true
    ? "Requer resposta"
    : l.expectsReply === false
      ? "Informativa"
      : "";

export function orientationSituation(
  s: Support,
  l: LogEntry,
): OrientationSituation {
  if (l.expectsReply === true && linkedReturn(s, l)) return "Respondida";
  if (l.expectsReply === false) return "Informativa";
  // B2.6.1 · DB26-01: só por registro explícito na reabertura.
  if (l.expectsReply === true && withdrawn(s, l)) return "Sem efeito";
  if (awaitingReply(s, l)) return "Aguardando resposta";
  return "";
}

/** Orientações que aguardam resposta, da mais recente para a mais antiga. */
export const pendingOrientations = (s: Support) =>
  orientationsOf(s)
    .filter((l) => orientationSituation(s, l) === "Aguardando resposta")
    .reverse();

/** Destinatário operacional registrado (DEC-01); nunca inferido da origem. */
export const replyTarget = (l: LogEntry) =>
  l.replyTo === "coordenacao" ? "Coordenação" : "";

/** Título da orientação pela origem registrada (A6.2); neutro sem origem. */
export const orientationTitle = (l: LogEntry) =>
  originName(l) ? "Orientação da " + originName(l) : "Orientação";

/**
 * Retorno genérico do professor ao pedido depois da orientação, para
 * informar o fato sem presumir que ele responde a esta orientação. Retornos
 * vinculados a outra orientação (B2.4) não contam aqui.
 */
export const returnAfter = (s: Support, l: LogEntry) =>
  publicLog(s).find(
    (x) => x.kind === "teacher-return" && !x.inReplyTo && x.at > l.at,
  );

/** Retorno vinculado a esta orientação (B2.4); nunca inferido. */
export const responseOf = (s: Support, l: LogEntry) => linkedReturn(s, l);

/**
 * Solicitação que um retorno atende (B2.4: orientação; B2.5.1: também o
 * pedido de complemento), quando o vínculo foi gravado.
 */
export const answeredBy = (s: Support, ret: LogEntry) =>
  ret.kind === "teacher-return" && ret.inReplyTo
    ? publicLog(s).find(
        (l) =>
          (l.kind === "orientation" || isComplementRequest(l)) &&
          l.id === ret.inReplyTo,
      )
    : undefined;

/**
 * B2.5.1 · DB25-01 · situação do pedido de complemento (calculada, nunca
 * gravada): "Pendente" sem devolutiva vinculada e pedido aberto; "Atendido"
 * com devolutiva vinculada. Solicitações antigas, sem finalidade: sem
 * situação própria (fluxo anterior).
 */
export type ComplementSituation = "Pendente" | "Atendido" | "Sem efeito" | "";
export function complementSituation(
  s: Support,
  l: LogEntry,
): ComplementSituation {
  if (!isComplementRequest(l) || l.expectsReply !== true) return "";
  if (linkedReturn(s, l)) return "Atendido";
  if (withdrawn(s, l)) return "Sem efeito";
  return awaitingReply(s, l) ? "Pendente" : "";
}
/**
 * B2.6.1 · DB26-01 · data da retomada: reabertura mais recente que manteve a
 * solicitação, enquanto ela continua aguardando devolutiva. A data original
 * da solicitação não muda.
 */
export const resumedAt = (s: Support, l: LogEntry) => {
  const d = pertinenceDecision(s, l);
  return d?.result === "mantida" && awaitingReply(s, l) ? d.entry.at : "";
};
/** Reabertura que declarou a solicitação sem efeito (registro explícito). */
export const withdrawnAt = (s: Support, l: LogEntry) => {
  const d = pertinenceDecision(s, l);
  return d?.result === "sem-efeito" ? d.entry.at : "";
};
/** "Orientação retomada em" ou "Pedido de complemento retomado em". */
export const resumedLabel = (l: LogEntry, at: string) =>
  (isComplementRequest(l)
    ? "Pedido de complemento retomado em "
    : "Orientação retomada em ") +
  dayLabel(at) +
  ".";
/**
 * Solicitações declaradas sem efeito na reabertura mais recente que fez
 * avaliação (para a P-12 mostrar a decisão do momento atual da Jornada).
 */
export function withdrawnNow(s: Support): LogEntry[] {
  const last = [...s.log].reverse().find((e) => pertinenceOf(e).length);
  if (!last) return [];
  return pertinenceOf(last)
    .filter((p) => p.result === "sem-efeito")
    .map((p) => publicLog(s).find((l) => l.id === p.ref))
    .filter((l): l is LogEntry => !!l);
}
/**
 * Linhas da avaliação de pertinência registrada na entrada da reabertura,
 * para os históricos (C, D e P): solicitação, data original e resultado.
 */
export const pertinenceLines = (s: Support, e: LogEntry) =>
  pertinenceOf(e).map((p) => {
    const l = s.log.find((x) => x.id === p.ref);
    return (
      (l ? orientationRef(l) : "Solicitação anterior") +
      ": " +
      (p.result === "mantida" ? "Mantida" : "Sem efeito")
    );
  });
/**
 * Solicitações que aguardam devolutiva do professor (orientações e pedidos de
 * complemento), da mais recente para a mais antiga.
 */
export const pendingRequests = (s: Support) =>
  publicLog(s)
    .filter((l) => awaitingReply(s, l))
    .reverse();
/** Pedidos de complemento com finalidade registrada (B2.5.1). */
export const complementsOf = (s: Support) =>
  publicLog(s).filter(
    (l) => isComplementRequest(l) && l.expectsReply === true,
  );
export { isComplementRequest };

/** Síntese curta do texto da orientação (escolha do retorno). */
export const synopsis = (text: string, max = 90) => {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? t.slice(0, max - 1).trimEnd() + "…" : t;
};

/** Identificação da orientação: origem registrada e data (nunca presumida). */
export const orientationRef = (l: LogEntry) =>
  (isComplementRequest(l) ? "Pedido de complemento" : orientationTitle(l)) +
  " · " +
  dayLabel(l.at);

/** Data curta dd/mm/aaaa no fuso da escola. */
export const dayLabel = (at: string) =>
  new Date(at).toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" });
