"use client";
import { useDraft } from "@/infrastructure/use-draft";
import { Observation } from "@/features/coordenacao/misa-observation";
import { pageSlice } from "@/domain/collections";
import { Pagination } from "@/components/molecules/pagination";
import { usePortal } from "@/infrastructure/portal-provider";
import { useLeitura } from "@/infrastructure/api-portal";
import type { MapaNivelamentoServidor } from "@/domain/coordenacao-servidor";
import type { AulaDaJornadaServidor } from "@/domain/professor-servidor";
import { Disclosure, Empty, Section } from "@/components/molecules/section";
import {
  ChartColumn,
  FileText,
  LifeBuoy,
  Music2,
  NotebookPen,
  Sparkles,
  Sprout,
} from "lucide-react";
import { Select } from "@/components/molecules/field";
import { PortalLink } from "@/components/atoms/portal-link";
import { approved, list, obj, str, strings, versions } from "@/domain/records";
import { dateLabel } from "@/domain/selectors";
import { personById, momentLabels } from "@/data/catalog";
import pedagogy from "@/data/pedagogy.json";
import type { ReactNode } from "react";
import { guidanceLabel } from "@/domain/guidance";
export function RecordTopics({
  record,
  labels,
}: {
  record: unknown;
  labels?: readonly string[];
}) {
  const r = obj(record);
  return (
    <>
      {labels
        ? labels.map((label, i) => (
            <div className="topic" key={label}>
              <h3>{label}</h3>
              <p>{strings(r.values)[i] || "Não informado"}</p>
            </div>
          ))
        : Object.entries(r)
            .filter(
              ([k, v]) =>
                typeof v === "string" &&
                !["id", "person", "occurrence"].includes(k),
            )
            .map(([k, v]) => <p key={k}>{str(v)}</p>)}
    </>
  );
}
export function LessonVersionTopics({
  record,
  personId,
  nameOf,
}: {
  record: unknown;
  personId?: string;
  /** Nome por Jornada quando os ids vêm do servidor (F2). */
  nameOf?: (id: string) => string | undefined;
}) {
  const r = obj(record);
  const members = list(r.members).filter((m) => !personId || m.id === personId);
  const present = !personId || members.some((m) => m.presence === "Presente");
  return (
    <>
      <p>
        {dateLabel(str(r.at) || str(r.date))} · {str(r.author)}
      </p>
      {present && (
        <>
          <h3>Trabalho realizado</h3>
          <p>{str(r.work)}</p>
          <h3>Continuidade</h3>
          <p>{str(r.next) || "Sem continuidade registrada"}</p>
        </>
      )}
      {members.map((m) => (
        <div key={str(m.id)}>
          <h3>{nameOf?.(str(m.id)) || personById(str(m.id))?.name || "Aluno"}</h3>
          <p>Participação: {str(m.presence)}</p>
          {str(m.nature) && (
            <p>
              Natureza: {str(m.nature)}
              {str(m.supportLevel) ? " · " + str(m.supportLevel) : ""}
            </p>
          )}
          <p>{str(m.note) || "Sem observação adicional"}</p>
        </div>
      ))}
      {r.correction ? <p>Motivo da correção: {str(r.correction)}</p> : null}
    </>
  );
}
/** Ícone e cor por tipo de registro (padrão Stitch); só aparência. */
const typeTone: Record<string, "" | "orange" | "yellow" | "green" | "neutral"> =
  {
    Aulas: "",
    "Momento Atual": "",
    Apoios: "orange",
    Experiências: "yellow",
    Nivelamento: "orange",
    Relatórios: "neutral",
    "Evolução individual": "green",
  };
