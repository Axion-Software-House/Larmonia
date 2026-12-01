"use client";
/**
 * C-12 · Recital Larmonia (composição Stitch final, desktop e mobile).
 * Leitura pedagógica e preparação da participação, por Jornada e edição.
 * A participação não define o pertencimento do aluno à Larmonia, não é
 * exame, ranking nem avaliação do professor.
 *
 * Fontes: indicação da P-07 (sem cópia), apresentações e realização. A
 * decisão usa o formulário existente `experience-decision:` (camadas 2 a 4),
 * a realização usa `performance:`. Nenhuma camada atualiza outra.
 */
import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { personById, journeyLabel, momentLabels } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import {
  list,
  obj,
  str,
  strings,
  versions,
  type RecordData,
} from "@/domain/records";
import {
  isTestRecord,
  currentTeacher,
  registeredMoment,
} from "@/domain/people";
import { nucleusOf } from "@/domain/guidance";
import {
  MAX_SECONDS,
  READING_STATES,
  durationLabel,
  editionOf,
  presentationsOf,
  readingOf,
  realizationOf,
  recitalIndications,
  unattributedPresentationsOf,
} from "@/domain/recital";
import {
  ExperienceDecisionForm,
  PerformanceForm,
} from "@/features/professor/experiences";
import type { Person } from "@/domain/models";
import { initials } from "@/components/atoms/initials";
import { PortalLink } from "@/components/atoms/portal-link";
import { exportCsv } from "@/infrastructure/export-csv";
import { Icon } from "@/components/atoms/icon";
import { Pages, Pill } from "./registry-ui";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { RecordForm } from "@/components/organisms/record-form";
import {
  createEdition,
  editionByName,
  editionsOf,
  rectifyEdition,
  updateEdition,
  type Edition,
} from "@/domain/recital-editions";

const initial = {
  query: "",
  edition: "Recital Larmonia 2026",
  reading: "Todos",
  nucleus: "Todos",
  instrument: "Todas",
  teacher: "Todos",
  participation: "Todas",
  date: "Todas",
  page: 1,
};
const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];
const readingTone = (r: string) =>
  r === "Apto"
    ? "primary"
    : r === "Apto com acompanhamento"
      ? "info"
      : r === "Avaliação da coordenação"
        ? "secondary"
        : "neutral";
const ORDER = [
  "Avaliação da coordenação",
  "Apto com acompanhamento",
  "Apto",
  "Ainda não apto",
  "Não avaliado",
];

