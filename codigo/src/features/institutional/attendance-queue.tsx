"use client";
/**
 * A-01 · Fila do Atendimento no padrão leve da Direção (09/12/2026), ligada
 * ao servidor em 11/12/2026 (ESC-44; V1.0 com a autorização da Direção).
 *
 * Mesma regra e mesma composição: o Atendimento confere a informação
 * administrativa no Emusys e registra o retorno; a Coordenação decide o
 * encerramento (C-10). A fila e o retorno vêm de `/api/atendimento/` (só as
 * inconsistências encaminhadas ao Atendimento); versão esperada, chave de
 * operação e autoria são do servidor. A seleção padrão é a primeira
 * inconsistência da fila (a atualizada mais recentemente).
 */
import { useRef, useState } from "react";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { enviarApi, novaChave, useLeitura } from "@/infrastructure/api-portal";
import {
  RecordForm,
  type FormField,
  type FormSection,
} from "@/components/organisms/record-form";
import { Dropdown } from "@/components/molecules/dropdown";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import {
  pessoaDaFila,
  type ItemFilaAtendimentoServidor,
} from "@/domain/atendimento-tecnico-servidor";
import { EsperaServidor } from "@/features/professor/servidor";
import { ScreenHero } from "./screen-hero";
import { Fact, Kpi, SectionHead, SheetTitle } from "./direction-light";

type Issue = ItemFilaAtendimentoServidor;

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
const statusOf = (i: Issue) => i.situacaoAtendimento || NO_RETURN;
/** Último retorno registrado (os retornos vêm do mais recente ao mais antigo). */
const lastReturn = (i: Issue) => i.retornos[0];
const statusTone = (s: string) =>
  s === STATUSES[2]
    ? "green"
    : s === STATUSES[1]
      ? "yellow"
      : s === STATUSES[0]
        ? "blue"
        : "coral";

export function AttendanceQueue() {
  const fila = useLeitura<ItemFilaAtendimentoServidor[]>("/api/atendimento/fila/");
  const espera = EsperaServidor({
    leituras: [fila],
    title: "Fila do Atendimento",
    label: "Carregando a fila do Atendimento",
    profile: "atendimento",
  });
  if (espera) return espera;
  return <Queue issues={fila.dados ?? []} reload={fila.recarregar} />;
}