function typeIcon(type: string) {
  const Icon =
    {
      Aulas: NotebookPen,
      "Momento Atual": Sparkles,
      Apoios: LifeBuoy,
      Experiências: Music2,
      Nivelamento: ChartColumn,
      Relatórios: FileText,
      "Evolução individual": Sprout,
    }[type] || FileText;
  return <Icon size={20} />;
}
export interface JourneyRecord {
  id: string;
  type: string;
  date: string;
  title: string;
  author: string;
  body: ReactNode;
}
/** Registros da jornada (aulas, Momento Atual, apoios, mapas, relatórios, evolução, experiências). */
export function useJourneyRecords(
  personId: string,
  coordination = false,
): JourneyRecord[] {
  const { state } = usePortal();
  const aulasSrv = useLeitura<AulaDaJornadaServidor[]>(
    coordination && personId ? `/api/professor/jornadas/${personId}/aulas/` : null,
  );
  const marcosSrv = useLeitura<
    { id: string; titulo: string; data: string; detalhe: string }[]
  >(coordination && personId ? `/api/professor/jornadas/${personId}/marcos/` : null);
  const nivSrv = useLeitura<MapaNivelamentoServidor>(
    coordination && personId ? `/api/coordenacao/nivelamento/${personId}/` : null,
  );

  if (coordination) {
    const out: JourneyRecord[] = [];
    for (const l of aulasSrv.dados ?? []) {
      const presLabel = l.presenca === "presente" ? "Presente" : "Ausente";
      out.push({
        id: l.ocorrenciaId,
        type: "Aulas",
        date: l.data,
        title: l.foco || l.trabalho || "Aula registrada",
        author: l.autorNome,
        body: (
          <>
            <p>Participação: {presLabel}</p>
            {l.presenca === "presente" && (
              <>
                <div className="topic">
                  <h3>Trabalho realizado</h3>
                  <p>{l.trabalho}</p>
                </div>
                <div className="topic">
                  <h3>Observação individual</h3>
                  <p>{l.observacao || l.apoios || "Sem observação adicional"}</p>
                </div>
                <div className="topic">
                  <h3>Continuidade</h3>
                  <p>{l.retomar}</p>
                </div>
              </>
            )}
          </>
        ),
      });
    }
    for (const o of nivSrv.dados?.observacoesMisa ?? []) {
      out.push({
        id: "misa-" + o.id,
        type: "Evolução individual",
        date: o.data,
        title: o.referencia || o.etapa || "Observação MISA",
        author: o.autorNome,
        body: (
          <Observation
            r={{
              id: o.id,
              person: personId,
              author: o.autorNome,
              date: o.data,
              stage: o.etapa,
              reference: o.referencia,
              text: o.descricao,
              support: o.mediacao || undefined,
              dimensions: o.dimensoes,
              next: o.proximoConvite || undefined,
            }}
          />
        ),
      });
    }
    for (const mc of marcosSrv.dados ?? []) {
      const t = /relatório/i.test(mc.titulo)
        ? "Relatórios"
        : /apoio/i.test(mc.titulo)
          ? "Apoios"
          : /indica|experi|recital|encontro/i.test(mc.titulo)
            ? "Experiências"
            : /mapa|nivel/i.test(mc.titulo)
              ? "Nivelamento"
              : "Momento Atual";
      out.push({
        id: "marco-" + mc.id,
        type: t,
        date: mc.data,
        title: mc.titulo,
        author: "",
        body: <p>{mc.detalhe}</p>,
      });
    }
    return out;
  }

  const rows: JourneyRecord[] = [];
  state.lessons
    .filter((l) => l.members.some((m) => m.id === personId))
    .forEach((l) => {
      const m = l.members.find((m) => m.id === personId);
      rows.push({
        id: l.id,
        type: "Aulas",
        date: l.date,
        title: str(l.focus) || l.work,
        author: l.author,
        body: (
          <>
            <p>Participação: {m?.presence}</p>
            {m?.presence === "Presente" && (
              <>
                <div className="topic">
                  <h3>Trabalho realizado</h3>
                  <p>{l.work}</p>
                </div>
                <div className="topic">
                  <h3>Observação individual</h3>
                  <p>{m.note || l.evidence || "Sem observação adicional"}</p>
                </div>
                <div className="topic">
                  <h3>Continuidade</h3>
                  <p>{l.next}</p>
                </div>
              </>
            )}
            {list(l.guidanceSnapshot).some(
              (g) => g.person === personId && list(g.orientations).length,
            ) && (
              <Disclosure title="Orientações preservadas neste registro">
                {list(l.guidanceSnapshot)
                  .filter((g) => g.person === personId)
                  .flatMap((g) => list(g.orientations))
                  .map((g, i) => (
                    <div className="topic" key={i}>
                      <h3>{str(g.title) || guidanceLabel(g)}</h3>
                      <p>{str(g.text)}</p>
                      <small>
                        {str(g.author)} · {str(g.date)} · versão{" "}
                        {str(g.version)}
                      </small>
                    </div>
                  ))}
              </Disclosure>
            )}
            <Disclosure title="Versões e correções">
              {versions(l).map((v, i) => (
                <div className="topic" key={i}>
                  <strong>
                    Versão {str(v.version)} · {str(v.author)}
                  </strong>
                  <LessonVersionTopics record={v} personId={personId} />
                </div>
              ))}
            </Disclosure>
            {!coordination && (
              <PortalLink
                screen={l.focus === "Aula de substituição" ? "P-10" : "P-04"}
                params={{ j: personId, o: l.occurrence }}
              >
                Consultar registro
              </PortalLink>
            )}
          </>
        ),
      });
    });
  [
    ...list(state.momentHistory).filter((m) => m.person === personId),
    ...(state.moments[personId] ? [state.moments[personId]] : []),
  ]
    .filter((m, i, a) => a.findIndex((x) => x.version === m.version) === i)
    .forEach((m, i) =>
      rows.push({
        id: "moment" + i,
        type: "Momento Atual",
        date: str(m.date),
        title: "Momento Atual · versão " + m.version,
        author: str(m.author),
        body: <RecordTopics record={m} labels={momentLabels} />,
      }),
    );
  state.supports
    .filter((r) => r.person === personId || r.members.includes(personId))
    .forEach((r) =>
      rows.push({
        id: r.id,
        type: "Apoios",
        date: r.log.filter((l) => !l.internal).at(-1)?.at || "",
        title: r.kind,
        author: "Professor e coordenação",
        body: (
          <>
            <p>{r.state}</p>
            {r.log
              .filter((l) => !l.internal)
              .map((l, i) => (
                <div className="topic" key={i}>
                  <strong>{l.author}</strong>
                  <p>{l.text}</p>
                </div>
              ))}
            <PortalLink
              screen={coordination ? "C-03" : "P-06"}
              params={{ j: personId, s: r.id }}
            >
              Abrir acompanhamento
            </PortalLink>
          </>
        ),
      }),
    );
  versions(state.maps[personId])
    .filter((m) => m.contents)
    .forEach((m, i) =>
      rows.push({
        id: "map" + i,
        type: "Nivelamento",
        date: str(m.date),
        title: "Mapa · versão " + m.version,
        author: str(m.author),
        body: (
          <>
            <p>Leitura individual por conteúdo preservada.</p>
            <PortalLink
              screen={coordination ? "C-08" : "P-08"}
              params={{ j: personId }}
            >
              Consultar mapa e versões
            </PortalLink>
          </>
        ),
      }),
    );
  versions(state.professor.reports[personId])
    .filter((r) => Number(r.version) > 0)
    .forEach((r, i) =>
      rows.push({
        id: "report" + i,
        type: "Relatórios",
        date: str(r.date),
        title: "Relatório · versão " + r.version,
        author: str(r.author),
        body: (
          <>
            <p>{str(r.state)}</p>
            <RecordTopics record={r} labels={pedagogy.reportLabels} />
            <PortalLink
              screen={coordination ? "C-07" : "P-09"}
              params={{ j: personId }}
            >
              Consultar relatório atual
            </PortalLink>
          </>
        ),
      }),
    );
  list(approved(state).evolution)
    .filter((r) => r.person === personId)
    .forEach((r) =>
      rows.push({
        id: str(r.id),
        type: "Evolução individual",
        date: str(r.date) + "T" + str(r.at).split("T")[1],
        title: str(r.reference),
        author: str(r.author),
        // Coordenação (C-05): mesma observação MISA exibida na C-08, lida do
        // mesmo registro da P-16. Professor (P-03): leitura congelada.
        body: coordination ? (
          <>
            <Observation r={r} />
            <PortalLink screen="C-08" params={{ j: personId }}>
              Consultar evolução da criança (MISA)
            </PortalLink>
          </>
        ) : (
          <>
            <p>{str(r.text)}</p>
            <p>{str(r.support)}</p>
          </>
        ),
      }),
    );
  list(state.indications)
    .filter((r) => r.person === personId)
    .forEach((r) =>
      rows.push({
        id: str(r.id),
        type: "Experiências",
        date: str(r.date || r.at),
        title: str(r.type),
        author: str(r.author),
        body: (
          <>
            <p>{str(r.contribution)}</p>
            <p>{str(r.evidence)}</p>
            <p>{str(r.participation)}</p>
            <PortalLink
              screen={coordination ? "C-09" : "P-07"}
              params={{ j: personId }}
            >
              Consultar experiência
            </PortalLink>
          </>
        ),
      }),
    );
  return rows;
}
export function JourneyHistory({
  personId,
  embedded = false,
  coordination = false,
}: {
  personId: string;
  embedded?: boolean;
  coordination?: boolean;
}) {
  const rows = useJourneyRecords(personId, coordination);
  return <JourneyHistoryList personId={personId} rows={rows} embedded={embedded} />;
}
/** Lista filtrável de registros já montados (fonte: servidor, escolhida por quem chama). */
export function JourneyHistoryList({
  personId,
  rows,
  embedded = false,
}: {
  personId: string;
  rows: JourneyRecord[];
  embedded?: boolean;
}) {
  const filter = useDraft("history:" + personId, { type: "Todos", page: 1 });
  const { type } = filter.value;
  const setType = (type: string) => filter.save({ type, page: 1 });
  const filtered = rows
    .filter((r) => type === "Todos" || r.type === type)
    .sort((a, b) => b.date.localeCompare(a.date));
  const page = pageSlice(filtered, filter.value.page);
  return (
    <Section
      title={embedded ? "Linha do tempo e histórico" : "Registros da jornada"}
    >
      <Select
        label="Tipo de registro"
        options={[
          "Todos",
          "Aulas",
          "Momento Atual",
          "Apoios",
          "Experiências",
          "Nivelamento",
          "Relatórios",
          "Evolução individual",
        ]}
        value={type}
        onChange={(e) => setType(e.target.value)}
      />
      <p className="result-count">
        {filtered.length} registros · Mais recentes primeiro
      </p>
      <div className="journey-timeline">
        {page.rows.map((r) => (
          <article className="timeline-entry" key={r.id} data-type={r.type}>
            <small>
              <span className="timeline-type">{r.type}</span> ·{" "}
              {r.date ? dateLabel(r.date.slice(0, 10)) : "Data não informada"}
            </small>
            <Disclosure
              title={r.title}
              meta={r.author}
              icon={typeIcon(r.type)}
              tone={typeTone[r.type] || ""}
            >
              {r.body}
            </Disclosure>
          </article>
        ))}
      </div>
      {!filtered.length && <Empty>Nenhum registro deste tipo.</Empty>}
      <Pagination
        {...page}
        label="registros"
        onPage={(page) => filter.save({ ...filter.value, page })}
      />
    </Section>
  );
}
