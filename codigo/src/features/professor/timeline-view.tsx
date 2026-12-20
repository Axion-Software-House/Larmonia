"use client";
/**
 * P-13 · Linha do Tempo do Aluno (perfil Professor) — composição Stitch final.
 * Memória cronológica de UMA Jornada (a selecionada), com autoria e contexto.
 * Consultiva: não edita registros, relatórios nem orientações; cada evento
 * leva ao seu fluxo de origem (P-04/P-10, P-05, P-06/P-12, P-07, P-08, P-09,
 * P-16). Fontes: as mesmas da lista anterior (useJourneyRecords). Não há nível
 * geral, notas privadas nem categorias além das já existentes.
 *
 * F2 (09/12/2026): eventos montados com as leituras do servidor da Jornada
 * (jornada-servidor.tsx): aulas (versão vigente, só a participação desta
 * Jornada), Momento Atual e histórico, pedidos de apoio sem entradas
 * internas, mapa vigente, marcos, relatório, observações MISA e indicações.
 */
import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { momentLabels } from "@/data/catalog";
import pedagogy from "@/data/pedagogy.json";
import { useJornadaServidor, type JornadaServidor } from "./jornada-servidor";
import { EsperaServidor } from "./servidor";
import { useDraft } from "@/infrastructure/use-draft";
import { list, obj, str, strings, versions } from "@/domain/records";
import { dateLabel } from "@/domain/selectors";
import { actor, closed, originName, publicLog } from "@/domain/support";
import { hrefFor, type RouteParams } from "@/domain/navigation";
import type { LogEntry, Person, Support } from "@/domain/models";
import { NO_AUTHOR, actOf } from "@/domain/act-nature";
import {
  LessonVersionTopics,
  RecordTopics,
} from "@/components/organisms/journey-history";
import { SupportTimeline } from "@/components/organisms/support-timeline";
import { withoutInternalNote } from "@/domain/experience-internal-note";
import {
  dayLabel,
  orientationSituation,
  orientationTitle,
  pendingOrientations,
  pendingRequests,
  isComplementRequest,
  purposeLabel,
  resumedAt,
  resumedLabel,
  WITHDRAWN_LABEL,
} from "@/domain/orientation";
import { Dropdown } from "@/components/molecules/dropdown";
import { AdjustFilters } from "@/components/molecules/adjust-filters";
import { Avatar } from "@/components/molecules/ds";
import { RecordHero } from "./record-hero";
import { Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { mapStates } from "./map-view";
import { reportStateLabel } from "@/domain/report-rectification";

/** Tipos: os mesmos filtros da lista anterior da P-13 (sem categorias novas). */
const types = [
  "Aulas",
  "Momento Atual",
  "Apoios",
  "Nivelamento",
  "Experiências",
  "Relatórios",
  "Evolução individual",
] as const;
const typeLabels: Record<string, string> = {
  Aulas: "Aulas e registros",
  Apoios: "Apoios e orientações",
};
const PAGE = 12;
const months = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];
const weekday = (date: string) =>
  new Date(date.slice(0, 10) + "T12:00:00").toLocaleDateString("pt-BR", {
    weekday: "long",
  });
const semester = (date: string) =>
  date
    ? date.slice(0, 4) + "." + (Number(date.slice(5, 7)) <= 6 ? "1" : "2")
    : "";
const semesterLabel = (s: string) =>
  (s.endsWith(".1") ? "1º" : "2º") + " semestre de " + s.slice(0, 4);

interface TimelineEvent {
  id: string;
  type: (typeof types)[number];
  tag: string;
  tone: "blue" | "amber" | "yellow" | "neutral" | "green";
  date: string;
  when?: string;
  author: string;
  role?: string;
  icon: string;
  title: string;
  state?: string;
  summary?: ReactNode;
  highlight?: { icon: string; label: string; text: string };
  details?: ReactNode;
  detailsLabel?: string;
  links: {
    screen: string;
    params: RouteParams;
    label: string;
    short: string;
  }[];
}

const roleOf = (who: string, titular: string, substitute = false) =>
  substitute
    ? "Docente substituto"
    : who === titular
      ? "Professor titular"
      : /Coordena/i.test(who)
        ? "Coordenação"
        : "";

