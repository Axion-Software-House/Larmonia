"use client";
/**
 * Área Técnica (T-01 a T-04) no padrão leve da Direção (09/12/2026).
 *
 * Mesmas regras e registros de antes (operations.tsx): chaves "sync-plan",
 * "matrix-review" e "recovery-plan" com o mesmo saveRecord, autoria e id de
 * formulário; a fila de ocorrências continua sendo a TechnicalSupport.
 * Nada aqui conecta, sincroniza, publica ou restaura: os estados do Emusys
 * aparecem como "ainda não disponível" (informação ausente não significa
 * integração saudável) e os números vêm só dos dados de demonstração.
 */
import { useRef, useState, type ReactNode } from "react";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import {
  RecordForm,
  type FormField,
  type FormSection,
  type Values,
} from "@/components/organisms/record-form";
import { RankedBars } from "@/components/organisms/charts";
import { Dropdown } from "@/components/molecules/dropdown";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { people } from "@/data/catalog";
import pedagogy from "@/data/pedagogy.json";
import { list, obj, str } from "@/domain/records";
import type { Person } from "@/domain/models";
import { ScreenHero } from "./screen-hero";
import { TechnicalSupport } from "./technical-support";
import { data, saveRecord, field, choice } from "./shared";
import {
  ChartCard,
  Fact,
  kindColor,
  Kpi,
  SectionHead,
  SheetTitle,
  type Tone,
} from "./direction-light";

/* ---------------------------------------------------------------- comuns */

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
const inGroup = (f: FormField, group: string, extra: Partial<FormField> = {}) =>
  ({ ...f, group, ...extra }) as FormField;
const PENDING = "Ainda não disponível";

function Page({
  title,
  lead,
  tag,
  tagIcon,
  note,
  children,
}: {
  title: string;
  lead: string;
  tag: string;
  tagIcon: string;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="dg-page tl-page dv">
      <ScreenHero className="di-screen-hero dv-hero" title={title} lead={lead}>
        <p className="dv-hero-period">
          <Icon name={tagIcon} size={16} />
          <span>{tag}</span>
        </p>
        {note && (
          <p className="dv-hero-note">
            <Icon name="info" size={16} />
            <span>{note}</span>
          </p>
        )}
      </ScreenHero>
      {children}
    </div>
  );
}

/** Painel com cabeçalho colorido (mesma linguagem da Direção). */
function Board({
  id,
  icon,
  tone,
  title,
  count,
  countLabel,
  tools,
  className = "",
  children,
}: {
  id: string;
  icon: string;
  tone: Tone;
  title: string;
  count?: number;
  countLabel?: string;
  tools?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`dv-board au-board tone-${tone} ${className}`}
      aria-labelledby={id}
    >
      <div className="dv-board-head au-head">
        <div className="au-head-row">
          <SectionHead
            id={id}
            icon={icon}
            tone={tone}
            title={title}
            count={count ?? 0}
            countLabel={countLabel}
          />
        </div>
        {tools && <div className="au-tools">{tools}</div>}
      </div>
      {children}
    </section>
  );
}

/**
 * Formulário versionado em cartões coloridos (mesma regra do SavedForm:
 * chave, id, saveRecord e autoria) com o histórico do que mudou.
 */
