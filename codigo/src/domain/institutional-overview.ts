/**
 * D-01 · Visão Institucional: leituras dos registros existentes. Nada aqui
 * grava, e nada é criado para imitar os exemplos do Stitch (sem contagem de
 * alunos inventada, percentual, semana do ciclo, local ou data de evento).
 *
 * Fontes, todas já existentes no Portal:
 * - Jornadas: catálogo `people`; pessoas agrupadas só pelo identificador
 *   explícito (`groupPeople`, Correção 4); titular pela regra única
 *   (`currentTeacher`, Correção 2).
 * - Pedidos de apoio (`supports`) e decisões institucionais registradas na
 *   D-02 (`institutional["decision:<id>"]`). O contexto do pedido e a
 *   justificativa da decisão não saem daqui: são conteúdo restrito.
 * - Trocas e substituições (`coordination.transitions`, C-14), situação lida
 *   das datas (`statusOf`).
 * - Núcleo Singular (`professor.singular`): só se está ativo e a data de
 *   revisão. O foco e os campos restritos ficam na C-11.
 * - Ciclos (`coordination.cycles`, C-06), relatórios (`professor.reports`) e
 *   exceções de nivelamento (`exceptionStatus`, a mesma função da C-08).
 * - Recital (`EDITIONS` e indicações), Encontros e Sessões (ofertas da C-13).
 *
 * Referência temporal única: `today` de `domain/records` (data de referência
 * do Portal, Correção 3). Nenhuma leitura usa a data do navegador.
 */
import { people, personById } from "@/data/catalog";
import { exceptionStatus } from "./closure";
import { cycleState, cycleCounts } from "./cycles";
import { ENCOUNTER, SESSION, offersOf } from "./encounters";
import type { Person, PortalState, Support } from "./models";
import { currentTeacher, groupPeople, isTestRecord } from "./people";
import { EDITIONS, RECITAL } from "./recital";
import { list, obj, str, today, type RecordData } from "./records";
import { actor, closed } from "./support";
import { eventLabel, forwardings } from "./forwarding";
import {
  forwardingActOf,
  institutionalDecisionAct,
  NO_AUTHOR,
  type ActInfo,
} from "./act-nature";
import { DEFINITIVE, allTransitions, kindLabel, statusOf } from "./transitions";
import {
  PENDING_ATTRIBUTION,
  lastReturn,
  pendingAttribution,
  supportNucleus,
} from "./attribution-pending";

/** Período letivo da data de referência (mesma convenção da C-01). */
export const periodOf = (date: string = today) =>
  `${Number(date.slice(5, 7)) > 6 ? 2 : 1}º semestre · ${date.slice(0, 4)}`;

const institutional = (state: PortalState) => obj(state.institutional);

export interface Panorama {
  journeys: number;
  persons: number;
  testRecords: number;
  modalities: string[];
  withTeacher: number;
  /** Jornadas por modalidade (instrumento), da maior para a menor. */
  byModality: { label: string; value: number }[];
}
export function panorama(
  state: PortalState,
  journeys: Person[] = people,
): Panorama {
  return {
    journeys: journeys.length,
    persons: groupPeople(journeys).length,
    testRecords: journeys.filter(isTestRecord).length,
    modalities: [...new Set(journeys.map((p) => p.instrument))].sort((a, b) =>
      a.localeCompare(b, "pt-BR"),
    ),
    withTeacher: journeys.filter((p) => !!currentTeacher(state, p)).length,
    byModality: [
      ...journeys
        .reduce(
          (m, p) => m.set(p.instrument, (m.get(p.instrument) ?? 0) + 1),
          new Map<string, number>(),
        )
        .entries(),
    ]
      .map(([label, value]) => ({ label, value }))
      .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label, "pt-BR")),
  };
}

export type AttentionKind =
  | "support"
  | "transition"
  | "singular"
  | "attribution";
