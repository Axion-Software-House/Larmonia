"use client";
import { personById } from "@/data/catalog";
import { enviarApi, novaChave, useLeitura } from "@/infrastructure/api-portal";
import { useAtuacao } from "@/features/coordenacao/servidor";
import type { OfertaResumoServidor } from "@/domain/coordenacao-servidor";
import {
  RecordForm,
  type FormField,
  type Values,
} from "@/components/organisms/record-form";
import type { PortalState } from "@/domain/models";
import { Section } from "@/components/molecules/section";
import { Button } from "@/components/atoms/button";
import {
  list,
  obj,
  str,
  strings,
  author,
  today,
  stamp,
  uid,
  event,
  type RecordData,
} from "@/domain/records";
import pedagogy from "@/data/pedagogy.json";
import { currentInternalNote } from "@/domain/experience-internal-note";


/** Campos da indicação do professor (P-07). */
/** Leitura ainda não registrada pelo professor (grava vazio). */
const NOT_EVALUATED = "Não avaliado";
export const indicationFields: FormField[] = [
  {
    name: "type",
    label: "Qual experiência faz sentido agora?",
    options: pedagogy.experiences.filter((x) => x !== "Selecione"),
    required: true,
  },
  { name: "edition", label: "Oferta / edição", type: "text" },
  {
    name: "reading",
    label: "Leitura para esta edição do Recital",
    options: [
      NOT_EVALUATED,
      "Apto para esta edição",
      "Apto com acompanhamento",
      "Continuar em preparação para outra oportunidade",
      "Avaliar com a Coordenação",
    ],
  },
  {
    name: "other",
    label: "Qual outra experiência? · se aplicável",
  },
  {
    name: "contribution",
    label: "O que esta experiência pode favorecer?",
    required: true,
  },
  {
    name: "evidence",
    label: "Quais evidências sustentam a indicação?",
    required: true,
  },
  { name: "care", label: "Cuidados e apoios necessários" },
  {
    name: "bandRole",
    label: "Função / instrumento e disponibilidade · para Prática de Banda",
  },
];
export const indicationInitial: Record<string, string> = {
  type: "Recital / apresentação",
  edition: "Recital Larmonia 2026",
  reading: NOT_EVALUATED,
};
/** Regra de indicação: professor indica; a coordenação analisa e confirma. */
export const saveIndication =
  (personId: string) =>
  (s: PortalState, v: Values): PortalState => {
    if (v.type !== "Recital / apresentação")
      v = {
        ...v,
        reading: "",
        edition: v.edition === "Recital Larmonia 2026" ? "" : v.edition,
      };
    if (v.type === "Outra experiência" && !v.other?.trim())
      throw Error("Descreva a outra experiência.");
    if (v.type === "Recital / apresentação") {
      if (!v.edition?.trim()) throw Error("Informe a edição do Recital.");
      // Não presumir aptidão: sem leitura escolhida, a indicação fica
      // "Não avaliado" (campo vazio).
      v = {
        ...v,
        edition: v.edition.trim(),
        reading: !v.reading || v.reading === NOT_EVALUATED ? "" : v.reading,
      };
    }
    if (
      list(s.indications).some(
        (i) =>
          i.person === personId &&
          i.type === v.type &&
          i.edition === v.edition &&
          i.participation !== "Cancelada" &&
          // "Não indicada neste momento" não impede nova indicação futura
          // (exceto no Recital, cuja edição segue a C-12).
          !(
            i.state === "Continuar em preparação" &&
            i.type !== "Recital / apresentação"
          ),
      )
    )
      throw Error("Já existe indicação para esta experiência e edição.");
    return event(
      {
        ...s,
        indications: [
          ...list(s.indications),
          {
            ...v,
            id: uid(),
            person: personId,
            date: today,
            at: stamp(),
            author,
            state: "Em análise",
            participation: "Não confirmada",
            history: [],
          },
        ],
      },
      "Indicação enviada",
      v.type,
      [personId],
    );
  };
const NOT_NOW = "Não indicada neste momento";
const c09Label = (state: string) =>
  state === "Continuar em preparação" ? NOT_NOW : state || "Em análise";
/**
 * Decisão da Coordenação sobre uma indicação (C-09, C-12, C-13). Regras e
 * valores inalterados. Variante `c09`: a decisão "Continuar em preparação" é
 * exibida como "Não indicada neste momento" (mesmo valor gravado) e a
 * disponibilidade passa a poder registrar "Aguardando vaga", com motivo,
 * separada da aprovação pedagógica (campos aditivos `availability` e
 * `availabilityReason`; a transição registra a mudança). Na C-09 (CT-01, D1),
 * a devolutiva ao professor (`text`, gravada em `response`) e a justificativa
 * interna C1 (`internalNote`, opcional) são campos distintos, sem cópia
 * automática; a justificativa interna é versionada em
 * `domain/experience-internal-note.ts` e nunca vai ao histórico da P-07.
 */
