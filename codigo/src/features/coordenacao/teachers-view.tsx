"use client";
/**
 * C-04 · Professores no padrão leve (09/12/2026), ligado ao servidor
 * (`GET /api/coordenacao/professores/`, `/apoio/` e `/transicoes/`).
 *
 * Escopo estrito pelos núcleos vigentes da sessão; nunca ranqueia nem
 * compara docentes.
 */
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import { today } from "@/domain/records";
import { shortDay } from "@/domain/people";
import type {
  ItemFilaServidor,
  ProfessorCoordenacaoServidor,
  TransicaoCoordenacaoServidor,
} from "@/domain/coordenacao-servidor";
import {
  useFilaCoordenacao,
  useProfessoresCoordenacao,
  useTransicoesCoordenacao,
} from "./servidor";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { ScreenHero } from "@/features/institutional/screen-hero";
import {
  ChartCard,
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import { DonutChart, type ToneDatum } from "@/components/organisms/charts";
import { AdjustButton, AdjustPanel, Fold, Pages } from "./registry-ui";

const initial = {
  query: "",
  filters: {} as Record<string, string>,
  page: 1,
  sort: "Nome (A–Z)",
};
const teacherInitials = (n: string) =>
  initials(n.replace(/^Prof(\(a\)|ª|\.)?\s*/, ""));

const uniq = (xs: string[]) => [...new Set(xs)];
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const SHARE_TONES: ToneDatum["tone"][] = ["blue", "coral", "yellow", "green"];

const shares = (values: string[], other: string): ToneDatum[] => {
  const counts = new Map<string, number>();
  for (const x of values) counts.set(x, (counts.get(x) || 0) + 1);
  const sorted = [...counts.entries()].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "pt-BR"),
  );
  const top = sorted.slice(0, 4).map(([label, value], i) => ({
    key: label,
    label,
    value,
    tone: SHARE_TONES[i],
  }));
  const rest = sorted.slice(4).reduce((n, [, v]) => n + v, 0);
  return rest
    ? [...top, { key: "outros", label: other, value: rest, tone: "neutral" }]
    : top;
};

const totalFollowOf = (t: ProfessorCoordenacaoServidor) =>
  t.acompanhamentos.apoiosAbertos +
  t.acompanhamentos.relatoriosEmAnalise +
  t.acompanhamentos.inconsistenciasAbertas +
  t.acompanhamentos.singularAtivos;

