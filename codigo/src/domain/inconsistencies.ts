/**
 * C-10 · Inconsistências: leituras dos registros existentes. Nada aqui grava.
 * Fonte única com a P-14: `state.inconsistencies` (o relato do professor). O
 * retorno do Atendimento vem do registro existente da A-01
 * (`operationalStatus`, `operationalReturn`, `operationalAt` e as versões em
 * `institutional["ops:<id>"]`). As ações da Coordenação continuam no
 * formulário existente `issue-response:`.
 *
 * Não há integração ativa com o Emusys: nenhuma etapa aqui é automática. A
 * "correção na origem" é a informada pelo Atendimento; a conferência no
 * Portal é registrada pela Coordenação.
 */
import { list, obj, str, type RecordData } from "./records";
import type { PortalState } from "./models";

/** Tipos existentes na P-14 (não há outros). */
export const ISSUE_KINDS = [
  "Horário",
  "Modalidade",
  "Professor vinculado",
  "Situação da matrícula",
  "Aluno não aparece",
];
/**
 * Agrupamento visual por origem do dado, derivado do tipo (não altera a
 * classificação gravada). Professor vinculado envolve o vínculo da matrícula
 * e a titularidade registrada no Portal (C-14).
 */
export function originOf(kind: string) {
  return kind === "Professor vinculado"
    ? {
        key: "Vínculo docente",
        label: "Vínculo docente (matrícula no Emusys e titularidade no Portal)",
        short: "Emusys e Portal (C-14)",
      }
    : {
        key: "Administrativa",
        label: "Administrativa (Emusys)",
        short: "Emusys",
      };
}
export const kindOf = (i: RecordData) =>
  str(i.kind || i.issue) || "Não informado";

/** Situação exibida, lida dos campos existentes (valores gravados inalterados). */
export function issueStatus(i: RecordData) {
  const s = str(i.state);
  if (s === "Encerrada") return "Encerrada";
  if (s === "Sincronização conferida") return "Conferida no Portal";
  if (s === "Reaberta") return "Reaberta";
  if (str(i.operationalStatus) === "Correção na origem concluída")
    return "Correção informada · aguarda conferência";
  if (s === "Aguardando Atendimento")
    return str(i.operationalStatus) === "Aguardando informação"
      ? "Encaminhada · Atendimento aguarda informação"
      : str(i.operationalStatus) === "Em conferência no Emusys"
        ? "Encaminhada · em conferência no Emusys"
        : "Encaminhada ao Atendimento";
  if (s === "Devolutiva disponível") return "Devolutiva registrada";
  return "Aguardando triagem";
}
export const STATUS_ORDER = [
  "Aguardando triagem",
  "Reaberta",
  "Devolutiva registrada",
  "Encaminhada ao Atendimento",
  "Encaminhada · em conferência no Emusys",
  "Encaminhada · Atendimento aguarda informação",
  "Correção informada · aguarda conferência",
  "Conferida no Portal",
  "Encerrada",
];
export const isOpen = (i: RecordData) => str(i.state) !== "Encerrada";

/** Percurso: cada etapa só aparece concluída com registro correspondente. */
export function stepsOf(i: RecordData) {
  const history = list(i.history);
  const forwarded =
    str(i.state) === "Aguardando Atendimento" ||
    history.some((h) => str(h.action) === "Encaminhar ao Atendimento") ||
    !!str(i.operationalStatus);
  return [
    { key: "identified", label: "Identificada", done: true },
    { key: "forwarded", label: "Encaminhada", done: forwarded },
    {
      key: "corrected",
      label: "Correção informada na origem",
      done: str(i.operationalStatus) === "Correção na origem concluída",
    },
    {
      key: "checked",
      label: "Conferida no Portal",
      done: !!str(i.syncCheckedAt),
    },
    { key: "closed", label: "Encerrada", done: str(i.state) === "Encerrada" },
  ];
}
/** Versões do retorno do Atendimento (A-01), da mais recente à mais antiga. */
export function operationalReturns(state: PortalState, i: RecordData) {
  const out: RecordData[] = [];
  let r = obj(obj(state.institutional)["ops:" + str(i.id)]);
  while (Object.keys(r).length) {
    out.push(r);
    r = obj(r.previous);
  }
  return out;
}
/** Mesmo protocolo exibido ao professor na P-14. */
export const protocolOf = (id: string) =>
  "Registro " + id.slice(0, 8).toUpperCase();