export function RecitalView() {
  const { state } = usePortal();
  const q = useSearchParams();
  const draft = useDraft("c12-recital", initial);
  const v = { ...initial, ...draft.value };
  const tests = q.get("registros") === "teste";
  const all = recitalIndications(state).filter((i) => {
    const p = personById(str(i.person));
    return !!p && (tests || !isTestRecord(p));
  });
  const picked = all.find(
    (i) => str(i.id) === (q.get("item-experiences") || ""),
  );
  const edition = picked ? editionOf(picked) : v.edition;
  // Edições gravadas (CT-11) e as que já têm indicações.
  const editions = uniq([
    ...editionsOf(state).map((e) => e.name),
    ...all.map(editionOf),
  ])
    .sort()
    .reverse();
  const inEdition = all.filter((i) => editionOf(i) === edition);
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const person = (i: RecordData) => personById(str(i.person))!;
  const query = searchText(v.query);
  const filtered = inEdition.filter((i) => {
    const p = person(i);
    const songs = presentationsOf(state, i)
      .map((x) => str(x.song))
      .join(" ");
    return (
      searchText(
        [
          p.name,
          p.instrument,
          currentTeacher(state, p),
          str(i.author),
          songs,
        ].join(" "),
      ).includes(query) &&
      (v.nucleus === "Todos" || nucleusOf(p) === v.nucleus) &&
      (v.instrument === "Todas" || p.instrument === v.instrument) &&
      (v.teacher === "Todos" || currentTeacher(state, p) === v.teacher) &&
      (v.participation === "Todas" ||
        (str(i.participation) || "Não confirmada") === v.participation) &&
      (v.date === "Todas" ||
        presentationsOf(state, i).some(
          (x) => (str(x.eventDate) || "A definir") === v.date,
        ))
    );
  });
  const rows = filtered
    .filter((i) => v.reading === "Todos" || readingOf(i) === v.reading)
    .sort(
      (a, b) =>
        ORDER.indexOf(readingOf(a)) - ORDER.indexOf(readingOf(b)) ||
        person(a).name.localeCompare(person(b).name, "pt-BR"),
    );
  const slice = pageSlice(rows, v.page, 20);
  const pickedId = str(picked?.id);
  useEffect(() => {
    // Mobile: a faixa de participantes mostra a indicação aberta (rolagem só
    // horizontal, dentro da faixa).
    const body = document.getElementById("lt-queue-body");
    const row = body?.querySelector<HTMLElement>(".lt-queue-row.is-selected");
    if (body && row && body.scrollWidth > body.clientWidth)
      body.scrollLeft +=
        row.getBoundingClientRect().left - body.getBoundingClientRect().left;
  }, [pickedId]);
  const info = editionByName(state, edition);
  const confirmed = inEdition.filter(
    (i) => str(i.participation) === "Confirmada",
  ).length;
  const dates = uniq(
    inEdition.flatMap((i) =>
      presentationsOf(state, i).map((x) => str(x.eventDate) || "A definir"),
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
        .filter((i) => str(i.participation) === "Confirmada")
        .flatMap((i) => {
          const s = person(i);
          const pres = presentationsOf(state, i);
          return (pres.length ? pres : [null]).map((x) => [
            edition,
            s.name,
            journeyLabel(s),
            s.nucleus,
            s.instrument,
            currentTeacher(state, s),
            str(i.participation),
            x ? str(x.song) : "",
            x ? str(x.duration) : "",
            x ? str(x.formation) : "",
            x ? str(x.eventDate) : "",
            x ? "" : "Preparar apresentação",
          ]);
        }),
    ]);
  const exportPresentations = () => {
    const seen = new Set<string>();
    const pres = inEdition
      .flatMap((i) => presentationsOf(state, i))
      .filter((x) => !seen.has(str(x.id)) && !!seen.add(str(x.id)));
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
        str(x.song),
        str(x.composer),
        str(x.duration),
        str(x.formation),
        strings(x.members)
          .map((id) => {
            const m = personById(id);
            return m ? journeyLabel(m) : id;
          })
          .join(" / "),
        str(x.eventDate),
        str(x.preparation),
      ]),
    ]);
  };
  const done = inEdition.filter((i) =>
    presentationsOf(state, i).some((p) => str(p.preparation) === "Realizada"),
  ).length;
  return (
    <div className="lr-page lk-page lt-page">
      <header className="lr-hero">
        <div>
          <p className="lr-eyebrow">Expansão da Jornada</p>
          <h1 id="page-title" tabIndex={-1}>
            Recital Larmonia
          </h1>
          <p className="lr-lead">
            Acompanhe a leitura pedagógica e a preparação da participação.
          </p>
        </div>
        <p className="lt-hero-actions">
          <button
            type="button"
            className="lr-btn-soft"
            onClick={exportConfirmed}
          >
            <Icon name="download" size={18} /> Exportar confirmados
          </button>
          <button
            type="button"
            className="lr-btn-soft"
            onClick={exportPresentations}
          >
            <Icon name="download" size={18} /> Exportar apresentações
          </button>
        </p>
      </header>
      <p className="lk-authorship lt-principle">
        <Icon name="music_note" size={18} />
        <span>
          <strong>Princípio formativo institucional:</strong> a participação no
          Recital é uma experiência artística integrada à Jornada. Não é exame,
          ranking nem requisito de permanência: um aluno que ainda não participa
          desta edição continua pertencendo integralmente à sua Jornada.
        </span>
      </p>

      <section className="lr-card lt-edition" aria-label="Edição do Recital">
        <span className="lt-edition-icon" aria-hidden>
          <Icon name="theater_comedy" size={24} />
        </span>
        <div>
          <h2>
            {edition}
            {info && (
              <span
                className={`lt-edition-state is-${info.state === "Encerrada" ? "closed" : info.state === "Realizada" ? "done" : "open"}`}
              >
                {info.state}
              </span>
            )}
          </h2>
          <p className="lx-meta">
            {info && (info.period || info.place)
              ? `${[info.period, info.place].filter(Boolean).join(" · ")} · até 3 minutos por canção`
              : "Edição sem datas registradas no Portal"}
          </p>
          <p className="lt-edition-counts">
            <span>{inEdition.length} indicações</span>
            <span>
              {inEdition.filter((i) => readingOf(i) !== "Não avaliado").length}{" "}
              leituras registradas
            </span>
            <span>{confirmed} participações confirmadas</span>
            <span>{done} realizadas</span>
          </p>
        </div>
        {editions.length > 1 && !picked && (
          <Pill
            label="Edição"
            value={edition}
            options={editions}
            onChange={(x) => set({ edition: x })}
          />
        )}
      </section>

      <EditionManager edition={info} />

      <section
        className="lr-filters lt-filters"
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
        <div className="lr-pills">
          <Pill
            label="Núcleo"
            value={v.nucleus}
            options={[
              "Todos",
              ...uniq(inEdition.map((i) => nucleusOf(person(i)))).sort(),
            ]}
            onChange={(x) => set({ nucleus: x })}
          />
          <Pill
            label="Modalidade"
            value={v.instrument}
            options={[
              "Todas",
              ...uniq(inEdition.map((i) => person(i).instrument)).sort(),
            ]}
            onChange={(x) => set({ instrument: x })}
          />
          <Pill
            label="Professor"
            value={v.teacher}
            options={[
              "Todos",
              ...uniq(
                inEdition.map((i) => currentTeacher(state, person(i))),
              ).sort(),
            ]}
            onChange={(x) => set({ teacher: x })}
          />
          <Pill
            label="Participação"
            value={v.participation}
            options={["Todas", "Não confirmada", "Confirmada", "Cancelada"]}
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
        </div>
        <div
          className="lk-tabs"
          role="group"
          aria-label="Leitura pedagógica do professor"
        >
          {(["Todos", ...READING_STATES] as string[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={v.reading === key}
              onClick={() => set({ reading: key })}
            >
              {key}
              <span className="tab-count">
                {
                  filtered.filter(
                    (i) => key === "Todos" || readingOf(i) === key,
                  ).length
                }
              </span>
            </button>
          ))}
        </div>
      </section>

      <div className="lt-review">
        <section
          className={`lr-list lk-queue lt-queue ${picked ? "has-picked" : ""}`}
          aria-labelledby="lt-queue-title"
        >
          <p className="lr-list-head">
            <span id="lt-queue-title">
              <span className="d-only">Participações indicadas</span>
              <span className="m-only">Participantes indicados</span>
            </span>
            <span>
              {slice.rows.length} de {slice.total}
            </span>
          </p>
          <div className="lk-queue-body lt-queue-body" id="lt-queue-body">
            {slice.rows.map((i) => {
              const p = person(i);
              const r = readingOf(i);
              const pres = presentationsOf(state, i);
              const isSel = picked?.id === i.id;
              return (
                <article
                  key={str(i.id)}
                  className={`lr-row lk-queue-row lt-queue-row ${isSel ? "is-selected" : ""}`}
                  data-indication={str(i.id)}
                  data-journey={p.id}
                >
                  <div className="lr-row-main">
                    <p className="lk-queue-top">
                      <span className={`lr-tag tone-${readingTone(r)}`}>
                        {r}
                      </span>
                    </p>
                    <h2>{p.name}</h2>
                    <p className="lr-row-sub">
                      {p.instrument} · {p.nucleus}
                    </p>
                    <p className="lt-row-line">
                      <Icon name="person" size={14} />{" "}
                      {currentTeacher(state, p)}
                    </p>
                    <p className="lt-row-line">
                      <Icon name="library_music" size={14} />
                      {pres.length
                        ? pres
                            .map(
                              (x) =>
                                str(x.song) + " · " + durationLabel(x.duration),
                            )
                            .join("; ")
                        : "Repertório ainda não registrado"}
                    </p>
                    <p className="lt-row-status">
                      Decisão: {str(i.state) || "Em análise"} · Família:{" "}
                      {str(i.family) || "Aguardando"} · Participação:{" "}
                      {str(i.participation) || "Não confirmada"}
                    </p>
                  </div>
                  {!isSel && (
                    <PortalLink
                      screen="C-12"
                      params={{
                        "item-experiences": str(i.id),
                        ...(tests ? { registros: "teste" } : {}),
                      }}
                      className="lr-open"
                    >
                      <span className="visually-hidden">
                        Abrir indicação de{" "}
                      </span>
                      <span className="lk-open-label">Abrir</span>
                    </PortalLink>
                  )}
                </article>
              );
            })}
            {!slice.total && (
              <p className="lr-empty">Nenhuma indicação nesta seleção.</p>
            )}
            <Pages
              {...slice}
              label="indicações"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </div>
        </section>
        {picked ? (
          <RecitalDetail key={str(picked.id)} i={picked} p={person(picked)} />
        ) : (
          <div className="lk-placeholder lr-card">
            <Icon name="theater_comedy" size={28} />
            <p>
              Selecione uma indicação para consultar a leitura do professor, o
              repertório e as camadas da participação.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Layer({
  layer,
  n,
  title,
  icon,
  children,
}: {
  layer: string;
  n: number;
  title: string;
  icon: string;
  children: ReactNode;
}) {
  return (
    <section
      className="lr-card lt-layer"
      data-layer={layer}
      aria-labelledby={"lt-" + layer}
    >
      <div className="lt-layer-head">
        <span className="lt-num" aria-hidden>
          {n}
        </span>
        <Icon name={icon} size={20} />
        <h3 id={"lt-" + layer}>{title}</h3>
      </div>
      {children}
    </section>
  );
}

function RecitalDetail({ i, p }: { i: RecordData; p: Person }) {
  const { state } = usePortal();
  const reading = readingOf(i);
  const moment = registeredMoment(state, p.id);
  const pres = presentationsOf(state, i);
  const legacy = unattributedPresentationsOf(state, i);
  const transitions = list(i.history)
    .map((h) => obj(h.transition))
    .filter((t) => Object.keys(t).length);
  const [historyOpen, setHistoryOpen] = useState(false);
  const pending = pres.filter((x) => str(x.preparation) !== "Realizada");
  return (
    <div className="lt-main">
      <div className="lk-doc">
        <section className="lr-card lk-doc-head lt-head">
          <div className="lr-profile-id">
            <span className="lr-avatar lr-avatar--lg" aria-hidden>
              {initials(p.name)}
            </span>
            <div>
              <p className="lk-kicker">{editionOf(i)}</p>
              <h2 className="lr-profile-name">{p.name}</h2>
              <p className="lr-row-sub">
                {p.instrument} · {p.nucleus} · Professor responsável:{" "}
                {currentTeacher(state, p)}
              </p>
            </div>
            <p className="lk-doc-chips">
              <span className={`lr-tag tone-${readingTone(reading)}`}>
                {reading}
              </span>
            </p>
          </div>
          <p className="lx-meta">
            Origem: indicação na P-07 em {dateLabel(str(i.date || i.at))} por{" "}
            {str(i.author) || "autoria não registrada"}. Jornada{" "}
            {journeyLabel(p)}: a leitura e o repertório pertencem a esta
            Jornada.
          </p>
        </section>
        <p className="lr-note lt-warn">
          <Icon name="info" size={16} />
          <span>
            <strong>Atenção formativa:</strong> a leitura favorável não confirma
            a participação. A confirmação depende da decisão da Coordenação, das
            condições conferidas e da resposta da família; a realização é
            registrada depois.
          </span>
        </p>

        <div className="recital-layers lt-layers">
          <Layer
            layer="leitura"
            n={1}
            title="Leitura pedagógica do professor"
            icon="psychology_alt"
          >
            <p className="lt-reading">
              <span className={`lr-tag tone-${readingTone(reading)}`}>
                {reading}
              </span>
              <span className="lx-meta">
                {str(i.reading) || "Leitura não informada"} · registrada pelo
                professor, sem alteração pela Coordenação
              </span>
            </p>
            <div className="lg-pairs">
              <div>
                <p className="ln-box-label">Objetivo da participação</p>
                <p>{str(i.contribution) || "Não registrado."}</p>
              </div>
              <div>
                <p className="ln-box-label">Evidências</p>
                <p>{str(i.evidence) || "Não registradas."}</p>
              </div>
              <div>
                <p className="ln-box-label">Momento atual na Jornada</p>
                <p>
                  {moment
                    ? moment.values[1] || moment.values[0]
                    : "Momento Atual não registrado."}
                </p>
                {moment && (
                  <p className="lx-meta">
                    {momentLabels[1]} · Momento Atual versão{" "}
                    {String(moment.version || 1)}
                  </p>
                )}
              </div>
              <div>
                <p className="ln-box-label">
                  Cuidados informados pelo professor
                </p>
                <p>{str(i.care) || "Nenhum cuidado informado."}</p>
              </div>
            </div>
            <p className="lx-meta">
              {str(i.author)} · {dateLabel(str(i.date || i.at))}
            </p>
          </Layer>

          <Layer
            layer="decisao"
            n={2}
            title="Avaliação da Coordenação"
            icon="gavel"
          >
            <dl className="lt-dl">
              <div>
                <dt>Decisão pedagógica</dt>
                <dd>{str(i.state) || "Em análise"}</dd>
              </div>
              <div>
                <dt>Condições institucionais conferidas</dt>
                <dd>{str(i.conditions) || "Não"}</dd>
              </div>
            </dl>
            <p>{str(i.response) || "Aguardando análise da Coordenação."}</p>
            {transitions[0] && (
              <p className="lx-meta">
                Última decisão: {str(transitions[0].author)} ·{" "}
                {dateLabel(str(transitions[0].at))}
              </p>
            )}
            <div
              className={`lt-accomp ${reading === "Apto com acompanhamento" ? "is-needed" : ""}`}
            >
              <p className="ln-box-label">Acompanhamento necessário</p>
              {reading === "Apto com acompanhamento" ||
              str(i.accompanimentPlan) ? (
                <>
                  <p>
                    <strong>Indicado pelo professor:</strong>{" "}
                    {str(i.care) || "o professor não detalhou os cuidados."}
                  </p>
                  <p>
                    <strong>Registrado pela Coordenação:</strong>{" "}
                    {str(i.accompanimentPlan) ||
                      "ainda não registrado (o que preparar, quem acompanha, próximo passo)."}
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
            n={3}
            title="Resposta da família"
            icon="family_restroom"
          >
            <p>{str(i.family) || "Aguardando"}</p>
          </Layer>

          <Layer
            layer="confirmacao"
            n={4}
            title="Confirmação de participação"
            icon="how_to_reg"
          >
            <p>{str(i.participation) || "Não confirmada"}</p>
            <p className="lx-meta">
              Confirmar exige decisão favorável, condições conferidas e resposta
              aplicável da família.
            </p>
          </Layer>

          <Layer
            layer="preparacao"
            n={5}
            title="Repertório, formação e preparação"
            icon="queue_music"
          >
            {pres.length ? (
              pres.map((x) => {
                const ok =
                  Number(x.duration) > 0 && Number(x.duration) <= MAX_SECONDS;
                return (
                  <article
                    key={str(x.id)}
                    className="lt-piece"
                    data-presentation={str(x.id)}
                  >
                    <p className="lt-piece-head">
                      <strong>{str(x.song)}</strong>
                      <span className="lt-duration">
                        {durationLabel(x.duration)}
                      </span>
                    </p>
                    <p className="lx-meta">
                      {str(x.composer)}
                      {str(x.arrangement) ? " · " + str(x.arrangement) : ""}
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
                        <dd>{str(x.formation) || "Não informada"}</dd>
                      </div>
                      <div>
                        <dt>Participantes</dt>
                        <dd>
                          {strings(x.members)
                            .map((id) => {
                              const m = personById(id);
                              return m
                                ? journeyLabel(m) +
                                    (str(obj(x.roles)[id])
                                      ? " (" + str(obj(x.roles)[id]) + ")"
                                      : "")
                                : id;
                            })
                            .join("; ")}
                        </dd>
                      </div>
                      <div>
                        <dt>Data da apresentação</dt>
                        <dd>{str(x.eventDate) || "A definir"}</dd>
                      </div>
                      <div>
                        <dt>Estágio de preparação</dt>
                        <dd>{str(x.preparation) || "Não informado"}</dd>
                      </div>
                    </dl>
                    {(str(x.accompaniment) || str(x.care)) && (
                      <p className="lx-meta">
                        {str(x.accompaniment)}
                        {str(x.care) ? " · Cuidados: " + str(x.care) : ""}
                      </p>
                    )}
                    <p className="lx-meta">
                      Versão {str(x.version) || "1"} · {str(x.author)}
                      {str(x.reason)
                        ? " · Motivo da alteração: " + str(x.reason)
                        : ""}
                    </p>
                  </article>
                );
              })
            ) : (
              <p className="lr-empty-inline">
                Repertório ainda não registrado. O professor prepara a
                apresentação na P-07 depois da participação confirmada.
              </p>
            )}
            {legacy.length > 0 && (
              <p className="lx-meta lt-legacy">
                Registrada sem edição e não atribuída a esta edição:{" "}
                {legacy
                  .map((x) => str(x.song) + " · " + durationLabel(x.duration))
                  .join("; ")}
                .
              </p>
            )}
          </Layer>

          <Layer layer="realizacao" n={6} title="Realização" icon="task_alt">
            {pres.some((x) => str(x.preparation) === "Realizada") ? (
              pres
                .filter((x) => str(x.preparation) === "Realizada")
                .map((x) => {
                  const r = realizationOf(state, x, p.id);
                  return (
                    <p key={str(x.id)}>
                      {str(x.song)} · apresentação realizada
                      {r?.presence ? " · participação: " + r.presence : ""}
                      {r?.author ? " · " + r.author + " · " + r.date : ""}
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
        className="lk-side lt-side"
        aria-label="Decisão, realização e histórico"
      >
        <section
          className="lr-card lk-decision lt-decision"
          id="lt-decision"
          aria-labelledby="lt-decision-title"
        >
          <div className="lr-fold-head">
            <h2 id="lt-decision-title">Avaliação e decisão da Coordenação</h2>
          </div>
          <p className="lk-note">
            A leitura do professor continua registrada. Favorável recomenda a
            participação; “Continuar em preparação” significa não participar
            desta edição, seguindo na Jornada. Família e confirmação são camadas
            próprias.
          </p>
          <ExperienceDecisionForm i={i} recital />
        </section>
        {pending.length > 0 && str(i.participation) === "Confirmada" && (
          <details className="lr-card ln-orient lt-performance">
            <summary>
              <Icon name="task_alt" size={18} />
              <strong>Registrar realização</strong>
              <Icon name="expand_more" size={20} className="ln-chev" />
            </summary>
            <div className="lt-performance-body">
              {pending.map((x) => (
                <div key={str(x.id)}>
                  <p className="ln-box-label">{str(x.song)}</p>
                  <PerformanceForm p={x} />
                </div>
              ))}
            </div>
          </details>
        )}
        <section
          className={`lr-card lk-versions ${historyOpen ? "" : "is-collapsed"}`}
          aria-labelledby="lt-history-title"
        >
          <div className="lr-fold-head">
            <h2 id="lt-history-title">Histórico da participação</h2>
            <Icon name="history" size={20} className="d-only" />
            <button
              type="button"
              className="lr-fold-toggle m-only"
              aria-expanded={historyOpen}
              aria-controls="lt-history-body"
              aria-label={
                (historyOpen ? "Recolher " : "Abrir ") +
                "Histórico da participação"
              }
              onClick={() => setHistoryOpen(!historyOpen)}
            >
              <Icon
                name={historyOpen ? "expand_less" : "expand_more"}
                size={22}
              />
            </button>
          </div>
          <p className="lk-versions-summary m-only">
            {transitions.length + 1} registros · {editionOf(i)}
          </p>
          <div className="lk-versions-body" id="lt-history-body">
            <ol className="ls-history lk-history">
              {transitions.map((t, n) => (
                <li key={n} className={n === 0 ? "is-current" : ""}>
                  <p className="ls-history-meta">
                    <time>{dateLabel(str(t.at))}</time>
                    <span>Decisão da Coordenação</span>
                  </p>
                  <p className="ls-history-author">{str(t.author)}</p>
                  <p className="lk-decision-line">
                    {strings(t.changes).length
                      ? strings(t.changes).join(" · ")
                      : "Sem mudança de estado"}
                  </p>
                  {str(t.justification) && (
                    <p className="lk-decision-line">
                      Justificativa: {str(t.justification)}
                    </p>
                  )}
                </li>
              ))}
              {pres.flatMap((x) =>
                versions(x).map((ver, n) => (
                  <li key={str(x.id) + n}>
                    <p className="ls-history-meta">
                      <time>Versão {str(ver.version)}</time>
                      <span>Repertório</span>
                    </p>
                    <p className="lk-decision-line">
                      {str(ver.song)} · {durationLabel(ver.duration)} ·{" "}
                      {str(ver.formation)} · {str(ver.author)}
                    </p>
                  </li>
                )),
              )}
              <li className={transitions.length ? "" : "is-current"}>
                <p className="ls-history-meta">
                  <time>{dateLabel(str(i.date || i.at))}</time>
                  <span>Indicação do professor</span>
                </p>
                <p className="ls-history-author">{str(i.author)}</p>
                <p className="lk-decision-line">
                  {editionOf(i)} · leitura: {str(i.reading) || "não informada"}
                </p>
              </li>
            </ol>
          </div>
        </section>
        <p className="li-links">
          <PortalLink screen="C-05" params={{ j: p.id }} className="lr-link">
            Jornada (C-05) <Icon name="north_east" size={16} />
          </PortalLink>
          <PortalLink
            screen="C-09"
            params={{ "item-experiences": str(i.id) }}
            className="lr-link"
          >
            Experiências (C-09) <Icon name="north_east" size={16} />
          </PortalLink>
        </p>
      </aside>
    </div>
  );
}

/**
 * VC-10 · Edições do Recital (CT-11): criar, registrar realização, encerrar
 * e retificar depois do encerramento, com justificativa e valores anteriores.
 */
function EditionManager({ edition: e }: { edition?: Edition }) {
  const { author } = useActingAuthor();
  return (
    <details className="lr-card lt-editions" id="lt-editions">
      <summary>
        <Icon name="event_note" size={20} />
        <strong>Edições do Recital</strong>
        <span className="lx-meta">
          criar, realizar, encerrar e retificar
        </span>
        <Icon name="expand_more" size={20} className="ln-chev" />
      </summary>
      <div className="lt-editions-body">
        {e && e.state !== "Encerrada" && (
          <section aria-labelledby="lt-ed-update">
            <h3 id="lt-ed-update">
              {e.name} · {e.state}
            </h3>
            <p className="lx-meta">
              Alterações comuns valem até o encerramento. Encerrar exige a
              realização registrada; depois, só retificação com justificativa.
            </p>
            <RecordForm
              key={e.name + ":" + e.version}
              id={"edition-update:" + e.id + ":" + e.version}
              submit="Conferir alteração da edição"
              reviewTitle="Conferir alteração da edição"
              initial={{
                period: e.period,
                place: e.place,
                action: "Salvar alterações",
              }}
              fields={[
                { name: "period", label: "Período", type: "text" },
                { name: "place", label: "Local", type: "text" },
                {
                  name: "action",
                  label: "Ação",
                  options:
                    e.state === "Em preparação"
                      ? ["Salvar alterações", "Registrar realização"]
                      : ["Salvar alterações", "Encerrar edição"],
                  required: true,
                },
                { name: "note", label: "Observação · opcional" },
              ]}
              onSave={(s, v) =>
                updateEdition(
                  s,
                  e,
                  {
                    period: v.period,
                    place: v.place,
                    action: v.action,
                    note: v.note,
                  },
                  author,
                )
              }
            />
          </section>
        )}
        {e && e.state === "Encerrada" && (
          <section aria-labelledby="lt-ed-rectify">
            <h3 id="lt-ed-rectify">Retificação posterior ao encerramento</h3>
            <p className="lx-meta">
              A edição continua encerrada. A retificação registra a
              justificativa, a autoria e os valores anteriores; não exige
              autorização prévia da Direção, que acompanha.
            </p>
            <RecordForm
              key={e.name + ":" + e.version}
              id={"edition-rectify:" + e.id + ":" + e.version}
              submit="Conferir retificação"
              reviewTitle="Conferir retificação da edição encerrada"
              initial={{ period: e.period, place: e.place }}
              fields={[
                { name: "period", label: "Período corrigido", type: "text" },
                { name: "place", label: "Local corrigido", type: "text" },
                {
                  name: "justification",
                  label: "Justificativa da retificação",
                  required: true,
                },
              ]}
              onSave={(s, v) =>
                rectifyEdition(
                  s,
                  e,
                  {
                    period: v.period,
                    place: v.place,
                    justification: v.justification,
                  },
                  author,
                )
              }
            />
          </section>
        )}
        {e && (e.history.length > 0 || e.rectifications.length > 0) && (
          <ol className="ls-history lk-history lt-edition-history">
            {[...e.rectifications].reverse().map((r, n) => (
              <li key={"r" + n}>
                <p className="ls-history-meta">
                  <time>{dateLabel(str(r.at).slice(0, 10))}</time>
                  <span>{str(r.kind)}</span>
                </p>
                <p className="ls-history-author">{str(r.author)}</p>
                <p className="lk-decision-line">
                  Antes: {str(obj(r.before).period)} · {str(obj(r.before).place)}
                  . Justificativa: {str(r.justification)}
                </p>
              </li>
            ))}
            {[...e.history].reverse().map((h, n) => (
              <li key={"h" + n}>
                <p className="ls-history-meta">
                  <time>{dateLabel(str(h.at).slice(0, 10))}</time>
                  <span>{str(h.action)}</span>
                </p>
                <p className="ls-history-author">{str(h.author)}</p>
                {str(h.note) && (
                  <p className="lk-decision-line">{str(h.note)}</p>
                )}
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
            onSave={(s, v) =>
              createEdition(
                s,
                { name: v.name, period: v.period, place: v.place },
                author,
              )
            }
          />
        </section>
      </div>
    </details>
  );
}