export function TeachersView() {
  const profLeitura = useProfessoresCoordenacao();
  const apoioLeitura = useFilaCoordenacao();
  const transLeitura = useTransicoesCoordenacao();
  const q = useSearchParams();
  const draft = useDraft("collection:teachers", initial);
  const v = { ...initial, ...draft.value };
  const f = v.filters || {};
  const [adjust, setAdjust] = useState(false);

  const refToday = profLeitura.dados?.dataReferencia || today;
  const teachersList = [...(profLeitura.dados?.professores ?? [])].sort(
    (a, b) => a.nome.localeCompare(b.nome, "pt-BR"),
  );
  const allJourneys = teachersList.flatMap((t) => t.jornadas);
  const apoios = apoioLeitura.dados ?? [];
  const transicoes = transLeitura.dados?.transicoes ?? [];

  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const setFilter = (key: string, value: string) =>
    set({
      filters: {
        ...f,
        [key]: value === "Todas" || value === "Todos" ? "" : value,
      },
    });
  const query = searchText(v.query);
  const rows = teachersList
    .filter((t) => {
      return (
        searchText(t.nome).includes(query) &&
        (!f.instrument || t.jornadas.some((j) => j.descricao === f.instrument)) &&
        (!f.nucleus || t.jornadas.some((j) => j.nucleoNome === f.nucleus))
      );
    })
    .sort((a, b) =>
      v.sort === "Nome (Z–A)"
        ? b.nome.localeCompare(a.nome, "pt-BR")
        : a.nome.localeCompare(b.nome, "pt-BR"),
    );
  const slice = pageSlice(rows, v.page, 20);

  const allFollow = teachersList.reduce((n, t) => n + totalFollowOf(t), 0);
  const allGuidance = teachersList.reduce(
    (n, t) => n + t.acompanhamentos.orientacoesAguardandoRetorno,
    0,
  );
  const team: {
    label: string;
    value: number;
    note: string;
    icon: string;
    tone: Tone;
  }[] = [
    {
      label: "Professores",
      value: teachersList.length,
      note: "Com Jornadas sob responsabilidade",
      icon: "groups",
      tone: "blue",
    },
    {
      label: "Jornadas",
      value: allJourneys.length,
      note: plural(uniq(allJourneys.map((j) => j.nucleoNome)).length, "núcleo", "núcleos"),
      icon: "school",
      tone: "green",
    },
    {
      label: "Acompanhamentos",
      value: allFollow,
      note: "Em aberto nas carteiras",
      icon: "assignment_late",
      tone: "coral",
    },
    {
      label: "Orientações",
      value: allGuidance,
      note: "Aguardando retorno",
      icon: "lightbulb",
      tone: "yellow",
    },
  ];
  const chosen = q.get("prof");
  const selectedTeacher =
    teachersList.find((t) => t.nome === chosen || t.id === chosen) ||
    slice.rows[0] ||
    null;

  return (
    <div className="lr-page lr-page--teachers ct-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Professores"
        lead="Vínculos, carteiras e acompanhamentos pedagógicos da equipe docente."
      >
        <p className="dv-hero-period">
          <Icon name="groups" size={16} />
          <span>
            {plural(teachersList.length, "professor", "professores")} com Jornadas
          </span>
        </p>
      </ScreenHero>

      <section
        className="dv-kpis ch-kpis ct-kpis"
        aria-label="Resumo da equipe"
      >
        {team.map((k) => (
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

      <section className="dv-section" aria-labelledby="ct-charts">
        <SectionHead
          id="ct-charts"
          icon="insights"
          tone="blue"
          title="Como estão as Jornadas da equipe"
        />
        <div className="ch-panels ct-panels">
          <ChartCard
            id="ct-ch-nucleus"
            tone="blue"
            title="Jornadas por núcleo"
            sub={plural(allJourneys.length, "Jornada", "Jornadas")}
          >
            <DonutChart
              caption="Jornadas por núcleo"
              data={shares(allJourneys.map((j) => j.nucleoNome), "Outros núcleos")}
              centerLabel="Jornadas"
            />
          </ChartCard>
          <ChartCard
            id="ct-ch-mod"
            tone="coral"
            title="Jornadas por modalidade"
            sub={plural(
              uniq(allJourneys.map((j) => j.descricao)).length,
              "modalidade",
              "modalidades",
            )}
          >
            <DonutChart
              caption="Jornadas por modalidade"
              data={shares(
                allJourneys.map((j) => j.descricao),
                "Outras modalidades",
              )}
              centerLabel="Jornadas"
            />
          </ChartCard>
        </div>
      </section>

      <div className="lr-layout">
        <section className="lr-list ct-board" aria-labelledby="lr-list-title">
          <div
            className="lr-filters ct-filters"
            role="group"
            aria-label="Filtros de professores"
          >
            <div className="ct-search-row">
              <label className="lq-search lr-search ct-search">
                <Icon name="search" size={20} />
                <input
                  type="search"
                  aria-label="Buscar professor"
                  placeholder="Buscar professor..."
                  value={v.query}
                  onChange={(e) => set({ query: e.target.value })}
                />
              </label>
              <AdjustButton
                open={adjust}
                controls="ct-adjust-panel"
                onToggle={() => setAdjust((o) => !o)}
              />
            </div>
            <AdjustPanel
              id="ct-adjust-panel"
              open={adjust}
              groups={[
                {
                  key: "instrument",
                  title: "Modalidade",
                  icon: "music_note",
                  all: "Todas",
                  value: f.instrument || "Todas",
                  options: uniq(allJourneys.map((j) => j.descricao)).sort(),
                  pick: (x: string) => setFilter("instrument", x),
                },
                {
                  key: "nucleus",
                  title: "Núcleo",
                  icon: "school",
                  all: "Todos",
                  value: f.nucleus || "Todos",
                  options: uniq(allJourneys.map((j) => j.nucleoNome)).sort(),
                  pick: (x: string) => setFilter("nucleus", x),
                },
                {
                  key: "sort",
                  title: "Ordenar por",
                  icon: "sort_by_alpha",
                  all: "",
                  value: v.sort,
                  options: ["Nome (A–Z)", "Nome (Z–A)"],
                  pick: (x: string) => set({ sort: x }),
                },
              ]}
            />
          </div>
          <p className="lr-list-head">
            <span id="lr-list-title" className="d-only">
              Professores
            </span>
            <span className="m-only lr-list-title-m">
              Outros docentes da equipe
            </span>
            <span>
              Exibindo {slice.rows.length} de {slice.total}
            </span>
          </p>
          {slice.rows.map((t) => {
            const js = t.jornadas;
            const openCount = totalFollowOf(t);
            const guidanceCount = t.acompanhamentos.orientacoesAguardandoRetorno;
            const mods = uniq(js.map((j) => j.descricao));
            const isSel = selectedTeacher?.id === t.id;
            return (
              <article
                key={t.id}
                className={`lr-row ${isSel ? "is-selected" : ""}`}
                data-teacher={t.nome}
              >
                <span className="lr-avatar" aria-hidden>
                  {teacherInitials(t.nome)}
                </span>
                <div className="lr-row-main">
                  <h2>{t.nome}</h2>
                  <p className="lr-row-sub">
                    {mods.join(" · ")}
                    <span className="m-only">
                      {" "}
                      · {js.length} {js.length === 1 ? "Jornada" : "Jornadas"}
                    </span>
                  </p>
                  <p className="lr-row-tags d-only">
                    <span className="lr-tag">
                      {js.length} {js.length === 1 ? "Jornada" : "Jornadas"} na
                      carteira
                    </span>
                    {openCount > 0 && (
                      <span className="lr-tag tone-secondary">
                        {openCount}{" "}
                        {openCount === 1 ? "acompanhamento" : "acompanhamentos"}
                      </span>
                    )}
                    {guidanceCount > 0 && (
                      <span className="lr-tag tone-primary">
                        {guidanceCount}{" "}
                        {guidanceCount === 1
                          ? "orientação aguardando retorno"
                          : "orientações aguardando retorno"}
                      </span>
                    )}
                    {!openCount && !guidanceCount && (
                      <span className="lr-tag tone-neutral">
                        Sem acompanhamentos em aberto
                      </span>
                    )}
                  </p>
                </div>
                {isSel ? (
                  <span className="lr-selected" aria-current="true">
                    <Icon name="check_circle" size={16} />
                    Selecionado
                  </span>
                ) : (
                  <PortalLink
                    screen="C-04"
                    params={{ prof: t.nome }}
                    className="lr-open"
                  >
                    Ver professor
                    <Icon name="chevron_right" size={18} />
                  </PortalLink>
                )}
              </article>
            );
          })}
          {!slice.total && (
            <p className="lr-empty">Nenhum resultado para esta busca.</p>
          )}
          <Pages
            {...slice}
            label="professores"
            onPage={(n) => draft.save({ ...v, page: n })}
          />
        </section>
        {selectedTeacher && (
          <TeacherDetail
            key={selectedTeacher.id}
            teacher={selectedTeacher}
            refToday={refToday}
            apoios={apoios}
            transicoes={transicoes}
          />
        )}
      </div>
    </div>
  );
}

function TeacherDetail({
  teacher,
  refToday,
  apoios,
  transicoes,
}: {
  teacher: ProfessorCoordenacaoServidor;
  refToday: string;
  apoios: ItemFilaServidor[];
  transicoes: TransicaoCoordenacaoServidor[];
}) {
  const [filter, setFilter] = useState("");
  const [all, setAll] = useState(false);
  const name = teacher.nome;
  const journeys = teacher.jornadas;
  const journeyIds = new Set(journeys.map((j) => j.id));
  const followApoios = apoios.filter(
    (s) =>
      journeyIds.has(s.jornadaId) &&
      !["Concluído", "Cancelado"].includes(s.situacao),
  );
  const guidanceCount = teacher.acompanhamentos.orientacoesAguardandoRetorno;
  const totalOpen = totalFollowOf(teacher);

  const groupsMap = new Map<string, typeof journeys>();
  for (const j of journeys) {
    const k = `${j.descricao} · ${j.nucleoNome}`;
    groupsMap.set(k, [...(groupsMap.get(k) || []), j]);
  }
  const groups = [...groupsMap.entries()];

  const teacherTrans = transicoes.filter(
    (tr) => tr.professorNovo.nome === name || tr.professorAnterior?.nome === name,
  );
  const journeyById = (id: string) => journeys.find((j) => j.id === id);

  const shown = journeys.filter((j) =>
    searchText(j.pessoaNome + " " + j.descricao).includes(searchText(filter)),
  );
  const visible = all || filter ? shown : shown.slice(0, 5);

  return (
    <div className="lr-detail" aria-label={"Professor selecionado: " + name}>
      <section className="lr-card lr-profile">
        <div className="lr-profile-id">
          <span className="lr-avatar lr-avatar--lg" aria-hidden>
            {teacherInitials(name)}
          </span>
          <div>
            <h2 className="lr-profile-name">{name}</h2>
            <p className="lr-row-sub">
              {uniq(journeys.map((j) => j.descricao)).join(" · ")}
            </p>
          </div>
        </div>
        <dl className="lr-stats">
          <div>
            <dt>Jornadas sob responsabilidade</dt>
            <dd>{journeys.length}</dd>
          </div>
          <div className="tone-secondary">
            <dt>Acompanhamentos em aberto</dt>
            <dd>{totalOpen}</dd>
          </div>
          <div className="tone-primary">
            <dt>Orientações aguardando retorno</dt>
            <dd>{guidanceCount}</dd>
          </div>
        </dl>
      </section>

      <Fold
        id="lr-links"
        title="Vínculos pedagógicos na Larmonia"
        icon="hub"
        tone="primary"
      >
        <ul className="lr-items">
          {groups.map(([k, js]) => (
            <li key={k}>
              <div>
                <strong>{k}</strong>
                <small>
                  {js.length} {js.length === 1 ? "Jornada" : "Jornadas"} ·{" "}
                  {uniq(js.flatMap((j) => j.formatosAula)).join(", ") ||
                    "Sem aulas previstas"}
                </small>
              </div>
            </li>
          ))}
        </ul>
        <p className="lr-note">
          <Icon name="info" size={16} />
          Modalidades com Jornadas sob responsabilidade do professor. Outras
          habilitações não constam nesta base.
        </p>
      </Fold>

      <Fold
        id="lr-follow"
        title="Acompanhamentos e pendências pedagógicas"
        icon="assignment_late"
        tone="secondary"
        count={totalOpen}
        mobileOpen
      >
        {followApoios.length ? (
          <ul className="lr-items">
            {followApoios.map((x) => {
              const j = journeyById(x.jornadaId);
              return (
                <li key={x.id} className="lr-follow">
                  <div>
                    <strong>
                      {x.assunto} · {j?.pessoaNome || x.pessoaNome} (
                      {j?.descricao || x.descricao})
                    </strong>
                    <small>
                      {x.situacao}
                      {x.prazo ? " · Prazo: " + dateLabel(x.prazo) : ""}
                    </small>
                  </div>
                  <PortalLink
                    screen="C-03"
                    params={{ j: x.jornadaId, s: x.id }}
                    className="lr-link"
                  >
                    Abrir apoio
                    <Icon name="north_east" size={16} />
                  </PortalLink>
                </li>
              );
            })}
          </ul>
        ) : totalOpen > 0 ? (
          <p className="lr-empty-inline">
            {teacher.acompanhamentos.relatoriosEmAnalise > 0 &&
              `${teacher.acompanhamentos.relatoriosEmAnalise} relatório(s) em análise · `}
            {teacher.acompanhamentos.inconsistenciasAbertas > 0 &&
              `${teacher.acompanhamentos.inconsistenciasAbertas} inconsistência(s) aberta(s) · `}
            {teacher.acompanhamentos.singularAtivos > 0 &&
              `${teacher.acompanhamentos.singularAtivos} acompanhamento(s) Singular ativo(s)`}
          </p>
        ) : (
          <p className="lr-empty-inline">
            Nenhum acompanhamento em aberto nas Jornadas deste professor.
          </p>
        )}
        <p className="lr-note">
          <Icon name="info" size={16} />
          Registros das filas pedagógicas compartilhadas com a Coordenação.
        </p>
      </Fold>

      <Fold
        id="lr-carteira"
        title={`Carteira de Jornadas (${journeys.length})`}
        icon="school"
        tone="green"
        meta="Consulta institucional sob visão da Coordenação"
      >
        <label className="lq-search lr-search lr-search--sm">
          <Icon name="search" size={18} />
          <input
            type="search"
            aria-label="Filtrar aluno na carteira"
            placeholder="Filtrar aluno na carteira..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </label>
        <ul className="lr-items lr-journeys">
          {visible.map((j) => {
            const apoioAberto = followApoios.find((a) => a.jornadaId === j.id);
            return (
              <li key={j.id} data-journey={j.id}>
                <span className="lr-avatar lr-avatar--sm" aria-hidden>
                  {initials(j.pessoaNome)}
                </span>
                <div>
                  <strong>{j.pessoaNome}</strong>
                  <small>
                    {j.descricao} · {j.nucleoNome}
                    {j.proximaAula
                      ? ` · Próxima aula: ${shortDay(j.proximaAula.data)}, ${j.proximaAula.horaInicio}`
                      : ""}
                  </small>
                  {apoioAberto && (
                    <span className="lr-tag tone-secondary">
                      {apoioAberto.assunto}: {apoioAberto.situacao}
                    </span>
                  )}
                </div>
                <PortalLink
                  screen="C-05"
                  params={{ j: j.id }}
                  className="lr-link"
                >
                  Ver Jornada
                  <Icon name="north_east" size={16} />
                </PortalLink>
              </li>
            );
          })}
          {!shown.length && (
            <li className="lr-empty-inline">Nenhum aluno com esse nome.</li>
          )}
        </ul>
        {!filter && shown.length > 5 && (
          <button
            type="button"
            className="lq-link lr-more"
            aria-expanded={all}
            onClick={() => setAll(!all)}
          >
            {all
              ? "Mostrar menos"
              : `Exibir todas as ${shown.length} Jornadas da carteira`}
            <Icon name={all ? "expand_less" : "expand_more"} size={18} />
          </button>
        )}
      </Fold>

      {teacherTrans.length > 0 && (
        <Fold
          id="lr-transitions"
          title="Transições registradas"
          icon="swap_horiz"
          tone="primary"
          count={teacherTrans.length}
        >
          <ul className="lr-items">
            {teacherTrans.map((tr) => {
              const definitive = tr.tipo === "Troca definitiva";
              const left =
                definitive &&
                tr.professorAnterior?.nome === name &&
                tr.professorNovo.nome !== name;
              const ended = left || (!definitive && !!tr.fim && tr.fim < refToday);
              return (
                <li key={tr.id + (left ? "-from" : "")}>
                  <div>
                    <strong>
                      {tr.tipo} · {tr.pessoaNome} ({tr.descricao})
                    </strong>
                    <small>
                      {definitive
                        ? left
                          ? `Jornada transferida para ${tr.professorNovo.nome} em ${dateLabel(tr.inicio)}`
                          : `Recebida de ${tr.professorAnterior?.nome || "professor não informado"} em ${dateLabel(tr.inicio)}`
                        : `Com ${tr.professorNovo.nome} de ${dateLabel(tr.inicio)}${tr.fim ? " até " + dateLabel(tr.fim) : ""}`}
                      {ended
                        ? " · Vínculo encerrado, preservado no histórico"
                        : ""}
                    </small>
                  </div>
                  <PortalLink
                    screen="C-14"
                    params={{ j: tr.jornadaId }}
                    className="lr-link"
                  >
                    Ver transição
                    <Icon name="north_east" size={16} />
                  </PortalLink>
                </li>
              );
            })}
          </ul>
        </Fold>
      )}
    </div>
  );
}
