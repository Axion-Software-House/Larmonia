"use client";
import { isEditionClosed } from "@/domain/recital-editions";
import { isProposal, reachesNucleus } from "@/domain/encounter-flow";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { usePortal } from "@/infrastructure/portal-provider";
import { people, personById } from "@/data/catalog";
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
  assertVersion,
  type RecordData,
} from "@/domain/records";
import pedagogy from "@/data/pedagogy.json";
import { confirmedEditions, confirmedIn } from "@/domain/recital";
import {
  appendInternalNote,
  currentInternalNote,
  withoutInternalNote,
} from "@/domain/experience-internal-note";

const CHOOSE = "Selecione a edição";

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
}: {
  i: RecordData;
  recital?: boolean;
  c09?: boolean;
}) {
  const { state } = usePortal();
  const { author: actingAuthor } = useActingAuthor();
  return (
    <RecordForm
      key={JSON.stringify(i)}
      id={"experience-decision:" + i.id}
      submit={c09 ? "Conferir decisão" : undefined}
      reviewTitle={c09 ? "Conferir decisão sobre a indicação" : undefined}
      initial={{
        offer:
          list(obj(state.coordination).offers)
            .map((o) => ({
              id: o.id,
              label: str(o.title) + " · " + str(o.date),
            }))
            .find((o) => o.id === i.offerId)?.label || "Não vinculada",
        decision: c09 ? c09Label(str(i.state)) : str(i.state) || "Em análise",
        ...(c09
          ? {
              availability: str(i.availability) || "Não registrada",
              availabilityReason: str(i.availabilityReason),
              internalNote: currentInternalNote(i),
            }
          : {}),
        participation: str(i.participation) || "Não confirmada",
        family: str(i.family) || "Aguardando",
        conditions: str(i.conditions) || "Não",
        text: str(i.response),
        ...(recital ? { accompanimentPlan: str(i.accompanimentPlan) } : {}),
      }}
      fields={[
        ...(["Encontro Musical", "Sessão Musical"].includes(str(i.type))
          ? [
              {
                name: "offer",
                label: "Oferta vinculada",
                options: [
                  "Não vinculada",
                  ...list(obj(state.coordination).offers)
                    // Proposta não recebe vínculo: só oferta publicada (CT-02).
                    .filter((o) => o.type === i.type && !isProposal(o))
                    .map((o) => str(o.title) + " · " + str(o.date)),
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
      onSave={(s, raw) => {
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
        const current = list(s.indications).find((r) => r.id === i.id);
        assertVersion(current, i);
        if (
          v.participation === "Confirmada" &&
          (v.decision !== "Favorável" ||
            v.conditions !== "Sim" ||
            !["Confirmou interesse", "Não se aplica"].includes(v.family))
        )
          throw Error(
            "Confirmação requer decisão favorável, condições conferidas e resposta aplicável da família.",
          );
        const offerId = str(
          list(obj(s.coordination).offers).find(
            (o) => str(o.title) + " · " + str(o.date) === v.offer,
          )?.id,
        );
        if (
          v.participation === "Confirmada" &&
          ["Encontro Musical", "Sessão Musical"].includes(str(i.type))
        ) {
          const offer = list(obj(s.coordination).offers).find(
            (o) => o.id === offerId,
          );
          if (
            !offer ||
            offer.type !== i.type ||
            (offer.state !== "Aberta" &&
              !(
                i.participation === "Confirmada" &&
                i.offerId === offerId &&
                offer.state === "Inscrições encerradas"
              ))
          )
            throw Error("Selecione uma oferta aberta do mesmo tipo.");
          // CT-02: a publicação não amplia o acesso a Jornadas de outros núcleos.
          const journey = personById(str(i.person));
          if (journey && !reachesNucleus(offer, journey.nucleus))
            throw Error(
              "A oferta não foi publicada para o núcleo desta Jornada.",
            );
          if (
            list(s.indications).filter(
              (x) =>
                x.id !== i.id &&
                x.offerId === offerId &&
                x.participation === "Confirmada",
            ).length >= Number(offer.capacity)
          )
            throw Error("Esta oferta não possui vagas disponíveis.");
          if (
            list(s.indications).some(
              (x) =>
                x.id !== i.id &&
                x.person === i.person &&
                x.offerId === offerId &&
                x.participation === "Confirmada",
            )
          )
            throw Error("Este aluno já está confirmado nesta oferta.");
        }
        // Histórico: cada decisão guarda o estado anterior (snapshot)
        // e a transição — autoria, data, anterior → posterior por
        // camada e justificativa. Nada é sobrescrito em silêncio.
        const at = stamp();
        // CT-01: justificativa interna (C1) só na C-09; nova versão quando muda.
        const internalNotes = c09
          ? appendInternalNote(current || i, v.internalNote, at, actingAuthor)
          : undefined;
        const internalNoteChanged =
          !!internalNotes &&
          internalNotes.length !== list(current?.internalNotes).length;
        const transition = {
          at,
          author: actingAuthor,
          changes: (
            [
              ["Decisão", "state", v.decision, "Em análise"],
              ["Condições", "conditions", v.conditions, "Não"],
              ["Família", "family", v.family, "Aguardando"],
              [
                "Participação",
                "participation",
                v.participation,
                "Não confirmada",
              ],
            ] as const
          )
            .filter(
              ([, k, next, empty]) => (str(current?.[k]) || empty) !== next,
            )
            .map(
              ([label, k, next, empty]) =>
                `${label}: ${str(current?.[k]) || empty} → ${next}`,
            )
            .concat(
              recital &&
                v.accompanimentPlan !== undefined &&
                str(current?.accompanimentPlan) !== v.accompanimentPlan
                ? ["Acompanhamento necessário atualizado"]
                : [],
            )
            .concat(
              c09 &&
                (str(current?.availability) || "Não registrada") !==
                  v.availability
                ? [
                    `Disponibilidade: ${str(current?.availability) || "Não registrada"} → ${v.availability}`,
                  ]
                : [],
            )
            .concat(
              internalNoteChanged ? ["Justificativa interna atualizada"] : [],
            ),
          justification: v.text,
        };
        return event(
          {
            ...s,
            indications: list(s.indications).map((r) =>
              r.id === i.id
                ? {
                    ...r,
                    offerId,
                    attendance:
                      offerId === i.offerId ? i.attendance : undefined,
                    attendanceNote:
                      offerId === i.offerId ? i.attendanceNote : undefined,
                    state: v.decision,
                    participation: v.participation,
                    family: v.family,
                    conditions: v.conditions,
                    response: v.text,
                    ...(recital && v.accompanimentPlan !== undefined
                      ? { accompanimentPlan: v.accompanimentPlan }
                      : {}),
                    ...(internalNoteChanged ? { internalNotes } : {}),
                    ...(c09
                      ? {
                          availability:
                            v.availability === "Aguardando vaga"
                              ? "Aguardando vaga"
                              : "",
                          availabilityReason:
                            v.availability === "Aguardando vaga"
                              ? v.availabilityReason
                              : "",
                        }
                      : {}),
                    history: [
                      // O snapshot do histórico não leva a justificativa
                      // interna (C1): ela tem versões próprias.
                      {
                        ...withoutInternalNote(r),
                        history: undefined,
                        transition,
                      },
                      ...list(r.history),
                    ],
                  }
                : r,
            ),
          },
          "Decisão da experiência",
          str(i.type) + " · " + v.participation,
          [str(i.person)],
          // AUD-22: o evento leva a autoria de quem decide (Coordenação ou
          // Direção demonstrativa), não a da professora de demonstração.
          actingAuthor,
        );
      }}
    />
  );
}
/**
 * Registro da realização de uma apresentação (C-12; regra existente: uma
 * única realização por apresentação, com presença por participante e
 * registro no histórico da Jornada).
 */
export function PerformanceForm({ p }: { p: RecordData }) {
  const { author: actingAuthor } = useActingAuthor();
  return (
    <RecordForm
      id={"performance:" + p.id}
      fields={[
        {
          name: "text",
          label: "Registro geral da experiência",
          required: true,
        },
        ...strings(p.members).flatMap((id) => [
          {
            name: "presence-" + id,
            label: "Participação de " + personById(id)?.name,
            options: ["Presente", "Ausente"],
          },
          {
            name: "note-" + id,
            label: "Observação individual de " + personById(id)?.name,
          },
        ]),
      ]}
      initial={Object.fromEntries(
        strings(p.members).map((id) => ["presence-" + id, "Presente"]),
      )}
      onSave={(s, v) => {
        if (
          list(s.presentations).find((r) => r.id === p.id)?.preparation ===
          "Realizada"
        )
          throw Error("A realização já está registrada.");
        // CT-11: edição encerrada não aceita alteração comum.
        if (isEditionClosed(s, str(p.edition)))
          throw Error("Edição encerrada: alterações só por retificação na C-12.");
        return event(
          {
            ...s,
            presentations: list(s.presentations).map((r) =>
              r.id === p.id ? { ...r, preparation: "Realizada" } : r,
            ),
            lessons: [
              ...s.lessons,
              {
                id: uid(),
                occurrence: "experience-" + p.id,
                date: today,
                author: actingAuthor,
                version: 1,
                focus: "Experiência realizada · " + str(p.song),
                work: v.text,
                evidence: "",
                next: "",
                members: strings(p.members).map((id) => ({
                  id,
                  presence: v["presence-" + id],
                  note: v["note-" + id] || "",
                })),
              },
            ],
          },
          "Experiência realizada",
          v.text,
          strings(p.members),
          actingAuthor,
        );
      }}
    >
      <p>
        Registro demonstrativo de realização. No sistema real, ocorre após o
        evento.
      </p>
    </RecordForm>
  );
}
export function PresentationForm({
  personId,
  old,
  onDone,
}: {
  personId: string;
  old: RecordData;
  onDone: () => void;
}) {
  const { state } = usePortal();
  // Edição da apresentação: a da indicação confirmada que abriu o formulário
  // (`old.edition`). Apresentação antiga sem edição exige escolha explícita.
  const fixedEdition = str(old.edition);
  const editions = confirmedEditions(state, personId);
  const editionOf = (v: Values) =>
    fixedEdition ||
    (v.edition && v.edition !== CHOOSE
      ? v.edition
      : v.edition === undefined && editions.length === 1
        ? editions[0]
        : "");
  const candidates = fixedEdition ? [fixedEdition] : editions;
  // Participantes: só quem tem confirmação na mesma edição.
  const confirmed = people.filter((p) =>
    candidates.some((e) => confirmedIn(state, p.id, e)),
  );
  const fields: FormField[] = [
    ...(fixedEdition
      ? []
      : [
          {
            name: "edition",
            label: "Edição do Recital",
            options: editions.length === 1 ? editions : [CHOOSE, ...editions],
            group: "Repertório",
          },
        ]),
    {
      name: "song",
      label: "Música",
      type: "text",
      required: true,
      group: "Repertório",
    },
    {
      name: "composer",
      label: "Autoria / compositor",
      type: "text",
      required: true,
      group: "Repertório",
    },
    {
      name: "arrangement",
      label: "Versão / arranjo",
      type: "text",
      group: "Repertório",
    },
    {
      name: "duration",
      label: "Duração · de 1 a 180 segundos",
      type: "number",
      required: true,
      group: "Repertório",
    },
    {
      name: "eventDate",
      label: "Data da apresentação",
      options: ["A definir", "09/10/2026", "10/10/2026", "11/10/2026"],
      group: "Repertório",
    },
    {
      name: "formation",
      label: "Formação",
      options: ["Solo", "Dupla", "Trio", "Grupo", "Banda"],
      group: "Participantes",
    },
    ...confirmed.flatMap((p) => [
      {
        name: "member-" + p.id,
        label: p.name,
        options: ["Não participa", "Participa"],
        group: "Participantes",
        when: (v: Values) => confirmedIn(state, p.id, editionOf(v)),
      },
      {
        name: "role-" + p.id,
        label: "Função / instrumento de " + p.name,
        type: "text",
        group: "Participantes",
        when: (v: Values) => confirmedIn(state, p.id, editionOf(v)),
      },
    ]),
    {
      name: "preparation",
      label: "Estágio de preparação",
      options: [
        "Em preparação",
        "Repertório definido",
        "Em ensaio",
        "Pronto para apresentação",
      ],
      group: "Preparação",
    },
    {
      name: "accompaniment",
      label: "Acompanhamento e necessidades técnicas",
      group: "Preparação",
    },
    { name: "care", label: "Cuidados relevantes", group: "Preparação" },
    ...(old.id
      ? [
          {
            name: "reason",
            label: "Motivo da alteração",
            required: true,
            group: "Preparação",
          },
        ]
      : []),
  ];
  return (
    <Section title="Preparar apresentação">
      <RecordForm
        onSaved={onDone}
        id={
          "presentation:" +
          personId +
          ":" +
          (str(old.id) || "new" + (fixedEdition ? ":" + fixedEdition : ""))
        }
        fields={fields}
        initial={{
          ...Object.fromEntries(fields.map((f) => [f.name, str(old[f.name])])),
          ...(fixedEdition
            ? {}
            : { edition: editions.length === 1 ? editions[0] : CHOOSE }),
          formation: str(old.formation) || "Solo",
          eventDate: str(old.eventDate) || "A definir",
          preparation: str(old.preparation) || "Em preparação",
          ...Object.fromEntries(
            confirmed.flatMap((p) => [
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
              ["role-" + p.id, str(obj(old.roles)[p.id]) || p.instrument],
            ]),
          ),
        }}
        onSave={(s, v) => {
          if (old.id)
            assertVersion(
              list(s.presentations).find((p) => p.id === old.id),
              old,
            );
          const edition = editionOf(v);
          if (!edition) throw Error("Informe a edição do Recital.");
          // CT-11: edição encerrada não aceita alteração comum.
          if (isEditionClosed(s, edition))
            throw Error(
              "Edição encerrada: alterações só por retificação na C-12.",
            );
          const members = confirmed
            .filter(
              (p) =>
                v["member-" + p.id] === "Participa" &&
                confirmedIn(s, p.id, edition),
            )
            .map((p) => p.id);
          const duration = Number(v.duration);
          if (
            !Number.isFinite(duration) ||
            duration <= 0 ||
            duration > 180 ||
            !members.length
          )
            throw Error("Informe participantes e duração de 1 a 180 segundos.");
          const expected = (
            { Solo: 1, Dupla: 2, Trio: 3 } as Record<string, number>
          )[v.formation];
          if (expected && members.length !== expected)
            throw Error(
              "A quantidade de participantes deve corresponder à formação.",
            );
          if (members.some((id) => !confirmedIn(s, id, edition)))
            throw Error(
              "Todos os participantes precisam estar confirmados nesta edição.",
            );
          const record = {
            ...old,
            id: old.id || uid(),
            edition,
            song: v.song,
            composer: v.composer,
            arrangement: v.arrangement,
            duration,
            members,
            roles: Object.fromEntries(
              members.map((id) => [id, v["role-" + id]]),
            ),
            formation: v.formation,
            eventDate: v.eventDate,
            preparation: v.preparation,
            accompaniment: v.accompaniment,
            care: v.care,
            reason: v.reason,
            author,
            version: Number(old.version || 0) + 1,
            previous: old.id ? old : null,
          };
          return event(
            {
              ...s,
              presentations: [
                record,
                ...list(s.presentations).filter((p) => p.id !== record.id),
              ],
            },
            "Apresentação preparada",
            v.song,
            members,
          );
        }}
      />
      <Button onClick={onDone}>Voltar às experiências</Button>
    </Section>
  );
}
