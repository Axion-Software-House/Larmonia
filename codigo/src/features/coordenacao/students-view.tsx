"use client";
/**
 * C-05 · Alunos no padrão leve (09/12/2026), irmã da C-04: painel com a
 * logo, números das Jornadas, núcleos e Momento Atual em gráficos, barra de
 * busca e filtros, lista num cartão e cada Jornada num cartão colorido.
 * Estilos em `ct-coordenacao-professores.css` (comum à C-04) e
 * `ca-coordenacao-alunos.css`.
 *
 * Localiza a pessoa e distingue suas Jornadas. Fonte funcional:
 * - Jornadas: `people` (cada registro é uma matrícula em uma modalidade);
 * - pessoa: só pelo identificador explícito `personRef` (campo que virá do
 *   Emusys). Sem ele, cada Jornada é uma pessoa própria. Nunca pelo nome;
 * - professor: `currentTeacher` (fonte única de titularidade, a mesma da
 *   Jornada completa e das telas P), com o histórico de trocas definitivas;
 * - Momento Atual: `registeredMoment` (só registros; sem registro, ausência);
 * - acompanhamentos: `followUps` e `openGuidance` (registros reais).
 * Não existe nível global da pessoa: cada Jornada mostra só o que é dela.
 * Dados administrativos não são editados aqui. A Jornada completa continua na
 * mesma rota com `?j=` (consulta institucional já existente).
 */