export function ExperienceDecisionForm({
  i,
  recital = false,
  c09 = false,
  ofertas: ofertasProp,
  onSaved,
}: {
  i: RecordData;
  recital?: boolean;
  c09?: boolean;
  ofertas?: OfertaResumoServidor[];
  onSaved?: () => void;
}) {
  const { atuacao } = useAtuacao();
  const precisaOfertas =
    ofertasProp === undefined &&
    ["Encontro Musical", "Sessão Musical"].includes(str(i.tipo ?? i.type));
  const ofertasLeitura = useLeitura<OfertaResumoServidor[]>(
    precisaOfertas ? "/api/coordenacao/ofertas/" : null,
  );
  const ofertas = ofertasProp ?? ofertasLeitura.dados ?? [];
  const tipo = str(i.tipo ?? i.type);
  const offerIdAtual = str(i.ofertaId ?? i.offerId);
  const versaoEsperada = Number(i.versao ?? i.version ?? 1);
  const ofertasDoTipo = ofertas
    .filter((o) => o.tipo === tipo && o.fase !== "Proposta")
    .map((o) => ({
      id: o.id,
      label: o.titulo + " · " + (o.datas[0]?.data || ""),
    }));
  const noteAtual = Array.isArray(i.justificativaInterna)
    ? str((i.justificativaInterna[0] as Record<string, unknown> | undefined)?.texto)
    : currentInternalNote(i);
  const decAtual = str(i.decisao ?? i.state);
  const dispAtual = str(i.disponibilidade ?? i.availability);
  const motivoAtual = str(i.motivoEspera ?? i.availabilityReason);
  const famAtual = str(i.familia ?? i.family);
  const condAtual =
    typeof i.condicoes === "boolean"
      ? i.condicoes
        ? "Sim"
        : "Não"
      : str(i.conditions) || "Não";
  const partAtual = str(i.participacao ?? i.participation);
  const respAtual = str(i.devolutiva ?? i.response);
  return (
    <RecordForm
      key={JSON.stringify(i)}
      id={"experience-decision:" + str(i.id)}
      submit={c09 ? "Conferir decisão" : undefined}
      reviewTitle={c09 ? "Conferir decisão sobre a indicação" : undefined}
      initial={{
        offer:
          ofertasDoTipo.find((o) => o.id === offerIdAtual)?.label ||
          "Não vinculada",
        decision: c09 ? c09Label(decAtual) : decAtual || "Em análise",
        ...(c09
          ? {
              availability: dispAtual || "Não registrada",
              availabilityReason: motivoAtual,
              internalNote: noteAtual,
            }
          : {}),
        participation: partAtual || "Não confirmada",
        family: famAtual || "Aguardando",
        conditions: condAtual,
        text: respAtual,
        ...(recital ? { accompanimentPlan: str(i.accompanimentPlan) } : {}),
      }}
      fields={[
        ...(["Encontro Musical", "Sessão Musical"].includes(tipo)
          ? [
              {
                name: "offer",
                label: "Oferta vinculada",
                options: [
                  "Não vinculada",
                  ...ofertasDoTipo.map((o) => o.label),
                ],
                help: "Confira as ofertas na C-13 antes de confirmar.",
              },
            ]
          : []),
        {
          name: "decision",
          ...(recital ? { group: "Camada 2 · Decisão da Coordenação" } : {}),
          label: "Decisão pedagógica",
          options: [
            "Em análise",
            "Pedir complemento",
            "Favorável",
            c09 ? NOT_NOW : "Continuar em preparação",
          ],
        },
        ...(c09
          ? [
              {
                name: "availability",
                label: "Disponibilidade de vaga ou agenda",
                options: ["Não registrada", "Aguardando vaga"],
                help: "Aguardando vaga: aprovação pedagógica sem vaga ou agenda confirmada. Não garante vaga futura.",
              },
              {
                name: "availabilityReason",
                label: "Motivo da espera · quando aguardando vaga",
              },
            ]
          : []),
        ...(recital
          ? [
              {
                name: "accompanimentPlan",
                group: "Camada 2 · Decisão da Coordenação",
                label:
                  "Acompanhamento necessário · o que preparar, quem acompanha e próximo passo",
                help: "Preencha quando a leitura pede acompanhamento. Não é diagnóstico nem encaminhamento ao Singular.",
              },
            ]
          : []),
        {
          name: "family",
          ...(recital ? { group: "Camada 3 · Resposta da família" } : {}),
          label: "Resposta da família / aluno",
          options: [
            "Aguardando",
            "Confirmou interesse",
            "Não participará",
            "Não se aplica",
          ],
        },
        {
          name: "conditions",
          ...(recital ? { group: "Camada 2 · Decisão da Coordenação" } : {}),
          label: "Condições institucionais conferidas?",
          options: ["Não", "Sim"],
        },
        {
          name: "participation",
          ...(recital
            ? { group: "Camada 4 · Confirmação de participação" }
            : {}),
          label: "Situação da participação",
          options: ["Não confirmada", "Confirmada", "Cancelada"],
        },
        {
          name: "text",
          ...(recital ? { group: "Camada 2 · Decisão da Coordenação" } : {}),
          label: c09 ? "Devolutiva ao professor" : "Orientação / justificativa",
          ...(c09 ? { help: "Mostrada ao professor na P-07." } : {}),
          required: true,
        },
        ...(c09
          ? [
              {
                name: "internalNote",
                label: "Justificativa interna · Coordenação e Direção (C1)",
                help: "Não aparece ao professor e não é copiada para a devolutiva.",
              },
            ]
          : []),
      ]}
      onSubmit={async (raw) => {
        const v = c09
          ? {
              ...raw,
              decision:
                raw.decision === NOT_NOW
                  ? "Continuar em preparação"
                  : raw.decision,
            }
          : raw;
        if (c09) {
          if (
            v.availability === "Aguardando vaga" &&
            v.decision !== "Favorável"
          )
            throw Error("Aguardando vaga exige decisão pedagógica favorável.");
          if (
            v.availability === "Aguardando vaga" &&
            v.participation === "Confirmada"
          )
            throw Error(
              "Uma participação confirmada não está aguardando vaga.",
            );
          if (
            v.availability === "Aguardando vaga" &&
            !v.availabilityReason?.trim()
          )
            throw Error("Informe o motivo da espera.");
        }
        const offerId =
          ofertasDoTipo.find((o) => o.label === v.offer)?.id || undefined;
        await enviarApi(`/api/coordenacao/indicacoes/${str(i.id)}/decisao/`, {
          chaveOperacao: novaChave(),
          versaoEsperada,
          decisao: v.decision,
          ...(c09
            ? {
                disponibilidade:
                  v.availability === "Aguardando vaga" ? "Aguardando vaga" : null,
                motivoEspera:
                  v.availability === "Aguardando vaga"
                    ? v.availabilityReason
                    : null,
                justificativaInterna: v.internalNote || undefined,
              }
            : {}),
          familia: v.family,
          condicoes: v.conditions === "Sim",
          participacao: v.participation,
          devolutiva: v.text,
          ...(offerId ? { ofertaId: offerId } : { ofertaId: null }),
          ...(recital && v.accompanimentPlan !== undefined
            ? { planoAcompanhamento: v.accompanimentPlan }
            : {}),
          ...(atuacao ? { atuacao } : {}),
        });
        onSaved?.();
      }}
    />
  );
}
/**
 * Registro da realização de uma apresentação (C-12; regra existente: uma
 * única realização por apresentação, com presença por participante e
 * registro no histórico da Jornada).
 */
