"use client";
import { Identity } from "@/components/molecules/identity";
import { MuralManagement } from "./mural-management";
import { publications } from "@/domain/mural";
import {
  FileText as FileTextIcon,
  ChartColumn as ChartColumnIcon,
  HeartHandshake as HeartHandshakeIcon,
  ArrowLeftRight as ArrowLeftRightIcon,
  Sparkles as SparklesIcon,
} from "lucide-react";
import {
  RefreshCcw as RefreshCcwIcon,
  BookOpenText as BookOpenTextIcon,
} from "lucide-react";
import { dateLabel } from "@/domain/selectors";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { Collection } from "@/components/organisms/collection";
import { teacherOf } from "./directory";
import { TeachersView } from "./teachers-view";
import { registeredMoment } from "@/domain/people";
import { StudentsView } from "./students-view";
import { CyclesView, Complement } from "./cycles-view";
import { ReportsView } from "./reports-view";
import { LevelingsView } from "./levelings-view";
import { ExperiencesView } from "./experiences-view";
import { InconsistenciesView } from "./inconsistencies-view";
import { SingularView } from "./singular-view";
import { RecitalView } from "./recital-view";
import { EncountersView } from "./encounters-view";
import { TransitionsView } from "./transitions-view";
import { useRouter } from "next/navigation";
import {
  people,
  personById,
  occurrences,
  momentLabels,
  journeyLabel,
} from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { RecordForm } from "@/components/organisms/record-form";
import { JourneyHistory } from "@/components/organisms/journey-history";
import { Section, Disclosure, Empty } from "@/components/molecules/section";
import { Select } from "@/components/molecules/field";
import { PortalLink } from "@/components/atoms/portal-link";
import { str, versions, today, stamp, assertVersion } from "@/domain/records";
import { Guidance } from "@/features/professor/journey";
import { guidanceLabel, nucleusOf } from "@/domain/guidance";
import { MisaJourneySummary } from "./misa-reading";
import { hrefFor } from "@/domain/navigation";
export function Management({
  screen,
  personId,
  selected = true,
}: {
  screen: string;
  personId: string;
  selected?: boolean;
}) {
  const { state } = usePortal();
  const { direction } = useActingAuthor();
  const router = useRouter();
  const p = personById(personId) || people[0];
  const selection = (
    <div className="directory-context">
      <PortalLink screen={screen}>← Voltar à lista de jornadas</PortalLink>
      <Select
        label="Selecionar jornada"
        options={people.filter((p) => !p.other).map((p) => journeyLabel(p))}
        value={journeyLabel(p)}
        onChange={(e) => {
          const target = people.find((p) => journeyLabel(p) === e.target.value);
          if (target)
            router.push(
              hrefFor(screen, {
                j: target.id,
                acting: direction ? "direcao" : undefined,
              }),
            );
        }}
      />
    </div>
  );
  if (selected && !personById(personId))
    return (
      <Empty>
        Jornada não encontrada.{" "}
        <PortalLink screen={screen}>Voltar à lista</PortalLink>
      </Empty>
    );
  if (screen === "C-04") return <TeachersView />;
  if (!selected && screen === "C-05") return <StudentsView />;
  if (screen === "C-07")
    return <ReportsView personId={p.id} selected={selected} />;
  if (screen === "C-08")
    return <LevelingsView personId={p.id} selected={selected} />;
  if (screen === "C-14") return <TransitionsView />;
  if (screen === "C-05")
    return (
      <>
        {selection}
        <Identity person={p} />
        <p className="context-chips">
          <span className="chip">{journeyLabel(p)}</span>
          <span className="chip">
            Professor de referência: {teacherOf(state, p)}
          </span>
        </p>
        <nav
          className="coord-journey-actions"
          aria-label="Acompanhamento desta jornada"
        >
          {(
            [
              ["C-06", "Ciclos e orientações", RefreshCcwIcon, "yellow"],
              ["C-07", "Relatório", FileTextIcon, ""],
              ["C-08", "Mapa ou evolução", ChartColumnIcon, "orange"],
              ["C-11", "Singular", HeartHandshakeIcon, "green"],
              ["C-14", "Substituição ou transição", ArrowLeftRightIcon, ""],
            ] as const
          ).map(([s, label, Icon, tone]) => (
            <PortalLink key={s} screen={s} params={{ j: p.id }}>
              <span className={"icon-chip " + tone} aria-hidden>
                <Icon size={20} />
              </span>
              {label}
            </PortalLink>
          ))}
        </nav>
        <Disclosure
          title="Momento Atual"
          icon={<SparklesIcon size={22} />}
          open
        >
          {registeredMoment(state, p.id) ? (
            registeredMoment(state, p.id)!.values.map((v, i) => (
              <div className="topic" key={i}>
                <h3>{momentLabels[i]}</h3>
                <p>{/^\d{4}-\d{2}-\d{2}$/.test(v) ? dateLabel(v) : v}</p>
              </div>
            ))
          ) : (
            <p>Momento Atual ainda não registrado nesta Jornada.</p>
          )}
        </Disclosure>
        <Guidance person={p} coordination />
        {/IM[123]/.test(p.nucleus) && <MisaJourneySummary personId={p.id} />}
        <JourneyHistory personId={p.id} coordination />
      </>
    );
  if (screen === "C-06") return <Cycles personId={p.id} />;
  if (screen === "C-09") return <ExperiencesView />;
  if (screen === "C-12") return <RecitalView />;
  if (screen === "C-13") return <EncountersView />;
  if (screen === "C-10") return <InconsistenciesView />;
  if (screen === "C-11")
    return <SingularView personId={p.id} selected={selected} />;

  return null;
}
function Cycles({ personId }: { personId: string }) {
  return (
    <CyclesView
      personId={personId}
      extra={<GuidanceAndMural personId={personId} />}
    />
  );
}
/** Orientações pedagógicas e mural da C-06 (conteúdo e regras inalterados). */
function GuidanceAndMural({ personId }: { personId: string }) {
  const { state } = usePortal();
  const { author, direction } = useActingAuthor();
  const origin = direction ? "direcao" : "coordenacao";
  const guidanceCount = Object.keys(state.professor.guidance).length;
  const muralCount = publications(state).length;
  return (
    <>
      <Complement
        id="lk-guidance"
        title="Orientações pedagógicas"
        icon="menu_book"
        count={guidanceCount}
        summary="Publicar e consultar orientações para os professores."
        open="item-guidance"
      >
        <Section title="Orientações pedagógicas">
          <Disclosure title="Publicar orientação">
            <RecordForm
              id="guidance-publish"
              submit="Conferir publicação"
              fields={[
                { name: "title", label: "Assunto", type: "text" },
                {
                  name: "stage",
                  label: "Etapa",
                  options: ["Todas", "IM1", "IM2", "IM3"],
                },
                {
                  name: "instrument",
                  label: "Modalidade / instrumento",
                  options: [
                    "Todas",
                    ...new Set(people.map((p) => p.instrument)),
                  ],
                },
                {
                  name: "person",
                  label: "Aluno específico",
                  options: [
                    "Todos",
                    ...people
                      .filter((p) => !p.other)
                      .map((p) => journeyLabel(p)),
                  ],
                },
                {
                  name: "group",
                  label: "Dupla ou turma específica",
                  options: [
                    "Todas",
                    ...new Set(
                      occurrences
                        .filter((o) => o.group)
                        .map((o) => o.name + " · " + o.group),
                    ),
                  ],
                },
                {
                  name: "nucleus",
                  label: "Núcleo",
                  options: [
                    "Iniciação Musical",
                    "Base Musical",
                    "Formação Musical",
                  ],
                },
                {
                  name: "text",
                  label: "Orientação para os professores",
                  required: true,
                },
              ]}
              initial={{
                nucleus: nucleusOf(personById(personId) || people[0]),
                stage: "Todas",
                instrument: "Todas",
                person: "Todos",
                group: "Todas",
              }}
              onSave={(s, v) => {
                const person =
                  people.find((p) => journeyLabel(p) === v.person)?.id || "";
                const group =
                  occurrences.find((o) => o.name + " · " + o.group === v.group)
                    ?.group || "";
                const key =
                  (!v.stage || v.stage === "Todas") &&
                  (!v.instrument || v.instrument === "Todas") &&
                  !person &&
                  !group
                    ? v.nucleus
                    : [
                        v.nucleus,
                        v.stage || "Todas",
                        v.instrument || "Todas",
                        person,
                        group,
                      ].join("|");
                const old = s.professor.guidance[key];
                assertVersion(old, state.professor.guidance[key]);
                if (
                  !people.some(
                    (p) =>
                      !p.other &&
                      nucleusOf(p) === v.nucleus &&
                      (!person || p.id === person) &&
                      (!v.stage ||
                        v.stage === "Todas" ||
                        p.nucleus.match(/IM[123]/)?.[0] === v.stage) &&
                      (!v.instrument ||
                        v.instrument === "Todas" ||
                        p.instrument === v.instrument) &&
                      (!group ||
                        occurrences.some(
                          (o) => o.group === group && o.members.includes(p.id),
                        )),
                  )
                )
                  throw Error(
                    "Esta combinação não possui destinatários. Revise os filtros.",
                  );
                return {
                  ...s,
                  professor: {
                    ...s.professor,
                    guidance: {
                      ...s.professor.guidance,
                      [key]: {
                        nucleus: v.nucleus,
                        stage: v.stage,
                        instrument: v.instrument,
                        person,
                        group,
                        // B2.3 · C-06: origem pelo contexto de atuação (A6.2).
                        title: v.title || guidanceLabel({ origin }),
                        origin,
                        at: stamp(),
                        text: v.text,
                        version: Number(old?.version || 0) + 1,
                        author,
                        date: today,
                        previous: old || null,
                      },
                    },
                  },
                };
              }}
            />
          </Disclosure>
          <Collection
            id="guidance"
            media={() => <BookOpenTextIcon size={20} />}
            items={Object.entries(state.professor.guidance)}
            getId={(r) => r[0]}
            search={([key, g]) => [key, g.title, g.text, g.nucleus].join(" ")}
            label="orientações"
            searchLabel="Buscar assunto ou núcleo"
            renderRow={([key, g]) => (
              <div>
                <h3>{String(g.title || g.nucleus || key)}</h3>
                <p>
                  {String(g.nucleus || key)} · versão {g.version} · {g.date}
                </p>
              </div>
            )}
            renderDetail={([key, g]) => (
              <Disclosure
                open
                title={
                  String(g.title || g.nucleus || key) + " · versão " + g.version
                }
                key={key}
              >
                <p>
                  {String(g.nucleus || key)} ·{" "}
                  {String(g.stage || "Todas as etapas")} ·{" "}
                  {String(g.instrument || "Todas as modalidades")} ·{" "}
                  {personById(String(g.person))?.name ||
                    String(g.group || "Todos os destinatários deste contexto")}
                </p>
                <p>{g.text}</p>
                <Disclosure title="Versões anteriores">
                  {versions(g.previous).map((v, i) => (
                    <p key={i}>
                      Versão {str(v.version)} · {str(v.date)} · {str(v.text)}
                    </p>
                  ))}
                </Disclosure>
              </Disclosure>
            )}
          />
        </Section>
      </Complement>
      <Complement
        id="lk-mural"
        title="Gestão do Mural Larmonia"
        icon="campaign"
        count={muralCount}
        summary="Publicações institucionais do mural dos professores."
        open="item-mural"
      >
        <MuralManagement />
      </Complement>
    </>
  );
}
