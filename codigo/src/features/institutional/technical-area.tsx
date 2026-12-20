"use client";
/**
 * Área Técnica (T-01 a T-04) no padrão leve da Direção (09/12/2026), ligada
 * ao servidor em 11/12/2026 (V1.0 com a autorização da Direção).
 *
 * Mesma composição e mesmos formulários: os registros "sync-plan",
 * "matrix-review" e "recovery-plan" viraram registros técnicos versionados
 * no servidor (ESC-45, ESC-46, ESC-47; `/api/tecnico/registros/`); os
 * painéis leem o conector, os vínculos, as matrizes publicadas e o
 * funcionamento (`/api/tecnico/*`); a fila de ocorrências é a
 * TechnicalSupport com os chamados do servidor. Nada aqui conecta,
 * sincroniza, publica ou restaura. O Técnico não recebe nome de aluno nem
 * conteúdo de Jornada (E5 v1.6): a T-02 mostra referências técnicas; a
 * Direção, pela Área Técnica do seu menu, recebe também os nomes.
 */
import { useRef, useState, type ReactNode } from "react";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { enviarApi, novaChave, useLeitura } from "@/infrastructure/api-portal";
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
import pedagogy from "@/data/pedagogy.json";
import {
  camposAlterados,
  grupoDoVinculo,
  referenciaCurta,
  situacaoExecucao,
  type ExecucaoServidor,
  type MatrizTecnicaServidor,
  type PainelFuncionamentoServidor,
  type PainelIntegracaoServidor,
  type RegistroTecnicoServidor,
  type RespostaVinculosServidor,
  type VinculoTecnicoServidor,
} from "@/domain/atendimento-tecnico-servidor";
import { EsperaServidor } from "@/features/professor/servidor";
import { ScreenHero } from "./screen-hero";
import { TechnicalSupport } from "./technical-support";
import { field, choice } from "./shared";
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
 * Formulário versionado em cartões coloridos (mesmos campos e ids do
 * protótipo), gravado como registro técnico no servidor, com o histórico do
 * que mudou entre as versões.
 */