export function PerformanceForm({
  p,
  onSaved,
}: {
  p: RecordData;
  onSaved?: () => void;
}) {
  const parts = Array.isArray(p.participantes)
    ? (p.participantes as { jornadaId: string; pessoaNome: string }[])
    : strings(p.members).map((id) => ({
        jornadaId: id,
        pessoaNome: personById(id)?.name || id,
      }));
  const versaoEsperada = Number(p.versao ?? p.version ?? 1);
  return (
    <RecordForm
      id={"performance:" + str(p.id)}
      fields={[
        {
          name: "text",
          label: "Registro geral da experiência",
          required: true,
        },
        ...parts.flatMap((pt) => [
          {
            name: "presence-" + pt.jornadaId,
            label: "Participação de " + pt.pessoaNome,
            options: ["Presente", "Ausente"],
          },
          {
            name: "note-" + pt.jornadaId,
            label: "Observação individual de " + pt.pessoaNome,
          },
        ]),
      ]}
      initial={Object.fromEntries(
        parts.map((pt) => ["presence-" + pt.jornadaId, "Presente"]),
      )}
      onSubmit={async (v) => {
        await enviarApi(`/api/recital/apresentacoes/${str(p.id)}/realizacao/`, {
          chaveOperacao: novaChave(),
          versaoEsperada,
          texto: v.text,
          participantes: parts.map((pt) => ({
            jornadaId: pt.jornadaId,
            presenca: v["presence-" + pt.jornadaId] || "Presente",
            ...(v["note-" + pt.jornadaId]
              ? { observacao: v["note-" + pt.jornadaId] }
              : {}),
          })),
        });
        onSaved?.();
      }}
    >
      <p>
        Registro único de realização da apresentação após o evento.
      </p>
    </RecordForm>
  );
}
/** Corpo da preparação para POST /api/recital/apresentacoes/ (sem a chave). */
export interface CorpoApresentacao {
  apresentacaoId?: string;
  versaoEsperada: number;
  edicaoId: string;
  musica: string;
  autoria: string;
  arranjo?: string;
  duracao: number;
  formacao: string;
  dataApresentacao: string | null;
  preparacao: string;
  acompanhamento?: string;
  cuidados?: string;
  participantes: { jornadaId: string; funcao?: string }[];
  motivo?: string;
  atuacao: "professor";
}

