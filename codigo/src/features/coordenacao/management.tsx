"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { MuralEditor, MuralManagement } from "./mural-management";
import { Icon } from "@/components/atoms/icon";
import { Modal } from "@/components/organisms/modal";
import { BookOpenText as BookOpenTextIcon } from "lucide-react";
import { Collection } from "@/components/organisms/collection";
import { TeachersView } from "./teachers-view";
import { StudentsView } from "./students-view";
import { JourneyFullView } from "./journey-full-view";
import { CyclesView, Complement } from "./cycles-view";
import { ReportsView } from "./reports-view";
import { LevelingsView } from "./levelings-view";
import { ExperiencesView } from "./experiences-view";
import { InconsistenciesView } from "./inconsistencies-view";
import { SingularView } from "./singular-view";
import { RecitalView } from "./recital-view";
import { EncountersView } from "./encounters-view";
import { TransitionsView } from "./transitions-view";
import { people, personById } from "@/data/catalog";
import { enviarApi, novaChave } from "@/infrastructure/api-portal";
import { dateLabel } from "@/domain/selectors";
import {
  useAtuacao,
  useJornadasCoordenacao,
  useMuralCoordenacao,
  useOrientacoesCoordenacao,
} from "./servidor";
import { RecordForm } from "@/components/organisms/record-form";
import { Section, Disclosure, Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";

const NUCLEO_ID_POR_ROTULO: Record<string, string> = {
  "Iniciação Musical": "kids",
  "Base Musical": "base-musical",
  "Formação Musical": "formacao-musical-7",
  "Formação Musical 7+": "formacao-musical-7",
  KIDS: "kids",
  kids: "kids",
  "base-musical": "base-musical",
  "formacao-musical-7": "formacao-musical-7",
};

const ROTULO_POR_NUCLEO_ID: Record<string, string> = {
  kids: "Iniciação Musical",
  "base-musical": "Base Musical",
  "formacao-musical-7": "Formação Musical",
};

/** Identificador de Jornada do servidor (UUID). */
const ID_SERVIDOR = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;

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
  const jId = selected ? personId : p.id;
  if (screen === "C-04") return <TeachersView />;
  if (!selected && screen === "C-05") return <StudentsView />;
  if (screen === "C-07")
    return <ReportsView personId={selected ? personId : ""} selected={selected} />;
  if (screen === "C-08")
    return <LevelingsView personId={jId} selected={selected} />;
  if (screen === "C-14") return <TransitionsView />;
  if (screen === "C-05")
    // Jornada do servidor (UUID): a JourneyFullView lê e trata a ausência,
    // como o cabeçalho em screen-page.tsx. Só o id que não é do servidor nem
    // da demonstração vira "não encontrada" aqui.
    return selected && !personById(personId) && !ID_SERVIDOR.test(personId) ? (
      <Empty>
        Jornada não encontrada.{" "}
        <PortalLink screen={screen}>Voltar à lista</PortalLink>
      </Empty>
    ) : (
      <JourneyFullView personId={jId} />
    );
  if (screen === "C-06") return <Cycles />;
  if (screen === "C-09") return <ExperiencesView />;
  if (screen === "C-12") return <RecitalView />;
  if (screen === "C-13") return <EncountersView />;
  if (screen === "C-10") return <InconsistenciesView />;
  if (screen === "C-11")
    return <SingularView personId={jId} selected={selected} />;

  return null;
}

function Cycles() {
  return <CyclesView extra={<GuidanceAndMural />} />;
}