/** Eventos reais da Jornada (mesmas fontes da lista anterior). */
function timelineEvents(p: Person, j: JornadaServidor): TimelineEvent[] {
  const titular = j.detalhe.dados?.titular?.nome ?? "";
  const out: TimelineEvent[] = [];

  j.lessons
    .forEach((l) => {
      const m = l.members.find((m) => m.id === p.id);
      // Formato, data e horário da própria aula (servidor).
      const o = { kind: str(l.kind), date: l.date, time: str(l.time), name: str(l.name) };
      const sub = l.substitution === true;
      const present = m?.presence === "Presente";
      const all = versions(l);
      const group = o.kind !== "" && o.kind !== "Individual";
      out.push({
        id: "lesson-" + l.id,
        type: "Aulas",
        tag: sub
          ? "Aula de substituição"
          : m?.nature === "Atendimento Singular"
            ? "Atendimento Singular"
            : !group
              ? "Aula individual"
              : "Aula em " + (o.kind || "grupo").toLowerCase(),
        tone: sub ? "amber" : "blue",
        date: l.date,
        when: o.time ? weekday(o.date) + " · " + o.time : undefined,
        author: l.author,
        role: roleOf(l.author, titular, sub),
        icon: sub ? "swap_horiz" : "edit_note",
        title: str(l.focus) || l.work,
        state:
          m && !present ? "Participação: " + (m.presence || "—") : undefined,
        summary: present ? l.work : undefined,
        highlight: l.next
          ? {
              icon: "flag",
              label: "Continuidade para a próxima aula",
              text: l.next,
            }
          : undefined,
        detailsLabel: "Ver detalhes do registro",
        details: (
          <>
            {sub && (
              <p className="lp-tl-note">
                <Icon name="swap_horiz" size={16} />
                Registro próprio do docente substituto na mesma Jornada.
                Professor titular: {titular}.
              </p>
            )}
            <dl className="lp-tl-dl">
              <div>
                <dt>Participação</dt>
                <dd>{m?.presence || "Não informada"}</dd>
              </div>
              {m?.nature && (
                <div>
                  <dt>Natureza</dt>
                  <dd>
                    {m.nature}
                    {m.supportLevel ? " · " + m.supportLevel : ""}
                  </dd>
                </div>
              )}
              {present && (
                <div>
                  <dt>Observação individual</dt>
                  <dd>{m?.note || l.evidence || "Sem observação adicional"}</dd>
                </div>
              )}
              {present && l.support && (
                <div>
                  <dt>Estratégias e apoios</dt>
                  <dd>{l.support}</dd>
                </div>
              )}
              {group && (
                <div>
                  <dt>Registro coletivo</dt>
                  <dd>{o.name || "Grupo"}</dd>
                </div>
              )}
            </dl>
            {list(l.guidanceSnapshot).some(
              (g) => g.person === p.id && list(g.orientations).length,
            ) && (
              <details className="lp-tl-sub">
                <summary>
                  Orientações preservadas neste registro
                  <Icon name="expand_more" size={18} />
                </summary>
                {list(l.guidanceSnapshot)
                  .filter((g) => g.person === p.id)
                  .flatMap((g) => list(g.orientations))
                  .map((g, i) => (
                    <div className="topic" key={i}>
                      <h3>{str(g.title) || "Orientação da Coordenação"}</h3>
                      <p>{str(g.text)}</p>
                      <small>
                        {str(g.author)} · {str(g.date)} · versão{" "}
                        {str(g.version)}
                      </small>
                    </div>
                  ))}
              </details>
            )}
            {all.length > 1 && (
              <details className="lp-tl-sub">
                <summary>
                  Versões e correções ({all.length})
                  <Icon name="expand_more" size={18} />
                </summary>
                {all.map((v, i) => (
                  <div className="topic" key={i}>
                    <strong>
                      Versão {str(v.version)} · {str(v.author)}
                    </strong>
                    <LessonVersionTopics record={v} personId={p.id} />
                  </div>
                ))}
              </details>
            )}
          </>
        ),
        links: [
          {
            screen: sub ? "P-10" : "P-04",
            params: { j: p.id, o: l.occurrence },
            label: "Consultar registro da aula",
            short: "Ver registro",
          },
        ],
      });
    });

  const moments = [...j.momentHistory, ...(j.moment ? [j.moment] : [])]
    .map((m) => obj(m))
    .filter((m, i, a) => a.findIndex((x) => x.version === m.version) === i)
    .sort((a, b) => Number(a.version) - Number(b.version));
  moments.forEach((m, i) => {
    const prev = moments[i - 1];
    const values = strings(m.values);
    out.push({
      id: "moment-" + str(m.version),
      type: "Momento Atual",
      tag: "Momento Atual",
      tone: "yellow",
      date: str(m.date),
      author: str(m.author),
      role: roleOf(str(m.author), titular),
      icon: "psychology",
      title: "Momento Atual · versão " + str(m.version),
      summary: values[1] ? (
        <q className="lp-tl-quote">{values[1]}</q>
      ) : undefined,
      detailsLabel: "Ver síntese completa",
      details: (
        <>
          <RecordTopics record={m} labels={momentLabels} />
          {prev && (
            <details className="lp-tl-sub">
              <summary>
                <Icon name="history" size={16} />
                Ver versão anterior (versão {str(prev.version)})
                <Icon name="expand_more" size={18} />
              </summary>
              <p className="lp-rec-muted">
                {dateLabel(str(prev.date))} · {str(prev.author)}
              </p>
              <RecordTopics record={prev} labels={momentLabels} />
            </details>
          )}
        </>
      ),
      links: [
        {
          screen: "P-05",
          params: { j: p.id },
          label: "Abrir Momento Atual",
          short: "Abrir P-05",
        },
      ],
    });
  });

  j.supports
    .forEach((r) => {
      const log = publicLog(r);
      const orientation = log.filter((l) => l.kind === "orientation").at(-1);
      const first = log[0];
      const a = actor(r);
      // B2.6.1 · DB26-04 (alternativa A): data, autoria e natureza do MESMO
      // último registro público; sem autoria, rótulo neutro (nada presumido).
      const latest = log.at(-1);
      const latestAuthor = latest ? latest.author || NO_AUTHOR : "";
      const latestRole = latest
        ? [
            originName(latest) || roleOf(latest.author || "", titular),
            actOf(r, latest).act,
          ]
            .filter((x) => x && !latestAuthor.includes(x))
            .join(" · ")
        : "";
      // Identificação própria da orientação (data e autoria dela), depois da
      // situação, preservando a leitura "Orientação da X: finalidade ·
      // situação" já aprovada (B2.3, DV-05).
      const orientationId = orientation
        ? `emitida em ${dayLabel(orientation.at)} por ${orientation.author || NO_AUTHOR}`
        : "";
      out.push({
        id: "support-" + r.id,
        type: "Apoios",
        tag: orientation
          ? originName(orientation)
            ? "Orientação da " + originName(orientation)
            : "Orientação"
          : "Pedido de apoio",
        tone: orientation ? "amber" : "neutral",
        date: latest?.at || "",
        author: latestAuthor,
        role: latestRole,
        icon: orientation ? "lightbulb" : "forum",
        title: r.kind,
        state: closed(r)
          ? "Acompanhamento encerrado"
          : a === "Aguardando professor"
            ? "Próximo passo com você"
            : "Com a Coordenação",
        summary:
          orientation && purposeLabel(orientation) ? (
            // B2.3 · DV-05: a situação da orientação fica junto ao registro;
            // a situação do pedido continua na etiqueta do cartão.
            <>
              {orientation.text}
              <span className="op-line op-line-sm op-tl-purpose">
                <strong>{orientationTitle(orientation)}:</strong>{" "}
                {purposeLabel(orientation)}
                {orientationSituation(r, orientation) === "Aguardando resposta"
                  ? " · Aguardando sua resposta"
                  : orientationSituation(r, orientation) === "Respondida"
                    ? " · Respondida"
                    : orientationSituation(r, orientation) === "Sem efeito"
                      ? " · " + WITHDRAWN_LABEL
                      : ""}
                {/* B2.6.1 · DB26-04: data e autoria próprias da orientação. */}
                {" · " + orientationId}
                {/* B2.6.1 · DB26-01: retomada na reabertura. */}
                {resumedAt(r, orientation)
                  ? " · " + resumedLabel(orientation, resumedAt(r, orientation))
                  : ""}
              </span>
              {pendingOrientations(r)
                .filter((l) => l !== orientation)
                .map((l, i) => (
                  <span className="op-line op-line-sm op-tl-purpose" key={i}>
                    Neste pedido, a {"o" + orientationTitle(l).slice(1)} de{" "}
                    {dayLabel(l.at)} também aguarda sua resposta.
                  </span>
                ))}
              <ComplementLines r={r} />
            </>
          ) : pendingRequests(r).some(isComplementRequest) ? (
            <>
              {orientation?.text || r.context || first?.text}
              <OrientationId
                o={orientation}
                latest={latest}
                id={orientationId}
              />
              <ComplementLines r={r} />
            </>
          ) : orientation && orientation !== latest ? (
            <>
              {orientation.text}
              <OrientationId
                o={orientation}
                latest={latest}
                id={orientationId}
              />
            </>
          ) : (
            orientation?.text || r.context || first?.text
          ),
        detailsLabel: `Ver histórico do acompanhamento (${log.length})`,
        details: <SupportTimeline entries={log} support={r} />,
        links: [
          // A P-12 só lista as orientações das Jornadas do professor (AUD-01):
          // sem titularidade, o evento fica como histórico, sem levar à P-12.
          // Os pedidos lidos aqui já são só os das Jornadas vigentes (servidor).
          ...(orientation
            ? [
                {
                  screen: "P-12",
                  params: { s: r.id },
                  label: "Abrir orientação na P-12",
                  short: "Abrir P-12",
                },
              ]
            : []),
          {
            screen: "P-06",
            params: { j: p.id, s: r.id },
            label: "Abrir pedido de apoio",
            short: "Pedido (P-06)",
          },
        ],
      });
    });

  (j.mapa && j.mapa.versao > 0
    ? [{ version: j.mapa.versaoConteudo, date: j.mapa.data ?? "", author: j.mapa.autorNome ?? "", contents: j.mapa.conteudos }]
    : []
  )
    .forEach((m) => {
      const contents = obj(m.contents);
      const counts = (axis: number) => {
        const c: Record<string, number> = {};
        Object.entries(contents).forEach(([k, v]) => {
          if (k.split("-")[1] !== String(axis)) return;
          const s = str(obj(v).state);
          if (s && s !== "Não observado") c[s] = (c[s] || 0) + 1;
        });
        return mapStates.filter((s) => c[s]).map((s) => [s, c[s]] as const);
      };
      out.push({
        id: "map-" + str(m.version),
        type: "Nivelamento",
        tag: "Mapa de nivelamento",
        tone: "blue",
        date: str(m.date),
        author: str(m.author),
        role: roleOf(str(m.author), titular),
        icon: "tune",
        title: "Mapa de nivelamento · versão " + str(m.version),
        summary:
          "Leitura por conteúdo nas dimensões oficiais Conteúdo Musical e Conteúdo Técnico, sem nível geral.",
        detailsLabel: "Ver leitura por dimensão",
        details: (
          <dl className="lp-tl-dl">
            {[1, 2].map((axis) => (
              <div key={axis}>
                <dt>{axis === 1 ? "Conteúdo Musical" : "Conteúdo Técnico"}</dt>
                <dd>
                  {counts(axis).length
                    ? counts(axis)
                        .map(([s, n]) => `${s}: ${n}`)
                        .join(" · ")
                    : "Nenhum conteúdo observado nesta versão"}
                </dd>
              </div>
            ))}
          </dl>
        ),
        links: [
          {
            screen: "P-08",
            params: { j: p.id },
            label: "Consultar mapa e versões (P-08)",
            short: "Abrir P-08",
          },
        ],
      });
    });

  // CT-12 (VT-13): um marco por validação da C-08, só com os conteúdos cujo
  // nível mudou (anterior → novo, por dimensão). Sem nível geral do aluno.
  j.milestones.forEach((m) =>
    out.push({
      id: "milestone-" + m.id,
      type: "Nivelamento",
      tag: "Marco consolidado",
      tone: "green",
      date: m.date,
      author: m.author,
      role: roleOf(m.author, titular),
      icon: "military_tech",
      title:
        "Evolução validada · " +
        m.instrument +
        " · " +
        (m.changes.length === 1
          ? "1 conteúdo"
          : m.changes.length + " conteúdos"),
      summary:
        "Validação formal da Coordenação sobre a leitura do mapa (versão " +
        m.version +
        "). Lista só os conteúdos que mudaram de nível.",
      detailsLabel: "Ver conteúdos que mudaram",
      details: (
        <ul className="lp-tl-milestone">
          {m.changes.map((c, n) => (
            <li key={n}>
              <span className="lp-tl-milestone-content">
                <strong>{c.content}</strong>
                <small>
                  {c.dimension} · {c.level}
                </small>
              </span>
              <span className="lp-tl-milestone-change">
                {c.before}
                <Icon name="arrow_forward" size={16} />
                <strong>{c.after}</strong>
              </span>
            </li>
          ))}
        </ul>
      ),
      links: [
        {
          screen: "P-08",
          params: { j: p.id },
          label: "Consultar mapa e versões (P-08)",
          short: "Abrir P-08",
        },
      ],
    }),
  );

  // Versões do relatório (servidor): a mais recente leva a situação, o pedido
  // de ajuste e as decisões da Coordenação dela.
  const rel = j.relatorio;
  const reportVersions = [...(rel?.versoes ?? [])]
    .sort((a, b) => b.versaoConteudo - a.versaoConteudo)
    .map((v, i) => ({
      version: v.versaoConteudo,
      date: v.data,
      author: v.autorNome,
      values: v.blocos,
      state: i === 0 ? (rel?.situacao ?? "") : "",
      request: i === 0 ? (rel?.ajuste?.pedido ?? "") : "",
    }));
  reportVersions
    .forEach((r, i) => {
      const decisions =
        i === 0
          ? (rel?.decisoes ?? [])
              .filter((d) => d.versaoConteudo === r.version)
              .map((d) => ({ action: d.acao, author: d.autorNome, comment: d.comentario ?? "" }))
          : [];
      out.push({
        id: "report-" + str(r.version),
        type: "Relatórios",
        tag: "Relatório semestral",
        tone: "neutral",
        date: str(r.date),
        author: str(r.author) || titular,
        role: roleOf(str(r.author) || titular, titular),
        icon: "description",
        title: "Relatório semestral · versão " + str(r.version),
        state: reportStateLabel(r),
        summary: str(r.request) ? (
          <>
            <strong>Pedido da Coordenação:</strong> {str(r.request)}
          </>
        ) : undefined,
        detailsLabel: "Ver conteúdo desta versão",
        details: (
          <>
            <RecordTopics record={r} labels={pedagogy.reportLabels} />
            {decisions.length > 0 && (
              <details className="lp-tl-sub">
                <summary>
                  Decisões da Coordenação ({decisions.length})
                  <Icon name="expand_more" size={18} />
                </summary>
                {decisions.map((d, n) => (
                  <div className="topic" key={n}>
                    <strong>
                      {str(d.action)} · {str(d.author)}
                    </strong>
                    <p>{str(d.comment)}</p>
                  </div>
                ))}
              </details>
            )}
          </>
        ),
        links: [
          {
            screen: "P-09",
            params: { j: p.id },
            label: "Consultar relatório (P-09)",
            short: "Abrir P-09",
          },
        ],
      });
    });

  j.observacoes
    .map((o) => ({ id: o.id, date: o.data, at: "", author: o.autorNome, reference: o.referencia, text: o.descricao, support: o.mediacao ?? "" }))
    .forEach((r) =>
      out.push({
        id: "evolution-" + str(r.id),
        type: "Evolução individual",
        tag: "Evolução individual",
        tone: "green",
        date: str(r.date) + "T" + (str(r.at).split("T")[1] || ""),
        author: str(r.author),
        role: roleOf(str(r.author), titular),
        icon: "spa",
        title: str(r.reference),
        summary: str(r.text),
        detailsLabel: str(r.support) ? "Ver apoio registrado" : undefined,
        details: str(r.support) ? <p>{str(r.support)}</p> : undefined,
        links: [
          {
            screen: "P-16",
            params: { j: p.id },
            label: "Consultar evolução (P-16)",
            short: "Abrir P-16",
          },
        ],
      }),
    );

  // CT-01: a linha do tempo (tela P) não recebe a justificativa interna (C1).
  // A justificativa interna nunca chega ao professor: o servidor não a envia.
  j.indicacoes
    .map((i) =>
      withoutInternalNote({
        id: i.id,
        date: i.data,
        author: i.autorNome,
        type: i.tipo,
        edition: i.edicaoNome ?? "",
        state: i.situacao,
        contribution: i.contribuicao,
        evidence: i.evidencias,
        care: i.cuidados ?? "",
        participation: i.participacao,
      }),
    )
    .forEach((r) =>
      out.push({
        id: "experience-" + str(r.id),
        type: "Experiências",
        tag: "Experiência",
        tone: "yellow",
        date: str(r.date || r.at),
        author: str(r.author),
        role: roleOf(str(r.author), titular),
        icon: "celebration",
        title: [str(r.type), str(r.edition)].filter(Boolean).join(" · "),
        state: str(r.state),
        summary: str(r.contribution),
        detailsLabel: "Ver detalhes da experiência",
        details: (
          <dl className="lp-tl-dl">
            {str(r.evidence) && (
              <div>
                <dt>Evidências</dt>
                <dd>{str(r.evidence)}</dd>
              </div>
            )}
            {str(r.care) && (
              <div>
                <dt>Cuidados</dt>
                <dd>{str(r.care)}</dd>
              </div>
            )}
            <div>
              <dt>Participação</dt>
              <dd>{str(r.participation) || "Não informada"}</dd>
            </div>
          </dl>
        ),
        links: [
          {
            screen: "P-07",
            params: { j: p.id },
            label: "Consultar experiência (P-07)",
            short: "Abrir P-07",
          },
        ],
      }),
    );

  return out.sort((a, b) => b.date.localeCompare(a.date));
}