/**
 * Preparar apresentação do Recital (P-07 · ESC-16) ligada ao servidor (F2):
 * participantes só entre as Jornadas confirmadas na mesma edição (lista do
 * servidor); duração, formação, edição encerrada, versão e confirmação são
 * conferidas no servidor (src/server/servicos/coordenacao/recital-apresentacoes.ts).
 */
export function PresentationForm({
  personId,
  old,
  onDone,
  confirmados,
  onSubmit,
}: {
  personId: string;
  old: RecordData;
  onDone: () => void;
  /** Jornadas confirmadas na edição (servidor). */
  confirmados: { id: string; name: string }[];
  onSubmit: (corpo: CorpoApresentacao) => Promise<void>;
}) {
  const edicaoId = str(old.edicaoId);
  const fields: FormField[] = [
    { name: "song", label: "Música", type: "text", required: true, group: "Repertório" },
    { name: "composer", label: "Autoria / compositor", type: "text", required: true, group: "Repertório" },
    { name: "arrangement", label: "Versão / arranjo", type: "text", group: "Repertório" },
    { name: "duration", label: "Duração · de 1 a 180 segundos", type: "number", required: true, group: "Repertório" },
    {
      name: "eventDate",
      label: "Data da apresentação · deixe em branco para “A definir”",
      type: "date",
      group: "Repertório",
    },
    { name: "formation", label: "Formação", options: ["Solo", "Dupla", "Trio", "Grupo", "Banda"], group: "Participantes" },
    ...confirmados.flatMap((p) => [
      { name: "member-" + p.id, label: p.name, options: ["Não participa", "Participa"], group: "Participantes" },
      { name: "role-" + p.id, label: "Função / instrumento de " + p.name, type: "text", group: "Participantes" },
    ]),
    {
      name: "preparation",
      label: "Estágio de preparação",
      options: ["Em preparação", "Repertório definido", "Em ensaio", "Pronto para apresentação"],
      group: "Preparação",
    },
    { name: "accompaniment", label: "Acompanhamento e necessidades técnicas", group: "Preparação" },
    { name: "care", label: "Cuidados relevantes", group: "Preparação" },
    ...(old.id ? [{ name: "reason", label: "Motivo da alteração", required: true, group: "Preparação" }] : []),
  ];
  return (
    <Section title="Preparar apresentação">
      <RecordForm
        onSaved={onDone}
        id={"presentation:" + personId + ":" + (str(old.id) || "new:" + edicaoId)}
        fields={fields}
        initial={{
          ...Object.fromEntries(fields.map((f) => [f.name, str(old[f.name])])),
          formation: str(old.formation) || "Solo",
          eventDate: /^\d{4}-\d{2}-\d{2}$/.test(str(old.eventDate)) ? str(old.eventDate) : "",
          preparation: str(old.preparation) || "Em preparação",
          ...Object.fromEntries(
            confirmados.flatMap((p) => [
              [
                "member-" + p.id,
                old.id
                  ? strings(old.members).includes(p.id)
                    ? "Participa"
                    : "Não participa"
                  : p.id === personId
                    ? "Participa"
                    : "Não participa",
              ],
              ["role-" + p.id, str(obj(old.roles)[p.id])],
            ]),
          ),
        }}
        onSubmit={async (v) => {
          if (!edicaoId) throw Error("Informe a edição do Recital.");
          const membros = confirmados.filter((p) => v["member-" + p.id] === "Participa");
          await onSubmit({
            ...(old.id ? { apresentacaoId: str(old.id) } : {}),
            versaoEsperada: Number(old.version || 0),
            edicaoId,
            musica: v.song,
            autoria: v.composer,
            arranjo: v.arrangement || undefined,
            duracao: Number(v.duration),
            formacao: v.formation,
            dataApresentacao: v.eventDate || null,
            preparacao: v.preparation,
            acompanhamento: v.accompaniment || undefined,
            cuidados: v.care || undefined,
            participantes: membros.map((p) => ({ jornadaId: p.id, funcao: v["role-" + p.id] || undefined })),
            motivo: v.reason || undefined,
            atuacao: "professor",
          });
        }}
      />
      <Button onClick={onDone}>Voltar às experiências</Button>
    </Section>
  );
}