function Queue({ issues, reload }: { issues: Issue[]; reload: () => void }) {
  const acting = useActingAuthor();
  const [selected, setSelected] = useState(issues[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const detailRef = useRef<HTMLDivElement>(null);

  const count = (s: string) => issues.filter((i) => statusOf(i) === s).length;
  const q = fold(query.trim());
  const rows = issues.filter((i) => {
    if (status && statusOf(i) !== status) return false;
    if (!q) return true;
    return fold(
      [pessoaDaFila(i), i.descricaoJornada, i.tipo, i.descricao, i.situacao].join(
        " ",
      ),
    ).includes(q);
  });
  const current = issues.find((i) => i.id === selected) || rows[0] || undefined;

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
                        const id = i.id;
                        const last = lastReturn(i);
                        return (
                          <li key={id}>
                            <button
                              type="button"
                              className="au-tl-item"
                              data-kc={statusTone(g.key)}
                              aria-pressed={id === current?.id}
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
                                    {i.tipo || "Inconsistência"}
                                  </span>
                                  {i.situacao && (
                                    <span
                                      className="au-phase"
                                      data-tone="neutral"
                                    >
                                      {i.situacao}
                                    </span>
                                  )}
                                </span>
                                <strong className="au-tl-title">
                                  {pessoaDaFila(i)}
                                </strong>
                                <span className="au-tl-scope">
                                  {i.descricao || "Sem descrição registrada"}
                                </span>
                                <span className="au-tl-meta">
                                  <Icon name="music_note" size={14} />
                                  {i.descricaoJornada || "Jornada não informada"}
                                  {last && (
                                    <>
                                      <span aria-hidden>·</span>
                                      <Icon name="schedule" size={14} />
                                      Retorno em{" "}
                                      {when(last.registradoEm).split(" · ")[0]}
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
                <p>Não há inconsistências encaminhadas ao Atendimento.</p>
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
              <Detail
                key={current.id}
                issue={current}
                author={acting.direction ? acting.author : "Atendimento"}
                reload={reload}
              />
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

function Detail({
  issue,
  author,
  reload,
}: {
  issue: Issue;
  author: string;
  reload: () => void;
}) {
  const s = statusOf(issue);
  const last = lastReturn(issue);
  const versions = issue.retornos;

  return (
    <article className="au-sheet" data-kc={statusTone(s)}>
      <header className="dg-selected au-sheet-head">
        <p className="au-eyebrow">
          <span className="au-dot" aria-hidden />
          Inconsistência administrativa
        </p>
        <h2 className="dg-selected-title">
          {pessoaDaFila(issue) + " · " + (issue.tipo || "Inconsistência")}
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
          {issue.situacao && (
            <span className="au-tl-kind">Coordenação: {issue.situacao}</span>
          )}
        </p>
      </header>

      <section className="au-block" aria-label="O que foi informado">
        <SheetTitle icon="fingerprint" tone="blue">
          O que foi informado
        </SheetTitle>
        <dl className="au-facts">
          <Fact icon="person_outline" tone="blue" label="Aluno">
            {pessoaDaFila(issue)}
          </Fact>
          <Fact icon="music_note" tone="green" label="Jornada">
            {issue.descricaoJornada || "Não informada"}
          </Fact>
          <Fact icon="category" tone="orange" label="Tipo">
            {issue.tipo || "Não informado"}
          </Fact>
          <Fact icon="flag" tone="coral" label="Situação na coordenação">
            {issue.situacao || "Não informada"}
          </Fact>
          <Fact icon="reply" tone="yellow" label="Retorno operacional">
            {s}
          </Fact>
          <Fact icon="schedule" tone="olive" label="Último retorno">
            {last ? when(last.registradoEm) : "Nenhum registrado"}
          </Fact>
        </dl>
        <div className="au-doc">
          <dl className="au-doc-long">
            <div>
              <dt>Descrição</dt>
              <dd>{issue.descricao || "Sem descrição registrada."}</dd>
            </div>
            {issue.encaminhamento && (
              <div>
                <dt>
                  Encaminhamento da coordenação ·{" "}
                  {issue.encaminhamento.autorNome} ·{" "}
                  {when(issue.encaminhamento.registradaEm)}
                </dt>
                <dd>{issue.encaminhamento.texto}</dd>
              </div>
            )}
            {last && (
              <div>
                <dt>Último retorno para a coordenação</dt>
                <dd>{last.texto}</dd>
              </div>
            )}
          </dl>
        </div>
      </section>

      {issue.situacao !== "Encerrada" && (
        <section className="au-block aq-form" aria-label="Registrar retorno">
          <RecordForm
            variant="stitch"
            sections={SECTIONS}
            key={issue.id + ":" + issue.versao}
            id={"institutional:ops:" + issue.id + ":" + issue.versao}
            fields={FIELDS}
            submit="Registrar retorno"
            submitIcon="send"
            reviewTitle={"Conferir retorno operacional · registro de " + author}
            initial={{
              Situação: last?.situacao || "Em conferência no Emusys",
            }}
            onSubmit={async (v) => {
              await enviarApi(
                `/api/atendimento/inconsistencias/${issue.id}/retorno/`,
                {
                  chaveOperacao: novaChave(),
                  versaoEsperada: issue.versao,
                  situacao: v["Situação"],
                  texto: v["Retorno para a coordenação"],
                },
              );
              reload();
            }}
          />
        </section>
      )}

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
                    {r.situacao || "Retorno"}
                    {n === 0 ? " · atual" : ""}
                  </strong>
                  <span>
                    {r.autorNome} · {when(r.registradoEm)}
                  </span>
                  {r.texto && <span className="ds-why">{r.texto}</span>}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </article>
  );
}