export interface AttentionItem {
  id: string;
  kind: AttentionKind;
  title: string;
  person?: Person;
  status: string;
  /** Origem do registro (tela e área que o mantêm). */
  origin: string;
  /** Quem conduz, lido do próprio registro. */
  responsible: string;
  /** Próximo marco com data real, quando houver. */
  milestone: string;
  /** Situação da deliberação institucional (só pedidos de apoio). */
  decision?: string;
  action: string;
  screen: string;
  params: Record<string, string>;
  sortKey: string;
}

const dm = (iso: string) =>
  iso ? iso.slice(0, 10).split("-").reverse().join("/") : "";
const rank: Record<string, string> = { Urgente: "0", Alta: "1" };

/**
 * Pedido de apoio em atenção institucional (D-01 e recorte padrão da D-02):
 * aberto e com prioridade da coordenação Urgente ou Alta, ou com prazo já
 * vencido na data de referência. É um recorte de leitura sobre campos
 * existentes, não um estado nem uma classificação nova.
 */
export const needsInstitutionalAttention = (s: Support, now: string = today) =>
  !closed(s) &&
  (!!rank[s.coordPriority || ""] || (!!s.deadline && s.deadline < now));

/**
 * Situações que pedem atenção institucional:
 * - pedido de apoio aberto com prioridade da coordenação Urgente ou Alta, ou
 *   com prazo já vencido na data de referência;
 * - troca definitiva programada e substituição programada ou em vigor;
 * - acompanhamento Singular ativo com revisão já alcançada;
 * - VC-17 (CT-18): demanda pendente de atribuição institucional (devolvida
 *   por encerramento da atribuição, sem outro coordenador vigente no núcleo).
 * Cada item leva à tela que tem a competência (D-02, C-14, C-11 ou C-03).
 */
export function attentionItems(state: PortalState): AttentionItem[] {
  const out: AttentionItem[] = [];
  const decisions = institutional(state);
  state.supports.filter((s) => needsInstitutionalAttention(s)).forEach((s) => {
    const d = obj(decisions["decision:" + s.id]);
    const late = !!s.deadline && s.deadline < today;
    out.push({
      id: "support-" + s.id,
      kind: "support",
      title: "Pedido de apoio · " + s.kind,
      person: personById(s.person),
      status: s.state,
      origin: "Coordenação · Central de pedidos (C-02)",
      responsible:
        actor(s) === "Aguardando professor"
          ? "Aguardando professor"
          : "Coordenação",
      milestone: s.deadline
        ? (late ? "Prazo vencido em " : "Prazo em ") + dm(s.deadline)
        : "",
      decision: Object.keys(d).length
        ? "Decisão institucional registrada em " + dm(str(d.at))
        : "Sem decisão institucional registrada",
      action: "Consultar em Situações sensíveis",
      screen: "D-02",
      params: { s: s.id },
      sortKey:
        (rank[s.coordPriority || ""] || (late ? "2" : "3")) +
        (s.deadline || "9999"),
    });
  });
  allTransitions(state)
    .map((t) => ({ t, status: statusOf(t) }))
    .filter(({ t, status }) =>
      str(t.type) === DEFINITIVE
        ? status === "Programada"
        : status === "Programada" || status === "Em vigor",
    )
    .forEach(({ t, status }) => {
      const start = str(t.start);
      const end = str(t.end);
      out.push({
        id: "transition-" + str(t.id),
        kind: "transition",
        title: kindLabel(str(t.type)),
        person: personById(str(t.pid)),
        status,
        origin: "Coordenação · Trocas e substituições (C-14)",
        // Só a troca definitiva transfere a titularidade (regra única,
        // Correção 2); a substituição não muda o titular.
        responsible:
          str(t.type) === DEFINITIVE
            ? "Titularidade: " +
              [str(t.previous), str(t.teacher)].filter(Boolean).join(" → ")
            : "Substituto: " +
              str(t.teacher) +
              (str(t.previous) ? " · titular mantido: " + str(t.previous) : ""),
        milestone:
          status === "Programada"
            ? "Início em " + dm(start)
            : end
              ? "Término em " + dm(end)
              : "Em vigor desde " + dm(start),
        action: "Consultar na Coordenação",
        screen: "C-14",
        params: { j: str(t.pid) },
        sortKey: "4" + (status === "Programada" ? start : end || start),
      });
    });
  Object.entries(state.professor.singular)
    .filter(([, g]) => g?.active && !!g.review && g.review <= today)
    .forEach(([pid, g]) =>
      out.push({
        id: "singular-" + pid,
        kind: "singular",
        title: "Revisão do acompanhamento Singular",
        person: personById(pid),
        status: g.review < today ? "Revisão vencida" : "Revisão hoje",
        origin: "Coordenação · Núcleo Singular (C-11)",
        responsible: "Coordenação",
        milestone: "Revisão em " + dm(g.review),
        action: "Consultar na Coordenação",
        screen: "C-11",
        params: { j: pid },
        sortKey: "5" + g.review,
      }),
    );
  // VC-17: a Direção só identifica (E5 v1.6, "L"); quem assume é um
  // coordenador com o núcleo (CT-06) ou a Direção reatribui (CT-07).
  pendingAttribution(state).forEach((s) => {
    const r = lastReturn(s);
    out.push({
      id: "attribution-" + s.id,
      kind: "attribution",
      title: "Demanda pendente de atribuição institucional · " + s.kind,
      person: personById(s.person),
      status: PENDING_ATTRIBUTION,
      origin: "Coordenação · Fila de demandas do núcleo (C-02)",
      responsible:
        "Sem coordenador vigente no núcleo " +
        (supportNucleus(s) || "não identificado") +
        (r?.previousResponsible
          ? " · responsável anterior: " + r.previousResponsible
          : ""),
      milestone: r?.at
        ? "Devolvida em " + dm(r.at) + " · encerramento da atribuição"
        : "",
      action: "Consultar na Coordenação",
      screen: "C-03",
      params: { j: s.person, s: s.id },
      sortKey: "3z" + (r?.at || ""),
    });
  });
  return out.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
}

