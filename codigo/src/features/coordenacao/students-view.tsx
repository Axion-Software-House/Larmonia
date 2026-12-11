"use client";
/**
 * C-05 · Alunos no padrão leve (09/12/2026), ligado ao servidor
 * (`GET /api/coordenacao/jornadas/`).
 *
 * Agrupa exclusivamente pelo identificador explícito `pessoaId` (nunca pelo
 * nome); escopo estrito pelos núcleos vigentes da sessão.
 */
import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import { shortDay } from "@/domain/people";
import type { JornadaCoordenacaoServidor } from "@/domain/coordenacao-servidor";
import { useJornadasCoordenacao } from "./servidor";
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
import { AdjustButton, AdjustPanel, Pages } from "./registry-ui";

const initial = {
  query: "",
  filters: {} as Record<string, string>,
  page: 1,
  sort: "Nome (A–Z)",
};
const uniq = (xs: string[]) => [...new Set(xs)];

const modalityIcon = (j: JornadaCoordenacaoServidor) =>
  /piano|teclad/i.test(j.descricao)
    ? "piano"
    : /canto|coral|voz/i.test(j.descricao)
      ? "mic"
      : /inicia|im[123]|kids/i.test(j.nucleoNome)
        ? "child_care"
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

const journeysLabel = (n: number) =>
  n + (n === 1 ? " Jornada" : " Jornadas") + " Musica" + (n === 1 ? "l" : "is");

const journeyTone = (j?: JornadaCoordenacaoServidor): Tone =>
  !j
    ? "blue"
    : /kids|im[123]|inicia/i.test(j.nucleoNome)
      ? "yellow"
      : /base/i.test(j.nucleoNome)
        ? "green"
        : /canto|coral/i.test(j.descricao)
          ? "coral"
          : "blue";

const openCountOf = (j: JornadaCoordenacaoServidor) =>
  j.acompanhamentos.apoiosAbertos +
  j.acompanhamentos.inconsistenciasAbertas +
  (["Enviado", "Em análise"].includes(j.acompanhamentos.relatorioSituacao) ? 1 : 0);

type StudentGroup = {
  key: string;
  name: string;
  journeys: JornadaCoordenacaoServidor[];
};

function groupJourneysByPerson(journeys: JornadaCoordenacaoServidor[]): StudentGroup[] {
  const map = new Map<string, StudentGroup>();
  for (const j of journeys) {
    const k = j.pessoaId || j.id;
    const cur = map.get(k);
    if (cur) cur.journeys.push(j);
    else map.set(k, { key: k, name: j.pessoaNome, journeys: [j] });
  }
  return [...map.values()];
}