const SCROLL_KEY = "larmonia-next-timeline-scroll:";

/**
 * Linha do tempo visual (07/12/2026, pedido do responsável: "uma linha do
 * tempo boa mesmo e bonita"). Só apresentação: mesmos eventos, textos,
 * detalhes e links de antes. As cores seguem o tipo, como na P-03.
 */
const TYPE_LOOK: Record<string, { tone: string; label: string }> = {
  Aulas: { tone: "blue", label: "Aulas e registros" },
  "Momento Atual": { tone: "orange", label: "Momento Atual" },
  Apoios: { tone: "coral", label: "Apoios e orientações" },
  Nivelamento: { tone: "green", label: "Nivelamento" },
  Experiências: { tone: "yellow", label: "Experiências" },
  Relatórios: { tone: "soft", label: "Relatórios" },
  "Evolução individual": { tone: "green", label: "Evolução individual" },
};
const toneFor = (type: string) => TYPE_LOOK[type]?.tone || "soft";
const MONTH_SHORT = "jan fev mar abr mai jun jul ago set out nov dez".split(
  " ",
);
const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

function EventCard({ e, latest }: { e: TimelineEvent; latest: boolean }) {
  const milestone = e.tag === "Marco consolidado";
  const day = e.date.slice(8, 10);
  const month = MONTH_SHORT[Number(e.date.slice(5, 7)) - 1];
  return (
    <li
      className={`tlh-event tone-${toneFor(e.type)} ${latest ? "is-latest" : ""} ${milestone ? "is-milestone" : ""}`}
      data-type={e.type}
    >
      <time className="tlh-when" dateTime={e.date.slice(0, 10)}>
        {e.date ? (
          <>
            <strong>{day}</strong>
            <span>
              {month} {e.date.slice(0, 4)}
            </span>
            <small>{capital(e.when || weekday(e.date))}</small>
          </>
        ) : (
          <span>Data não informada</span>
        )}
      </time>
      <span className="tlh-dot" aria-hidden>
        <Icon name={e.icon} size={20} />
      </span>
      <article className="tlh-card">
        <header className="tlh-card-head">
          <span className="tlh-tag">
            <Icon name={e.icon} size={16} />
            {e.tag}
          </span>
          {latest && <span className="tlh-new">Mais recente</span>}
          {e.state && (
            <span className="tlh-state">
              <Icon name="info" size={14} />
              {e.state}
            </span>
          )}
        </header>
        <div className="tlh-card-body">
          <h3 className="tlh-title">{e.title}</h3>
          {e.summary && <p className="tlh-summary">{e.summary}</p>}
          {e.highlight && (
            <div className="tlh-highlight">
              <span className="tlh-highlight-icon" aria-hidden>
                <Icon name={e.highlight.icon} size={18} />
              </span>
              <p>
                <strong>{e.highlight.label}</strong>
                <span>{e.highlight.text}</span>
              </p>
            </div>
          )}
        </div>
        {e.details && (
          <details className="tlh-details" open={milestone || undefined}>
            <summary>
              <Icon name="unfold_more" size={18} />
              <span className="d-only">{e.detailsLabel || "Ver detalhes"}</span>
              <span className="m-only">Ver detalhes</span>
              <Icon name="expand_more" size={18} className="tlh-details-chev" />
            </summary>
            <div className="tlh-details-body">{e.details}</div>
          </details>
        )}
        {(e.author || e.links.length > 0) && (
          <footer className="tlh-card-foot">
            {e.author && (
              <p className="tlh-author">
                <Avatar name={e.author} size="sm" tone="blue" />
                <span>
                  <strong>{e.author}</strong>
                  {e.role && !e.author.includes(e.role) && (
                    <small>{e.role}</small>
                  )}
                </span>
              </p>
            )}
            {e.links.length > 0 && (
              <div className="tlh-links">
                {e.links.map((l) => (
                  <PortalLink
                    key={l.screen + l.label}
                    screen={l.screen}
                    params={l.params}
                    className="tlh-link"
                  >
                    <span className="d-only">{l.label}</span>
                    <span className="m-only">{l.short}</span>
                    <Icon name="arrow_forward" size={16} />
                  </PortalLink>
                ))}
              </div>
            )}
          </footer>
        )}
      </article>
    </li>
  );
}