/** Decisões institucionais já registradas na D-02 (só a contagem). */
export const decisionCount = (state: PortalState) =>
  Object.keys(institutional(state)).filter((k) => k.startsWith("decision:"))
    .length;

export interface CycleLine {
  name: string;
  kind: string;
  deadline: string;
  deadlineState: "vencido" | "hoje" | "no-prazo" | "sem-prazo";
  total: number;
  done: number;
}
export function openCycles(state: PortalState): CycleLine[] {
  return list(obj(state.coordination).cycles)
    .filter((c) => cycleState(c) !== "Encerrado")
    .map((c) => {
      const deadline = str(c.deadline);
      const counts = cycleCounts(state, c);
      return {
        name: str(c.name),
        kind: str(c.kind),
        deadline,
        deadlineState: !deadline
          ? ("sem-prazo" as const)
          : deadline < today
            ? ("vencido" as const)
            : deadline === today
              ? ("hoje" as const)
              : ("no-prazo" as const),
        total: counts.total,
        done: counts.done,
      };
    })
    .sort((a, b) => (a.deadline || "9999").localeCompare(b.deadline || "9999"));
}

/** Relatórios por situação registrada (mesmos estados da C-07). */
export function reportSummary(state: PortalState) {
  const states = Object.entries(state.professor.reports)
    .filter(([pid]) => !!personById(pid))
    .map(([, r]) => str(obj(r).state));
  const n = (s: string) => states.filter((x) => x === s).length;
  return {
    total: states.length,
    review: n("Em análise"),
    returned: n("Devolvido para ajuste"),
    approved: n("Aprovado"),
  };
}

