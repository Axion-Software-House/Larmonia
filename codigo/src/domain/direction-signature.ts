/**
 * GOV-06 · Assinatura da resposta institucional da Direção (VC-15, D-02).
 *
 * "Identificar a diretora responsável: Sim / Não", por resposta. Padrão: Não,
 * com a assinatura "Direção Larmonia". Com Sim, aparece o nome de quem
 * respondeu. A autoria interna é SEMPRE gravada (`author` da entrada), e a
 * opção fica registrada na própria entrada (`identifyDirector`).
 *
 * Exibição (CT v1.6, regras de exibição incorporadas): D-02, P-06, P-12 e
 * C-03 mostram a assinatura (`shownAuthor`). Coordenação e professor veem a
 * assinatura exibida (E5 v1.6); as diretoras consultam também a autoria
 * interna na D-02 e na D-04.
 *
 * Entradas anteriores ao GOV-06 não têm a opção registrada: nada é presumido
 * e continuam com a autoria gravada.
 */
import type { LogEntry } from "./models.ts";

export const DIRECTION_SIGNATURE = "Direção Larmonia";
export const IDENTIFY_OPTIONS = ["Não", "Sim"] as const;
export type IdentifyChoice = (typeof IDENTIFY_OPTIONS)[number];
export const IDENTIFY_DEFAULT: IdentifyChoice = "Não";
export const IDENTIFY_LABEL = "Identificar a diretora responsável";

/** Escolha válida; qualquer outro valor volta ao padrão (Não). */
export const identifyChoice = (v: unknown): IdentifyChoice =>
  v === "Sim" ? "Sim" : IDENTIFY_DEFAULT;

/** Assinatura exibida para a escolha feita. */
export const signatureFor = (choice: unknown, author: string) =>
  identifyChoice(choice) === "Sim" && author.trim()
    ? author
    : DIRECTION_SIGNATURE;

/** Campos acrescentados à entrada da resposta da Direção. */
export const signatureFields = (choice: unknown, author: string) => ({
  identifyDirector: identifyChoice(choice),
  signature: signatureFor(choice, author),
});

/**
 * Autoria exibida fora da Direção: a assinatura registrada, quando a entrada
 * tem a opção do GOV-06; senão, a autoria gravada (sem presumir nada).
 */
export const shownAuthor = (
  l: Pick<LogEntry, "author"> & {
    signature?: unknown;
  },
) => (typeof l.signature === "string" && l.signature) || l.author;
