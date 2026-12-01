/**
 * CT-14 · Histórico de Ocorrências Institucionais (HOI), registrado na D-02.
 * VC-13: seleção da categoria da ocorrência.
 *
 * Regras (CT-14; E1 v1.2 decisão 3.3; E5 v1.6; CA v1.6):
 * - categoria obrigatória, uma das cinco: (1) Segurança e integridade;
 *   (2) Conduta e convivência; (3) Proteção e cuidado; (4) Funcionamento
 *   institucional; (5) Outras ocorrências. Fora delas: E-VAL;
 * - a categoria tem finalidade só organizacional: não é diagnóstico,
 *   conclusão jurídica nem atribuição de responsabilidade;
 * - estados: Em acompanhamento; Encerrada;
 * - C2: acesso integral e equivalente das duas diretoras (GOV-02; A-01,
 *   art. 4º), inclusive à identidade de quem comunicou;
 * - versões por entrada, com autoria e data; alteração só por nova versão;
 * - nunca gera notificação, nunca aparece na P-13 nem em indicadores, não
 *   aceita anexos; o registro nunca é condição prévia para agir numa
 *   situação grave.
 *
 * ATIVAÇÃO CONDICIONADA (E8 C-01; CT-14, pergunta 14): o fluxo é sensível e só
 * pode ser ativado depois da validação jurídica. Aqui é demonstração com
 * dados fictícios. Nenhum texto exibido a quem comunica promete sigilo
 * perante as diretoras.
 *
 * Gravação: `institutional["occurrence:<id>"]`, com `previous` (a mesma cadeia
 * versionada da D-02, consultada na D-04). Só os campos abaixo são gravados:
 * não há campo de anexo, de notificação nem de destinatário.
 */
import type { PortalState } from "./models.ts";
import {
  assertVersion,
  list,
  obj,
  stamp,
  str,
  uid,
  versions,
  type RecordData,
} from "./records.ts";

export const OCCURRENCE_CATEGORIES = [
  "Segurança e integridade",
  "Conduta e convivência",
  "Proteção e cuidado",
  "Funcionamento institucional",
  "Outras ocorrências",
] as const;
export type OccurrenceCategory = (typeof OCCURRENCE_CATEGORIES)[number];
export const OCCURRENCE_STATES = ["Em acompanhamento", "Encerrada"] as const;
/** Primeira opção do seletor: obriga a escolha consciente da categoria. */
export const CATEGORY_PLACEHOLDER = "Selecione uma das cinco categorias";
export const CATEGORY_REQUIRED =
  "E-VAL · Escolha a categoria da ocorrência entre as cinco previstas.";

/** Campos gravados (nomes do domínio; rótulos iguais na D-02). */
export const OCCURRENCE_FIELDS = [
  "Data",
  "Categoria",
  "Descrição objetiva",
  "Providências",
  "Responsável",
  "Situação do acompanhamento",
] as const;

export const PREFIX = "occurrence:";
const store = (s: PortalState) => obj(s.institutional);

export const isCategory = (c: string): c is OccurrenceCategory =>
  (OCCURRENCE_CATEGORIES as readonly string[]).includes(c);

export interface Occurrence {
  id: string;
  key: string;
  /** Situação da D-02 em que foi registrada (pedido), quando houver. */
  situation: string;
  record: RecordData;
  versions: RecordData[];
}

/** Ocorrências registradas, da mais recente para a mais antiga. */
export function occurrencesOf(
  state: PortalState,
  situation?: string,
): Occurrence[] {
  return Object.entries(store(state))
    .filter(([k]) => k.startsWith(PREFIX))
    .map(([key, r]) => ({
      id: key.slice(PREFIX.length),
      key,
      situation: str(obj(r).situation),
      record: obj(r),
      versions: versions(r),
    }))
    .filter((o) => situation === undefined || o.situation === situation)
    .sort((a, b) => str(b.record.at).localeCompare(str(a.record.at)));
}

export interface OccurrenceInput {
  Data: string;
  Categoria: string;
  "Descrição objetiva": string;
  Providências: string;
  Responsável: string;
  "Situação do acompanhamento": string;
}

/** Validação do CT-14 (pergunta 4), antes de gravar. Devolve a mensagem. */
export function occurrenceError(v: Partial<OccurrenceInput>): string {
  if (!isCategory(str(v.Categoria))) return CATEGORY_REQUIRED;
  if (!str(v.Data)) return "E-VAL · Informe a data da ocorrência.";
  if (!str(v["Descrição objetiva"]).trim())
    return "E-VAL · Escreva a descrição objetiva.";
  if (!str(v.Providências).trim())
    return "E-VAL · Registre as providências.";
  if (!str(v.Responsável).trim()) return "E-VAL · Informe o responsável.";
  if (
    !(OCCURRENCE_STATES as readonly string[]).includes(
      str(v["Situação do acompanhamento"]),
    )
  )
    return "E-VAL · Situação do acompanhamento inválida.";
  return "";
}

/**
 * Registra uma ocorrência (sem `id`) ou a nova versão de uma existente (com
 * `id`), conferindo a versão exibida na tela (`expected`). Só uma integrante
 * da Direção registra (E5: competência exclusiva das diretoras).
 */
export function saveOccurrence(
  state: PortalState,
  input: {
    id?: string;
    situation?: string;
    values: Partial<OccurrenceInput>;
    author: string;
    /** O ato é feito no contexto da Direção (`useActingAuthor().direction`). */
    direction: boolean;
    expected?: unknown;
  },
): PortalState {
  if (!input.direction)
    throw Error(
      "E-PERM · O Histórico de Ocorrências Institucionais é registrado só pelas diretoras.",
    );
  const error = occurrenceError(input.values);
  if (error) throw Error(error);
  if (!input.author.trim())
    throw Error("E-VAL · A ocorrência exige autoria individual.");
  const id = input.id || uid();
  const key = PREFIX + id;
  const current = store(state)[key];
  if (input.id && !current) throw Error("E-VAL · Ocorrência não encontrada.");
  assertVersion(current, input.expected);
  const v = input.values;
  const record: RecordData = {
    Data: str(v.Data),
    Categoria: str(v.Categoria),
    "Descrição objetiva": str(v["Descrição objetiva"]).trim(),
    Providências: str(v.Providências).trim(),
    Responsável: str(v.Responsável).trim(),
    "Situação do acompanhamento": str(v["Situação do acompanhamento"]),
    situation: input.situation ?? str(obj(current).situation),
    version: Number(obj(current).version || 0) + 1,
    at: stamp(),
    author: input.author,
    previous: current,
  };
  return {
    ...state,
    institutional: {
      ...store(state),
      [key]: record,
      // Mesma cópia de auditoria das gravações da D-02 (consulta da D-04).
      audit: [
        {
          id: uid(),
          key,
          at: record.at,
          author: input.author,
          before: current,
          after: record,
        },
        ...list(store(state).audit),
      ],
    },
  };
}