/** Exceções "Não aplicável" dos mapas, pela mesma leitura da C-08. */
export function levelingSummary(state: PortalState) {
  const statuses = Object.entries(state.maps)
    .filter(([pid]) => !!personById(pid))
    .flatMap(([, m]) =>
      Object.values(obj(m?.contents)).filter(
        (c) => obj(c).state === "Não aplicável",
      ),
    )
    .map((c) => exceptionStatus(obj(c), today));
  return {
    waiting: statuses.filter((x) => x === "Aguardando validação").length,
    overdue: statuses.filter((x) => x === "Revisão vencida").length,
  };
}

/** Pedidos e Singular: só contagens, sem conteúdo restrito. */
export function supportSummary(state: PortalState) {
  const open = state.supports.filter((s) => !closed(s));
  const singular = Object.values(state.professor.singular).filter(
    (g) => g?.active,
  );
  return {
    open: open.length,
    withCoordination: open.filter((s) => actor(s) === "Ação da coordenação")
      .length,
    withTeacher: open.filter((s) => actor(s) === "Aguardando professor").length,
    singularActive: singular.length,
    singularReviewReached: singular.filter(
      (g) => !!g.review && g.review <= today,
    ).length,
    singularReviewAhead: singular.filter((g) => !!g.review && g.review > today)
      .length,
  };
}

export interface RecitalLine {
  edition: string;
  period: string;
  place: string;
  indications: number;
  confirmed: number;
}
/** Edições registradas no Portal e indicações de cada uma. */
export function recitalSummary(state: PortalState): RecitalLine[] {
  const ind = list(state.indications).filter(
    (i) =>
      str(i.type) === RECITAL &&
      str(i.state) !== "Cancelada" &&
      str(i.participation) !== "Cancelada",
  );
  return Object.entries(EDITIONS).map(([edition, e]) => {
    const mine = ind.filter((i) => str(i.edition) === edition);
    return {
      edition,
      period: e.period,
      place: e.place,
      indications: mine.length,
      confirmed: mine.filter((i) => str(i.participation) === "Confirmada")
        .length,
    };
  });
}

export interface OfferLine {
  kind: string;
  upcoming: number;
  next?: RecordData;
  past: number;
}
/** Ofertas da C-13 por tipo: futuras (não canceladas) e já ocorridas. */
export function offerSummary(state: PortalState): OfferLine[] {
  const offers = offersOf(state).filter((o) => str(o.state) !== "Cancelada");
  const outros = [...new Set(offers.map((o) => str(o.type)))].filter(
    (k) => k && k !== ENCOUNTER && k !== SESSION,
  );
  return [ENCOUNTER, SESSION, ...outros].map((kind) => {
    const mine = offers.filter((o) => str(o.type) === kind);
    const upcoming = mine
      .filter((o) => str(o.date) >= today)
      .sort((a, b) => str(a.date).localeCompare(str(b.date)));
    return {
      kind,
      upcoming: upcoming.length,
      next: upcoming[0],
      past: mine.filter((o) => !!str(o.date) && str(o.date) < today).length,
    };
  });
}

/** Decisão institucional da D-02 para o pedido e suas versões (mais recente primeiro). */
export function decisionVersions(state: PortalState, supportId: string) {
  const out: RecordData[] = [];
  let r = obj(institutional(state)["decision:" + supportId]);
  const seen = new Set<unknown>();
  while (Object.keys(r).length && !seen.has(r)) {
    seen.add(r);
    out.push(r);
    r = obj(r.previous);
  }
  return out;
}

/**
 * D-03 · Concessões extraordinárias (`institutional["access:<nome>"]`).
 * Uma concessão por nome registrado (AUD-20: não há cadastro docente nem
 * identificador); cada novo registro do mesmo nome é uma nova versão.
 * Só leitura; quem grava é o formulário da D-03 com `saveRecord`.
 */
