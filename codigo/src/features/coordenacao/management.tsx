"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MuralEditor, MuralManagement } from "./mural-management";
import { Icon } from "@/components/atoms/icon";
import { Modal } from "@/components/organisms/modal";
import { publications } from "@/domain/mural";
import { BookOpenText as BookOpenTextIcon } from "lucide-react";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { Collection } from "@/components/organisms/collection";
import { TeachersView } from "./teachers-view";
import { StudentsView } from "./students-view";
import { JourneyFullView, useActingNuclei } from "./journey-full-view";
import { CyclesView, Complement } from "./cycles-view";
import { ReportsView } from "./reports-view";
import { LevelingsView } from "./levelings-view";
import { ExperiencesView } from "./experiences-view";
import { InconsistenciesView } from "./inconsistencies-view";
import { SingularView } from "./singular-view";
import { RecitalView } from "./recital-view";
import { EncountersView } from "./encounters-view";
import { TransitionsView } from "./transitions-view";
import { people, personById, occurrences, journeyLabel } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { RecordForm } from "@/components/organisms/record-form";
import { Section, Disclosure, Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import { today, stamp, assertVersion, uid, str } from "@/domain/records";
import { guidanceLabel, nucleusOf } from "@/domain/guidance";
import { OUT_OF_SCOPE, inCoordinationScope } from "@/domain/journey-view";
export function Management({
  screen,
  personId,
  selected = true,
}: {
  screen: string;
  personId: string;
  selected?: boolean;
}) {
  const p = personById(personId) || people[0];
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
  if (screen === "C-05") return <JourneyFullView personId={p.id} />;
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
  const nuclei = useActingNuclei();
  const guidanceCount = Object.keys(state.professor.guidance).length;
  const muralCount = publications(state).length;
  // Formulários de publicação em modal; fecham sozinhos ao publicar.
  const [guideOpen, setGuideOpen] = useState(false);
  // Edição pela lista ou pelo endereço (`item-mural-management`).
  const [muralKey, setMuralKey] = useState(
    useSearchParams().get("item-mural-management") || "",
  );
  const muralSig = publications(state)
    .map((p) => p.key + ":" + str(p.version))
    .join("|");
  const editing = publications(state).some((p) => p.key === muralKey);
  const guideSig = Object.values(state.professor.guidance)
    .map((g) => String(g.version))
    .join("|");
  const seen = useRef({ guideSig, muralSig });
  useEffect(() => {
    if (guideSig !== seen.current.guideSig) setGuideOpen(false);
    if (muralSig !== seen.current.muralSig) setMuralKey("");
    seen.current = { guideSig, muralSig };
  }, [guideSig, muralSig]);
  return (
    <>
      <div className="ck-publish" aria-label="Publicar">
        <article className="ck-publish-card tone-blue">
          <span className="ck-publish-icon" aria-hidden>
            <Icon name="menu_book" size={24} />
          </span>
          <div>
            <h3>Orientação pedagógica</h3>
            <p>
              Para os professores de um núcleo, etapa, modalidade, aluno ou
              turma.
            </p>
          </div>
          <button
            type="button"
            className="tv-btn tv-btn-primary"
            onClick={() => setGuideOpen(true)}
          >
            <Icon name="edit_note" size={20} />
            Publicar orientação
          </button>
        </article>
        <article className="ck-publish-card tone-coral">
          <span className="ck-publish-icon" aria-hidden>
            <Icon name="campaign" size={24} />
          </span>
          <div>
            <h3>Publicação no mural</h3>
            <p>
              Comunicados, eventos e convites no Mural Larmonia dos professores.
            </p>
          </div>
          <button
            type="button"
            className="tv-btn tv-btn-primary"
            onClick={() => setMuralKey("mural:" + uid())}
          >
            <Icon name="add_circle" size={20} />
            Nova publicação
          </button>
        </article>
      </div>

      <Modal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        icon="menu_book"
        eyebrow="Orientações pedagógicas"
        title="Publicar orientação"
        lead="Escolha quem recebe e escreva a orientação para os professores."
        closeLabel="Fechar publicação"
        className="ck-form-modal"
      >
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
              options: ["Todas", ...new Set(people.map((p) => p.instrument))],
            },
            {
              name: "person",
              label: "Aluno específico",
              options: [
                "Todos",
                ...people.filter((p) => !p.other).map((p) => journeyLabel(p)),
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
            // ESC-37 · destino só nos núcleos do coordenador (GOV-03).
            if (!inCoordinationScope(nuclei, v.nucleus))
              throw Error(OUT_OF_SCOPE);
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
      </Modal>

      <Modal
        open={!!muralKey}
        onClose={() => setMuralKey("")}
        icon="campaign"
        tone="coral"
        eyebrow="Mural Larmonia"
        title={editing ? "Editar publicação" : "Nova publicação"}
        lead={
          editing
            ? "Altere, programe ou retire esta publicação do mural."
            : "Comunicado, evento ou convite para o mural dos professores."
        }
        closeLabel="Fechar publicação"
        className="ck-form-modal"
      >
        {muralKey && <MuralEditor key={muralKey} recordKey={muralKey} />}
      </Modal>

      <Complement
        id="lk-guidance"
        title="Orientações publicadas"
        icon="menu_book"
        count={guidanceCount}
        summary="Consultar as orientações para os professores."
        open="item-guidance"
      >
        <Section title="Orientações pedagógicas">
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
                  {String(g.nucleus || key)} · {g.date}
                </p>
              </div>
            )}
            renderDetail={([key, g]) => (
              <Disclosure
                open
                title={String(g.title || g.nucleus || key)}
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
        summary="Consultar e editar as publicações do mural dos professores."
        open="item-mural"
      >
        <MuralManagement onEdit={setMuralKey} />
      </Complement>
    </>
  );
}
