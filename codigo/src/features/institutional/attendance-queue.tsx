"use client";
/**
 * A-01 · Fila do Atendimento no padrão leve da Direção (09/12/2026).
 *
 * Mesma regra de antes (operations.tsx): o Atendimento confere a informação
 * administrativa no Emusys e registra o retorno; a Coordenação decide o
 * encerramento. Mesma chave ("ops:<id>"), mesmo id de formulário, mesmo
 * saveRecord e o mesmo efeito na inconsistência (operationalStatus,
 * operationalReturn, operationalAt): só a apresentação muda. A seleção
 * padrão é a primeira inconsistência da fila (a mais recente).
 */
import { useRef, useState } from "react";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import {
  RecordForm,
  type FormField,
  type FormSection,
} from "@/components/organisms/record-form";
import { Dropdown } from "@/components/molecules/dropdown";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { personById } from "@/data/catalog";
import { list, obj, str, stamp } from "@/domain/records";
import type { PortalState } from "@/domain/models";
import { ScreenHero } from "./screen-hero";
import { data, saveRecord } from "./shared";
import { Fact, Kpi, SectionHead, SheetTitle } from "./direction-light";

type Issue = Record<string, unknown>;

const NO_RETURN = "Sem retorno";
const STATUSES = [
  "Em conferência no Emusys",
  "Aguardando informação",
  "Correção na origem concluída",
] as const;
/** Grupos da fila: cor, ícone e ordem de leitura. */
const GROUPS: { key: string; label: string; icon: string }[] = [
  { key: NO_RETURN, label: "Sem retorno", icon: "pending" },
  {
    key: STATUSES[0],
    label: "Em conferência no Emusys",
    icon: "manage_search",
  },
  { key: STATUSES[1], label: "Aguardando informação", icon: "hourglass_top" },
  { key: STATUSES[2], label: "Correção concluída", icon: "task_alt" },
];
const G_RETURN = "Registrar retorno";
const FIELDS: FormField[] = [
  {
    name: "Situação",
    label: "Situação",
    options: [...STATUSES],
    required: true,
    display: "choices",
    group: G_RETURN,
  },
  {
    name: "Retorno para a coordenação",
    label: "Retorno para a coordenação",
    type: "textarea",
    required: true,
    placeholder: "Descreva o que foi conferido no Emusys",
    group: G_RETURN,
  },
];
const SECTIONS: Record<string, FormSection> = {
  [G_RETURN]: {
    title: G_RETURN,
    icon: "reply",
    lead: "A coordenação decide o encerramento; este retorno não encerra a inconsistência.",
  },
};

const when = (at: string) => {
  if (!at) return "Data não informada";
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return at;
  return (
    d.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" }) +
    " · " +
    d.toLocaleTimeString("pt-BR", {
      timeZone: "America/Fortaleza",
      hour: "2-digit",
      minute: "2-digit",
    })
  );
};
const fold = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const statusOf = (i: Issue) => str(i.operationalStatus) || NO_RETURN;
const statusTone = (s: string) =>
  s === STATUSES[2]
    ? "green"
    : s === STATUSES[1]
      ? "yellow"
      : s === STATUSES[0]
        ? "blue"
        : "coral";