export interface Concession {
  key: string;
  name: string;
  record: RecordData;
  versions: RecordData[];
}
export function concessions(state: PortalState): Concession[] {
  return Object.entries(institutional(state))
    .filter(([k]) => k.startsWith("access:"))
    .map(([k, r]) => {
      const versions: RecordData[] = [];
      let x = obj(r);
      const seen = new Set<unknown>();
      while (Object.keys(x).length && !seen.has(x)) {
        seen.add(x);
        versions.push(x);
        x = obj(x.previous);
      }
      return { key: k, name: k.slice(7), record: obj(r), versions };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export type ConcessionPhase =
  | "Solicitada"
  | "Programada"
  | "Em vigor"
  | "Recusada"
  | "Encerrada";
/**
 * Situação na data de referência, lida dos campos registrados: "Solicitada" e
 * "Recusada" preservam o estado do fluxo de aprovação; "Revogado" ou
 * "Encerrado" registrados encerram; com "Ativo", início futuro é programada,
 * término já passado é encerrada e o restante está em vigor. Sem término
 * registrado não vira permanente: fica em vigor com o aviso de término
 * ausente (ver `noEnd`).
 */
export function concessionPhase(
  r: RecordData,
  date: string = today,
): ConcessionPhase {
  const registered = str(r["Situação"]);
  if (registered === "Solicitada") return "Solicitada";
  if (registered === "Recusada") return "Recusada";
  if (registered === "Revogado" || registered === "Encerrado")
    return "Encerrada";
  const start = str(r["Início"]);
  const end = str(r["Expiração"]);
  if (start && start > date) return "Programada";
  if (end && end < date) return "Encerrada";
  return "Em vigor";
}
export const noEnd = (r: RecordData) => !str(r["Expiração"]);

/**
 * D-04 · Auditoria Institucional: leitura das duas fontes que já existem no
 * protótipo, sem criar uma terceira e sem gravar nada.
 * A. Registros institucionais versionados (`institutional[<chave>]`, gravados
 *    por `saveRecord`): cada versão da cadeia `previous` é uma movimentação,
 *    com autor e carimbo originais. `institutional.audit` é a cópia das
 *    mesmas gravações e não é listado de novo, para não duplicar.
 * B. Eventos pedagógicos simples (`state.events`, gravados por `event()`):
 *    título, texto, Jornadas, autor e carimbo; não têm versões.
 * Históricos próprios de C-03, C-14, ciclos, C-07, C-08, C-11, inconsistências
 * e ofertas não são incorporados a esta lista (decisão E2). VT-19: os eventos
 * referenciais do Singular e da C-03 aparecem num bloco próprio da D-04
 * (`centralAuditEvents`, em `domain/central-audit.ts`), sem conteúdo.
 */
export type AuditSource = "registro" | "evento";
/** "full": campos no detalhe; "restricted": idem, com campos marcados como
 * restritos à Direção; "metadata": só metadados (decisão E1 e dados pessoais). */
export type AuditContent = "full" | "restricted" | "metadata";
export interface AuditOrigin {
  area: string;
  kind: string;
  screen?: string;
  params?: Record<string, string>;
  content: AuditContent;
  restrictedFields: string[];
}
export interface AuditEntry {
  id: string;
  source: AuditSource;
  key: string;
  title: string;
  subtitle: string;
  at: string;
  author: string;
  version: number;
  versions: number;
  isCurrent: boolean;
  record: RecordData;
  previous: RecordData;
  members: string[];
  text: string;
  origin: AuditOrigin;
  /**
   * B2.6 · natureza, competência e origem institucional do ato, quando o tipo
   * de registro permite classificar pela governança (DI-01); ausente nos
   * demais (sem inferência).
   */
  act?: ActInfo;
}
/** Registros versionados de competência própria da Direção (matriz v1.1). */
const OWN_DIRECTION: Record<string, string> = {
  decision: "Decisão institucional",
  access: "Concessão extraordinária: decisão",
  settings: "Configuração institucional",
};
/** Eventos do pedido de apoio registrados pelo professor. */
const TEACHER_EVENT: Record<string, string> = {
  "Pedido de apoio registrado": "Pedido de apoio",
  "Retorno à Coordenação": "Retorno do professor",
};

const FORMATION: Record<string, string> = {
  external: "Evidência externa de formação",
  "external-review": "Revisão de evidência externa",
  interest: "Interesse de formação",
  reflection: "Reflexão de formação",
  application: "Aplicação em aula (formação)",
  development: "Plano de desenvolvimento docente",
  offer: "Oferta de formação",
  referral: "Encaminhamento de formação",
  material: "Material de formação",
  feedback: "Devolutiva de formação",
  presence: "Presença em formação",
};
const TECHNICAL: Record<string, [string, string]> = {
  "sync-plan": ["Plano de sincronização", "T-01"],
  "matrix-review": ["Revisão de matriz", "T-03"],
  "recovery-plan": ["Plano de recuperação", "T-03"],
};
const META = ["previous", "version", "at", "author"];
/** Campos textuais de uma versão, sem os metadados. */
export const recordFields = (r: RecordData) =>
  Object.entries(r).filter(
    ([k, v]) => !META.includes(k) && typeof v === "string",
  ) as [string, string][];
/** Campos alterados em relação à versão anterior (só quando ela existe). */
export function changedFields(r: RecordData, previous: RecordData) {
  if (!Object.keys(previous).length) return [];
  const names = [
    ...new Set([
      ...recordFields(r).map(([k]) => k),
      ...recordFields(previous).map(([k]) => k),
    ]),
  ];
  return names
    .filter((k) => str(r[k]) !== str(previous[k]))
    .map((k) => ({ field: k, before: str(previous[k]), after: str(r[k]) }));
}

export function auditOrigin(
  state: PortalState,
  key: string,
): AuditOrigin & {
  title: string;
  subtitle: string;
} {
  const [prefix, ...rest] = key.split(":");
  const id = rest.join(":");
  if (prefix === "decision") {
    const s = state.supports.find((x) => x.id === id);
    const p = s ? personById(s.person) : undefined;
    return {
      title: "Decisão institucional",
      subtitle: [
        s?.kind || "Pedido de apoio " + id,
        p && p.name + " · " + p.instrument,
      ]
        .filter(Boolean)
        .join(" · "),
      area: "Direção · Situações sensíveis (D-02)",
      kind: "Decisão institucional",
      screen: "D-02",
      params: { s: id },
      content: "restricted",
      restrictedFields: ["Decisão e justificativa"],
    };
  }
  if (prefix === "access")
    return {
      title: "Concessão extraordinária",
      subtitle: id,
      area: "Direção · Governança de acessos (D-03)",
      kind: "Concessão extraordinária",
      screen: "D-03",
      content: "restricted",
      restrictedFields: ["Justificativa"],
    };
  // CT-14 · HOI (C2): só no detalhe, com descrição e providências marcadas
  // como restritas à Direção. Nunca em notificações, P-13 ou indicadores.
  if (prefix === "occurrence") {
    const r = obj(institutional(state)[key]);
    const sid = str(r.situation).replace(/^support:/, "");
    return {
      title: "Ocorrência institucional (HOI)",
      subtitle: str(r.Categoria) || "Categoria não informada",
      area: "Direção · Histórico de Ocorrências Institucionais (D-02)",
      kind: "Ocorrência institucional",
      screen: "D-02",
      params: sid ? { s: sid } : undefined,
      content: "restricted",
      restrictedFields: ["Descrição objetiva", "Providências"],
    };
  }
  // CT-15 · impedimento das diretoras (situação da D-02 ou concessão da D-03).
  if (prefix === "impediment") {
    const subject = rest.join(":");
    return {
      title: "Impedimento registrado",
      subtitle: subject.startsWith("support:")
        ? "Situação " + subject.slice(8)
        : subject.startsWith("access:")
          ? "Concessão: " + subject.slice(7)
          : subject,
      area: subject.startsWith("access:")
        ? "Direção · Governança de acessos (D-03)"
        : "Direção · Situações sensíveis (D-02)",
      kind: "Impedimento",
      screen: subject.startsWith("access:") ? "D-03" : "D-02",
      params: subject.startsWith("support:")
        ? { s: subject.slice(8) }
        : undefined,
      content: "restricted",
      restrictedFields: ["Motivo"],
    };
  }
  if (prefix === "settings")
    return {
      title: "Configuração institucional",
      subtitle: "Regras e vigência",
      area: "Direção · Configurações (D-05)",
      kind: "Configuração institucional",
      screen: "D-05",
      content: "full",
      restrictedFields: [],
    };
  if (prefix === "ops") {
    const i = list(state.inconsistencies).find((x) => str(x.id) === id);
    const p = i ? personById(str(i.person)) : undefined;
    return {
      title: "Conferência administrativa",
      subtitle: [
        str(i?.issue || i?.kind) || "Inconsistência " + id,
        p && p.name,
      ]
        .filter(Boolean)
        .join(" · "),
      area: "Atendimento · Conferência administrativa (A-01)",
      kind: "Conferência administrativa",
      screen: "A-01",
      content: "full",
      restrictedFields: [],
    };
  }
  if (TECHNICAL[key])
    return {
      title: TECHNICAL[key][0],
      subtitle: "Área Técnica",
      area: "Área Técnica (" + TECHNICAL[key][1] + ")",
      kind: "Registro técnico",
      screen: TECHNICAL[key][1],
      content: "full",
      restrictedFields: [],
    };
  if (FORMATION[prefix])
    return {
      title: FORMATION[prefix],
      subtitle: "Formação MIL",
      area: "Formação MIL",
      kind: "Registro de formação",
      screen: "F-01",
      content: "metadata",
      restrictedFields: [],
    };
  if (prefix === "recovery-request")
    return {
      title: "Pedido de recuperação de acesso",
      subtitle: "Contém dado de contato; só metadados",
      area: "Acesso e estados (S-04)",
      kind: "Acesso",
      content: "metadata",
      restrictedFields: [],
    };
  if (prefix === "mural")
    return {
      title: "Publicação do mural",
      subtitle: "Mural institucional",
      area: "Coordenação · Mural",
      kind: "Publicação do mural",
      content: "full",
      restrictedFields: [],
    };
  return {
    title: "Registro institucional",
    subtitle: key,
    area: "Registro institucional",
    kind: "Registro institucional",
    content: "metadata",
    restrictedFields: [],
  };
}

const EVENT_AREA: Record<string, [string, string]> = {
  "Registro de aula salvo": ["Professor · Registro de aula (P-04)", "Aula"],
  "Momento Atual revisado": [
    "Professor · Momento Atual (P-05)",
    "Momento Atual",
  ],
  "Relatório encaminhado": [
    "Professor · Relatório semestral (P-09)",
    "Relatório",
  ],
  "Mapa por conteúdo atualizado": [
    "Professor · Mapa de nivelamento (P-08)",
    "Nivelamento",
  ],
  "Observação individual registrada": [
    "Professor · Evolução (P-16)",
    "Evolução",
  ],
  "Planejamento de aula salvo": [
    "Professor · Planejar aula (P-19)",
    "Planejamento",
  ],
  "Indicação enviada": ["Professor · Experiências (P-07)", "Experiência"],
  "Decisão da experiência": [
    "Coordenação · Experiências (C-09/C-12)",
    "Experiência",
  ],
  "Experiência realizada": ["Experiências · realização", "Experiência"],
  "Apresentação preparada": ["Professor · Recital (P-07)", "Experiência"],
  "Pedido de apoio registrado": [
    "Professor · Pedido de apoio (P-06)",
    "Pedido de apoio",
  ],
  "Retorno à Coordenação": [
    "Professor · Pedido de apoio (P-06)",
    "Pedido de apoio",
  ],
};

export function auditEntries(state: PortalState): AuditEntry[] {
  const out: AuditEntry[] = [];
  for (const [key, value] of Object.entries(institutional(state))) {
    if (key === "audit") continue;
    const chain: RecordData[] = [];
    let r = obj(value);
    const seen = new Set<unknown>();
    while (Object.keys(r).length && !seen.has(r)) {
      seen.add(r);
      chain.push(r);
      r = obj(r.previous);
    }
    if (!chain.length) continue;
    const o = auditOrigin(state, key);
    chain.forEach((v, i) =>
      out.push({
        id:
          "registro:" +
          key +
          ":" +
          (str(v.version) || String(chain.length - i)),
        source: "registro",
        key,
        title: o.title,
        subtitle: o.subtitle,
        at: str(v.at),
        author: str(v.author),
        version: Number(v.version || chain.length - i),
        versions: chain.length,
        isCurrent: i === 0,
        record: v,
        previous: chain[i + 1] || {},
        members: [],
        text: "",
        origin: o,
        act: OWN_DIRECTION[key.split(":")[0]]
          ? {
              ...institutionalDecisionAct(str(v.author)),
              act: OWN_DIRECTION[key.split(":")[0]],
            }
          : undefined,
      }),
    );
  }
  for (const e of state.events || []) {
    const [area, kind] = EVENT_AREA[str(e.title)] || [
      "Evento pedagógico",
      "Evento",
    ];
    out.push({
      id: "evento:" + str(e.id),
      source: "evento",
      key: str(e.id),
      title: str(e.title) || "Evento sem título",
      subtitle: (e.members || [])
        .map((m) => personById(m))
        .filter(Boolean)
        .map((p) => p!.name + " · " + p!.instrument)
        .join(", "),
      at: str(e.at),
      author: str(e.author),
      version: 0,
      versions: 0,
      isCurrent: true,
      record: {},
      previous: {},
      members: (e.members || []).map(str),
      text: str(e.text),
      origin: {
        area,
        kind,
        content: "full",
        restrictedFields: [],
      },
      act: TEACHER_EVENT[str(e.title)]
        ? {
            act: TEACHER_EVENT[str(e.title)],
            nature: "Acompanhamento pedagógico",
            competence:
              str(e.title) === "Pedido de apoio registrado"
                ? "Professor · registro do pedido"
                : "Professor · retorno ao pedido",
            origin: "Registro do professor",
            author: str(e.author) || NO_AUTHOR,
            restricted: false,
          }
        : undefined,
    });
  }
  // Eventos dos encaminhamentos Direção → Coordenação (B2.2). Consulta
  // demonstrativa: não é auditoria imutável (DI-10, backend futuro).
  for (const f of forwardings(state)) {
    const s = state.supports.find((x) => x.id === f.supportId);
    const p = personById(f.person);
    for (const e of f.events) {
      const ref =
        "Pedido: " +
        (s?.kind || f.supportId) +
        " · decisão institucional versão " +
        (e.decisionVersion ?? f.decisionVersion);
      out.push({
        id: "encaminhamento:" + f.id + ":" + e.id,
        source: "evento",
        key: f.id,
        title: "Encaminhamento · " + eventLabel(e),
        subtitle: p ? p.name + " · " + p.instrument : "",
        at: str(e.at),
        author: str(e.author),
        version: 0,
        versions: 0,
        isCurrent: true,
        record: {},
        previous: {},
        members: [f.person],
        text: [
          ref,
          "Origem: " + (e.origin === "direcao" ? "Direção" : "Coordenação"),
          e.request ? "Providência: " + e.request : "",
          e.text || "",
        ]
          .filter(Boolean)
          .join(" · "),
        origin: {
          area: "Direção → Coordenação · Encaminhamento (D-02/C-03)",
          kind: "Encaminhamento institucional",
          screen: "D-02",
          params: { s: f.supportId },
          content: "full",
          restrictedFields: [],
        },
        act: forwardingActOf(e),
      });
    }
  }
  return out.sort((a, b) => b.at.localeCompare(a.at));
}