export function StudentsView() {
  const leitura = useJornadasCoordenacao();
  const q = useSearchParams();
  const draft = useDraft("collection:directory-C-05", initial);
  const v = { ...initial, ...draft.value };
  const f = v.filters || {};
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const [adjust, setAdjust] = useState(false);
  const setFilter = (key: string, value: string) =>
    set({
      filters: {
        ...f,
        [key]: value === "Todas" || value === "Todos" ? "" : value,
      },
    });

  const base = leitura.dados?.jornadas ?? [];
  const groups = groupJourneysByPerson(base);
  const query = searchText(v.query);
  const match = (j: JornadaCoordenacaoServidor) =>
    searchText(
      [j.pessoaNome, j.descricao, j.nucleoNome, j.titular?.nome || ""].join(" "),
    ).includes(query) &&
    (!f.nucleus || j.nucleoNome === f.nucleus) &&
    (!f.instrument || j.descricao === f.instrument) &&
    (!f.teacher || (j.titular?.nome || "") === f.teacher);

  const rows = groups
    .filter((g) => g.journeys.some(match))
    .sort((a, b) =>
      v.sort === "Nome (Z–A)"
        ? b.name.localeCompare(a.name, "pt-BR")
        : a.name.localeCompare(b.name, "pt-BR"),
    );
  const slice = pageSlice(rows, v.page, 20);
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
  const selected =
    groups.find((g) => g.key === picked) || slice.rows[0] || undefined;

  const withMoment = base.filter((j) => !!j.momentoAtual).length;
  const withTeacher = base.filter((j) => !!j.titular?.nome).length;
  const withOpen = base.filter((j) => openCountOf(j) > 0).length;
  const singular = base.filter((j) => j.acompanhamentos.singularAtivo).length;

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
      note: plural(uniq(base.map((j) => j.nucleoNome)).length, "núcleo", "núcleos"),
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
              data={shares(base.map((j) => j.nucleoNome), "Outros núcleos")}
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
        <div className="ct-search-row">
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
          <AdjustButton
            open={adjust}
            controls="ca-adjust-panel"
            onToggle={() => setAdjust((o) => !o)}
          />
        </div>
        <AdjustPanel
          id="ca-adjust-panel"
          open={adjust}
          groups={[
            {
              key: "nucleus",
              title: "Núcleo",
              icon: "school",
              all: "Todos",
              value: f.nucleus || "Todos",
              options: uniq(base.map((j) => j.nucleoNome)).sort(),
              pick: (x) => setFilter("nucleus", x),
            },
            {
              key: "instrument",
              title: "Modalidade",
              icon: "music_note",
              all: "Todas",
              value: f.instrument || "Todas",
              options: uniq(base.map((j) => j.descricao)).sort(),
              pick: (x) => setFilter("instrument", x),
            },
            {
              key: "teacher",
              title: "Professor",
              icon: "person",
              all: "Todos",
              value: f.teacher || "Todos",
              options: uniq(base.map((j) => j.titular?.nome || ""))
                .filter(Boolean)
                .sort((a, b) => a.localeCompare(b, "pt-BR")),
              pick: (x) => setFilter("teacher", x),
            },
            {
              key: "sort",
              title: "Ordenar por",
              icon: "sort_by_alpha",
              all: "",
              value: v.sort,
              options: ["Nome (A–Z)", "Nome (Z–A)"],
              pick: (x) => set({ sort: x }),
            },
          ]}
        />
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
          </div>
          <div className="ca-list-scroll">
            {slice.rows.map((g) => {
              const isSel = g.key === selected?.key;
              const open = g.journeys.reduce((n, j) => n + openCountOf(j), 0);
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
                    <h2>{g.name}</h2>
                    <p className="ca-row-chips">
                      {g.journeys.map((j) => (
                        <span
                          key={j.id}
                          className={`ca-chip tone-${journeyTone(j)}`}
                          title={j.nucleoNome}
                        >
                          <Icon name={modalityIcon(j)} size={14} />
                          {j.descricao}
                        </span>
                      ))}
                    </p>
                    <p className="ca-row-teacher">
                      <Icon name="person" size={14} />
                      <span>
                        {uniq(
                          g.journeys.map(
                            (j) =>
                              j.titular?.nome || "professor não informado",
                          ),
                        ).join(" · ")}
                      </span>
                    </p>
                    {open > 0 && (
                      <p className="lr-row-tags">
                        <span className="lr-tag tone-secondary">
                          <Icon name="flag" size={14} />
                          {open}{" "}
                          {open === 1 ? "acompanhamento" : "acompanhamentos"}
                        </span>
                      </p>
                    )}
                  </div>
                  {isSel ? (
                    <span className="lr-selected" aria-current="true">
                      <Icon name="check_circle" size={16} />
                      Selecionado
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="lr-open"
                      onClick={() => pick(g.key)}
                    >
                      Ver aluno
                      <Icon name="chevron_right" size={18} />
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
            label="alunos"
            onPage={(n) => draft.save({ ...v, page: n })}
          />
        </section>
        {selected && (
          <div ref={detailRef} className="ca-detail-wrap">
            <StudentDetail key={selected.key} group={selected} />
          </div>
        )}
      </div>
    </div>
  );
}

function StudentDetail({ group }: { group: StudentGroup }) {
  const js = group.journeys;
  const nuclei = uniq(js.map((j) => j.nucleoNome));
  const open = js.reduce((n, j) => n + openCountOf(j), 0);
  const singular = js.some((j) => j.acompanhamentos.singularAtivo);
  const next = js
    .map((j) => j.proximaAula)
    .filter((n): n is NonNullable<typeof n> => !!n)
    .sort((a, b) => (a.data + a.horaInicio).localeCompare(b.data + b.horaInicio))[0];
  const [tab, setTab] = useState(js[0]?.id);
  const cur = js.find((j) => j.id === tab) || js[0];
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
      value: open ? `${open} em aberto` : "Nenhum em aberto",
      icon: "flag",
      tone: open ? "coral" : "green",
    },
    {
      label: "Próxima aula",
      value: next
        ? `${shortDay(next.data)}, ${next.horaInicio}`
        : "Sem aula prevista",
      icon: "event",
      tone: "yellow",
    },
  ];
  return (
    <div className="lr-detail" aria-label={"Aluno selecionado: " + group.name}>
      <section className="lr-card lr-profile ca-profile">
        <div className="lr-profile-id">
          <span className="lr-avatar lr-avatar--lg" aria-hidden>
            {initials(group.name)}
          </span>
          <div>
            <h2 className="lr-profile-name">{group.name}</h2>
            <p className="lr-row-sub">
              {nuclei.join(" · ")}
              {singular ? " · Núcleo Singular ativo" : ""}
            </p>
          </div>
        </div>
        <dl className="ca-quick">
          {quick.map((item) => (
            <div key={item.label} className={`tone-${item.tone}`}>
              <span className="ca-quick-icon" aria-hidden>
                <Icon name={item.icon} size={18} />
              </span>
              <dt>{item.label}</dt>
              <dd>{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {js.length > 1 && (
        <div
          className="ca-tabs"
          role="tablist"
          aria-label="Jornadas deste aluno"
        >
          {js.map((j) => {
            const active = j.id === cur.id;
            return (
              <button
                key={j.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`ca-tab tone-${journeyTone(j)} ${active ? "is-active" : ""}`}
                onClick={() => setTab(j.id)}
              >
                <Icon name={modalityIcon(j)} size={16} />
                <span>{j.descricao}</span>
              </button>
            );
          })}
        </div>
      )}

      {cur && <JourneyCard key={cur.id} j={cur} />}
    </div>
  );
}

function JourneyCard({ j }: { j: JornadaCoordenacaoServidor }) {
  const teacher = j.titular?.nome || "";
  const n = j.proximaAula;
  const kinds = j.formatosAula;
  const m = j.momentoAtual;
  const open = openCountOf(j);
  const singular = j.acompanhamentos.singularAtivo;
  const im = /IM[123]|KIDS/i.test(j.nucleoNome);
  return (
    <article
      className={`lr-card lr-journey ca-journey tone-${journeyTone(j)}`}
      data-journey={j.id}
    >
      <header className="ca-journey-top">
        <span className="lr-journey-icon" aria-hidden>
          <Icon name={modalityIcon(j)} size={24} />
        </span>
        <div className="ca-journey-title">
          <h3>{j.descricao}</h3>
          <p>{j.nucleoNome}</p>
        </div>
        <PortalLink screen="C-05" params={{ j: j.id }} className="lr-btn">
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
          <dd>
            {n ? `${shortDay(n.data)}, ${n.horaInicio}` : "Sem aula prevista"}
          </dd>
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

      <div className="ca-journey-grid">
        <section className="ca-panel" aria-label="Momento Atual">
          <p className="ca-label">
            <Icon name="music_note" size={16} />
            Momento Atual
          </p>
          {m ? (
            <dl className="lr-moment">
              <div>
                <dt>Registrado em</dt>
                <dd>{dateLabel(m.data) || "Não registrado"}</dd>
              </div>
              <div>
                <dt>Próxima revisão</dt>
                <dd>{dateLabel(m.proximaRevisao) || "Não prevista"}</dd>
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
          {open > 0 ? (
            <p className="lr-flag tone-secondary">
              <Icon name="error" size={18} />
              <span>
                <strong>
                  {open}{" "}
                  {open === 1
                    ? "acompanhamento em aberto"
                    : "acompanhamentos em aberto"}{" "}
                  nesta Jornada
                </strong>
                <small>
                  Relatório: {j.acompanhamentos.relatorioSituacao}
                </small>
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
            params={{ j: j.id }}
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
