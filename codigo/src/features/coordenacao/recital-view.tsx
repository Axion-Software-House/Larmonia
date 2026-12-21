"use client";
/**
 * C-12 · Recital Larmonia no padrão leve (10/12/2026), irmã da C-07 à C-11:
 * painel com a logo, a edição em destaque, quatro números, gráficos, busca
 * com "Ajustes", o programa (participações com o repertório e a trilha das
 * seis camadas) e a indicação aberta em modo de leitura, com a decisão e a
 * realização em modais sempre montados. Estilos em
 * `rc-coordenacao-recital.css` (sobre a base `.cr-page`).
 * Leitura pedagógica e preparação da participação, por Jornada e edição.
 * A participação não define o pertencimento do aluno à Larmonia, não é
 * exame, ranking nem avaliação do professor.
 *
 * Fontes: indicação da P-07 (sem cópia), apresentações e realização. A
 * decisão usa o formulário existente `experience-decision:` (camadas 2 a 4),
 * a realização usa `performance:`. Nenhuma camada atualiza outra.
 */
import { useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import { MAX_SECONDS, READING_STATES, durationLabel } from "@/domain/recital";
import {
  ExperienceDecisionForm,
  PerformanceForm,
} from "@/features/professor/experiences";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { exportCsv } from "@/infrastructure/export-csv";
import { Dropdown } from "@/components/molecules/dropdown";
import { Modal } from "@/components/organisms/modal";
import {
  DonutChart,
  StageBars,
  type StageStep,
} from "@/components/organisms/charts";
import {
  ChartCard,
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import { Icon } from "@/components/atoms/icon";
import { ScreenHero } from "@/features/institutional/screen-hero";
import { AdjustPills, Fold, Pages, Pill } from "./registry-ui";
import { RecordForm } from "@/components/organisms/record-form";
import { enviarApi, novaChave } from "@/infrastructure/api-portal";
import type {
  ApresentacaoRecitalServidor,
  EdicaoRecitalDetalheServidor,
  EdicaoRecitalServidor,
  IndicacaoDetalheServidor,
  IndicacaoGestaoServidor,
} from "@/domain/coordenacao-servidor";
import {
  useApresentacoesRecital,
  useEdicaoRecitalCoordenacao,
  useEdicoesRecitalCoordenacao,
  useIndicacaoCoordenacao,
  useIndicacoesCoordenacao,
} from "./servidor";

const initial = {
  query: "",
  // Sem edição fixa: a edição em foco vem das edições registradas no servidor
  // (ou das indicações). Vazio = a mais recente.
  edition: "",
  reading: "Todos",
  nucleus: "Todos",
  instrument: "Todas",
  teacher: "Todos",
  participation: "Todas",
  date: "Todas",
  page: 1,
};
const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
/** Cor e ícone de cada leitura pedagógica do professor. */
const READING: Record<string, { tone: Tone; icon: string; hint: string }> = {
  "Avaliação da coordenação": {
    tone: "coral",
    icon: "help",
    hint: "O professor pediu a avaliação da Coordenação",
  },
  Apto: {
    tone: "green",
    icon: "check_circle",
    hint: "Pronto para esta edição",
  },
  "Apto com acompanhamento": {
    tone: "blue",
    icon: "support",
    hint: "Participa com cuidados combinados",
  },
  "Ainda não apto": {
    tone: "yellow",
    icon: "hourglass_top",
    hint: "Segue em preparação na Jornada",
  },
  "Não avaliado": {
    tone: "neutral",
    icon: "remove",
    hint: "Leitura ainda não registrada",
  },
};
const readingLook = (r: string) => READING[r] || READING["Não avaliado"];
/** As seis camadas da participação, na ordem; cada uma tem registro próprio. */
const LAYERS = [
  "Leitura",
  "Decisão",
  "Família",
  "Confirmação",
  "Preparação",
  "Realização",
];
function layersOf(
  i: IndicacaoGestaoServidor,
  pres: ApresentacaoRecitalServidor[],
): boolean[] {
  return [
    !!i.leitura && i.leitura !== "Não avaliado",
    !!i.decisao && i.decisao !== "Em análise",
    !!i.familia && i.familia !== "Aguardando",
    i.participacao === "Confirmada",
    pres.length > 0,
    pres.some((x) => x.preparacao === "Realizada"),
  ];
}
function LayerTrack({ done, large }: { done: boolean[]; large?: boolean }) {
  return (
    <ol
      className={`rc-track ${large ? "is-large" : ""}`}
      aria-label="Camadas da participação"
    >
      {LAYERS.map((label, n) => (
        <li key={label} className={done[n] ? "is-done" : ""}>
          <span className="rc-track-dot" aria-hidden>
            {done[n] ? <Icon name="check" size={large ? 16 : 12} /> : null}
          </span>
          <span className="rc-track-label">
            {label}
            <span className="visually-hidden">
              {done[n] ? " (registrada)" : " (sem registro)"}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}
const ORDER = [
  "Avaliação da coordenação",
  "Apto com acompanhamento",
  "Apto",
  "Ainda não apto",
  "Não avaliado",
];

const RECITAL_TIPO = "Recital / apresentação";
const readingOfInd = (i: IndicacaoGestaoServidor) => i.leitura || "Não avaliado";
/** Indicação de Recital sem edição vinculada no servidor. */
const SEM_EDICAO = "Sem edição definida";
const editionOfInd = (i: IndicacaoGestaoServidor) => i.edicao || SEM_EDICAO;

export function RecitalView() {
  const q = useSearchParams();
  const draft = useDraft("c12-recital", initial);
  const v = { ...initial, ...draft.value };
  const edicoesLeitura = useEdicoesRecitalCoordenacao();
  const indicacoesLeitura = useIndicacoesCoordenacao();
  const apresentacoesLeitura = useApresentacoesRecital();
  const edicoesLista = edicoesLeitura.dados ?? [];
  const all = (indicacoesLeitura.dados ?? []).filter(
    (i) => i.tipo === RECITAL_TIPO,
  );
  const todasApresentacoes = apresentacoesLeitura.dados ?? [];
  const picked = all.find((i) => i.id === (q.get("item-experiences") || ""));
  const editions = uniq([
    ...edicoesLista.map((e) => e.nome),
    ...all.map(editionOfInd),
  ])
    .sort()
    .reverse();
  // Edição escolhida, se ainda existir; senão a mais recente; sem nenhuma
  // edição nem indicação, vazio ("Nenhuma edição registrada").
  const edition = picked
    ? editionOfInd(picked)
    : editions.includes(v.edition)
      ? v.edition
      : (editions[0] ?? "");
  const infoResumo = edicoesLista.find((e) => e.nome === edition);
  const infoDetalheLeitura = useEdicaoRecitalCoordenacao(infoResumo?.id);
  const detalheIndicacaoLeitura = useIndicacaoCoordenacao(picked?.id);
  const presentationsOfInd = (i: IndicacaoGestaoServidor) =>
    todasApresentacoes.filter(
      (a) =>
        a.edicaoNome === editionOfInd(i) &&
        a.participantes.some((pt) => pt.jornadaId === i.jornadaId),
    );
  const inEdition = all.filter((i) => editionOfInd(i) === edition);
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const query = searchText(v.query);
  const filtered = inEdition.filter((i) => {
    const songs = presentationsOfInd(i)
      .map((x) => x.musica)
      .join(" ");
    return (
      searchText(
        [
          i.pessoaNome,
          i.descricaoJornada,
          i.titularNome || "",
          i.autorNome,
          songs,
        ].join(" "),
      ).includes(query) &&
      (v.nucleus === "Todos" || i.nucleoNome === v.nucleus) &&
      (v.instrument === "Todas" || i.descricaoJornada === v.instrument) &&
      (v.teacher === "Todos" || (i.titularNome || "A atribuir") === v.teacher) &&
      (v.participation === "Todas" ||
        (i.participacao || "Não confirmada") === v.participation) &&
      (v.date === "Todas" ||
        presentationsOfInd(i).some(
          (x) => (x.dataApresentacao || "A definir") === v.date,
        ))
    );
  });
  const rows = filtered
    .filter((i) => v.reading === "Todos" || readingOfInd(i) === v.reading)
    .sort(
      (a, b) =>
        ORDER.indexOf(readingOfInd(a)) - ORDER.indexOf(readingOfInd(b)) ||
        a.pessoaNome.localeCompare(b.pessoaNome, "pt-BR"),
    );
  const slice = pageSlice(rows, v.page, 20);
  const info = infoDetalheLeitura.dados ?? infoResumo;
  const confirmed = inEdition.filter(
    (i) => i.participacao === "Confirmada",
  ).length;
  const dates = uniq(
    inEdition.flatMap((i) =>
      presentationsOfInd(i).map((x) => x.dataApresentacao || "A definir"),
    ),
  ).sort();
  const exportConfirmed = () =>
    exportCsv("recital-confirmados.csv", [
      [
        "Edição",
        "Aluno",
        "Jornada",
        "Núcleo",
        "Modalidade",
        "Professor",
        "Participação",
        "Apresentação",
        "Duração (s)",
        "Formação",
        "Data",
        "Pendência",
      ],
      ...inEdition
        .filter((i) => i.participacao === "Confirmada")
        .flatMap((i) => {
          const pres = presentationsOfInd(i);
          return (pres.length ? pres : [null]).map((x) => [
            edition,
            i.pessoaNome,
            `${i.pessoaNome} · ${i.descricaoJornada}`,
            i.nucleoNome,
            i.descricaoJornada,
            i.titularNome || "A atribuir",
            i.participacao,
            x ? x.musica : "",
            x ? String(x.duracao) : "",
            x ? x.formacao : "",
            x ? x.dataApresentacao || "" : "",
            x ? "" : "Preparar apresentação",
          ]);
        }),
    ]);
  const exportPresentations = () => {
    const seen = new Set<string>();
    const pres = inEdition
      .flatMap((i) => presentationsOfInd(i))
      .filter((x) => !seen.has(x.id) && !!seen.add(x.id));
    exportCsv("recital-apresentacoes.csv", [
      [
        "Música",
        "Compositor",
        "Duração (s)",
        "Formação",
        "Participantes",
        "Data",
        "Preparação",
      ],
      ...pres.map((x) => [
        x.musica,
        x.autoria,
        String(x.duracao),
        x.formacao,
        x.participantes.map((pt) => pt.pessoaNome).join(" / "),
        x.dataApresentacao || "",
        x.preparacao,
      ]),
    ]);
  };
  const done = inEdition.filter((i) =>
    presentationsOfInd(i).some((p) => p.preparacao === "Realizada"),
  ).length;
  const readings = inEdition.filter(
    (i) => readingOfInd(i) !== "Não avaliado",
  ).length;
  const [editionsOpen, setEditionsOpen] = useState(false);
  const keep: Record<string, string> = {};
  const idx = picked ? rows.findIndex((x) => x.id === picked.id) : -1;
  const aposSalvar = () => {
    edicoesLeitura.recarregar();
    infoDetalheLeitura.recarregar();
    indicacoesLeitura.recarregar();
    detalheIndicacaoLeitura.recarregar();
    apresentacoesLeitura.recarregar();
  };
  const kpis: {
    label: string;
    value: number;
    note: string;
    icon: string;
    tone: Tone;
  }[] = [
    {
      label: "Indicações",
      value: inEdition.length,
      note: "Feitas pelos professores",
      icon: "campaign",
      tone: "blue",
    },
    {
      label: "Leituras registradas",
      value: readings,
      note: "Leitura pedagógica do professor",
      icon: "menu_book",
      tone: "yellow",
    },
    {
      label: "Participações confirmadas",
      value: confirmed,
      note: "Decisão, condições e família",
      icon: "how_to_reg",
      tone: "coral",
    },
    {
      label: "Realizadas",
      value: done,
      note: "Apresentação registrada",
      icon: "task_alt",
      tone: "green",
    },
  ];
  const readingSteps: StageStep[] = READING_STATES.map((r) => ({
    key: r,
    label: r,
    hint: readingLook(r).hint,
    value: inEdition.filter((i) => readingOfInd(i) === r).length,
    tone: readingLook(r).tone,
    icon: readingLook(r).icon,
  }));
  const PARTS: [string, Tone][] = [
    ["Não confirmada", "neutral"],
    ["Confirmada", "green"],
    ["Cancelada", "coral"],
  ];
  const byParticipation = PARTS.map(([k, t]) => ({
    key: k,
    label: k,
    value: inEdition.filter(
      (i) => (i.participacao || "Não confirmada") === k,
    ).length,
    tone: t,
  })).filter((d) => d.value > 0);
  return (
    <div className="lr-page lk-page ct-page ca-page cr-page rc-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Recital Larmonia"
        lead="Acompanhe a leitura pedagógica e a preparação da participação."
      >
        <p className="dv-hero-period">
          <Icon name="theater_comedy" size={16} />
          <span>
            {edition || "Nenhuma edição registrada"} ·{" "}
            {plural(inEdition.length, "indicação", "indicações")}
          </span>
        </p>
        <div className="tv-welcome-actions dv-hero-actions">
          <button
            type="button"
            className="tv-btn tv-btn-ghost"
            onClick={exportConfirmed}
          >
            <Icon name="download" size={18} /> Exportar confirmados
          </button>
          <button
            type="button"
            className="tv-btn tv-btn-ghost"
            onClick={exportPresentations}
          >
            <Icon name="download" size={18} /> Exportar apresentações
          </button>
        </div>
      </ScreenHero>

      <section className="rc-edition" aria-label="Edição do Recital">
        <span className="rc-edition-icon" aria-hidden>
          <Icon name="theater_comedy" size={28} />
        </span>
        <div className="rc-edition-id">
          <p className="cr-kicker">Edição em foco</p>
          <h2>
            {edition || "Nenhuma edição registrada"}
            {info && (
              <span
                className={`rc-edition-state is-${info.situacao === "Encerrada" ? "closed" : info.situacao === "Realizada" ? "done" : "open"}`}
              >
                {info.situacao}
              </span>
            )}
          </h2>
          <p className="rc-edition-meta">
            {!edition
              ? "Crie a edição em Gerenciar edições para receber indicações e apresentações."
              : info && (info.periodo || info.local)
                ? `${[info.periodo, info.local].filter(Boolean).join(" · ")} · até 3 minutos por canção`
                : "Edição sem datas registradas no Portal · até 3 minutos por canção"}
          </p>
        </div>
        <div className="rc-edition-actions">
          {editions.length > 1 && !picked && (
            <Pill
              label="Edição"
              value={edition}
              options={editions}
              onChange={(x) => set({ edition: x })}
            />
          )}
          <button
            type="button"
            className="tv-btn tv-btn-ghost"
            onClick={() => setEditionsOpen(true)}
          >
            <Icon name="event_note" size={18} /> Gerenciar edições
          </button>
        </div>
      </section>

      <Modal
        open={editionsOpen}
        onClose={() => setEditionsOpen(false)}
        icon="event_note"
        eyebrow="Recital Larmonia"
        title="Edições do Recital"
        lead="Criar, registrar a realização, encerrar e retificar edições."
        closeLabel="Fechar edições do Recital"
        className="rc-modal"
      >
        <EditionManager edition={info} onSaved={aposSalvar} />
      </Modal>

      {picked ? (
        <RecitalDetail
          key={picked.id}
          i={detalheIndicacaoLeitura.dados ?? picked}
          pres={presentationsOfInd(picked)}
          onSaved={aposSalvar}
          nav={
            <ReaderNav
              keep={keep}
              prev={idx > 0 ? rows[idx - 1] : undefined}
              next={idx >= 0 ? rows[idx + 1] : undefined}
            />
          }
        />
      ) : (
        <>
          <section
            className="dv-kpis ch-kpis ct-kpis rc-kpis"
            aria-label="Resumo da edição"
          >
            {kpis.map((k) => (
              <div key={k.label} className={`dv-kpi tone-${k.tone}`}>
                <span className="dv-kpi-icon" aria-hidden>
                  <Icon name={k.icon} size={22} />
                </span>
                <span className="dv-kpi-value">{k.value}</span>
                <span className="dv-kpi-label">{k.label}</span>
                <span className="dv-kpi-note">{k.note}</span>
              </div>
            ))}
          </section>

          <p className="cr-note rc-principle">
            <span className="cr-note-icon" aria-hidden>
              <Icon name="music_note" size={18} />
            </span>
            <span>
              <strong>Princípio formativo institucional:</strong> a participação
              no Recital é uma experiência artística integrada à Jornada. Não é
              exame, ranking nem requisito de permanência: um aluno que ainda
              não participa desta edição continua pertencendo integralmente à
              sua Jornada.
            </span>
          </p>

          {inEdition.length > 0 && (
            <section className="dv-section" aria-labelledby="rc-charts">
              <SectionHead
                id="rc-charts"
                icon="insights"
                tone="blue"
                title="Como está a edição"
              />
              <div className="ch-panels rc-panels">
                <ChartCard
                  id="rc-ch-reading"
                  tone="yellow"
                  title="Leitura pedagógica do professor"
                  sub={plural(inEdition.length, "indicação", "indicações")}
                >
                  <StageBars
                    caption="Indicações por leitura pedagógica do professor"
                    steps={readingSteps}
                    renderIcon={(name) => <Icon name={name} size={18} />}
                  />
                </ChartCard>
                <ChartCard
                  id="rc-ch-part"
                  tone="green"
                  title="Participação"
                  sub="Confirmação é uma camada própria"
                >
                  <DonutChart
                    caption="Indicações por situação da participação"
                    data={byParticipation}
                    centerLabel={
                      inEdition.length === 1 ? "indicação" : "indicações"
                    }
                  />
                </ChartCard>
              </div>
            </section>
          )}

          <section
            className="dv-section rc-queue"
            aria-labelledby="lt-queue-title"
          >
            <SectionHead
              id="lt-queue-title"
              icon="queue_music"
              tone="coral"
              title="Programa da edição"
              count={slice.total}
            />
            <div
              className="lr-filters ct-adjust-host cr-toolbar"
              role="search"
              aria-label="Filtros do Recital"
            >
              <label className="lq-search lr-search">
                <Icon name="search" size={20} />
                <input
                  type="search"
                  aria-label="Buscar aluno, professor ou repertório"
                  placeholder="Buscar aluno, professor ou repertório..."
                  value={v.query}
                  onChange={(e) => set({ query: e.target.value })}
                />
              </label>
              <AdjustPills id="lt-adjust">
                <Dropdown
                  label="Leitura pedagógica do professor"
                  icon="menu_book"
                  value={v.reading}
                  options={(["Todos", ...READING_STATES] as string[]).map(
                    (key) => ({
                      value: key,
                      label: key,
                      count: filtered.filter(
                        (i) => key === "Todos" || readingOfInd(i) === key,
                      ).length,
                    }),
                  )}
                  onChange={(x) => set({ reading: x })}
                />
                <Pill
                  label="Núcleo"
                  value={v.nucleus}
                  options={[
                    "Todos",
                    ...uniq(inEdition.map((i) => i.nucleoNome)).sort(),
                  ]}
                  onChange={(x) => set({ nucleus: x })}
                />
                <Pill
                  label="Modalidade"
                  value={v.instrument}
                  options={[
                    "Todas",
                    ...uniq(inEdition.map((i) => i.descricaoJornada)).sort(),
                  ]}
                  onChange={(x) => set({ instrument: x })}
                />
                <Pill
                  label="Professor"
                  value={v.teacher}
                  options={[
                    "Todos",
                    ...uniq(
                      inEdition.map((i) => i.titularNome || "A atribuir"),
                    ).sort(),
                  ]}
                  onChange={(x) => set({ teacher: x })}
                />
                <Pill
                  label="Participação"
                  value={v.participation}
                  options={[
                    "Todas",
                    "Não confirmada",
                    "Confirmada",
                    "Cancelada",
                  ]}
                  onChange={(x) => set({ participation: x })}
                />
                {dates.length > 0 && (
                  <Pill
                    label="Data"
                    value={v.date}
                    options={["Todas", ...dates]}
                    onChange={(x) => set({ date: x })}
                  />
                )}
              </AdjustPills>
            </div>

            {slice.total ? (
              <ol className="rc-program">
                {slice.rows.map((i, n) => {
                  const r = readingOfInd(i);
                  const lk = readingLook(r);
                  const pres = presentationsOfInd(i);
                  return (
                    <li key={i.id}>
                      <article
                        className={`lr-row lk-queue-row lt-queue-row rc-row tone-${lk.tone}`}
                        data-indication={i.id}
                        data-journey={i.jornadaId}
                      >
                        <span className="rc-order" aria-hidden>
                          {String(slice.start + n).padStart(2, "0")}
                        </span>
                        <div className="rc-row-main">
                          <h3>{i.pessoaNome}</h3>
                          <p className="rc-row-sub">
                            {i.descricaoJornada} · {i.nucleoNome} ·{" "}
                            {i.titularNome || "A atribuir"}
                          </p>
                          <p className="rc-row-songs">
                            <Icon name="library_music" size={16} />
                            <span>
                              {pres.length
                                ? pres
                                    .map(
                                      (x) =>
                                        x.musica +
                                        " · " +
                                        durationLabel(x.duracao),
                                    )
                                    .join("; ")
                                : "Repertório ainda não registrado"}
                            </span>
                          </p>
                        </div>
                        <div className="rc-row-side">
                          <span className={`rc-pill tone-${lk.tone}`}>
                            <Icon name={lk.icon} size={14} />
                            <span>{r}</span>
                          </span>
                          <LayerTrack done={layersOf(i, pres)} />
                        </div>
                        <PortalLink
                          screen="C-12"
                          params={{ ...keep, "item-experiences": i.id }}
                          className="rc-open"
                        >
                          <span className="visually-hidden">
                            Abrir indicação de {i.pessoaNome}
                          </span>
                          <Icon name="chevron_right" size={22} />
                        </PortalLink>
                      </article>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <div className="lr-card cr-empty">
                <span className="cr-placeholder-icon" aria-hidden>
                  <Icon name="theater_comedy" size={26} />
                </span>
                <h3>
                  {inEdition.length
                    ? "Nenhuma indicação nesta seleção"
                    : "Nenhuma indicação nesta edição"}
                </h3>
                <p>
                  {inEdition.length
                    ? "Confira a busca ou limpe os ajustes."
                    : "As indicações para o Recital feitas pelos professores na P-07 aparecem aqui."}
                </p>
              </div>
            )}
            <Pages
              {...slice}
              label="indicações"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </section>
        </>
      )}
    </div>
  );
}

function ReaderNav({
  keep,
  prev,
  next,
}: {
  keep: Record<string, string>;
  prev?: IndicacaoGestaoServidor;
  next?: IndicacaoGestaoServidor;
}) {
  return (
    <nav className="cr-reader-nav" aria-label="Navegação entre indicações">
      <PortalLink screen="C-12" params={keep} className="cr-nav-back">
        <Icon name="arrow_back" size={18} />
        Voltar ao programa
      </PortalLink>
      <span className="cr-nav-steps">
        {prev && (
          <PortalLink
            screen="C-12"
            params={{ ...keep, "item-experiences": prev.id }}
            className="cr-nav-step"
            title={"Indicação anterior: " + prev.pessoaNome}
          >
            <Icon name="chevron_left" size={20} />
            <span className="cr-nav-text">Anterior</span>
          </PortalLink>
        )}
        {next && (
          <PortalLink
            screen="C-12"
            params={{ ...keep, "item-experiences": next.id }}
            className="cr-nav-step"
            title={"Próxima indicação: " + next.pessoaNome}
          >
            <span className="cr-nav-text">Próxima</span>
            <Icon name="chevron_right" size={20} />
          </PortalLink>
        )}
      </span>
    </nav>
  );
}

function Layer({
  layer,
  n,
  title,
  icon,
  done,
  children,
}: {
  layer: string;
  n: number;
  title: string;
  icon: string;
  done: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={`lr-card lt-layer rc-layer ${done ? "is-done" : ""}`}
      data-layer={layer}
      aria-labelledby={"lt-" + layer}
    >
      <div className="cr-card-head rc-layer-head">
        <span className="rc-num" aria-hidden>
          {done ? <Icon name="check" size={18} /> : n}
        </span>
        <span className="cr-card-icon" aria-hidden>
          <Icon name={icon} size={20} />
        </span>
        <h3 id={"lt-" + layer}>{title}</h3>
        <span className="rc-layer-state">
          {done ? "Registrada" : "Sem registro"}
        </span>
      </div>
      {children}
    </section>
  );
}

function RecitalDetail({
  i,
  pres,
  onSaved,
  nav,
}: {
  i: IndicacaoDetalheServidor | IndicacaoGestaoServidor;
  pres: ApresentacaoRecitalServidor[];
  onSaved: () => void;
  nav: ReactNode;
}) {
  const reading = readingOfInd(i);
  const historico = "historico" in i ? i.historico : [];
  const pending = pres.filter((x) => x.preparacao !== "Realizada");
  const lk = readingLook(reading);
  const layered = layersOf(i, pres);
  const stamped = String(historico.length) + ":" + pending.length;
  const [openedAt, setOpenedAt] = useState<{ form: string; at: string }>();
  const isOpen = (form: string) =>
    openedAt?.form === form && openedAt.at === stamped;
  return (
    <div
      className="cr-reader rc-reader"
      aria-label={"Participação de " + i.pessoaNome}
    >
      {nav}
      <section className={`lr-card ca-sheet cr-sheet rc-sheet tone-${lk.tone}`}>
        <div className="ca-sheet-head">
          <span
            className="lr-avatar lr-avatar--lg ca-sheet-avatar cr-avatar"
            aria-hidden
          >
            {initials(i.pessoaNome)}
          </span>
          <div className="ca-sheet-id">
            <p className="cr-kicker">{editionOfInd(i)}</p>
            <h2 className="lr-profile-name">{i.pessoaNome}</h2>
            <p className="ca-sheet-sub">
              {i.descricaoJornada} · {i.nucleoNome}
            </p>
            <p className="ca-row-chips">
              <span className={`rc-pill tone-${lk.tone}`}>
                <Icon name={lk.icon} size={14} />
                <span>{reading}</span>
              </span>
            </p>
          </div>
          <LayerTrack done={layered} large />
        </div>
        <dl className="ca-quick cr-quick">
          <div className="tone-blue">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="person" size={18} />
            </span>
            <dt>Professor responsável</dt>
            <dd>{i.titularNome || "A atribuir"}</dd>
          </div>
          <div className="tone-yellow">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="campaign" size={18} />
            </span>
            <dt>Indicada em</dt>
            <dd>{dateLabel(i.criadaEm)}</dd>
          </div>
          <div className="tone-coral">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="edit_note" size={18} />
            </span>
            <dt>Docente autor</dt>
            <dd>{i.autorNome || "Autoria não registrada"}</dd>
          </div>
          <div className="tone-green">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="library_music" size={18} />
            </span>
            <dt>Repertório</dt>
            <dd>
              {pres.length
                ? plural(pres.length, "canção", "canções")
                : "Não registrado"}
            </dd>
          </div>
        </dl>
      </section>
      <p className="cr-note">
        <span className="cr-note-icon" aria-hidden>
          <Icon name="info" size={18} />
        </span>
        <span>
          <strong>Atenção formativa:</strong> a leitura favorável não confirma a
          participação. A confirmação depende da decisão da Coordenação, das
          condições conferidas e da resposta da família; a realização é
          registrada depois. Jornada {i.pessoaNome} · {i.descricaoJornada}: a leitura e o repertório
          pertencem a esta Jornada.
        </span>
      </p>

      <div className="cr-reader-grid">
        <div className="cr-reader-main">
          <div className="recital-layers lt-layers">
            <Layer
              layer="leitura"
              done={layered[0]}
              n={1}
              title="Leitura pedagógica do professor"
              icon="psychology_alt"
            >
              <p className="lt-reading">
                <span className={`rc-pill tone-${lk.tone}`}>
                  <Icon name={lk.icon} size={14} />
                  <span>{reading}</span>
                </span>
                <span className="lx-meta">
                  {i.leitura || "Leitura não informada"} · registrada pelo
                  professor, sem alteração pela Coordenação
                </span>
              </p>
              <div className="lg-pairs">
                <div>
                  <p className="ln-box-label">Objetivo da participação</p>
                  <p>{i.contribuicao || "Não registrado."}</p>
                </div>
                <div>
                  <p className="ln-box-label">Evidências</p>
                  <p>{i.evidencias || "Não registradas."}</p>
                </div>
                <div>
                  <p className="ln-box-label">Momento atual na Jornada</p>
                  <p>{i.momentoAtual || "Momento Atual não registrado."}</p>
                  {i.momentoVersao && (
                    <p className="lx-meta">
                      Momento Atual versão {i.momentoVersao}
                    </p>
                  )}
                </div>
                <div>
                  <p className="ln-box-label">
                    Cuidados informados pelo professor
                  </p>
                  <p>{i.cuidados || "Nenhum cuidado informado."}</p>
                </div>
              </div>
              <p className="lx-meta">
                {i.autorNome} · {dateLabel(i.criadaEm)}
              </p>
            </Layer>

            <Layer
              layer="decisao"
              done={layered[1]}
              n={2}
              title="Avaliação da Coordenação"
              icon="gavel"
            >
              <dl className="lt-dl">
                <div>
                  <dt>Decisão pedagógica</dt>
                  <dd>{i.decisao || "Em análise"}</dd>
                </div>
                <div>
                  <dt>Condições institucionais conferidas</dt>
                  <dd>{i.condicoes ? "Sim" : "Não"}</dd>
                </div>
              </dl>
              <p>{i.devolutiva || "Aguardando análise da Coordenação."}</p>
              {historico[0] && (
                <p className="lx-meta">
                  Última decisão: {historico[0].autorNome} ·{" "}
                  {dateLabel(historico[0].registradaEm)}
                </p>
              )}
              <div
                className={`lt-accomp ${reading === "Apto com acompanhamento" ? "is-needed" : ""}`}
              >
                <p className="ln-box-label">Acompanhamento necessário</p>
                {reading === "Apto com acompanhamento" ? (
                  <>
                    <p>
                      <strong>Indicado pelo professor:</strong>{" "}
                      {i.cuidados || "o professor não detalhou os cuidados."}
                    </p>
                    <p className="lx-meta">
                      Preparação para a participação; não é diagnóstico nem
                      encaminhamento ao Singular.
                    </p>
                  </>
                ) : (
                  <p>Sem acompanhamento específico indicado nesta leitura.</p>
                )}
              </div>
            </Layer>

            <Layer
              layer="familia"
              done={layered[2]}
              n={3}
              title="Resposta da família"
              icon="family_restroom"
            >
              <p>{i.familia || "Aguardando"}</p>
            </Layer>

            <Layer
              layer="confirmacao"
              done={layered[3]}
              n={4}
              title="Confirmação de participação"
              icon="how_to_reg"
            >
              <p>{i.participacao || "Não confirmada"}</p>
              <p className="lx-meta">
                Confirmar exige decisão favorável, condições conferidas e
                resposta aplicável da família.
              </p>
            </Layer>

            <Layer
              layer="preparacao"
              done={layered[4]}
              n={5}
              title="Repertório, formação e preparação"
              icon="queue_music"
            >
              {pres.length ? (
                pres.map((x) => {
                  const ok = x.duracao > 0 && x.duracao <= MAX_SECONDS;
                  return (
                    <article
                      key={x.id}
                      className="lt-piece"
                      data-presentation={x.id}
                    >
                      <p className="lt-piece-head">
                        <strong>{x.musica}</strong>
                        <span className="lt-duration">
                          {durationLabel(x.duracao)}
                        </span>
                      </p>
                      <p className="lx-meta">
                        {x.autoria}
                        {x.arranjo ? " · " + x.arranjo : ""}
                      </p>
                      <p className={`lt-limit ${ok ? "is-ok" : "is-over"}`}>
                        <Icon name={ok ? "done_all" : "warning"} size={16} />
                        {ok
                          ? "Dentro do limite de 3 minutos por canção"
                          : "Acima do limite de 3 minutos por canção"}
                      </p>
                      <dl className="lt-dl">
                        <div>
                          <dt>Formação</dt>
                          <dd>{x.formacao || "Não informada"}</dd>
                        </div>
                        <div>
                          <dt>Participantes</dt>
                          <dd>
                            {x.participantes
                              .map(
                                (pt) =>
                                  pt.pessoaNome +
                                  (pt.funcao ? ` (${pt.funcao})` : ""),
                              )
                              .join("; ")}
                          </dd>
                        </div>
                        <div>
                          <dt>Data da apresentação</dt>
                          <dd>{x.dataApresentacao || "A definir"}</dd>
                        </div>
                        <div>
                          <dt>Estágio de preparação</dt>
                          <dd>{x.preparacao || "Não informado"}</dd>
                        </div>
                      </dl>
                      {(x.acompanhamento || x.cuidados) && (
                        <p className="lx-meta">
                          {x.acompanhamento || ""}
                          {x.cuidados ? " · Cuidados: " + x.cuidados : ""}
                        </p>
                      )}
                      <p className="lx-meta">Versão {x.versao || 1}</p>
                    </article>
                  );
                })
              ) : (
                <p className="lr-empty-inline">
                  Repertório ainda não registrado. O professor prepara a
                  apresentação na P-07 depois da participação confirmada.
                </p>
              )}
            </Layer>

            <Layer
              layer="realizacao"
              done={layered[5]}
              n={6}
              title="Realização"
              icon="task_alt"
            >
              {pres.some((x) => x.preparacao === "Realizada") ? (
                pres
                  .filter((x) => x.preparacao === "Realizada")
                  .map((x) => {
                    const pt = x.participantes.find(
                      (m) => m.jornadaId === i.jornadaId,
                    );
                    return (
                      <p key={x.id}>
                        {x.musica} · apresentação realizada
                        {pt?.presenca ? " · participação: " + pt.presenca : ""}
                        {x.realizacao
                          ? ` · ${x.realizacao.autorNome} · ${x.realizacao.data}`
                          : ""}
                      </p>
                    );
                  })
              ) : (
                <p>Ainda não registrada.</p>
              )}
            </Layer>
          </div>
        </div>

        <aside
          className="cr-reader-side"
          aria-label="Decisão, realização e histórico"
        >
          <section
            className="lr-card cr-decision lt-decision"
            id="lt-decision"
            aria-labelledby="lt-decision-title"
          >
            <div className="cr-card-head">
              <span className="cr-card-icon tone-blue" aria-hidden>
                <Icon name="gavel" size={20} />
              </span>
              <h2 id="lt-decision-title">Avaliação e decisão da Coordenação</h2>
            </div>
            <p className="lk-note">
              A leitura do professor continua registrada. Favorável recomenda a
              participação; “Continuar em preparação” significa não participar
              desta edição, seguindo na Jornada. Família e confirmação são
              camadas próprias.
            </p>
            <dl className="rc-facts">
              <div>
                <dt>Decisão</dt>
                <dd>{i.decisao || "Em análise"}</dd>
              </div>
              <div>
                <dt>Família</dt>
                <dd>{i.familia || "Aguardando"}</dd>
              </div>
              <div>
                <dt>Participação</dt>
                <dd>{i.participacao || "Não confirmada"}</dd>
              </div>
            </dl>
            <button
              type="button"
              className="tv-btn tv-btn-primary rc-action"
              onClick={() => setOpenedAt({ form: "decision", at: stamped })}
            >
              <Icon name="rate_review" size={18} />
              Avaliar e decidir
            </button>
          </section>
          <Modal
            open={isOpen("decision")}
            onClose={() => setOpenedAt(undefined)}
            icon="gavel"
            eyebrow={i.pessoaNome + " · " + editionOfInd(i)}
            title="Avaliação e decisão da Coordenação"
            lead="Decisão, condições, resposta da família e confirmação são camadas próprias."
            closeLabel="Fechar avaliação e decisão"
            className="rc-modal"
          >
            <ExperienceDecisionForm
              i={i as unknown as Record<string, unknown>}
              onSaved={onSaved}
              recital
            />
          </Modal>
          {pending.length > 0 && i.participacao === "Confirmada" && (
            <>
              <section
                className="lr-card cr-decision rc-perform"
                aria-labelledby="lt-perform-title"
              >
                <div className="cr-card-head">
                  <span className="cr-card-icon tone-green" aria-hidden>
                    <Icon name="task_alt" size={20} />
                  </span>
                  <h2 id="lt-perform-title">Realização</h2>
                </div>
                <p className="lk-note">
                  {plural(
                    pending.length,
                    "apresentação aguarda",
                    "apresentações aguardam",
                  )}{" "}
                  o registro da realização e da presença.
                </p>
                <button
                  type="button"
                  className="tv-btn tv-btn-ghost rc-action"
                  onClick={() => setOpenedAt({ form: "perform", at: stamped })}
                >
                  <Icon name="task_alt" size={18} />
                  Registrar realização
                </button>
              </section>
              <Modal
                open={isOpen("perform")}
                onClose={() => setOpenedAt(undefined)}
                icon="task_alt"
                tone="green"
                eyebrow={i.pessoaNome + " · " + editionOfInd(i)}
                title="Registrar realização"
                lead="A realização não reescreve as outras camadas."
                closeLabel="Fechar registro de realização"
                className="rc-modal"
              >
                <div className="rc-perform-body">
                  {pending.map((x) => (
                    <div key={x.id}>
                      <p className="ln-box-label">{x.musica}</p>
                      <PerformanceForm
                        p={x as unknown as Record<string, unknown>}
                        onSaved={onSaved}
                      />
                    </div>
                  ))}
                </div>
              </Modal>
            </>
          )}
          <Fold
            id="lt-history-title"
            title="Histórico da participação"
            icon="history"
            count={historico.length + 1}
            tone="green"
          >
            <ol className="ls-history lk-history">
              {historico.map((t, n) => (
                <li key={n} className={n === 0 ? "is-current" : ""}>
                  <p className="ls-history-meta">
                    <time>{dateLabel(t.registradaEm)}</time>
                    <span>Decisão da Coordenação</span>
                  </p>
                  <p className="ls-history-author">{t.autorNome}</p>
                  <p className="lk-decision-line">
                    {t.mudancas.length
                      ? t.mudancas.join(" · ")
                      : "Sem mudança de estado"}
                  </p>
                  {t.devolutiva && (
                    <p className="lk-decision-line">
                      Justificativa: {t.devolutiva}
                    </p>
                  )}
                </li>
              ))}
              {pres.flatMap((x) =>
                x.versoes.map((ver, n) => (
                  <li key={x.id + n}>
                    <p className="ls-history-meta">
                      <time>Versão {ver.versao}</time>
                      <span>Repertório</span>
                    </p>
                    <p className="lk-decision-line">
                      {x.musica} · {durationLabel(x.duracao)} · {x.formacao} ·{" "}
                      {ver.autorNome}
                    </p>
                  </li>
                )),
              )}
              <li className={historico.length ? "" : "is-current"}>
                <p className="ls-history-meta">
                  <time>{dateLabel(i.criadaEm)}</time>
                  <span>Indicação do professor</span>
                </p>
                <p className="ls-history-author">{i.autorNome}</p>
                <p className="lk-decision-line">
                  {editionOfInd(i)} · leitura: {i.leitura || "não informada"}
                </p>
              </li>
            </ol>
          </Fold>
          <p className="rc-links">
            <PortalLink screen="C-05" params={{ j: i.jornadaId }} className="lr-link">
              Ver a Jornada completa <Icon name="north_east" size={16} />
            </PortalLink>
            <PortalLink
              screen="C-09"
              params={{ "item-experiences": i.id }}
              className="lr-link"
            >
              Ver em Experiências Musicais <Icon name="north_east" size={16} />
            </PortalLink>
          </p>
        </aside>
      </div>
    </div>
  );
}

/**
 * VC-10 · Edições do Recital (CT-11): criar, registrar realização, encerrar
 * e retificar depois do encerramento, com justificativa e valores anteriores.
 */
function EditionManager({
  edition: e,
  onSaved,
}: {
  edition?: EdicaoRecitalServidor | EdicaoRecitalDetalheServidor;
  onSaved: () => void;
}) {
  const historico = e && "historico" in e ? e.historico : [];
  return (
    <details className="lr-card lt-editions" id="lt-editions">
      <summary>
        <Icon name="event_note" size={20} />
        <strong>Edições do Recital</strong>
        <span className="lx-meta">criar, realizar, encerrar e retificar</span>
        <Icon name="expand_more" size={20} className="ln-chev" />
      </summary>
      <div className="lt-editions-body">
        {e && e.situacao !== "Encerrada" && (
          <section aria-labelledby="lt-ed-update">
            <h3 id="lt-ed-update">
              {e.nome} · {e.situacao}
            </h3>
            <p className="lx-meta">
              Alterações comuns valem até o encerramento. Encerrar exige a
              realização registrada; depois, só retificação com justificativa.
            </p>
            <RecordForm
              key={e.nome + ":" + e.versao}
              id={"edition-update:" + e.id + ":" + e.versao}
              submit="Conferir alteração da edição"
              reviewTitle="Conferir alteração da edição"
              initial={{
                period: e.periodo,
                place: e.local,
                action: "Salvar alterações",
              }}
              fields={[
                { name: "period", label: "Período", type: "text" },
                { name: "place", label: "Local", type: "text" },
                {
                  name: "action",
                  label: "Ação",
                  options:
                    e.situacao === "Em preparação"
                      ? ["Salvar alterações", "Registrar realização"]
                      : ["Salvar alterações", "Encerrar edição"],
                  required: true,
                },
                { name: "note", label: "Observação · opcional" },
              ]}
              onSubmit={async (v) => {
                await enviarApi(`/api/coordenacao/recital/edicoes/${e.id}/alteracao/`, {
                  chaveOperacao: novaChave(),
                  versaoEsperada: e.versao,
                  acao: v.action,
                  periodo: v.period,
                  local: v.place,
                  observacao: v.note || undefined,
                });
                onSaved();
              }}
            />
          </section>
        )}
        {e && e.situacao === "Encerrada" && (
          <section aria-labelledby="lt-ed-rectify">
            <h3 id="lt-ed-rectify">Retificação posterior ao encerramento</h3>
            <p className="lx-meta">
              A edição continua encerrada. A retificação registra a
              justificativa, a autoria e os valores anteriores; não exige
              autorização prévia da Direção, que acompanha.
            </p>
            <RecordForm
              key={e.nome + ":" + e.versao}
              id={"edition-rectify:" + e.id + ":" + e.versao}
              submit="Conferir retificação"
              reviewTitle="Conferir retificação da edição encerrada"
              initial={{ period: e.periodo, place: e.local }}
              fields={[
                { name: "period", label: "Período corrigido", type: "text" },
                { name: "place", label: "Local corrigido", type: "text" },
                {
                  name: "justification",
                  label: "Justificativa da retificação",
                  required: true,
                },
              ]}
              onSubmit={async (v) => {
                await enviarApi(`/api/coordenacao/recital/edicoes/${e.id}/retificacao/`, {
                  chaveOperacao: novaChave(),
                  versaoEsperada: e.versao,
                  periodo: v.period,
                  local: v.place,
                  justificativa: v.justification,
                });
                onSaved();
              }}
            />
          </section>
        )}
        {e && historico.length > 0 && (
          <ol className="ls-history lk-history lt-edition-history">
            {[...historico].reverse().map((h, n) => (
              <li key={"h" + n}>
                <p className="ls-history-meta">
                  <time>{dateLabel(h.registradoEm.slice(0, 10))}</time>
                  <span>{h.acao}</span>
                </p>
                <p className="ls-history-author">{h.autorNome}</p>
                {h.texto && <p className="lk-decision-line">{h.texto}</p>}
              </li>
            ))}
          </ol>
        )}
        <section aria-labelledby="lt-ed-new">
          <h3 id="lt-ed-new">Nova edição</h3>
          <p className="lx-meta">
            Uma nova edição não substitui as anteriores e não é criada por
            núcleo.
          </p>
          <RecordForm
            id="edition-create"
            submit="Conferir nova edição"
            reviewTitle="Conferir nova edição do Recital"
            fields={[
              {
                name: "name",
                label: "Identificação da edição",
                type: "text",
                required: true,
              },
              { name: "period", label: "Período", type: "text" },
              { name: "place", label: "Local", type: "text" },
            ]}
            onSubmit={async (v) => {
              await enviarApi("/api/coordenacao/recital/edicoes/", {
                chaveOperacao: novaChave(),
                nome: v.name,
                periodo: v.period || undefined,
                local: v.place || undefined,
              });
              onSaved();
            }}
          />
        </section>
      </div>
    </details>
  );
}
