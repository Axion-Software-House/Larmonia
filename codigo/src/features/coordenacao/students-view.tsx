"use client";
/**
 * C-05 · Alunos (composição Stitch final, desktop e mobile).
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
  const keep = tests ? { registros: "teste" } : {};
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
  const rows = groups
    .filter((g) => g.journeys.some(match))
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
  const chosen = q.get("a");
  const selected =
    groups.find((g) => g.key === chosen) || slice.rows[0] || undefined;
  return (
    <div className="lr-page lr-page--students">
      <header className="lr-hero">
        <div>
          <p className="lr-eyebrow d-only">Rotina pedagógica · Alunos</p>
          <h1 id="page-title" tabIndex={-1}>
            Alunos
          </h1>
          <p className="lr-lead">
            <span className="d-only">
              Consulte alunos e suas Jornadas Musicais de forma independente e
              integrada.
            </span>
            <span className="m-only">
              Consulte alunos e suas Jornadas Musicais.
            </span>
          </p>
        </div>
        <p className="lr-hero-chips d-only">
          <span className="lr-chip-soft">
            <Icon name="groups" size={18} />
            {groups.length} pessoas · {base.length} Jornadas na base
          </span>
        </p>
      </header>

      {tests && (
        <p className="lr-test-notice" role="note">
          <Icon name="science" size={18} />
          Exibindo registros de teste da demonstração e do QA. Eles não são
          matrículas reais.
        </p>
      )}
      <section className="lr-filters" aria-label="Filtros de alunos">
        <label className="lq-search lr-search">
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
        <section className="lr-list" aria-labelledby="lr-list-title">
          <p className="lr-list-head">
            <span id="lr-list-title" className="d-only">
              Alunos cadastrados
            </span>
            <span className="m-only lr-list-title-m">Outros alunos</span>
            <span>
              Exibindo {slice.rows.length} de {slice.total}
            </span>
          </p>
          {slice.rows.map((g) => {
            const isSel = g.key === selected?.key;
            const open = g.journeys.flatMap((p) => followUps(state, p));
            return (
              <article
                key={g.key}
                className={`lr-row ${isSel ? "is-selected" : ""}`}
                data-person={g.key}
              >
                <span className="lr-avatar" aria-hidden>
                  {initials(g.name)}
                </span>
                <div className="lr-row-main">
                  <h2>
                    {g.name}
                    {g.journeys.every(isTestRecord) && (
                      <span className="lr-tag lr-test">Registro de teste</span>
                    )}
                  </h2>
                  {g.journeys.length > 1 && (
                    <p className="lr-row-count">
                      {journeysLabel(g.journeys.length)}
                    </p>
                  )}
                  <ul className="lr-row-journeys">
                    {g.journeys.map((p) => (
                      <li key={p.id}>
                        <Icon name={modalityIcon(p)} size={15} />
                        <strong>{p.instrument}</strong>
                        <span>
                          {" "}
                          ·{" "}
                          {journeyTeacher(state, p) ||
                            "professor não informado"}
                        </span>
                        <span className="lr-row-faint d-only">
                          {" "}
                          · {p.nucleus}
                        </span>
                      </li>
                    ))}
                  </ul>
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
                  <span className="lr-selected" aria-current="true">
                    <Icon name="check" size={16} />
                    Selecionado
                  </span>
                ) : (
                  <PortalLink
                    screen="C-05"
                    params={{ a: g.key, ...keep }}
                    className="lr-open"
                  >
                    Ver aluno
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
        {selected && <StudentDetail key={selected.key} group={selected} />}
      </div>
    </div>
  );
}

function StudentDetail({ group }: { group: PersonGroup }) {
  const { state } = usePortal();
  const js = group.journeys;
  const nuclei = uniq(js.map((p) => p.nucleus));
  const open = js.flatMap((p) => followUps(state, p));
  return (
    <div className="lr-detail" aria-label={"Aluno selecionado: " + group.name}>
      <p className="lr-detail-label m-only">Aluno selecionado</p>
      <section className="lr-card lr-profile lr-person">
        <div className="lr-profile-id">
          <span className="lr-avatar lr-avatar--lg" aria-hidden>
            {initials(group.name)}
          </span>
          <div>
            <h2 className="lr-profile-name">
              {group.name}
              {js.every(isTestRecord) && (
                <span className="lr-tag lr-test">Registro de teste</span>
              )}
            </h2>
            <p className="lr-chips">
              <span className="lr-tag tone-primary">
                <Icon name="fork_right" size={14} />
                {journeysLabel(js.length)}
              </span>
              {nuclei.map((n) => (
                <span key={n} className="lr-tag">
                  Núcleo {n}
                </span>
              ))}
            </p>
          </div>
        </div>
        <div className="lr-admin">
          <Icon name="sync_alt" size={18} />
          <p>
            <strong>Dados administrativos</strong>
            Cadastro, matrícula, modalidade e agenda vêm do Emusys. Nesta
            demonstração, a integração não está conectada; o Portal não altera
            esses dados.
          </p>
        </div>
      </section>

      <div className="lr-journeys-head">
        <h2>Jornadas Musicais</h2>
        <span className="lr-count">{js.length}</span>
        <small className="d-only">
          <Icon name="history" size={14} />
          Cada Jornada mantém seu próprio plano e percurso pedagógico.
        </small>
      </div>

      {js.map((p) => (
        <JourneyCard key={p.id} p={p} />
      ))}

      {open.length > 0 && (
        <section className="lr-card" aria-labelledby="lr-open">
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
                    className="lr-btn-soft"
                  >
                    {x.action}
                  </PortalLink>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <p className="lr-emusys d-only">
        <Icon name="verified_user" size={18} />
        <span>
          Identificou divergência de turma ou cadastro? Os dados administrativos
          vêm do Emusys; a divergência segue o fluxo de inconsistências.
        </span>
        <PortalLink screen="C-10" className="lr-link">
          Consultar inconsistências
          <Icon name="chevron_right" size={16} />
        </PortalLink>
      </p>
    </div>
  );
}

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
    <article className="lr-card lr-journey" data-journey={p.id}>
      <header className="lr-journey-head">
        <span className="lr-journey-icon" aria-hidden>
          <Icon name={modalityIcon(p)} size={22} />
        </span>
        <div>
          <h3>
            {p.instrument}
            {isTestRecord(p) && (
              <span className="lr-tag lr-test">Registro de teste</span>
            )}
            {kinds.length > 0 && (
              <span className="d-only">
                {" "}
                · Aula {kinds.join(", ").toLowerCase()}
              </span>
            )}
          </h3>
          <p>{p.nucleus}</p>
        </div>
        <p className="lr-journey-meta">
          <span>
            <Icon name="person" size={16} />
            {teacher || "Professor não informado nesta base"}
          </span>
          {n && (
            <span>
              <Icon name="schedule" size={16} />
              {shortDay(n.date)}, {n.time}
            </span>
          )}
        </p>
        {history.map((t) => (
          <p className="lr-journey-history" key={t.id}>
            <Icon name="swap_horiz" size={15} />
            Professor anterior: {t.from || "não informado"} · troca definitiva
            em {dateLabel(t.start)}
          </p>
        ))}
      </header>
      <div className="lr-journey-body">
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
          <p className="lr-moment-empty">
            Momento Atual ainda não registrado nesta Jornada.
          </p>
        )}
        {singular && (
          <p className="lr-flag tone-primary">
            <Icon name="diversity_3" size={18} />
            Núcleo Singular: acompanhamento ativo nesta Jornada
          </p>
        )}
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
          <p className="lr-flag tone-neutral">
            <Icon name="check_circle" size={18} />
            Sem acompanhamentos em aberto nesta Jornada.
          </p>
        )}
        <div className="lr-journey-actions">
          <PortalLink screen="C-05" params={{ j: p.id }} className="lr-btn">
            Ver Jornada institucional
            <Icon name="north_east" size={18} />
          </PortalLink>
          <PortalLink
            screen="C-08"
            params={{ j: p.id }}
            className="lr-btn-soft"
          >
            <Icon name="insights" size={18} />
            {im ? "Consultar evolução" : "Consultar mapa de nivelamento"}
          </PortalLink>
        </div>
        {teacher && (
          <PortalLink
            screen="C-04"
            params={{ prof: teacher }}
            className="lr-link lr-teacher-link"
          >
            Ver professor desta Jornada
          </PortalLink>
        )}
      </div>
    </article>
  );
}