function LightForm({
  tipo,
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
  tipo: RegistroTecnicoServidor["tipo"];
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
  const acting = useActingAuthor();
  const leitura = useRegistro(tipo);
  const versions = leitura.dados?.versoes ?? [];
  const atual = versions[0];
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
      {leitura.erro && leitura.dados === undefined ? (
        <p className="au-note tl-warn" role="alert">
          <Icon name="warning" size={14} />
          <span>{leitura.erro}</span>
        </p>
      ) : leitura.dados === undefined ? (
        <p className="au-note" role="status">
          <Icon name="hourglass_top" size={14} />
          <span>Carregando o registro</span>
        </p>
      ) : (
        <RecordForm
          variant="stitch"
          sections={sections}
          key={recordKey + (atual?.versao ?? 0)}
          id={"institutional:" + recordKey + ":" + (atual?.versao ?? "")}
          fields={fields}
          submit={submit}
          reviewTitle={title + " · registro de " + who}
          initial={{ ...initial, ...(atual?.campos ?? {}) } as Values}
          onSubmit={async (v) => {
            await enviarApi(`/api/tecnico/registros/${tipo}/`, {
              chaveOperacao: novaChave(),
              versaoEsperada: atual?.versao ?? 0,
              campos: v,
            });
            leitura.recarregar();
          }}
        />
      )}
      {versions.length > 0 && (
        <div className="tl-history">
          <SheetTitle icon="history" tone="orange">
            Histórico de versões
            <span className="au-badge">{versions.length}</span>
          </SheetTitle>
          <ol className="au-versions">
            {versions.map((r, i) => {
              const diff = camposAlterados(versions, i, names);
              return (
                <li key={r.versao} aria-current={i === 0 || undefined}>
                  <span className="au-v-dot" aria-hidden />
                  <span className="au-v-main">
                    <strong>
                      Versão {r.versao}
                      {i === 0 ? " · atual" : ""}
                    </strong>
                    <span>
                      {r.autorNome} · {when(r.registradoEm)}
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

const useRegistro = (tipo: RegistroTecnicoServidor["tipo"]) =>
  useLeitura<RegistroTecnicoServidor>(`/api/tecnico/registros/${tipo}/`);

/** Execução do conector em texto (situação e data), sem detalhe técnico. */
const execucaoTexto = (e: ExecucaoServidor | null) =>
  e ? `${situacaoExecucao(e.situacao)} · ${when(e.iniciadaEm)}` : situacaoExecucao(undefined);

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
  const painel = useLeitura<PainelIntegracaoServidor>("/api/tecnico/integracao/");
  const espera = EsperaServidor({
    leituras: [painel],
    title: "Integração Emusys",
    label: "Carregando o estado da integração",
    profile: "tecnico",
  });
  if (espera) return espera;
  const p = painel.dados!;
  return (
    <Page
      title="Integração Emusys"
      lead="Acompanhar a entrada administrativa de dados."
      tag="Emusys → Portal · somente leitura"
      tagIcon="sync_alt"
      note={p.ativacao.descricao}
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
              <Fact
                icon={p.ativacao.ativo ? "link" : "link_off"}
                tone={p.ativacao.ativo ? "green" : "coral"}
                label="Conexão"
              >
                {p.ativacao.ativo ? "Ativa, só leitura" : "Não conectada"}
              </Fact>
              <Fact icon="sync_alt" tone="blue" label="Sentido">
                Emusys → Portal, só leitura
              </Fact>
              <Fact icon="schedule" tone="yellow" label="Última execução">
                {execucaoTexto(p.ultimaExecucao)}
              </Fact>
              <Fact
                icon="inventory_2"
                tone="green"
                label="Registros processados"
              >
                {p.matriculas.total} matrículas · {p.eventos.processados}{" "}
                eventos
              </Fact>
              <Fact icon="error" tone="orange" label="Falhas">
                {p.execucoes.comFalha} execuções · {p.eventos.falhas} eventos
                reprocessáveis
              </Fact>
              <Fact icon="replay" tone="olive" label="Reprocessamentos">
                {p.matriculas.releituraPendente} releituras pendentes ·{" "}
                {p.divergencias.abertas} divergências abertas
              </Fact>
            </dl>
            <p className="au-note tl-warn" role="note">
              <Icon name="warning" size={14} />
              <span>
                Uma informação ausente não significa integração saudável.
                Divergências seguem para a conferência humana na C-10.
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
        tipo="reprocessamento"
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

const GRUPOS_VINCULO = [
  "Com identificador Emusys",
  "Sem correspondente no Emusys",
  "Sem identificador Emusys",
];
/** Rótulo da pessoa: o nome (só Direção) ou a referência técnica. */
const rotuloPessoa = (v: VinculoTecnicoServidor) =>
  v.pessoaNome || "Pessoa · ref. " + referenciaCurta(v.pessoaId);

function Enrollments() {
  const leitura = useLeitura<RespostaVinculosServidor>("/api/tecnico/vinculos/");
  const espera = EsperaServidor({
    leituras: [leitura],
    title: "Matrículas e vínculos",
    label: "Carregando os vínculos",
    profile: "tecnico",
  });
  if (espera) return espera;
  return <EnrollmentsBoard data={leitura.dados!} />;
}

function EnrollmentsBoard({ data }: { data: RespostaVinculosServidor }) {
  const pessoas = data.pessoas;
  const [query, setQuery] = useState("");
  const [nucleo, setNucleo] = useState("");
  const [selected, setSelected] = useState(pessoas[0]?.pessoaId || "");
  const detailRef = useRef<HTMLDivElement>(null);
  const nucleos = [
    ...new Set(pessoas.flatMap((p) => p.jornadas.map((j) => j.nucleoNome))),
  ];
  const q = fold(query.trim());
  const rows = pessoas.filter(
    (p) =>
      (!nucleo || p.jornadas.some((j) => j.nucleoNome === nucleo)) &&
      (!q ||
        fold(
          [
            p.pessoaNome,
            p.pessoaId,
            p.vinculo?.idExterno,
            ...p.matriculas.map((m) => m.id),
          ].join(" "),
        ).includes(q)),
  );
  const current = pessoas.find((p) => p.pessoaId === selected);
  const jornadas = pessoas.flatMap((p) => p.jornadas);
  const byNucleo = nucleos.map((n) => ({
    label: n,
    value: jornadas.filter((j) => j.nucleoNome === n).length,
  }));
  const comVinculo = pessoas.filter((p) => p.vinculo).length;
  const matriculas = pessoas.flatMap((p) => p.matriculas);
  return (
    <Page
      title="Matrículas e vínculos"
      lead="Inspecionar a relação pessoa, matrícula e jornada."
      tag={
        data.comNomes
          ? "Identificadores do Emusys e do Portal"
          : "Referências técnicas, sem nome de aluno"
      }
      tagIcon="badge"
      note="Vínculos e matrículas vêm do conector Emusys, só leitura. O Portal não concilia pessoas pelo nome."
    >
      <section className="dv-kpis" aria-label="Panorama dos vínculos">
        <h2 className="visually-hidden">Panorama dos vínculos</h2>
        <Kpi
          icon="group"
          tone="blue"
          value={pessoas.length}
          label="Pessoas"
          note={`${jornadas.length} Jornadas no Portal`}
        />
        <Kpi
          icon="hub"
          tone="yellow"
          value={nucleos.length}
          label="Núcleos"
          note="Com Jornada registrada"
        />
        <Kpi
          icon="fingerprint"
          tone="coral"
          value={comVinculo}
          label="Identificador Emusys"
          note={`${pessoas.length - comVinculo} sem identificador`}
        />
        <Kpi
          icon="event_available"
          tone="green"
          value={matriculas.length}
          label="Matrículas"
          note={`${matriculas.filter((m) => m.releituraPendente).length} com releitura pendente`}
        />
      </section>

      <div className="ds-grid">
        <ChartCard
          id="tl-by-instrument"
          tone="blue"
          title="Jornadas por núcleo"
          sub={`${jornadas.length} Jornadas em ${nucleos.length} núcleos`}
        >
          <RankedBars
            caption="Jornadas por núcleo"
            data={byNucleo}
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
              label="Núcleo"
              icon="hub"
              value={nucleo}
              allValue=""
              onChange={setNucleo}
              options={[
                { value: "", label: "Todos os núcleos" },
                ...nucleos.map((n) => ({ value: n, label: n })),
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
              GRUPOS_VINCULO.map((g) => ({
                g,
                items: rows.filter((p) => grupoDoVinculo(p) === g),
              }))
                .filter((x) => x.items.length)
                .map((x) => (
                  <div className="au-tl-day" key={x.g}>
                    <h3 className="au-tl-date" data-kc={kindColor(x.g)}>
                      <Icon name="fingerprint" size={14} />
                      {x.g} · {x.items.length}
                    </h3>
                    <ol className="au-tl">
                      {x.items.map((p) => (
                        <li key={p.pessoaId}>
                          <button
                            type="button"
                            className="au-tl-item"
                            data-kc={kindColor(p.jornadas[0]?.nucleoNome || x.g)}
                            aria-pressed={p.pessoaId === selected}
                            onClick={() => {
                              setSelected(p.pessoaId);
                              detailRef.current?.focus({ preventScroll: true });
                            }}
                          >
                            <span
                              className="au-tl-icon tl-initials"
                              aria-hidden
                            >
                              {p.pessoaNome
                                ? initialsOf(p.pessoaNome)
                                : referenciaCurta(p.pessoaId).slice(0, 2)}
                            </span>
                            <span className="au-tl-card">
                              <span className="au-tl-top">
                                <span className="au-tl-kind">
                                  {p.jornadas.map((j) => j.nucleoNome).join(" · ") ||
                                    "Sem Jornada"}
                                </span>
                                <span className="au-phase" data-tone="neutral">
                                  {p.vinculo
                                    ? "Emusys " + p.vinculo.idExterno
                                    : "Sem identificador Emusys"}
                                </span>
                              </span>
                              <strong className="au-tl-title">{rotuloPessoa(p)}</strong>
                              <span className="au-tl-meta">
                                <Icon name="tag" size={14} />
                                {p.matriculas.length}{" "}
                                {p.matriculas.length === 1 ? "matrícula" : "matrículas"} ·{" "}
                                {p.jornadas.length}{" "}
                                {p.jornadas.length === 1 ? "Jornada" : "Jornadas"}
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
                <p>Revise a busca ou o núcleo.</p>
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
const dataCurta = (d: string | null) =>
  d ? new Date(d + "T12:00:00Z").toLocaleDateString("pt-BR", { timeZone: "UTC" }) : "";

function PersonSheet({ p }: { p: VinculoTecnicoServidor }) {
  // Jornadas da mesma pessoa pelo identificador (nunca pelo nome). Sem link
  // para a Jornada: consulta técnica.
  const ativa = p.matriculas.find((m) => m.status === "ativa");
  const vigencia = ativa
    ? "Ativa" +
      (ativa.dataPrevistaUltimaAula
        ? " · prevista até " + dataCurta(ativa.dataPrevistaUltimaAula)
        : "")
    : p.matriculas[0]
      ? (p.matriculas[0].status || "Sem situação") +
        (p.matriculas[0].dataEfetivaEncerramento
          ? " · encerrada em " + dataCurta(p.matriculas[0].dataEfetivaEncerramento)
          : "")
      : "Sem matrícula lida";
  return (
    <article className="au-sheet" data-kc={kindColor(p.jornadas[0]?.nucleoNome || "")}>
      <header className="dg-selected au-sheet-head">
        <p className="au-eyebrow">
          <span className="au-dot" aria-hidden />
          Vínculo · ref. {referenciaCurta(p.pessoaId)}
        </p>
        <h2 className="dg-selected-title">{rotuloPessoa(p)}</h2>
        <p className="au-chips">
          <span className="au-tl-kind">{grupoDoVinculo(p)}</span>
          {p.matriculas.some((m) => m.releituraPendente) && (
            <span className="au-phase" data-tone="neutral">
              Releitura pendente
            </span>
          )}
        </p>
      </header>
      <section className="au-block" aria-label="Identificação">
        <SheetTitle icon="fingerprint" tone="blue">
          Identificação
        </SheetTitle>
        <dl className="au-facts">
          <Fact icon="person_outline" tone="blue" label="Pessoa">
            {rotuloPessoa(p)}
          </Fact>
          <Fact icon="tag" tone="olive" label="Referência no Portal">
            {referenciaCurta(p.pessoaId)}
          </Fact>
          <Fact icon="badge" tone="green" label="Matrículas">
            {p.matriculas.map((m) => m.id).join(", ") || "Nenhuma lida"}
          </Fact>
          <Fact icon="hub" tone="orange" label="Núcleo">
            {[...new Set(p.jornadas.map((j) => j.nucleoNome))].join(" · ") ||
              "Sem Jornada"}
          </Fact>
          <Fact icon="fingerprint" tone="coral" label="Identificador Emusys">
            {p.vinculo?.idExterno || "Sem identificador"}
          </Fact>
          <Fact icon="event_available" tone="yellow" label="Vigência">
            {vigencia}
          </Fact>
        </dl>
      </section>
      <section className="au-block" aria-label="Jornadas relacionadas">
        <SheetTitle icon="call_split" tone="green">
          Jornadas relacionadas
          <span className="au-badge">{p.jornadas.length}</span>
        </SheetTitle>
        {p.jornadas.length ? (
          <ul className="tl-related">
            {p.jornadas.map((j) => (
              <li key={j.id}>
                <Icon name="music_note" size={16} />
                <strong>{j.descricao || j.nucleoNome}</strong>
                <span>
                  Ref. {referenciaCurta(j.id)} · disciplina Emusys{" "}
                  {j.disciplinaEmusysId || "sem correspondência"}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="au-note">
            <Icon name="info" size={14} />
            <span>
              Nenhuma Jornada ligada a esta pessoa. O Portal não concilia
              pessoas pelo nome.
            </span>
          </p>
        )}
      </section>
    </article>
  );
}

/* ----------------------------------------------- T-03 Matrizes e versões */

type Level = { title: string; columns: string[][] };
/** Matrizes de referência (conteúdo institucional), para conferir as ainda não publicadas. */
const REFERENCE = Object.entries(pedagogy.matrices) as [string, Level[]][];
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

interface MatrixRow {
  name: string;
  levels: Level[];
  /** Versão publicada no Portal (ESC-46); sem ela, só a referência. */
  published?: MatrizTecnicaServidor;
}

function Matrices() {
  const publicadas = useLeitura<MatrizTecnicaServidor[]>("/api/tecnico/matrizes/");
  const registro = useRegistro("conferencia_matriz");
  const espera = EsperaServidor({
    leituras: [publicadas],
    title: "Matrizes e versões",
    label: "Carregando as matrizes",
    profile: "tecnico",
  });
  if (espera) return espera;
  const fold2 = (t: string) => fold(t.trim());
  const pub = publicadas.dados ?? [];
  // Publicadas primeiro; as de referência ainda não publicadas depois.
  const rows: MatrixRow[] = [
    ...pub.map((m) => ({ name: m.instrumento, levels: m.niveis, published: m })),
    ...REFERENCE.filter(([k]) => !pub.some((m) => fold2(m.instrumento) === fold2(k))).map(
      ([k, l]) => ({ name: k, levels: l }),
    ),
  ];
  return <MatricesBoard rows={rows} review={registro.dados?.versoes[0]} />;
}

function MatricesBoard({
  rows: MATRICES,
  review,
}: {
  rows: MatrixRow[];
  review?: RegistroTecnicoServidor["versoes"][number];
}) {
  const [selected, setSelected] = useState(MATRICES[0]?.name || "");
  const levels = MATRICES.reduce((n, m) => n + m.levels.length, 0);
  const current = MATRICES.find((m) => m.name === selected);
  const published = MATRICES.filter((m) => m.published).length;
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
          note={`${published} publicadas no Portal`}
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
          value={review ? String(review.versao) : "—"}
          label="Conferência registrada"
          note={review?.campos["Situação"] || "Nenhuma conferência registrada"}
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
              {MATRICES.map(({ name, levels: l, published: m }) => (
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
                        {l.length} níveis ·{" "}
                        {m ? `versão ${m.versao} publicada` : "não publicada no Portal"}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
          <div className="dg-detail" aria-label="Matriz selecionada">
            {current && (
              <MatrixSheet
                name={current.name}
                levels={current.levels}
                published={current.published}
              />
            )}
          </div>
        </div>
      </Board>

      <LightForm
        tipo="conferencia_matriz"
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

function MatrixSheet({
  name,
  levels,
  published,
}: {
  name: string;
  levels: Level[];
  published?: MatrizTecnicaServidor;
}) {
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
            {published
              ? `Versão ${published.versao} de ${published.versoes} · publicada em ${when(published.publicadaEm).split(" · ")[0]}`
              : "Referência institucional · não publicada"}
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

function Recovery() {
  const painel = useLeitura<PainelFuncionamentoServidor>("/api/tecnico/funcionamento/");
  const espera = EsperaServidor({
    leituras: [painel],
    title: "Recuperação e funcionamento",
    label: "Carregando o funcionamento",
    profile: "tecnico",
  });
  if (espera) return espera;
  const f = painel.dados!;
  const c = f.chamados;
  return (
    <Page
      title="Recuperação e funcionamento"
      lead="Acompanhar integridade e continuidade técnica."
      tag="Servidor e banco do Portal"
      tagIcon="settings_backup_restore"
      note="Uma cópia existente não prova recuperação. Nenhuma restauração é executada por esta tela."
    >
      <section className="dv-kpis" aria-label="Panorama das ocorrências">
        <h2 className="visually-hidden">Panorama das ocorrências</h2>
        <Kpi
          icon="support"
          tone="blue"
          value={c.total}
          label="Ocorrências"
          note="Chamados registrados no Portal"
        />
        <Kpi
          icon="pending"
          tone="coral"
          value={c.aguardando}
          label="Aguardando análise"
          note="Ainda sem retorno técnico"
        />
        <Kpi
          icon="build"
          tone="yellow"
          value={c.emAndamento}
          label="Em andamento"
          note="Análise, informação ou correção"
        />
        <Kpi
          icon="task_alt"
          tone="green"
          value={c.resolvidos}
          label="Resolvidas"
          note="Confirmadas pelo solicitante"
        />
      </section>

      <Board
        id="tl-health"
        icon="monitor_heart"
        tone="green"
        title="Funcionamento do Portal"
        count={6}
        countLabel="itens"
      >
        <div className="tl-body">
          <dl className="au-facts">
            <Fact icon="storage" tone="blue" label="Registros">
              {f.banco === "ok"
                ? "Banco do Portal respondendo" +
                  (f.horaServidor ? " · " + when(f.horaServidor) : "")
                : f.banco === "indisponivel"
                  ? "Banco do Portal indisponível"
                  : "Banco não configurado"}
            </Fact>
            <Fact icon="lock" tone="coral" label="Autenticação própria">
              Ativa (sessão no servidor)
            </Fact>
            <Fact
              icon={f.ativacao.ativo ? "sync" : "sync_disabled"}
              tone="orange"
              label="Sincronização Emusys"
            >
              {f.ativacao.ativo
                ? execucaoTexto(f.ultimaExecucao)
                : "Não conectada"}
            </Fact>
            <Fact icon="backup" tone="yellow" label="Cópias em servidor">
              Fora da aplicação (gestão técnica)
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
        count={c.total}
        countLabel={c.total === 1 ? "ocorrência" : "ocorrências"}
        className="tl-support"
      >
        <div className="tl-body">
          <TechnicalSupport technician />
        </div>
      </Board>

      <LightForm
        tipo="verificacao_recuperacao"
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