/** Orientações pedagógicas e mural da C-06 (ligados ao servidor). */
function GuidanceAndMural() {
  const { atuacao, nucleosVigentes } = useAtuacao();
  const orientacoesLeitura = useOrientacoesCoordenacao();
  const muralLeitura = useMuralCoordenacao();
  const jornadasLeitura = useJornadasCoordenacao();
  const orientacoes = orientacoesLeitura.dados ?? [];
  const publicacoes = muralLeitura.dados ?? [];
  const jornadas = jornadasLeitura.dados?.jornadas ?? [];

  const [guideOpen, setGuideOpen] = useState(false);
  const [muralKey, setMuralKey] = useState(
    useSearchParams().get("item-mural-management") || "",
  );
  const editingPub = publicacoes.find((p) => p.id === muralKey);

  const modalidades = [...new Set(jornadas.map((j) => j.descricao).filter(Boolean))].sort();
  const alunos = jornadas.map((j) => `${j.pessoaNome} · ${j.descricao}`);
  const defaultNucleoId = nucleosVigentes[0] ?? jornadas[0]?.nucleoId ?? "kids";
  const defaultNucleoRotulo = ROTULO_POR_NUCLEO_ID[defaultNucleoId] ?? "Iniciação Musical";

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
              Para os professores de um núcleo, etapa, modalidade ou aluno.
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
            onClick={() => setMuralKey("mural:nova")}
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
              options: ["Todas", ...modalidades],
            },
            {
              name: "person",
              label: "Aluno específico",
              options: ["Todos", ...alunos],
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
            nucleus: defaultNucleoRotulo,
            stage: "Todas",
            instrument: "Todas",
            person: "Todos",
          }}
          onSubmit={async (v) => {
            const nucleoId = NUCLEO_ID_POR_ROTULO[v.nucleus] ?? v.nucleus;
            const etapa = v.stage && v.stage !== "Todas" ? v.stage : undefined;
            const jornada =
              v.person && v.person !== "Todos"
                ? jornadas.find((j) => `${j.pessoaNome} · ${j.descricao}` === v.person)
                : undefined;
            const disc =
              v.instrument && v.instrument !== "Todas"
                ? jornadas.find((j) => j.descricao === v.instrument)?.disciplinaEmusysId ||
                  v.instrument
                : undefined;
            const existente = orientacoes.find(
              (o) =>
                o.nucleoId === nucleoId &&
                (o.etapa ?? undefined) === etapa &&
                (o.disciplinaEmusysId ?? undefined) === disc &&
                (o.jornadaId ?? undefined) === jornada?.id,
            );
            await enviarApi("/api/coordenacao/orientacoes/", {
              chaveOperacao: novaChave(),
              nucleoId,
              ...(etapa ? { etapa } : {}),
              ...(disc ? { disciplinaEmusysId: disc } : {}),
              ...(jornada ? { jornadaId: jornada.id } : {}),
              ...(v.title ? { titulo: v.title } : {}),
              texto: v.text,
              versaoEsperada: existente?.versao ?? 0,
              ...(atuacao ? { atuacao } : {}),
            });
            orientacoesLeitura.recarregar();
            setGuideOpen(false);
          }}
        />
      </Modal>

      <Modal
        open={!!muralKey}
        onClose={() => setMuralKey("")}
        icon="campaign"
        tone="coral"
        eyebrow="Mural Larmonia"
        title={editingPub ? "Editar publicação" : "Nova publicação"}
        lead={
          editingPub
            ? "Altere, programe ou retire esta publicação do mural."
            : "Comunicado, evento ou convite para o mural dos professores."
        }
        closeLabel="Fechar publicação"
        className="ck-form-modal"
      >
        {muralKey && (
          <MuralEditor
            key={muralKey}
            recordKey={muralKey}
            publicacao={editingPub}
            onSalvo={() => {
              muralLeitura.recarregar();
              setMuralKey("");
            }}
          />
        )}
      </Modal>

      <Complement
        id="lk-guidance"
        title="Orientações publicadas"
        icon="menu_book"
        count={orientacoes.length}
        summary="Consultar as orientações para os professores."
        open="item-guidance"
      >
        <Section title="Orientações pedagógicas">
          <Collection
            id="guidance"
            media={() => <BookOpenTextIcon size={20} />}
            items={orientacoes}
            getId={(g) => g.id}
            search={(g) =>
              [g.titulo ?? "", g.texto, g.nucleoNome, g.pessoaNome ?? ""].join(" ")
            }
            label="orientações"
            searchLabel="Buscar assunto ou núcleo"
            renderRow={(g) => (
              <div>
                <h3>{g.titulo || g.nucleoNome}</h3>
                <p>
                  {g.nucleoNome} · {dateLabel(g.registradoEm)}
                </p>
              </div>
            )}
            renderDetail={(g) => (
              <Disclosure
                open
                title={g.titulo || g.nucleoNome}
                key={g.id}
              >
                <p>
                  {g.nucleoNome} · {g.etapa || "Todas as etapas"} ·{" "}
                  {g.disciplinaEmusysId || "Todas as modalidades"} ·{" "}
                  {g.pessoaNome || "Todos os destinatários deste contexto"}
                </p>
                <p>{g.texto}</p>
              </Disclosure>
            )}
          />
        </Section>
      </Complement>
      <Complement
        id="lk-mural"
        title="Gestão do Mural Larmonia"
        icon="campaign"
        count={publicacoes.length}
        summary="Consultar e editar as publicações do mural dos professores."
        open="item-mural"
      >
        <MuralManagement onEdit={setMuralKey} publicacoes={publicacoes} />
      </Complement>
    </>
  );
}
