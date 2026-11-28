"use client";
/**
 * C-14 · Trocas e Substituições (composição Stitch final, desktop e mobile).
 * Organiza as mudanças de responsabilidade das Jornadas: substituição
 * temporária (não transfere a titularidade e expira no término) e troca
 * definitiva (transfere a titularidade a partir da data efetiva). O acesso
 * extraordinário é competência da Direção (D-03): a C-14 só consulta.
 *
 * Fonte e formulário: `coordination.transitions`, gravados pelo formulário
 * `transition:<jornada>` (mesma estrutura, campos aditivos `reason`, `author`
 * e `pending`). A titularidade é lida da regra única `currentTeacher`.
 */
import { useEffect, useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { people, personById, journeyLabel, occurrences } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import {
  list,
  obj,
  str,
  strings,
  stamp,
  today,
  uid,
  type RecordData,
} from "@/domain/records";
import {
  currentTeacher,
  isTestRecord,
  registeredMoment,
  teacherHistory,
} from "@/domain/people";
import {
  DEFINITIVE,
  KINDS,
  STATUSES,
  SUBSTITUTION,
  allTransitions,
  kindLabel,
  knownTeachers,
  otherJourneys,
  overlapping,
  pendingFor,
  statusOf,
  transitionsOfJourney,
  type PendingItem,
} from "@/domain/transitions";
import { data } from "@/features/institutional/shared";
import { concessionPhase } from "@/domain/institutional-overview";
import { RecordForm, type Values } from "@/components/organisms/record-form";
import type { Person, PortalState } from "@/domain/models";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { hrefFor } from "@/domain/navigation";
import { momentLabels } from "@/data/catalog";
import { Pages, Pill } from "./registry-ui";

const OTHER = "Outro professor (informar o nome)";
const initial = {
  query: "",
  kind: "Todos",
  status: "Todas",
  teacher: "Todos",
  page: 1,
};
const statusTone = (s: string) =>
  s === "Em vigor"
    ? "info"
    : s === "Efetivada"
      ? "primary"
      : s === "Programada"
        ? "secondary"
        : "neutral";
const kindTag = (k: string) =>
  k === DEFINITIVE ? "is-definitive" : "is-temporary";
const d = (x: string) => (x ? dateLabel(x) : "");
const period = (t: RecordData) =>
  str(t.type) === DEFINITIVE
    ? "A partir de " + d(str(t.start))
    : d(str(t.start)) + " a " + d(str(t.end));
const pl = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

export function TransitionsView() {
  const { state } = usePortal();
  const q = useSearchParams();
  const router = useRouter();
  const { direction } = useActingAuthor();
  const draft = useDraft("c14-transitions", initial);
  const v = { ...initial, ...draft.value };
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const tests = q.get("registros") === "teste";
  const visible = (p?: Person) => !!p && (tests || !isTestRecord(p));
  const all = allTransitions(state).filter((t) =>
    visible(personById(str(t.pid))),
  );
  const picked = all.find((t) => str(t.id) === (q.get("t") || ""));
  const journey = personById(q.get("j") || "");
  const composing = !picked && (!!journey || q.get("novo") === "1");
  const query = searchText(v.query);
  const teachers = [
    ...new Set(
      all.flatMap((t) => [str(t.teacher), str(t.previous)]).filter(Boolean),
    ),
  ].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const filtered = all.filter((t) => {
    const p = personById(str(t.pid))!;
    return (
      searchText(
        [
          p.name,
          p.instrument,
          str(t.teacher),
          str(t.previous),
          str(t.note),
        ].join(" "),
      ).includes(query) &&
      (v.teacher === "Todos" ||
        str(t.teacher) === v.teacher ||
        str(t.previous) === v.teacher) &&
      (v.status === "Todas" || statusOf(t) === v.status)
    );
  });
  const rows = filtered
    .filter((t) => v.kind === "Todos" || str(t.type) === v.kind)
    .sort(
      (a, b) =>
        ["Em vigor", "Programada", "Efetivada", "Encerrada"].indexOf(
          statusOf(a),
        ) -
          ["Em vigor", "Programada", "Efetivada", "Encerrada"].indexOf(
            statusOf(b),
          ) || str(b.start).localeCompare(str(a.start)),
    );
  const slice = pageSlice(rows, v.page, 20);
  const pickedId = str(picked?.id);
  useEffect(() => {
    const body = document.getElementById("lw-queue-body");
    const row = body?.querySelector<HTMLElement>(".lw-row.is-selected");
    if (body && row && body.scrollWidth > body.clientWidth)
      body.scrollLeft +=
        row.getBoundingClientRect().left - body.getBoundingClientRect().left;
  }, [pickedId]);
  const count = (f: (t: RecordData) => boolean) => all.filter(f).length;
  return (
    <div className="lr-page lk-page lw-page">
      <header className="lr-hero">
        <div>
          <p className="lr-eyebrow">Gestão de continuidade docente</p>
          <h1 id="page-title" tabIndex={-1}>
            Trocas e Substituições
          </h1>
          <p className="lr-lead">
            Organize transições entre professores e preserve a integridade
            pedagógica e o histórico das Jornadas Musicais.
          </p>
        </div>
        <p className="lw-hero-actions">
          <PortalLink
            screen="C-14"
            params={{ ...(journey ? { j: journey.id } : {}), novo: "1" }}
            className="lr-btn lw-new"
          >
            <Icon name="swap_horiz" size={18} />
            <span>Nova transição</span>
          </PortalLink>
        </p>
      </header>

      <section className="lw-counts" aria-label="Resumo das transições">
        {(
          [
            ["list", all.length, "registradas", "is-primary"],
            [
              "schedule",
              count((t) => statusOf(t) === "Em vigor"),
              "temporárias em vigor",
              "is-warm",
            ],
            [
              "sync_alt",
              count((t) => str(t.type) === DEFINITIVE),
              "trocas definitivas",
              "is-primary",
            ],
            [
              "event_upcoming",
              count((t) => statusOf(t) === "Programada"),
              "programadas",
              "is-yellow",
            ],
          ] as const
        ).map(([icon, n, label, tone]) => (
          <div key={label} className={`lr-card lw-count ${tone}`}>
            <span className="lw-count-icon" aria-hidden>
              <Icon name={icon} size={22} />
            </span>
            <p>
              <strong>{n}</strong>
              <span>{label}</span>
            </p>
          </div>
        ))}
      </section>

      <p className="lk-authorship lw-principle">
        <Icon name="info" size={18} />
        <span>
          <strong>Três operações diferentes:</strong> a substituição temporária
          dá acesso às aulas do período e não transfere a titularidade; a troca
          definitiva transfere a titularidade a partir da data efetiva; o acesso
          extraordinário é concedido pela Direção e não transfere nada. Nenhuma
          operação apaga registros ou altera a autoria.
        </span>
      </p>

      <section
        className="lr-filters lw-filters"
        aria-label="Filtros das transições"
      >
        <label className="lq-search lr-search">
          <Icon name="search" size={20} />
          <input
            type="search"
            aria-label="Buscar professor, aluno ou orientação"
            placeholder="Buscar professor, aluno ou orientação..."
            value={v.query}
            onChange={(e) => set({ query: e.target.value })}
          />
        </label>
        <div className="lr-pills">
          <Pill
            label="Tipo"
            value={v.kind}
            options={["Todos", ...KINDS]}
            onChange={(x) => set({ kind: x })}
          />
          <Pill
            label="Situação"
            value={v.status}
            options={["Todas", ...STATUSES]}
            onChange={(x) => set({ status: x })}
          />
          <Pill
            label="Docente"
            value={v.teacher}
            options={["Todos", ...teachers]}
            onChange={(x) => set({ teacher: x })}
          />
        </div>
      </section>

      <div className="lw-review">
        <section
          className="lr-list lk-queue lw-queue"
          aria-labelledby="lw-queue-title"
        >
          <p className="lr-list-head">
            <span id="lw-queue-title">Fila de transições</span>
            <span>
              {slice.rows.length} de {slice.total}
            </span>
          </p>
          <div className="lk-queue-body lw-queue-body" id="lw-queue-body">
            {slice.rows.map((t) => {
              const p = personById(str(t.pid))!;
              const s = statusOf(t);
              const isSel = picked?.id === t.id;
              return (
                <article
                  key={str(t.id)}
                  className={`lr-row lw-row ${isSel ? "is-selected" : ""}`}
                  data-transition={str(t.id)}
                  data-journey={p.id}
                  data-kind={str(t.type)}
                >
                  <p className="lw-row-top">
                    <span className={`lw-kind ${kindTag(str(t.type))}`}>
                      {kindLabel(str(t.type))}
                    </span>
                    <span className={`lw-state tone-${statusTone(s)}`}>
                      {s}
                    </span>
                  </p>
                  <p className="lw-who">
                    {str(t.previous) || "Titular não registrado"}{" "}
                    <Icon name="arrow_forward" size={14} /> {str(t.teacher)}
                  </p>
                  <p className="lw-line">
                    <Icon name="person" size={14} /> {journeyLabel(p)} ·{" "}
                    {p.nucleus}
                  </p>
                  <p className="lw-line">
                    <Icon name="calendar_today" size={14} /> {period(t)}
                  </p>
                  <p className="lw-row-foot">
                    <span>
                      {pl(
                        strings(t.occurrences).length,
                        "aula vinculada",
                        "aulas vinculadas",
                      )}
                    </span>
                    {!isSel && (
                      <PortalLink
                        screen="C-14"
                        params={{
                          t: str(t.id),
                          ...(tests ? { registros: "teste" } : {}),
                        }}
                        className="lr-open"
                      >
                        <span className="visually-hidden">
                          Abrir transição{" "}
                        </span>
                        <span className="lk-open-label">Abrir</span>
                      </PortalLink>
                    )}
                  </p>
                </article>
              );
            })}
            {!slice.total && (
              <p className="lr-empty">
                Nenhuma transição registrada nesta seleção.
              </p>
            )}
            <Pages
              {...slice}
              label="transições"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </div>
        </section>
        {picked ? (
          <TransitionDetail key={str(picked.id)} t={picked} />
        ) : composing ? (
          <div className="lw-main">
            <section
              className="lr-card lw-pick"
              aria-labelledby="lw-pick-title"
            >
              <div className="lw-section-head">
                <Icon name="person_search" size={20} />
                <h2 id="lw-pick-title">Jornada da nova transição</h2>
              </div>
              <label className="field">
                <span>Selecionar Jornada</span>
                <select
                  aria-label="Selecionar Jornada"
                  value={journey?.id || ""}
                  onChange={(e) =>
                    e.target.value &&
                    router.push(
                      hrefFor("C-14", {
                        j: e.target.value,
                        novo: "1",
                        acting: direction ? "direcao" : undefined,
                      }),
                    )
                  }
                >
                  <option value="">
                    Escolha a Jornada (pessoa · modalidade)
                  </option>
                  {people
                    .filter((p) => visible(p))
                    .sort(
                      (a, b) =>
                        a.name.localeCompare(b.name, "pt-BR") ||
                        a.instrument.localeCompare(b.instrument, "pt-BR"),
                    )
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {journeyLabel(p)} · {p.nucleus} · titular:{" "}
                        {currentTeacher(state, p)}
                      </option>
                    ))}
                </select>
              </label>
              <p className="lx-meta">
                A operação atinge só a Jornada escolhida. Outras modalidades da
                mesma pessoa continuam com seus próprios professores.
              </p>
            </section>
            {journey && <Composer key={journey.id} p={journey} />}
          </div>
        ) : (
          <div className="lk-placeholder lr-card">
            <Icon name="swap_horiz" size={28} />
            <p>
              Selecione uma transição para consultar professores, escopo,
              período, pendências e histórico, ou registre uma nova transição.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Section({
  id,
  n,
  title,
  icon,
  meta,
  collapsed = false,
  children,
}: {
  id: string;
  n?: number;
  title: string;
  icon: string;
  meta?: ReactNode;
  collapsed?: boolean;
  children: ReactNode;
}) {
  const [closed, setClosed] = useState(collapsed);
  return (
    <section
      className={`lr-card lw-fold ${closed ? "is-collapsed" : ""}`}
      data-section={id}
      aria-labelledby={"lw-" + id}
    >
      <div className="lw-section-head">
        <Icon name={icon} size={20} />
        <h3 id={"lw-" + id}>
          {n ? n + ". " : ""}
          {title}
        </h3>
        {meta}
        <button
          type="button"
          className="lr-fold-toggle m-only"
          aria-expanded={!closed}
          aria-controls={"lw-" + id + "-body"}
          aria-label={(closed ? "Abrir " : "Recolher ") + title}
          onClick={() => setClosed(!closed)}
        >
          <Icon name={closed ? "expand_more" : "expand_less"} size={22} />
        </button>
      </div>
      <div className="lw-fold-body" id={"lw-" + id + "-body"}>
        {children}
      </div>
    </section>
  );
}

function Pending({
  items,
  recorded,
}: {
  items: PendingItem[];
  recorded?: boolean;
}) {
  const shown = items.filter((x) => x.count);
  return (
    <>
      {shown.length ? (
        <ul className="lw-pending">
          {shown.map((x) => (
            <li key={x.kind}>
              <span className="lw-pending-n">{x.count}</span>
              <span>
                <strong>{x.kind}</strong>
                {x.detail && <span className="lx-meta"> · {x.detail}</span>}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="lr-empty-inline">
          {recorded
            ? "Nenhuma pendência registrada na operação."
            : "Nenhuma pendência em aberto nesta Jornada."}
        </p>
      )}
      <p className="lx-meta">
        As pendências continuam nos registros de origem, com o autor e a data
        originais. A operação não copia, não apaga e não cria tarefas.
      </p>
    </>
  );
}

/** Concessões da Direção (D-03) para os professores envolvidos, só consulta. */
function Concessions({ names }: { names: string[] }) {
  const { state } = usePortal();
  const rows = Object.entries(data(state)).filter(
    ([k]) => k.startsWith("access:") && names.includes(k.slice(7)),
  );
  return rows.length ? (
    <ul className="lw-concessions">
      {rows.map(([k, r]) => {
        const x = obj(r);
        return (
          <li key={k}>
            <strong>{k.slice(7)}</strong> ·{" "}
            {str(x.Papel) || "papel não informado"} ·{" "}
            {str(x.Escopo) || "escopo não informado"} · {d(str(x["Início"]))}
            {str(x["Expiração"]) ? " a " + d(str(x["Expiração"])) : ""} ·{" "}
            {/* Mesma regra temporal da D-03; a situação registrada continua visível. */}
            {concessionPhase(x)} na data de referência · Registrada:{" "}
            {str(x["Situação"]) || "situação não informada"}
          </li>
        );
      })}
    </ul>
  ) : (
    <p className="lr-empty-inline">
      Nenhuma concessão extraordinária registrada pela Direção para estes
      professores.
    </p>
  );
}

function TransitionDetail({ t }: { t: RecordData }) {
  const { state } = usePortal();
  const p = personById(str(t.pid))!;
  const isDef = str(t.type) === DEFINITIVE;
  const s = statusOf(t);
  const others = otherJourneys(p);
  const moment = registeredMoment(state, p.id);
  const linked = strings(t.occurrences)
    .map((id) => occurrences.find((o) => o.id === id))
    .filter((o): o is NonNullable<typeof o> => !!o);
  const history = transitionsOfJourney(state, p.id);
  // Pendências conferidas na operação (gravadas a partir desta etapa);
  // registros anteriores mostram a situação atual da Jornada.
  const hasRecord = Array.isArray(t.pending);
  const recorded = list(t.pending) as unknown as PendingItem[];
  return (
    <div className="lw-main">
      <section className="lr-card lw-head" aria-labelledby="lw-title">
        <p className="lw-row-top">
          <span className={`lw-kind ${kindTag(str(t.type))}`}>
            {kindLabel(str(t.type))}
          </span>
          <span className={`lw-state tone-${statusTone(s)}`}>{s}</span>
        </p>
        <h2 id="lw-title" className="lw-title">
          {isDef ? "Troca" : "Substituição"}:{" "}
          {str(t.previous) || "titular não registrado"} → {str(t.teacher)}
        </h2>
        <p className="lw-line">
          <Icon name="school" size={16} /> {journeyLabel(p)} · {p.nucleus}
        </p>
        <p className="lx-meta">
          Registrada em {d(str(t.at).slice(0, 10)) || "data não registrada"}
          {str(t.author) ? " por " + str(t.author) : ""}. Titular atual da
          Jornada: <strong>{currentTeacher(state, p)}</strong>.
        </p>
      </section>

      <Section
        id="professores"
        n={1}
        title="Professores envolvidos"
        icon="group"
      >
        <div className="lw-grid">
          <div className="lw-box">
            <p className="ln-box-label">
              {isDef ? "Titular anterior" : "Titular da Jornada"}
            </p>
            <p className="lw-big">{str(t.previous) || "Não registrado"}</p>
            <p className="lx-meta">
              {isDef
                ? "Deixa a Jornada na carteira ativa a partir da data efetiva; o vínculo anterior continua no histórico."
                : "Mantém a titularidade e a autoria de todos os seus registros."}
            </p>
          </div>
          <div className="lw-box">
            <p className="ln-box-label">
              {isDef ? "Novo titular" : "Professor substituto"}
            </p>
            <p className="lw-big">{str(t.teacher)}</p>
            <p className="lx-meta">
              {isDef
                ? "Recebe a Jornada na carteira ativa a partir da data efetiva."
                : "Acessa só as aulas vinculadas do período; assina apenas os próprios registros."}
            </p>
          </div>
        </div>
      </Section>

      <Section id="escopo" n={2} title="Escopo da transição" icon="target">
        <div className="lw-grid">
          <div className="lw-box">
            <p className="ln-box-label">Jornada</p>
            <p className="lw-big">{journeyLabel(p)}</p>
            <p className="lx-meta">{p.nucleus}</p>
          </div>
          <div className="lw-box">
            <p className="ln-box-label">Outras Jornadas da mesma pessoa</p>
            {others.length ? (
              others.map((o) => (
                <p key={o.id}>
                  {journeyLabel(o)} · titular: {currentTeacher(state, o)} · não
                  incluída
                </p>
              ))
            ) : (
              <p>Nenhuma outra Jornada vinculada a esta pessoa.</p>
            )}
          </div>
        </div>
      </Section>

      <Section
        id="periodo"
        n={3}
        title={isDef ? "Data efetiva" : "Período e expiração do acesso"}
        icon="date_range"
        meta={
          <span className="lw-chip">
            {pl(linked.length, "aula vinculada", "aulas vinculadas")}
          </span>
        }
      >
        <div className="lw-grid">
          <div className="lw-box">
            <p className="ln-box-label">{isDef ? "Data efetiva" : "Início"}</p>
            <p className="lw-big">{d(str(t.start))}</p>
          </div>
          <div className="lw-box">
            <p className="ln-box-label">
              {isDef ? "Término" : "Término do acesso"}
            </p>
            <p className="lw-big">
              {isDef ? "Sem término (titularidade)" : d(str(t.end))}
            </p>
          </div>
        </div>
        <p className="lx-meta">
          {isDef
            ? "A titularidade passa a valer na data efetiva; datas anteriores não são alteradas."
            : "O acesso termina na data de término, sem renovação automática e sem virar troca definitiva."}
        </p>
        <ul className="lw-lessons">
          {linked.map((o) => {
            const lesson = state.lessons.find((l) => l.occurrence === o.id);
            return (
              <li key={o.id}>
                {d(o.date)} · {o.time} ·{" "}
                {lesson
                  ? `Registro recebido · versão ${lesson.version}`
                  : o.date < today
                    ? "Sem registro"
                    : "Aula prevista"}
              </li>
            );
          })}
        </ul>
      </Section>

      <Section
        id="continuidade"
        n={4}
        title="Continuidade pedagógica"
        icon="psychology"
        collapsed
      >
        <div className="lw-grid">
          <div className="lw-box">
            <p className="ln-box-label">Orientação de continuidade</p>
            <p>{str(t.note) || "Não registrada."}</p>
          </div>
          <div className="lw-box">
            <p className="ln-box-label">Momento Atual da Jornada</p>
            <p>
              {moment
                ? moment.values[1] || moment.values[0]
                : "Momento Atual não registrado."}
            </p>
            {moment && (
              <p className="lx-meta">
                {momentLabels[1]} · versão {String(moment.version || 1)}
              </p>
            )}
          </div>
        </div>
        {str(t.reason) && <p className="lx-meta">Motivo: {str(t.reason)}</p>}
      </Section>

      <Section
        id="pendencias"
        n={5}
        title="Pendências da Jornada"
        icon="checklist"
      >
        {hasRecord ? (
          <>
            <p className="ln-box-label">Registradas na operação</p>
            <Pending items={recorded} recorded />
          </>
        ) : (
          <>
            <p className="ln-box-label">
              Situação atual (operação sem registro de pendências)
            </p>
            <Pending items={pendingFor(state, p)} />
          </>
        )}
      </Section>

      <Section
        id="acesso"
        n={6}
        title="Acesso e acesso extraordinário"
        icon="shield"
        collapsed
      >
        <div className="lw-grid">
          <div className="lw-box">
            <p className="ln-box-label">Permitido nesta operação</p>
            <ul>
              {isDef ? (
                <>
                  <li>Jornada na carteira ativa do novo titular (P-02)</li>
                  <li>
                    Continuidade dos relatórios e orientações pelo titular atual
                  </li>
                </>
              ) : (
                <>
                  <li>Aulas vinculadas do período (P-10, P-18)</li>
                  <li>Registro próprio de cada aula conduzida</li>
                </>
              )}
            </ul>
          </div>
          <div className="lw-box">
            <p className="ln-box-label">Não muda</p>
            <ul>
              <li>Autoria e versões dos registros anteriores</li>
              <li>Outras Jornadas da mesma pessoa</li>
              {!isDef && <li>Titularidade e carteira ativa do titular</li>}
            </ul>
          </div>
        </div>
        <p className="ln-box-label">
          Concessões extraordinárias da Direção (D-03)
        </p>
        <Concessions
          names={[str(t.teacher), str(t.previous)].filter(Boolean)}
        />
        <p className="lx-meta">
          Acesso extraordinário é concedido pela Direção e não transfere
          titularidade. A C-14 não concede acesso.
        </p>
      </Section>

      <Section
        id="historico"
        n={7}
        title="Histórico da Jornada"
        icon="history"
        collapsed
      >
        <ol className="ls-history lk-history lw-history">
          {[...history].reverse().map((h) => (
            <li
              key={str(h.id)}
              className={str(h.id) === str(t.id) ? "is-current" : ""}
              data-history={str(h.id)}
            >
              <p className="ls-history-meta">
                <time>{d(str(h.start))}</time>
                <span>
                  {kindLabel(str(h.type))} · {statusOf(h)}
                </span>
              </p>
              <p className="ls-history-author">
                {str(h.author) || "Autoria não registrada"} · registrada em{" "}
                {d(str(h.at).slice(0, 10)) || "data não registrada"}
              </p>
              <p className="lk-decision-line">
                {str(h.previous) || "Titular não registrado"} → {str(h.teacher)}{" "}
                · {period(h)}
              </p>
            </li>
          ))}
        </ol>
        <p className="lx-meta">
          Titulares:{" "}
          {[
            ...teacherHistory(state, p).map((x) => x.from),
            currentTeacher(state, p),
          ].join(" → ")}
        </p>
        <PortalLink screen="C-05" params={{ j: p.id }} className="lr-link">
          Consultar a Jornada (C-05) <Icon name="north_east" size={16} />
        </PortalLink>
      </Section>
    </div>
  );
}

/**
 * Registro de nova transição (`transition:<jornada>`). Mesmas regras de
 * antes (vigência com aulas previstas; troca definitiva grava a titularidade
 * quando em vigor), mais validações de coerência: professor diferente do
 * titular, sem sobreposição de substituições e sem reescrever a linha do
 * tempo das trocas.
 */
function Composer({ p }: { p: Person }) {
  const { state } = usePortal();
  const { author } = useActingAuthor();
  const titular = currentTeacher(state, p);
  const options = [...knownTeachers(state).filter((x) => x !== titular), OTHER];
  const nameOf = (v: Values) =>
    (v.teacher === OTHER ? str(v.other) : str(v.teacher)).trim();
  const effects = (v: Values) => {
    const def = v.type === DEFINITIVE;
    return def
      ? [
          `A titularidade passa de ${titular} para ${nameOf(v) || "o novo titular"} a partir de ${d(v.start) || "data efetiva"}.`,
          `${titular} deixa de ter a Jornada na carteira ativa; o vínculo anterior fica no histórico.`,
          "Registros, relatórios, decisões e orientações anteriores mantêm a autoria.",
        ]
      : [
          `${titular} continua titular; a carteira ativa não muda.`,
          `${nameOf(v) || "O substituto"} acessa só as aulas de ${d(v.start) || "início"} a ${d(v.end) || "término"}.`,
          "O acesso termina no término, sem renovação automática e sem troca definitiva.",
        ];
  };
  return (
    <section className="lr-card lw-composer" aria-labelledby="lw-compose-title">
      <div className="lw-section-head">
        <Icon name="edit_note" size={20} />
        <h2 id="lw-compose-title">Nova transição · {journeyLabel(p)}</h2>
      </div>
      <p className="lx-meta">
        Titular atual: <strong>{titular}</strong>. Antes de confirmar, confira o
        resumo da operação e as pendências.
      </p>
      <RecordForm
        id={"transition:" + p.id}
        initial={{ type: SUBSTITUTION, teacher: options[0] }}
        submit="Revisar e registrar"
        reviewTitle="Conferir transição"
        fields={[
          {
            name: "type",
            label: "Tipo",
            options: [SUBSTITUTION, DEFINITIVE],
          },
          {
            name: "teacher",
            label: "Professor que receberá",
            options,
            required: true,
          },
          {
            name: "other",
            label: "Nome do professor",
            type: "text",
            required: true,
            when: (v) => v.teacher === OTHER,
          },
          { name: "start", label: "Início", type: "date", required: true },
          {
            name: "end",
            label: "Fim do acesso temporário",
            type: "date",
            required: true,
            when: (v) => v.type !== DEFINITIVE,
          },
          { name: "reason", label: "Motivo", required: true },
          {
            name: "note",
            label: "Orientação de continuidade",
            required: true,
          },
        ]}
        preview={(v) => (
          <div className="lw-preview" data-preview>
            <p className="ln-box-label">Resumo da operação</p>
            <p>
              <strong>
                {v.type === DEFINITIVE
                  ? "Troca definitiva"
                  : "Substituição temporária"}
              </strong>{" "}
              · {journeyLabel(p)} · somente esta Jornada
            </p>
            <ul>
              {effects(v).map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p className="ln-box-label">Pendências conferidas</p>
            <Pending items={pendingFor(state, p)} />
            <p className="lx-meta">
              Responsável pelo registro: {author}. Operação de competência da
              Coordenação; acesso extraordinário segue a Direção.
            </p>
          </div>
        )}
        onSave={(s, raw) => saveTransition(s, p, raw, author)}
      />
    </section>
  );
}

export function saveTransition(
  s: PortalState,
  p: Person,
  raw: Values,
  author: string,
): PortalState {
  const v: Values = {
    ...raw,
    teacher: (raw.teacher === OTHER ? str(raw.other) : str(raw.teacher)).trim(),
  };
  const def = v.type === DEFINITIVE;
  const titular = currentTeacher(s, p);
  if (!v.teacher) throw Error("Informe o professor que receberá.");
  if (v.teacher === titular)
    throw Error("O professor escolhido já é o titular desta Jornada.");
  const matches = occurrences.filter(
    (o) =>
      o.members.includes(p.id) &&
      o.state !== "Cancelada" &&
      o.date >= v.start &&
      (def || o.date <= v.end),
  );
  if ((!def && (!v.end || v.end < v.start)) || !matches.length)
    throw Error("Informe vigência válida com aulas previstas.");
  if (!def && overlapping(s, p.id, v.start, v.end).length)
    throw Error("Já existe substituição desta Jornada nesse período.");
  if (
    def &&
    transitionsOfJourney(s, p.id).some(
      (t) => str(t.type) === DEFINITIVE && str(t.start) > v.start,
    )
  )
    throw Error(
      "Há troca definitiva posterior a esta data. Uma nova troca não reescreve a linha do tempo.",
    );
  return {
    ...s,
    coordination: {
      ...obj(s.coordination),
      transitions: [
        ...list(obj(s.coordination).transitions),
        {
          type: v.type,
          teacher: v.teacher,
          start: v.start,
          end: def ? "" : v.end,
          note: v.note,
          reason: v.reason || "",
          // Titular antes da transição: preserva o professor anterior.
          previous: titular,
          pid: p.id,
          id: uid(),
          at: stamp(),
          author,
          occurrences: matches.map((o) => o.id),
          pending: pendingFor(s, p),
        },
      ],
      teachers:
        def && v.start <= today
          ? {
              ...obj(obj(s.coordination).teachers),
              [p.id]: v.teacher,
            }
          : obj(obj(s.coordination).teachers),
    },
  };
}