export function TimelineView({ personId }: { personId: string }) {
  const router = useRouter();
  const j = useJornadaServidor(personId);
  const p = j.person;
  const events = p ? timelineEvents(p, j) : [];
  const view = useDraft("timeline:" + personId, {
    type: "Todos",
    period: "",
    shown: PAGE,
  });
  const { type, period, shown } = view.value;
  // Retorno do fluxo de origem: mesma posição da lista (quando possível).
  // Reaplica por alguns instantes: o roteador rola ao topo ao remontar.
  useEffect(() => {
    const timers: number[] = [];
    try {
      const y = Number(sessionStorage.getItem(SCROLL_KEY + personId));
      if (!y) return;
      sessionStorage.removeItem(SCROLL_KEY + personId);
      let userMoved = false;
      const stop = () => (userMoved = true);
      window.addEventListener("wheel", stop, { once: true });
      window.addEventListener("touchmove", stop, { once: true });
      [0, 60, 150, 300, 500].forEach((ms) =>
        timers.push(
          window.setTimeout(() => {
            if (!userMoved) window.scrollTo(0, y);
          }, ms),
        ),
      );
    } catch {}
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [personId]);
  if (!personId || j.detalhe.codigo === "E-PERM")
    return (
      <div className="lp-rec ds-scope">
        <h1 id="page-title" tabIndex={-1}>
          Linha do tempo
        </h1>
        <Empty>Escolha uma jornada em Meus alunos.</Empty>
      </div>
    );
  const espera = EsperaServidor({
    leituras: j.essenciais,
    title: "Linha do tempo",
    label: "Abrindo a linha do tempo…",
  });
  if (espera || !p) return espera;
  const titular = j.detalhe.dados?.titular?.nome ?? "";
  // Outras Jornadas da mesma pessoa pelo identificador explícito, nunca pelo
  // nome (AUD-06), só as da carteira do professor (servidor).
  const siblings = j.jornadasDaPessoa
    .filter((x) => x.id !== p.id)
    .map((x) => ({ id: x.id, instrument: x.descricao, nucleus: x.nucleoNome + (x.etapa ? " · " + x.etapa : "") }));
  const substitutes = [
    ...new Set(
      events
        .filter((e) => e.tag === "Aula de substituição")
        .map((e) => e.author),
    ),
  ];
  const periods = [...new Set(events.map((e) => semester(e.date)))]
    .filter(Boolean)
    .sort()
    .reverse();
  const inPeriod = events.filter((e) => !period || semester(e.date) === period);
  const counts = types
    .map((t) => [t, inPeriod.filter((e) => e.type === t).length] as const)
    .filter(([, n]) => n > 0);
  const filtered = inPeriod.filter((e) => type === "Todos" || e.type === type);
  const visible = filtered.slice(0, shown);
  const groups: [string, TimelineEvent[]][] = [];
  visible.forEach((e) => {
    const k = e.date.slice(0, 7);
    const g = groups.find(([key]) => key === k);
    if (g) g[1].push(e);
    else groups.push([k, [e]]);
  });
  const since = events.at(-1)?.date;
  const set = (patch: Partial<typeof view.value>) =>
    view.save({ ...view.value, shown: PAGE, ...patch });
  const leave = () => {
    try {
      sessionStorage.setItem(SCROLL_KEY + personId, String(window.scrollY));
    } catch {}
  };
  return (
    <div className="lp-rec lp-rec-tl tlh ds-scope">
      <RecordHero
        title="Linha do tempo"
        lead="Memória pedagógica e trajetória contínua da Jornada."
        journey={{ j: p.id }}
        person={p}
        tags={p.age ? <span className="tj-tag">{p.age} anos</span> : undefined}
        meta={
          <>
            <span>
              <Icon name="person" size={16} />
              Titular: {titular}
            </span>
            {substitutes.length > 0 && (
              <span>
                <Icon name="swap_horiz" size={16} />
                Substituição eventual: {substitutes.join(", ")}
              </span>
            )}
          </>
        }
      >
        <ul className="trw-facts" aria-label="Sobre a linha do tempo">
          <li>
            <Icon name="history_edu" size={18} />
            <span>
              <strong>
                {events.length === 1 ? "1 evento" : `${events.length} eventos`}
              </strong>
              {since
                ? ` desde ${months[Number(since.slice(5, 7)) - 1]?.toLowerCase()} de ${since.slice(0, 4)}`
                : " · a jornada começa com o primeiro registro"}
            </span>
          </li>
          <li>
            <Icon name="category" size={18} />
            <span>
              {counts.length === 1
                ? "1 tipo de registro"
                : `${counts.length} tipos de registro`}
            </span>
          </li>
          {substitutes.length > 0 && (
            <li>
              <Icon name="swap_horiz" size={18} />
              <span>
                {events.filter((e) => e.tag === "Aula de substituição").length}{" "}
                em substituição
              </span>
            </li>
          )}
        </ul>
        {siblings.length > 0 && (
          <div className="tpx-switch">
            <label className="lp-tl-switch">
              <span>Outra jornada desta pessoa</span>
              <select
                value={p.id}
                onChange={(ev) =>
                  router.push(hrefFor("P-13", { j: ev.target.value }))
                }
              >
                {[p, ...siblings].map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.instrument} · {x.nucleus}
                  </option>
                ))}
              </select>
            </label>
          </div>
        )}
      </RecordHero>

      <div className="tlh-bar">
        <div className="tlh-bar-filters ct-adjust-host">
          <AdjustFilters id="tlh-adjust">
          <Dropdown
            label="Tipo de evento"
            icon="filter_list"
            options={[
              { value: "Todos", label: "Todos", count: inPeriod.length },
              ...counts.map(([t, n]) => ({
                value: t as string,
                label: typeLabels[t] || t,
                count: n,
              })),
            ]}
            value={type}
            allValue="Todos"
            onChange={(t) => set({ type: t })}
          />
          {periods.length > 1 && (
            <Dropdown
              label="Período"
              icon="calendar_month"
              options={[
                { value: "", label: "Todos os períodos" },
                ...periods.map((x) => ({ value: x, label: semesterLabel(x) })),
              ]}
              value={period}
              allValue=""
              onChange={(x) => set({ period: x })}
            />
          )}
          </AdjustFilters>
        </div>
        {counts.length > 0 && (
          <ul className="tlh-legend" aria-label="Cores por tipo de evento">
            {counts.map(([t, n]) => (
              <li key={t} className={`tone-${toneFor(t)}`}>
                <span className="tlh-legend-dot" aria-hidden />
                {TYPE_LOOK[t]?.label || t}
                <strong>{n}</strong>
              </li>
            ))}
          </ul>
        )}
      </div>

      {filtered.length > 0 && (
        <div
          className="tlh-line"
          onClickCapture={(ev) => {
            if ((ev.target as Element).closest("a")) leave();
          }}
        >
          <p className="tlh-cap is-now">
            <span className="tlh-cap-dot" aria-hidden>
              <Icon name="schedule" size={18} />
            </span>
            Agora · mais recentes primeiro
          </p>
          {groups.map(([k, items]) => (
            <section className="tlh-month" key={k} aria-labelledby={"tl-" + k}>
              <h2 id={"tl-" + k} className="tlh-month-title">
                <span className="tlh-month-pill">
                  <Icon name="calendar_month" size={16} />
                  {months[Number(k.slice(5, 7)) - 1]} de {k.slice(0, 4)}
                </span>
                <small>
                  {items.length === 1
                    ? "1 registro"
                    : items.length + " registros"}
                </small>
              </h2>
              <ol className="tlh-list">
                {items.map((e) => (
                  <EventCard
                    key={e.id}
                    e={e}
                    latest={e === visible[0] && type === "Todos" && !period}
                  />
                ))}
              </ol>
            </section>
          ))}
          {filtered.length > visible.length ? (
            <button
              type="button"
              className="tlh-more"
              onClick={() => view.save({ ...view.value, shown: shown + PAGE })}
            >
              <Icon name="history" size={18} />
              Carregar eventos anteriores ({filtered.length - visible.length})
            </button>
          ) : (
            since &&
            type === "Todos" &&
            !period && (
              <p className="tlh-cap is-start">
                <span className="tlh-cap-dot" aria-hidden>
                  <Icon name="flag" size={18} />
                </span>
                Início da Jornada · {months[Number(since.slice(5, 7)) - 1]} de{" "}
                {since.slice(0, 4)}
              </p>
            )
          )}
        </div>
      )}
      {!filtered.length && (
        <div className="lp-rec-card lp-pend-empty">
          <Icon name="history" size={28} />
          <p>
            {events.length
              ? "Nenhum evento deste tipo no período escolhido."
              : "Ainda não há eventos registrados nesta Jornada."}
          </p>
          {(type !== "Todos" || period) && (
            <button
              type="button"
              className="lp-rec-soft-button"
              onClick={() => set({ type: "Todos", period: "" })}
            >
              Mostrar todos os eventos
            </button>
          )}
        </div>
      )}
      {since && (
        <p className="lp-tl-foot">
          {filtered.length > visible.length
            ? `Exibindo ${visible.length} de ${filtered.length} eventos. `
            : ""}
          Memória pedagógica da Jornada de <strong>{p.name}</strong> desde{" "}
          {months[Number(since.slice(5, 7)) - 1]?.toLowerCase()} de{" "}
          {since.slice(0, 4)}.
        </p>
      )}
    </div>
  );
}

/** B2.5.1 · DB25-01: pedidos de complemento pendentes no cartão do pedido. */
/**
 * B2.6.1 · DB26-04: orientação sem finalidade (registro anterior ao B2.3)
 * que não é o último registro: identificada com a própria data e autoria.
 */
function OrientationId({
  o,
  latest,
  id,
}: {
  o?: LogEntry;
  latest?: LogEntry;
  id: string;
}) {
  if (!o || o === latest) return null;
  return (
    <span className="op-line op-line-sm op-tl-purpose">
      <strong>{orientationTitle(o)}</strong> · {id}
    </span>
  );
}
function ComplementLines({ r }: { r: Support }) {
  return (
    <>
      {pendingRequests(r)
        .filter(isComplementRequest)
        .map((l, i) => (
          <span className="op-line op-line-sm op-tl-purpose" key={"c" + i}>
            Neste pedido, o pedido de complemento de {dayLabel(l.at)} aguarda
            seu envio.
          </span>
        ))}
    </>
  );
}