function LightForm({
  recordKey,
  title,
  lead,
  icon,
  author,
  fields,
  sections,
  submit,
  initial = {},
  foot,
}: {
  recordKey: string;
  title: string;
  lead: string;
  icon: string;
  author: string;
  fields: FormField[];
  sections: Record<string, FormSection>;
  submit: string;
  initial?: Values;
  foot: string;
}) {
  const { state } = usePortal();
  const acting = useActingAuthor();
  const current = data(state)[recordKey];
  const record = obj(current);
  const versions: Record<string, unknown>[] = [];
  for (let r = record; Object.keys(r).length; r = obj(r.previous))
    versions.push(r);
  const names = fields.map((f) => f.name);
  const who = acting.direction ? acting.author : author;
  return (
    <section
      className="dv-form tl-form pz-form"
      aria-label={title}
      tabIndex={-1}
    >
      <div className="dv-form-head">
        <span className="dv-form-icon" aria-hidden>
          <Icon name={icon} size={24} />
        </span>
        <div className="dv-form-title">
          <h2>{title}</h2>
          <p>{lead}</p>
        </div>
        <span className="dv-chip" data-tone="yellow">
          {versions.length
            ? `Nova versão ${versions.length + 1}`
            : "Primeiro registro"}
        </span>
      </div>
      <RecordForm
        variant="stitch"
        sections={sections}
        key={recordKey + str(record.version)}
        id={"institutional:" + recordKey + ":" + str(record.version)}
        fields={fields}
        submit={submit}
        reviewTitle={title + " · registro de " + who}
        initial={
          {
            ...initial,
            ...Object.fromEntries(
              Object.entries(record).filter(([, v]) => typeof v === "string"),
            ),
          } as Values
        }
        onSave={(s, v) => saveRecord(s, recordKey, v, who, current)}
      />
      {versions.length > 0 && (
        <div className="tl-history">
          <SheetTitle icon="history" tone="orange">
            Histórico de versões
            <span className="au-badge">{versions.length}</span>
          </SheetTitle>
          <ol className="au-versions">
            {versions.map((r, i) => {
              const prev = obj(r.previous);
              const diff = r.previous
                ? names.filter((n) => str(prev[n]) !== str(r[n]))
                : [];
              return (
                <li key={i} aria-current={i === 0 || undefined}>
                  <span className="au-v-dot" aria-hidden />
                  <span className="au-v-main">
                    <strong>
                      Versão {str(r.version)}
                      {i === 0 ? " · atual" : ""}
                    </strong>
                    <span>
                      {str(r.author)} · {when(str(r.at))}
                    </span>
                    {diff.length > 0 && (
                      <span className="ds-diff">
                        Mudou:{" "}
                        {diff.map((n) => (
                          <span className="au-tl-kind" key={n}>
                            {n}
                          </span>
                        ))}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
      <p className="dv-form-foot">
        <Icon name="info" size={16} />
        <span>{foot}</span>
      </p>
    </section>
  );
}

/* ------------------------------------------------- T-01 Integração Emusys */

const G_WHAT = "O que reprocessar";
const G_PLAN = "Ocorrência e plano";
const SYNC_FIELDS: FormField[] = [
  inGroup(choice("Origem", ["Professores", "Matrículas", "Agenda"]), G_WHAT, {
    display: "choices",
  }),
  inGroup(field("Lote ou referência", "text"), G_WHAT),
  inGroup(field("Ocorrência observada"), G_PLAN),
  inGroup(field("Plano de conferência"), G_PLAN),
];
const SYNC_SECTIONS: Record<string, FormSection> = {
  [G_WHAT]: { title: G_WHAT, number: 1 },
  [G_PLAN]: { title: G_PLAN, number: 2 },
};

function Integration() {
  return (
    <Page
      title="Integração Emusys"
      lead="Acompanhar a entrada administrativa de dados."
      tag="Emusys → Portal · somente leitura"
      tagIcon="sync_alt"
      note="Nenhuma conexão real está ativa nesta demonstração."
    >
      <div className="ds-grid">
        <Board
          id="tl-state"
          icon="monitor_heart"
          tone="blue"
          title="Estado da integração"
          count={6}
          countLabel="indicadores"
        >
          <div className="tl-body">
            <dl className="au-facts">
              <Fact icon="link_off" tone="coral" label="Conexão">
                Não conectada
              </Fact>
              <Fact icon="sync_alt" tone="blue" label="Sentido">
                Emusys → Portal, só leitura
              </Fact>
              <Fact icon="schedule" tone="yellow" label="Última execução">
                {PENDING}
              </Fact>
              <Fact
                icon="inventory_2"
                tone="green"
                label="Registros processados"
              >
                {PENDING}
              </Fact>
              <Fact icon="error" tone="orange" label="Falhas">
                {PENDING}
              </Fact>
              <Fact icon="replay" tone="olive" label="Reprocessamentos">
                {PENDING}
              </Fact>
            </dl>
            <p className="au-note tl-warn" role="note">
              <Icon name="warning" size={14} />
              <span>
                Uma informação ausente não significa integração saudável. O
                programador deverá ligar estes indicadores ao serviço real.
              </span>
            </p>
          </div>
        </Board>
        <Board
          id="tl-links"
          icon="fact_check"
          tone="green"
          title="Conferência da integração"
          count={3}
          countLabel="atalhos"
        >
          <div className="tl-body au-links tl-links">
            <PortalLink screen="T-02" className="au-link">
              <Icon name="badge" size={18} />
              <span>Matrículas e vínculos</span>
              <small>Identificadores e vigências</small>
            </PortalLink>
            <PortalLink screen="T-04" className="au-link">
              <Icon name="support" size={18} />
              <span>Ocorrências técnicas e retornos</span>
              <small>Fila do suporte de funcionamento</small>
            </PortalLink>
            <PortalLink screen="T-04" className="au-link">
              <Icon name="settings_backup_restore" size={18} />
              <span>Recuperação e funcionamento</span>
              <small>Cópias e verificação em ambiente isolado</small>
            </PortalLink>
          </div>
        </Board>
      </div>
      <LightForm
        recordKey="sync-plan"
        title="Preparar reprocessamento"
        lead="Registra o plano; não executa sincronização. Reprocessar não duplica matrículas."
        icon="replay"
        author="Técnico"
        fields={SYNC_FIELDS}
        sections={SYNC_SECTIONS}
        submit="Registrar plano"
        initial={{ Origem: "Matrículas" }}
        foot="O plano não executa sincronização. Ausências em lotes parciais não encerram matrículas nem alteram o histórico pedagógico."
      />
    </Page>
  );
}

/* ---------------------------------------------- T-02 Matrículas e vínculos */

function Enrollments() {
  const [query, setQuery] = useState("");
  const [instrument, setInstrument] = useState("");
  const [selected, setSelected] = useState(people[0]?.id || "");
  const detailRef = useRef<HTMLDivElement>(null);
  const instruments = [...new Set(people.map((p) => p.instrument))].sort();
  const q = fold(query.trim());
  const rows = people.filter(
    (p) =>
      (!instrument || p.instrument === instrument) &&
      (!q || fold(`${p.name} ${p.id} ${p.instrument}`).includes(q)),
  );
  const current = people.find((p) => p.id === selected);
  const byInstrument = instruments.map((i) => ({
    label: i,
    value: people.filter((p) => p.instrument === i).length,
  }));
  return (
    <Page
      title="Matrículas e vínculos"
      lead="Inspecionar a relação pessoa, matrícula e jornada."
      tag="Identificadores locais da demonstração"
      tagIcon="badge"
      note="A origem Emusys e a vigência ainda não estão conectadas."
    >
      <section className="dv-kpis" aria-label="Panorama dos vínculos">
        <h2 className="visually-hidden">Panorama dos vínculos</h2>
        <Kpi
          icon="group"
          tone="blue"
          value={people.length}
          label="Vínculos locais"
          note="Pessoa e Jornada da demonstração"
        />
        <Kpi
          icon="music_note"
          tone="yellow"
          value={instruments.length}
          label="Instrumentos"
          note="Modalidades distintas"
        />
        <Kpi
          icon="fingerprint"
          tone="coral"
          value="—"
          label="Identificador Emusys"
          note="Aguardando integração"
        />
        <Kpi
          icon="event_available"
          tone="green"
          value="—"
          label="Vigências"
          note="Aguardando integração"
        />
      </section>

      <div className="ds-grid">
        <ChartCard
          id="tl-by-instrument"
          tone="blue"
          title="Vínculos por instrumento"
          sub={`${people.length} vínculos em ${instruments.length} instrumentos`}
        >
          <RankedBars
            caption="Vínculos por instrumento"
            data={byInstrument}
            tone="blue"
          />
        </ChartCard>
        <Board
          id="tl-rules"
          icon="rule"
          tone="yellow"
          title="Como conferir"
          count={3}
          countLabel="regras"
        >
          <ul className="tl-rules">
            <li>
              <Icon name="person_off" size={18} />
              <span>Não criar aluno manualmente nem conciliar pelo nome.</span>
            </li>
            <li>
              <Icon name="call_split" size={18} />
              <span>Modalidades e jornadas permanecem distintas.</span>
            </li>
            <li>
              <Icon name="forward_to_inbox" size={18} />
              <span>Ambiguidades são encaminhadas para tratamento.</span>
            </li>
          </ul>
        </Board>
      </div>

      <Board
        id="tl-people"
        icon="badge"
        tone="coral"
        title="Vínculos"
        count={rows.length}
        countLabel={rows.length === 1 ? "vínculo" : "vínculos"}
        tools={
          <>
            <label className="dg-search au-search">
              <Icon name="search" size={20} />
              <span className="visually-hidden">
                Buscar pessoa ou referência
              </span>
              <input
                type="search"
                value={query}
                placeholder="Buscar pessoa ou referência"
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <Dropdown
              label="Instrumento"
              icon="music_note"
              value={instrument}
              allValue=""
              onChange={setInstrument}
              options={[
                { value: "", label: "Todos os instrumentos" },
                ...instruments.map((i) => ({ value: i, label: i })),
              ]}
            />
          </>
        }
      >
        <div className="dg-layout dv-board-body au-body">
          <section
            className="dg-list au-list au-timeline"
            aria-label="Vínculos"
          >
            {rows.length ? (
              instruments
                .map((i) => ({
                  i,
                  items: rows.filter((p) => p.instrument === i),
                }))
                .filter((g) => g.items.length)
                .map((g) => (
                  <div className="au-tl-day" key={g.i}>
                    <h3 className="au-tl-date" data-kc={kindColor(g.i)}>
                      <Icon name="music_note" size={14} />
                      {g.i} · {g.items.length}
                    </h3>
                    <ol className="au-tl">
                      {g.items.map((p) => (
                        <li key={p.id}>
                          <button
                            type="button"
                            className="au-tl-item"
                            data-kc={kindColor(p.instrument)}
                            aria-pressed={p.id === selected}
                            onClick={() => {
                              setSelected(p.id);
                              detailRef.current?.focus({ preventScroll: true });
                            }}
                          >
                            <span
                              className="au-tl-icon tl-initials"
                              aria-hidden
                            >
                              {initialsOf(p.name)}
                            </span>
                            <span className="au-tl-card">
                              <span className="au-tl-top">
                                <span className="au-tl-kind">{p.nucleus}</span>
                                <span className="au-phase" data-tone="neutral">
                                  Sem identificador Emusys
                                </span>
                              </span>
                              <strong className="au-tl-title">{p.name}</strong>
                              <span className="au-tl-meta">
                                <Icon name="tag" size={14} />
                                Referência local: {p.id}
                              </span>
                            </span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))
            ) : (
              <div className="dg-empty" role="status">
                <strong>Nenhum vínculo nesta seleção</strong>
                <p>Revise a busca ou o instrumento.</p>
              </div>
            )}
          </section>
          <div
            className="dg-detail"
            ref={detailRef}
            tabIndex={-1}
            aria-label="Vínculo selecionado"
          >
            {current ? (
              <PersonSheet p={current} />
            ) : (
              <div className="dg-empty dg-empty--detail">
                <Icon name="touch_app" size={28} />
                <strong>Selecione um vínculo</strong>
                <p>
                  Consulte identificadores, vigência e jornadas relacionadas.
                </p>
              </div>
            )}
          </div>
        </div>
      </Board>
    </Page>
  );
}
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

function PersonSheet({ p }: { p: Person }) {
  // Jornadas da mesma pessoa só quando o identificador foi declarado
  // (nunca pelo nome). Sem link para a Jornada: consulta técnica.
  const related = p.personRef
    ? people.filter((x) => x.personRef === p.personRef && x.id !== p.id)
    : [];
  return (
    <article className="au-sheet" data-kc={kindColor(p.instrument)}>
      <header className="dg-selected au-sheet-head">
        <p className="au-eyebrow">
          <span className="au-dot" aria-hidden />
          Vínculo local · {p.id}
        </p>
        <h2 className="dg-selected-title">{p.name}</h2>
        <p className="au-chips">
          <span className="au-tl-kind">{p.instrument}</span>
          <span className="au-phase" data-tone="neutral">
            Aguardando integração
          </span>
        </p>
      </header>
      <section className="au-block" aria-label="Identificação">
        <SheetTitle icon="fingerprint" tone="blue">
          Identificação
        </SheetTitle>
        <dl className="au-facts">
          <Fact icon="person_outline" tone="blue" label="Pessoa">
            {p.name}
          </Fact>
          <Fact icon="tag" tone="olive" label="Referência local">
            {p.id}
          </Fact>
          <Fact icon="music_note" tone="green" label="Instrumento">
            {p.instrument}
          </Fact>
          <Fact icon="hub" tone="orange" label="Núcleo">
            {p.nucleus}
          </Fact>
          <Fact icon="fingerprint" tone="coral" label="Identificador Emusys">
            Aguardando integração
          </Fact>
          <Fact icon="event_available" tone="yellow" label="Vigência">
            Aguardando integração
          </Fact>
        </dl>
      </section>
      <section className="au-block" aria-label="Jornadas relacionadas">
        <SheetTitle icon="call_split" tone="green">
          Jornadas relacionadas
          <span className="au-badge">{related.length}</span>
        </SheetTitle>
        {related.length ? (
          <ul className="tl-related">
            {related.map((x) => (
              <li key={x.id}>
                <Icon name="music_note" size={16} />
                <strong>{x.instrument}</strong>
                <span>Referência local: {x.id}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="au-note">
            <Icon name="info" size={14} />
            <span>
              Nenhuma outra Jornada ligada por identificador declarado. O Portal
              não concilia pessoas pelo nome.
            </span>
          </p>
        )}
      </section>
    </article>
  );
}

/* ----------------------------------------------- T-03 Matrizes e versões */

type Level = { title: string; columns: string[][] };
const MATRICES = Object.entries(pedagogy.matrices) as [string, Level[]][];
const G_MATRIX = "Matriz conferida";
const G_RESULT = "Resultado";
const MATRIX_FIELDS: FormField[] = [
  inGroup(field("Matriz e versão", "text"), G_MATRIX),
  inGroup(field("Referência homologada", "text"), G_MATRIX),
  inGroup(field("Responsável pedagógico", "text"), G_MATRIX),
  inGroup(field("Resultado da conferência"), G_RESULT),
  inGroup(
    choice("Situação", [
      "Em conferência",
      "Aguardando homologação",
      "Pronta para publicação autorizada",
    ]),
    G_RESULT,
    { display: "choices" },
  ),
];
const MATRIX_SECTIONS: Record<string, FormSection> = {
  [G_MATRIX]: { title: G_MATRIX, number: 1 },
  [G_RESULT]: { title: G_RESULT, number: 2 },
};

function Matrices() {
  const { state } = usePortal();
  const [selected, setSelected] = useState(MATRICES[0]?.[0] || "");
  const review = obj(data(state)["matrix-review"]);
  const levels = MATRICES.reduce((n, [, l]) => n + l.length, 0);
  const current = MATRICES.find(([k]) => k === selected);
  return (
    <Page
      title="Matrizes e versões"
      lead="Operar a publicação de matrizes já conferidas pedagogicamente."
      tag="Conteúdo institucional de referência"
      tagIcon="layers"
      note="A aprovação pedagógica cabe à Coordenação ou Direção."
    >
      <section className="dv-kpis" aria-label="Panorama das matrizes">
        <h2 className="visually-hidden">Panorama das matrizes</h2>
        <Kpi
          icon="layers"
          tone="blue"
          value={MATRICES.length}
          label="Matrizes"
          note="Uma por instrumento"
        />
        <Kpi
          icon="stairs"
          tone="yellow"
          value={levels}
          label="Níveis"
          note="Em todas as matrizes"
        />
        <Kpi
          icon="splitscreen"
          tone="green"
          value={2}
          label="Dimensões"
          note="Conteúdo Musical e Conteúdo Técnico"
        />
        <Kpi
          icon="fact_check"
          tone="coral"
          value={str(review.version) || "—"}
          label="Conferência registrada"
          note={str(review["Situação"]) || "Nenhuma conferência nesta sessão"}
        />
      </section>

      <Board
        id="tl-matrices"
        icon="layers"
        tone="blue"
        title="Matrizes"
        count={MATRICES.length}
        countLabel="matrizes"
      >
        <div className="dg-layout dv-board-body au-body">
          <section
            className="dg-list au-list tl-matrix-list"
            aria-label="Matrizes"
          >
            <ol className="au-tl">
              {MATRICES.map(([name, l]) => (
                <li key={name}>
                  <button
                    type="button"
                    className="au-tl-item"
                    data-kc={kindColor(name)}
                    aria-pressed={name === selected}
                    onClick={() => setSelected(name)}
                  >
                    <span className="au-tl-icon" aria-hidden>
                      <Icon name="music_note" size={20} />
                    </span>
                    <span className="au-tl-card">
                      <strong className="au-tl-title">{name}</strong>
                      <span className="au-tl-meta">
                        <Icon name="stairs" size={14} />
                        {l.length} níveis · Conteúdos Musicais e Técnicos
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
          <div className="dg-detail" aria-label="Matriz selecionada">
            {current && <MatrixSheet name={current[0]} levels={current[1]} />}
          </div>
        </div>
      </Board>

      <LightForm
        recordKey="matrix-review"
        title="Conferência para publicação autorizada"
        lead="Acompanha a homologação; não substitui nem publica conteúdos curriculares."
        icon="verified"
        author="Técnico"
        fields={MATRIX_FIELDS}
        sections={MATRIX_SECTIONS}
        submit="Registrar conferência"
        initial={{ Situação: "Em conferência" }}
        foot="Este registro não substitui nem publica conteúdos curriculares. Foco pedagógico e indicadores orientam a leitura; não são dimensões adicionais."
      />
    </Page>
  );
}

function MatrixSheet({ name, levels }: { name: string; levels: Level[] }) {
  return (
    <article className="au-sheet" data-kc={kindColor(name)}>
      <header className="dg-selected au-sheet-head">
        <p className="au-eyebrow">
          <span className="au-dot" aria-hidden />
          Matriz do instrumento
        </p>
        <h2 className="dg-selected-title">{name}</h2>
        <p className="au-chips">
          <span className="au-tl-kind">{levels.length} níveis</span>
          <span className="au-phase" data-tone="neutral">
            Referência institucional
          </span>
        </p>
      </header>
      <section className="au-block" aria-label="Níveis">
        <SheetTitle icon="stairs" tone="blue">
          Níveis
        </SheetTitle>
        <ol className="tl-levels">
          {levels.map((l, i) => (
            <li key={i}>
              <details>
                <summary>
                  <span className="tl-level-n">{i + 1}</span>
                  <span className="tl-level-title">{l.title}</span>
                  <span className="tl-level-count">
                    {(l.columns[1]?.length || 0) + (l.columns[2]?.length || 0)}{" "}
                    conteúdos
                  </span>
                  <Icon
                    name="expand_more"
                    size={18}
                    className="tl-level-chev"
                  />
                </summary>
                <div className="tl-level-body">
                  <div className="tl-level-col" data-kc="blue">
                    <h4>Conteúdo Musical</h4>
                    <ul>
                      {(l.columns[1] || []).map((t, n) => (
                        <li key={n}>{t}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="tl-level-col" data-kc="coral">
                    <h4>Conteúdo Técnico</h4>
                    <ul>
                      {(l.columns[2] || []).map((t, n) => (
                        <li key={n}>{t}</li>
                      ))}
                    </ul>
                  </div>
                  <p className="au-note tl-level-ref">
                    <Icon name="info" size={14} />
                    <span>
                      Foco pedagógico e indicadores de progressão são
                      referências de leitura, não dimensões adicionais.
                    </span>
                  </p>
                </div>
              </details>
            </li>
          ))}
        </ol>
      </section>
      <p className="au-note">
        <Icon name="info" size={14} />
        <span>
          Iniciação Musical: referências individuais por etapa, sem pontuação.
          Base Musical utiliza o mapa do instrumento.
        </span>
      </p>
    </article>
  );
}

/* --------------------------------------- T-04 Recuperação e funcionamento */

const G_COPY = "Cópia e autorização";
const G_CHECK = "Critérios e resultado";
const RECOVERY_FIELDS: FormField[] = [
  inGroup(field("Cópia e data de referência", "text"), G_COPY),
  inGroup(field("Responsável pela autorização", "text"), G_COPY),
  inGroup(field("Ambiente isolado", "text"), G_COPY),
  inGroup(field("Critérios de integridade"), G_CHECK),
  inGroup(field("Resultado observado", "textarea", false), G_CHECK),
];
const RECOVERY_SECTIONS: Record<string, FormSection> = {
  [G_COPY]: { title: G_COPY, number: 1 },
  [G_CHECK]: { title: G_CHECK, number: 2 },
};
const OPEN = ["Aguardando análise técnica"];
const WORKING = [
  "Em análise técnica",
  "Aguardando informação",
  "Correção disponibilizada",
];

function Recovery() {
  const { state } = usePortal();
  const tickets = list(state.professor.supportTickets);
  const n = (states: string[]) =>
    tickets.filter((t) => states.includes(str(t.state))).length;
  return (
    <Page
      title="Recuperação e funcionamento"
      lead="Acompanhar integridade e continuidade técnica."
      tag="Registros locais nesta sessão"
      tagIcon="settings_backup_restore"
      note="Uma cópia existente não prova recuperação. Nenhuma restauração é executada por esta tela."
    >
      <section className="dv-kpis" aria-label="Panorama das ocorrências">
        <h2 className="visually-hidden">Panorama das ocorrências</h2>
        <Kpi
          icon="support"
          tone="blue"
          value={tickets.length}
          label="Ocorrências"
          note="Chamados desta sessão"
        />
        <Kpi
          icon="pending"
          tone="coral"
          value={n(OPEN)}
          label="Aguardando análise"
          note="Ainda sem retorno técnico"
        />
        <Kpi
          icon="build"
          tone="yellow"
          value={n(WORKING)}
          label="Em andamento"
          note="Análise, informação ou correção"
        />
        <Kpi
          icon="task_alt"
          tone="green"
          value={n(["Resolvido"])}
          label="Resolvidas"
          note="Confirmadas pelo solicitante"
        />
      </section>

      <Board
        id="tl-health"
        icon="monitor_heart"
        tone="green"
        title="Funcionamento da demonstração"
        count={6}
        countLabel="itens"
      >
        <div className="tl-body">
          <dl className="au-facts">
            <Fact icon="storage" tone="blue" label="Registros">
              Locais nesta sessão
            </Fact>
            <Fact icon="lock" tone="coral" label="Autenticação própria">
              Não conectada
            </Fact>
            <Fact
              icon="sync_disabled"
              tone="orange"
              label="Sincronização Emusys"
            >
              Não conectada
            </Fact>
            <Fact icon="backup" tone="yellow" label="Cópias em servidor">
              Não conectadas
            </Fact>
            <Fact icon="block" tone="olive" label="Cópia integral da sessão">
              Indisponível na interface
            </Fact>
            <Fact icon="restore" tone="green" label="Restauração">
              Não executada por esta tela
            </Fact>
          </dl>
          <p className="au-note" role="note">
            <Icon name="info" size={14} />
            <span>
              A cópia integral incluiria registros restritos. Cópias para teste
              são feitas por ferramenta técnica de QA, em ambiente isolado.
            </span>
          </p>
        </div>
      </Board>

      <Board
        id="tl-tickets"
        icon="support"
        tone="blue"
        title="Ocorrências técnicas"
        count={tickets.length}
        countLabel={tickets.length === 1 ? "ocorrência" : "ocorrências"}
        className="tl-support"
      >
        <div className="tl-body">
          <TechnicalSupport technician />
        </div>
      </Board>

      <LightForm
        recordKey="recovery-plan"
        title="Plano de verificação de recuperação"
        lead="Prepara a verificação em ambiente isolado, com a autorização correspondente."
        icon="settings_backup_restore"
        author="Técnico"
        fields={RECOVERY_FIELDS}
        sections={RECOVERY_SECTIONS}
        submit="Registrar plano"
        foot="Nenhuma restauração é executada por esta tela."
      />
    </Page>
  );
}

/* ---------------------------------------------------------------- entrada */

export function TechnicalArea({ screen }: { screen: string }) {
  if (screen === "T-01") return <Integration />;
  if (screen === "T-02") return <Enrollments />;
  if (screen === "T-03") return <Matrices />;
  return <Recovery />;
}