export function AttendanceQueue() {
  const { state } = usePortal();
  const acting = useActingAuthor();
  const author = acting.direction ? acting.author : "Atendimento";
  const issues = list(state.inconsistencies) as Issue[];
  const [selected, setSelected] = useState(str(issues[0]?.id));
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const detailRef = useRef<HTMLDivElement>(null);

  const count = (s: string) => issues.filter((i) => statusOf(i) === s).length;
  const q = fold(query.trim());
  const rows = issues.filter((i) => {
    if (status && statusOf(i) !== status) return false;
    if (!q) return true;
    const p = personById(str(i.person));
    return fold(
      [p?.name, p?.instrument, i.kind, i.text, i.description, i.state].join(
        " ",
      ),
    ).includes(q);
  });
  const current =
    issues.find((i) => str(i.id) === selected) || rows[0] || undefined;

  return (
    <div className="dg-page aq-page dv">
      <ScreenHero
        className="di-screen-hero dv-hero"
        title="Fila do Atendimento"
        lead="Confira a informação administrativa no Emusys e registre o retorno. A coordenação decide o encerramento."
      >
        <p className="dv-hero-period">
          <Icon name="support_agent" size={16} />
          <span>Conferência administrativa · Emusys somente leitura</span>
        </p>
        {acting.direction && (
          <div className="tv-welcome-actions dv-hero-actions">
            <PortalLink screen="D-01" className="tv-btn tv-btn-ghost">
              <Icon name="arrow_back" size={18} />
              Voltar à Direção
            </PortalLink>
          </div>
        )}
      </ScreenHero>

      <section className="dv-kpis" aria-label="Panorama da fila">
        <h2 className="visually-hidden">Panorama da fila</h2>
        <Kpi
          icon="pending"
          tone="coral"
          value={count(NO_RETURN)}
          label="Sem retorno"
          note={`${issues.length} na fila`}
        />
        <Kpi
          icon="manage_search"
          tone="blue"
          value={count(STATUSES[0])}
          label="Em conferência"
          note="No Emusys"
        />
        <Kpi
          icon="hourglass_top"
          tone="yellow"
          value={count(STATUSES[1])}
          label="Aguardando informação"
          note="Retorno parcial registrado"
        />
        <Kpi
          icon="task_alt"
          tone="green"
          value={count(STATUSES[2])}
          label="Correção concluída"
          note="A coordenação confere e encerra"
        />
      </section>

      <section
        className="dv-board au-board tone-blue"
        aria-labelledby="aq-list-title"
      >
        <div className="dv-board-head au-head">
          <div className="au-head-row">
            <SectionHead
              id="aq-list-title"
              icon="inbox"
              tone="blue"
              title="Inconsistências para conferir"
              count={rows.length}
              countLabel={
                rows.length === 1 ? "inconsistência" : "inconsistências"
              }
            />
          </div>
          <div className="au-tools">
            <label className="dg-search au-search">
              <Icon name="search" size={20} />
              <span className="visually-hidden">
                Buscar por aluno, instrumento ou tipo
              </span>
              <input
                type="search"
                value={query}
                placeholder="Buscar por aluno, instrumento ou tipo"
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <Dropdown
              label="Retorno"
              icon="filter_list"
              value={status}
              allValue=""
              onChange={setStatus}
              options={[
                { value: "", label: `Todos (${issues.length})` },
                ...GROUPS.map((g) => ({
                  value: g.key,
                  label: `${g.label} (${count(g.key)})`,
                })),
              ]}
            />
          </div>
        </div>
        <div className="dg-layout dv-board-body au-body">
          <section
            className="dg-list au-list au-timeline"
            aria-label="Inconsistências"
          >
            {rows.length ? (
              GROUPS.map((g) => ({
                ...g,
                items: rows.filter((i) => statusOf(i) === g.key),
              }))
                .filter((g) => g.items.length)
                .map((g) => (
                  <div className="au-tl-day" key={g.key}>
                    <h3 className="au-tl-date" data-group={statusTone(g.key)}>
                      <Icon name={g.icon} size={14} />
                      {g.label} · {g.items.length}
                    </h3>
                    <ol className="au-tl">
                      {g.items.map((i) => {
                        const p = personById(str(i.person));
                        const id = str(i.id);
                        return (
                          <li key={id}>
                            <button
                              type="button"
                              className="au-tl-item"
                              data-kc={statusTone(g.key)}
                              aria-pressed={id === str(current?.id)}
                              data-issue={id}
                              onClick={() => {
                                setSelected(id);
                                detailRef.current?.focus({
                                  preventScroll: true,
                                });
                              }}
                            >
                              <span className="au-tl-icon" aria-hidden>
                                <Icon name={g.icon} size={20} />
                              </span>
                              <span className="au-tl-card">
                                <span className="au-tl-top">
                                  <span className="au-tl-kind">
                                    {str(i.kind) || "Inconsistência"}
                                  </span>
                                  {str(i.state) && (
                                    <span
                                      className="au-phase"
                                      data-tone="neutral"
                                    >
                                      {str(i.state)}
                                    </span>
                                  )}
                                </span>
                                <strong className="au-tl-title">
                                  {p?.name || "Aluno não encontrado"}
                                </strong>
                                <span className="au-tl-scope">
                                  {str(i.text) ||
                                    str(i.description) ||
                                    "Sem descrição registrada"}
                                </span>
                                <span className="au-tl-meta">
                                  <Icon name="music_note" size={14} />
                                  {p?.instrument || "Instrumento não informado"}
                                  {str(i.operationalAt) && (
                                    <>
                                      <span aria-hidden>·</span>
                                      <Icon name="schedule" size={14} />
                                      Retorno em{" "}
                                      {
                                        when(str(i.operationalAt)).split(
                                          " · ",
                                        )[0]
                                      }
                                    </>
                                  )}
                                </span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ))
            ) : (
              <div className="dg-empty" role="status">
                <strong>Nada para conferir</strong>
                <p>Não há inconsistências administrativas para conferir.</p>
              </div>
            )}
          </section>

          <div
            className="dg-detail"
            ref={detailRef}
            tabIndex={-1}
            aria-label="Inconsistência selecionada"
          >
            {current ? (
              <Detail issue={current} author={author} />
            ) : (
              <div className="dg-empty dg-empty--detail">
                <Icon name="touch_app" size={28} />
                <strong>Selecione uma inconsistência</strong>
                <p>Consulte o que foi informado e registre o retorno.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function Detail({ issue, author }: { issue: Issue; author: string }) {
  const { state } = usePortal();
  const id = str(issue.id);
  const key = "ops:" + id;
  const record = obj(data(state)[key]);
  const saved = data(state)[key];
  const p = personById(str(issue.person));
  const s = statusOf(issue);
  const versions: Record<string, unknown>[] = [];
  for (let r = record; Object.keys(r).length; r = obj(r.previous))
    versions.push(r);

  return (
    <article className="au-sheet" data-kc={statusTone(s)}>
      <header className="dg-selected au-sheet-head">
        <p className="au-eyebrow">
          <span className="au-dot" aria-hidden />
          Inconsistência administrativa
        </p>
        <h2 className="dg-selected-title">
          {(p?.name || "Aluno") + " · " + (str(issue.kind) || "Inconsistência")}
        </h2>
        <p className="au-chips">
          <span
            className="au-phase"
            data-tone={
              statusTone(s) === "green"
                ? "green"
                : statusTone(s) === "coral"
                  ? "coral"
                  : "neutral"
            }
          >
            {s}
          </span>
          {str(issue.state) && (
            <span className="au-tl-kind">Coordenação: {str(issue.state)}</span>
          )}
        </p>
      </header>

      <section className="au-block" aria-label="O que foi informado">
        <SheetTitle icon="fingerprint" tone="blue">
          O que foi informado
        </SheetTitle>
        <dl className="au-facts">
          <Fact icon="person_outline" tone="blue" label="Aluno">
            {p?.name || "Não encontrado"}
          </Fact>
          <Fact icon="music_note" tone="green" label="Instrumento">
            {p?.instrument || "Não informado"}
          </Fact>
          <Fact icon="category" tone="orange" label="Tipo">
            {str(issue.kind) || "Não informado"}
          </Fact>
          <Fact icon="flag" tone="coral" label="Situação na coordenação">
            {str(issue.state) || "Não informada"}
          </Fact>
          <Fact icon="reply" tone="yellow" label="Retorno operacional">
            {s}
          </Fact>
          <Fact icon="schedule" tone="olive" label="Último retorno">
            {str(issue.operationalAt)
              ? when(str(issue.operationalAt))
              : "Nenhum registrado"}
          </Fact>
        </dl>
        <div className="au-doc">
          <dl className="au-doc-long">
            <div>
              <dt>Descrição</dt>
              <dd>
                {str(issue.text) ||
                  str(issue.description) ||
                  "Sem descrição registrada."}
              </dd>
            </div>
            {str(issue.operationalReturn) && (
              <div>
                <dt>Último retorno para a coordenação</dt>
                <dd>{str(issue.operationalReturn)}</dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      <section className="au-block aq-form" aria-label="Registrar retorno">
        <RecordForm
          variant="stitch"
          sections={SECTIONS}
          key={key + str(record.version)}
          id={"institutional:" + key + ":" + str(record.version)}
          fields={FIELDS}
          submit="Registrar retorno"
          submitIcon="send"
          reviewTitle={"Conferir retorno operacional · registro de " + author}
          initial={{
            Situação: "Em conferência no Emusys",
            ...Object.fromEntries(
              Object.entries(record).filter(
                ([k, v]) =>
                  typeof v === "string" &&
                  !["at", "author", "version"].includes(k),
              ),
            ),
          }}
          onSave={(st: PortalState, v) => {
            const next = saveRecord(st, key, v, author, saved);
            return {
              ...next,
              inconsistencies: list(next.inconsistencies).map((x) =>
                x.id === issue.id
                  ? {
                      ...x,
                      operationalStatus: v.Situação,
                      operationalReturn: v["Retorno para a coordenação"],
                      operationalAt: stamp(),
                    }
                  : x,
              ),
            };
          }}
        />
      </section>

      {versions.length > 0 && (
        <section className="au-block" aria-label="Histórico de retornos">
          <SheetTitle icon="history" tone="orange">
            Histórico de retornos
            <span className="au-badge">{versions.length}</span>
          </SheetTitle>
          <ol className="au-versions">
            {versions.map((r, n) => (
              <li key={n} aria-current={n === 0 || undefined}>
                <span className="au-v-dot" aria-hidden />
                <span className="au-v-main">
                  <strong>
                    {str(r["Situação"]) || "Retorno"}
                    {n === 0 ? " · atual" : ""}
                  </strong>
                  <span>
                    {str(r.author)} · {when(str(r.at))}
                  </span>
                  {str(r["Retorno para a coordenação"]) && (
                    <span className="ds-why">
                      {str(r["Retorno para a coordenação"])}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