import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { people } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { nucleusOf } from "@/domain/guidance";
import { dateLabel } from "@/domain/selectors";
import {
  registeredMoment,
  isTestRecord,
  teacherHistory,
  followUps,
  groupPeople,
  journeyTeacher,
  lessonKinds,
  nextLesson,
  shortDay,
  type PersonGroup,
} from "@/domain/people";
import type { Person } from "@/domain/models";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { ScreenHero } from "@/features/institutional/screen-hero";
import {
  ChartCard,
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import {
  DonutChart,
  RingGauge,
  type ToneDatum,
} from "@/components/organisms/charts";
import { Pages, Pill } from "./registry-ui";

const initial = {
  query: "",
  filters: {} as Record<string, string>,
  page: 1,
  sort: "Nome (A–Z)",
};
const uniq = (xs: string[]) => [...new Set(xs)];
const modalityIcon = (p: Person) =>
  /IM[123]/.test(p.nucleus)
    ? "child_care"
    : p.instrument === "Canto"
      ? "mic"
      : p.instrument === "Bateria"
        ? "graphic_eq"
        : /Piano|Teclado/.test(p.instrument)
          ? "piano"
          : "music_note";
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
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
/** Inicial do nome, sem acento (Ítalo → I). */
const letterOf = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .charAt(0)
    .toUpperCase();
const journeysLabel = (n: number) =>
  n + (n === 1 ? " Jornada" : " Jornadas") + " Musica" + (n === 1 ? "l" : "is");

export function StudentsView() {
  const { state } = usePortal();
  const q = useSearchParams();
  const draft = useDraft("collection:directory-C-05", initial);
  const v = { ...initial, ...draft.value };
  const f = v.filters || {};
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const setFilter = (key: string, value: string) =>
    set({
      filters: {
        ...f,
        [key]: value === "Todas" || value === "Todos" ? "" : value,
      },
    });
  // Registros de teste (Jornadas fictícias da demonstração) ficam fora da
  // experiência institucional; só aparecem com `?registros=teste` (QA).
  const tests = q.get("registros") === "teste";
  const base = people.filter((p) => tests || !isTestRecord(p));
  const groups = groupPeople(base);
  const query = searchText(v.query);
  // A pessoa entra no resultado quando alguma de suas Jornadas atende a
  // busca e aos filtros; cada Jornada continua separada no detalhe.
  const match = (p: Person) =>
    searchText(
      [p.name, p.instrument, p.nucleus, journeyTeacher(state, p)].join(" "),
    ).includes(query) &&
    (!f.nucleus || nucleusOf(p) === f.nucleus) &&
    (!f.instrument || p.instrument === f.instrument) &&
    (!f.teacher || journeyTeacher(state, p) === f.teacher);
  // Índice de letras: com centenas de alunos, pula direto para a inicial.
  const found = groups.filter((g) => g.journeys.some(match));
  const present = new Set(found.map((g) => letterOf(g.name)));
  const rows = found
    .filter((g) => !f.letter || letterOf(g.name) === f.letter)
    // Registros de teste da demonstração ficam depois das matrículas da base.
    .sort(
      (a, b) =>
        Number(a.journeys.every(isTestRecord)) -
          Number(b.journeys.every(isTestRecord)) ||
        (v.sort === "Nome (Z–A)"
          ? b.name.localeCompare(a.name, "pt-BR")
          : a.name.localeCompare(b.name, "pt-BR")),
    );
  const slice = pageSlice(rows, v.page, 20);
  // Troca de aluno sem navegar: só o painel da direita muda. O endereço
  // ganha `?a=` por replaceState, para o link continuar valendo.
  const [picked, setPicked] = useState<string | null>(q.get("a"));
  const detailRef = useRef<HTMLDivElement>(null);
  const pick = (key: string) => {
    setPicked(key);
    const url = new URL(window.location.href);
    url.searchParams.set("a", key);
    window.history.replaceState(window.history.state, "", url);
    requestAnimationFrame(() => {
      const box = detailRef.current;
      if (!box) return;
      const top = box.getBoundingClientRect().top;
      if (top < 80 || top > window.innerHeight * 0.6)
        box.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };
  const chosen = picked;
  const selected =
    groups.find((g) => g.key === chosen) || slice.rows[0] || undefined;
  // Números das Jornadas da base (registros reais; sem nível global).
  const withMoment = base.filter((p) => registeredMoment(state, p.id)).length;
  const withTeacher = base.filter((p) => journeyTeacher(state, p)).length;
  const withOpen = base.filter((p) => followUps(state, p).length).length;
  const singular = base.filter(
    (p) => state.professor.singular[p.id]?.active,
  ).length;
  const kpis: {
    label: string;
    value: number;
    note: string;
    icon: string;
    tone: Tone;
  }[] = [
    {
      label: "Alunos",
      value: groups.length,
      note: "Pessoas na base",
      icon: "groups",
      tone: "blue",
    },
    {
      label: "Jornadas",
      value: base.length,
      note: plural(uniq(base.map(nucleusOf)).length, "núcleo", "núcleos"),
      icon: "fork_right",
      tone: "green",
    },
    {
      label: "Com acompanhamento",
      value: withOpen,
      note: "Jornadas com pendência aberta",
      icon: "flag",
      tone: "coral",
    },
    {
      label: "Núcleo Singular",
      value: singular,
      note: "Acompanhamentos ativos",
      icon: "diversity_3",
      tone: "yellow",
    },
  ];
  return (
    <div className="lr-page lr-page--students ct-page ca-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Alunos"
        lead="Alunos e suas Jornadas Musicais, cada uma com o próprio percurso."
      >
        <p className="dv-hero-period">
          <Icon name="groups" size={16} />
          <span>
            {plural(groups.length, "pessoa", "pessoas")} ·{" "}
            {plural(base.length, "Jornada", "Jornadas")} na base
          </span>
        </p>
      </ScreenHero>

      {tests && (
        <p className="lr-test-notice" role="note">
          <Icon name="science" size={18} />
          Exibindo registros de teste da demonstração e do QA. Eles não são
          matrículas reais.
        </p>
      )}

      <section
        className="dv-kpis ch-kpis ct-kpis"
        aria-label="Resumo dos alunos"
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

      <section className="dv-section" aria-labelledby="ca-charts">
        <SectionHead
          id="ca-charts"
          icon="insights"
          tone="blue"
          title="Como estão as Jornadas"
        />
        <div className="ch-panels ct-panels">
          <ChartCard
            id="ca-ch-nucleus"
            tone="blue"
            title="Jornadas por núcleo"
            sub={plural(base.length, "Jornada", "Jornadas")}
          >
            <DonutChart
              caption="Jornadas por núcleo"
              data={shares(base.map(nucleusOf), "Outros núcleos")}
              centerLabel="Jornadas"
            />
          </ChartCard>
          <ChartCard
            id="ca-ch-records"
            tone="green"
            title="Registros das Jornadas"
            sub="O que já está registrado em cada Jornada"
          >
            <div className="ca-rings">
              <RingGauge
                value={withMoment}
                total={base.length}
                label="Momento Atual"
                sub="registrado"
                tone="yellow"
                detail={plural(
                  base.length - withMoment,
                  "Jornada sem registro",
                  "Jornadas sem registro",
                )}
              />
              <RingGauge
                value={withTeacher}
                total={base.length}
                label="Professor"
                sub="definido"
                tone="blue"
                detail={plural(
                  base.length - withTeacher,
                  "sem professor informado",
                  "sem professor informado",
                )}
              />
            </div>
          </ChartCard>
        </div>
      </section>

      <section
        className="lr-filters ct-filters ca-toolbar"
        aria-label="Filtros de alunos"
      >
        <label className="lq-search lr-search ct-search">
          <Icon name="search" size={20} />
          <input
            type="search"
            aria-label="Buscar aluno, modalidade ou professor"
            placeholder="Buscar aluno por nome..."
            value={v.query}
            onChange={(e) => set({ query: e.target.value })}
          />
        </label>
        <div className="lr-pills">
          <Pill
            label="Núcleo"
            value={f.nucleus || "Todos"}
            options={["Todos", ...uniq(base.map(nucleusOf)).sort()]}
            onChange={(x) => setFilter("nucleus", x)}
          />
          <Pill
            label="Modalidade"
            value={f.instrument || "Todas"}
            options={["Todas", ...uniq(base.map((p) => p.instrument)).sort()]}
            onChange={(x) => setFilter("instrument", x)}
          />
          <Pill
            label="Professor"
            value={f.teacher || "Todos"}
            options={[
              "Todos",
              ...uniq(base.map((p) => journeyTeacher(state, p)))
                .filter(Boolean)
                .sort((a, b) => a.localeCompare(b, "pt-BR")),
            ]}
            onChange={(x) => setFilter("teacher", x)}
          />
          <Pill
            label="Ordenar por"
            shown="Ordenar"
            value={v.sort}
            options={["Nome (A–Z)", "Nome (Z–A)"]}
            onChange={(x) => set({ sort: x })}
          />
        </div>
      </section>

      <div className="lr-layout">
        <section
          className="lr-list ct-board ca-board"
          aria-labelledby="lr-list-title"
        >
          <div className="ca-list-top">
            <p className="lr-list-head">
              <span id="lr-list-title" className="d-only">
                Alunos cadastrados
              </span>
              <span className="m-only lr-list-title-m">Outros alunos</span>
              <span>
                Exibindo {slice.rows.length} de {slice.total}
              </span>
            </p>
            <div
              className="ca-letters"
              role="group"
              aria-label="Ir para a inicial do nome"
            >
              <button
                type="button"
                className="ca-letter is-all"
                aria-pressed={!f.letter}
                onClick={() => set({ filters: { ...f, letter: "" } })}
              >
                Todos
              </button>
              {LETTERS.map((l) => (
                <button
                  key={l}
                  type="button"
                  className="ca-letter"
                  aria-pressed={f.letter === l}
                  aria-label={"Alunos com inicial " + l}
                  disabled={!present.has(l)}
                  onClick={() =>
                    set({
                      filters: { ...f, letter: f.letter === l ? "" : l },
                    })
                  }
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          {/* Só as linhas rolam: a barra fica dentro do cartão. */}
          <div className="ca-list-scroll">
            {slice.rows.map((g) => {
              const isSel = g.key === selected?.key;
              const open = g.journeys.flatMap((p) => followUps(state, p));
              return (
                <article
                  key={g.key}
                  className={`lr-row ca-row ${isSel ? "is-selected" : ""}`}
                  data-person={g.key}
                >
                  <span
                    className={`lr-avatar ca-avatar tone-${journeyTone(g.journeys[0])}`}
                    aria-hidden
                  >
                    {initials(g.name)}
                  </span>
                  <div className="lr-row-main">
                    <h2>
                      {g.name}
                      {g.journeys.every(isTestRecord) && (
                        <span className="lr-tag lr-test">
                          Registro de teste
                        </span>
                      )}
                    </h2>
                    <p className="ca-row-chips">
                      {g.journeys.map((p) => (
                        <span
                          key={p.id}
                          className={`ca-chip tone-${journeyTone(p)}`}
                          title={p.nucleus}
                        >
                          <Icon name={modalityIcon(p)} size={14} />
                          {p.instrument}
                        </span>
                      ))}
                    </p>
                    <p className="ca-row-teacher">
                      <Icon name="person" size={14} />
                      <span>
                        {uniq(
                          g.journeys.map(
                            (p) =>
                              journeyTeacher(state, p) ||
                              "professor não informado",
                          ),
                        ).join(" · ")}
                      </span>
                    </p>
                    {open.length > 0 && (
                      <p className="lr-row-tags">
                        <span className="lr-tag tone-secondary">
                          <Icon name="flag" size={14} />
                          {open.length}{" "}
                          {open.length === 1
                            ? "acompanhamento"
                            : "acompanhamentos"}
                        </span>
                      </p>
                    )}
                  </div>
                  {isSel ? (
                    <span
                      className="lr-selected ca-selected"
                      aria-current="true"
                      title="Selecionado"
                    >
                      <Icon name="check" size={16} />
                      <span className="visually-hidden">Selecionado</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="lr-open ca-row-link"
                      onClick={() => pick(g.key)}
                    >
                      <span className="visually-hidden">
                        Ver aluno {g.name}
                      </span>
                      <Icon name="chevron_right" size={20} />
                    </button>
                  )}
                </article>
              );
            })}
            {!slice.total && (
              <p className="lr-empty">Nenhum resultado para esta busca.</p>
            )}
          </div>
          <Pages
            {...slice}
            label="pessoas"
            onPage={(n) => draft.save({ ...v, page: n })}
          />
          <p className="lr-emusys m-only">
            <Icon name="cloud_sync" size={18} />
            <span>
              <strong>Dados administrativos vêm do Emusys</strong>
              Divergência de cadastro ou turma segue o fluxo de inconsistências.{" "}
              <PortalLink screen="C-10">Consultar inconsistências</PortalLink>
            </span>
          </p>
        </section>
        {selected && (
          <div className="ca-detail-wrap" ref={detailRef}>
            <StudentDetail key={selected.key} group={selected} />
          </div>
        )}
      </div>
    </div>
  );
}

function StudentDetail({ group }: { group: PersonGroup }) {
  const { state } = usePortal();
  const js = group.journeys;
  const nuclei = uniq(js.map((p) => p.nucleus));
  const open = js.flatMap((p) => followUps(state, p));
  const singular = js.some((p) => state.professor.singular[p.id]?.active);
  const next = js
    .map((p) => nextLesson(p.id))
    .filter((n): n is NonNullable<typeof n> => !!n)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  // Uma Jornada por vez, em abas: cada uma mantém leitura e objetivos próprios.
  const [tab, setTab] = useState(js[0]?.id);
  const cur = js.find((p) => p.id === tab) || js[0];
  const quick: {
    label: string;
    value: string;
    icon: string;
    tone: Tone;
  }[] = [
    {
      label: "Jornadas",
      value: journeysLabel(js.length),
      icon: "fork_right",
      tone: "blue",
    },
    {
      label: "Acompanhamentos",
      value: open.length ? `${open.length} em aberto` : "Nenhum em aberto",
      icon: "flag",
      tone: open.length ? "coral" : "green",
    },
    {
      label: "Núcleo Singular",
      value: singular ? "Acompanhamento ativo" : "Sem acompanhamento",
      icon: "diversity_3",
      tone: "yellow",
    },
    {
      label: "Próxima aula",
      value: next
        ? `${shortDay(next.date)}, ${next.time}`
        : "Sem aula prevista",
      icon: "event",
      tone: "green",
    },
  ];
  return (
    <div
      className="lr-detail ca-detail"
      aria-label={"Aluno selecionado: " + group.name}
    >
      <p className="lr-detail-label m-only">Aluno selecionado</p>
      <section
        className={`lr-card lr-profile lr-person ca-sheet tone-${journeyTone(js[0])}`}
      >
        <div className="ca-sheet-head">
          <span className="lr-avatar lr-avatar--lg ca-sheet-avatar" aria-hidden>
            {initials(group.name)}
          </span>
          <div className="ca-sheet-id">
            <h2 className="lr-profile-name">
              {group.name}
              {js.every(isTestRecord) && (
                <span className="lr-tag lr-test">Registro de teste</span>
              )}
            </h2>
            <p className="ca-sheet-sub">
              {journeysLabel(js.length)} ·{" "}
              {nuclei.map((n) => "Núcleo " + n).join(" · ")}
            </p>
            <p className="ca-row-chips">
              {js.map((p) => (
                <span key={p.id} className={`ca-chip tone-${journeyTone(p)}`}>
                  <Icon name={modalityIcon(p)} size={14} />
                  {p.instrument}
                </span>
              ))}
            </p>
          </div>
        </div>
        <dl className="ca-quick">
          {quick.map((x) => (
            <div key={x.label} className={`tone-${x.tone}`}>
              <span className="ca-quick-icon" aria-hidden>
                <Icon name={x.icon} size={18} />
              </span>
              <dt>{x.label}</dt>
              <dd>{x.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="ca-journeys" aria-labelledby="ca-journeys-title">
        <div className="ca-journeys-head">
          <h2 id="ca-journeys-title">Jornadas Musicais</h2>
          <small>
            <Icon name="history" size={14} />
            Cada Jornada mantém seu próprio plano e percurso pedagógico.
          </small>
        </div>
        {js.length > 1 && (
          <div
            className="ca-tabs"
            role="tablist"
            aria-label="Jornadas do aluno"
          >
            {js.map((p) => (
              <button
                key={p.id}
                type="button"
                role="tab"
                aria-selected={p.id === cur.id}
                className={`ca-tab tone-${journeyTone(p)}`}
                onClick={() => setTab(p.id)}
              >
                <span className="ca-tab-icon" aria-hidden>
                  <Icon name={modalityIcon(p)} size={18} />
                </span>
                <span className="ca-tab-text">
                  <strong>{p.instrument}</strong>
                  <small>{p.nucleus}</small>
                </span>
                {followUps(state, p).length > 0 && (
                  <span
                    className="ca-tab-dot"
                    title="Acompanhamento em aberto"
                  />
                )}
              </button>
            ))}
          </div>
        )}
        {cur && <JourneyCard key={cur.id} p={cur} />}
      </section>

      {open.length > 0 && (
        <section className="lr-card lr-fold ca-open" aria-labelledby="lr-open">
          <div className="lr-fold-head">
            <span className="lr-fold-icon tone-secondary" aria-hidden>
              <Icon name="assignment_turned_in" size={20} />
            </span>
            <h2 id="lr-open">Acompanhamentos e orientações vigentes</h2>
          </div>
          <ul className="lr-items">
            {open.map((x) => {
              const p = js.find((j) => j.id === x.journey);
              return (
                <li key={x.id}>
                  <div>
                    <small className="lr-kicker">
                      {x.kind} · {p?.instrument}
                    </small>
                    <strong>{x.status}</strong>
                    {x.when && <small>Prazo: {dateLabel(x.when)}</small>}
                  </div>
                  <PortalLink
                    screen={x.screen}
                    params={x.params}
                    className="lr-link"
                  >
                    {x.action}
                    <Icon name="north_east" size={16} />
                  </PortalLink>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="lr-emusys ca-note">
        <span className="ca-note-icon" aria-hidden>
          <Icon name="sync_alt" size={18} />
        </span>
        <p>
          <strong>Dados administrativos</strong>
          Cadastro, matrícula, modalidade e agenda vêm do Emusys. Nesta
          demonstração, a integração não está conectada; o Portal não altera
          esses dados. Divergência de turma ou cadastro segue o fluxo de
          inconsistências.
        </p>
        <PortalLink screen="C-10" className="lr-link">
          Consultar inconsistências
          <Icon name="chevron_right" size={16} />
        </PortalLink>
      </div>
    </div>
  );
}

/** Cor do cartão da Jornada pelo núcleo (só aparência). */
const journeyTone = (p: Person): Tone =>
  /IM[123]/.test(p.nucleus)
    ? "yellow"
    : /Base/.test(p.nucleus)
      ? "green"
      : /Kids/i.test(p.nucleus)
        ? "coral"
        : "blue";

function JourneyCard({ p }: { p: Person }) {
  const { state } = usePortal();
  const teacher = journeyTeacher(state, p);
  const n = nextLesson(p.id);
  const kinds = lessonKinds(p.id);
  const m = registeredMoment(state, p.id);
  const history = teacherHistory(state, p);
  const open = followUps(state, p);
  const singular = state.professor.singular[p.id]?.active;
  const im = /IM[123]/.test(p.nucleus);
  return (
    <article
      className={`lr-card lr-journey ca-journey tone-${journeyTone(p)}`}
      data-journey={p.id}
    >
      <header className="ca-journey-top">
        <span className="lr-journey-icon" aria-hidden>
          <Icon name={modalityIcon(p)} size={24} />
        </span>
        <div className="ca-journey-title">
          <h3>
            {p.instrument}
            {isTestRecord(p) && (
              <span className="lr-tag lr-test">Registro de teste</span>
            )}
          </h3>
          <p>{p.nucleus}</p>
        </div>
        <PortalLink screen="C-05" params={{ j: p.id }} className="lr-btn">
          Ver Jornada institucional
          <Icon name="north_east" size={18} />
        </PortalLink>
      </header>

      <dl className="ca-facts">
        <div>
          <dt>
            <Icon name="person" size={16} />
            Professor
          </dt>
          <dd>
            {teacher ? (
              <PortalLink screen="C-04" params={{ prof: teacher }}>
                {teacher}
              </PortalLink>
            ) : (
              "Não informado nesta base"
            )}
          </dd>
        </div>
        <div>
          <dt>
            <Icon name="event" size={16} />
            Próxima aula
          </dt>
          <dd>{n ? `${shortDay(n.date)}, ${n.time}` : "Sem aula prevista"}</dd>
        </div>
        <div>
          <dt>
            <Icon name="groups" size={16} />
            Formato
          </dt>
          <dd>
            {kinds.length
              ? "Aula " + kinds.join(", ").toLowerCase()
              : "Sem aulas previstas"}
          </dd>
        </div>
      </dl>
      {history.map((t) => (
        <p className="lr-journey-history ca-history" key={t.id}>
          <Icon name="swap_horiz" size={15} />
          Professor anterior: {t.from || "não informado"} · troca definitiva em{" "}
          {dateLabel(t.start)}
        </p>
      ))}

      <div className="ca-journey-grid">
        <section className="ca-panel" aria-label="Momento Atual">
          <p className="ca-label">
            <Icon name="music_note" size={16} />
            Momento Atual
          </p>
          {m ? (
            <dl className="lr-moment">
              <div>
                <dt>Objetivo atual</dt>
                <dd>{m.values[0] || "Não registrado"}</dd>
              </div>
              <div>
                <dt>Foco atual</dt>
                <dd>{m.values[1] || "Não registrado"}</dd>
              </div>
            </dl>
          ) : (
            <p className="ca-empty">
              <Icon name="hourglass_empty" size={20} />
              <span>
                <strong>Ainda não registrado</strong>O professor registra o
                Momento Atual desta Jornada.
              </span>
            </p>
          )}
        </section>
        <section className="ca-panel" aria-label="Situação da Jornada">
          <p className="ca-label">
            <Icon name="monitoring" size={16} />
            Situação
          </p>
          {open.length ? (
            <p className="lr-flag tone-secondary">
              <Icon name="error" size={18} />
              <span>
                <strong>
                  {open.length}{" "}
                  {open.length === 1
                    ? "acompanhamento em aberto"
                    : "acompanhamentos em aberto"}{" "}
                  nesta Jornada
                </strong>
                <small>{open.map((x) => x.kind).join(" · ")}</small>
              </span>
            </p>
          ) : (
            <p className="lr-flag tone-ok">
              <Icon name="check_circle" size={18} />
              Sem acompanhamentos em aberto nesta Jornada.
            </p>
          )}
          {singular && (
            <p className="lr-flag tone-primary">
              <Icon name="diversity_3" size={18} />
              Núcleo Singular: acompanhamento ativo nesta Jornada
            </p>
          )}
          <PortalLink
            screen="C-08"
            params={{ j: p.id }}
            className="lr-btn-soft ca-map"
          >
            <Icon name="insights" size={18} />
            {im ? "Consultar evolução" : "Consultar mapa de nivelamento"}
          </PortalLink>
        </section>
      </div>
    </article>
  );
}
