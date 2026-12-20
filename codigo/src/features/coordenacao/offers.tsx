"use client";
import { NUCLEI, PARTICIPATION } from "@/domain/encounter-flow";
import { RecordForm } from "@/components/organisms/record-form";
import { str, today, type RecordData } from "@/domain/records";
import { enviarApi, novaChave } from "@/infrastructure/api-portal";
import { useAtuacao } from "./servidor";

/**
 * Condições de participação (D6, D-PD-26), para Encontros e Sessões.
 * Mantido o nome exportado; valores da v1.6, sem campo financeiro.
 */
export const ENCOUNTER_ACCESS = PARTICIPATION;
const CHOOSE_ACCESS = "Selecione a condição";

/**
 * Proposta de oferta (`offer-create`, CT-02). Núcleos participantes (um,
 * vários ou todos) e condição de participação obrigatórios. A oferta nasce
 * "Proposta": só é publicada, para os núcleos que confirmarem (CT-16), pela
 * ação de publicação na C-13. Indicação não vira inscrição.
 */
export function OfferCreateForm({
  onSaved,
  tipos = ["Encontro Musical", "Sessão Musical"],
}: {
  onSaved?: () => void;
  /** Tipos ativos vindos do servidor (cadastrados pela Direção). */
  tipos?: string[];
}) {
  const { atuacao } = useAtuacao();
  return (
    <RecordForm
      id="offer-create"
      onSaved={onSaved}
      fields={[
        {
          name: "title",
          label: "Nome da oferta",
          type: "text",
          required: true,
        },
        {
          name: "type",
          label: "Tipo de oferta",
          options: tipos,
          required: true,
        },
        { name: "objective", label: "Objetivo", required: true },
        {
          name: "audience",
          label: "Público e critérios",
          help: "Idade, núcleo, nível, instrumento, repertório ou habilidade, conforme a experiência. A elegibilidade é conferida pela Coordenação; o Portal não seleciona alunos.",
          required: true,
        },
        {
          name: "nuclei",
          label: "Núcleos participantes",
          options: [...NUCLEI],
          display: "checks",
          required: true,
          help: "Cada núcleo confirma ou recusa. A oferta é publicada só para os núcleos que confirmarem.",
        },
        {
          name: "access",
          label: "Condição de participação",
          options: [CHOOSE_ACCESS, ...PARTICIPATION],
          required: true,
        },
        {
          name: "conditions",
          label: "Detalhe da condição",
          help: "Como a condição escolhida se aplica. Sem valores, cobrança ou pagamento.",
          required: true,
        },
        { name: "date", label: "Data", type: "date", required: true },
        { name: "time", label: "Horário", type: "time", required: true },
        {
          name: "capacity",
          label: "Vagas",
          type: "number",
          required: true,
        },
        {
          name: "group",
          label: "Grupo / turma",
          type: "text",
          required: true,
        },
      ]}
      onSubmit={async (v) => {
        if (!tipos.includes(v.type))
          throw Error("Escolha um tipo disponível, como Encontro Musical ou Sessão Musical.");
        const nuclei = (v.nuclei || "")
          .split(",")
          .map((x) => x.trim())
          .filter((x) => (NUCLEI as readonly string[]).includes(x));
        if (!nuclei.length)
          throw Error("Escolha ao menos um núcleo participante.");
        if (!(PARTICIPATION as readonly string[]).includes(v.access))
          throw Error(
            "Informe a condição de acesso: Incluída, Inscrição específica ou Exceção autorizada.",
          );
        if (!Number.isInteger(Number(v.capacity)) || Number(v.capacity) < 1)
          throw Error("Informe um número inteiro positivo de vagas.");
        await enviarApi("/api/coordenacao/ofertas/", {
          chaveOperacao: novaChave(),
          tipo: v.type,
          titulo: v.title,
          objetivo: v.objective,
          publico: v.audience,
          nucleos: nuclei,
          condicao: v.access,
          detalheCondicao: v.conditions,
          datas: [{ data: v.date, hora: v.time }],
          vagas: Number(v.capacity),
          grupo: v.group,
          atuacao: atuacao || undefined,
        });
      }}
    />
  );
}

/** Situação, vagas, data e grupo da oferta (`offer-manage`), com histórico. */
export function OfferManageForm({
  offer: o,
  onSaved,
}: {
  offer: RecordData;
  onSaved?: () => void;
}) {
  const { atuacao } = useAtuacao();
  return (
    <RecordForm
      key={JSON.stringify(o)}
      id={"offer-manage:" + o.id}
      onSaved={onSaved}
      initial={{
        state: str(o.state),
        capacity: str(o.capacity),
        date: str(o.date),
        time: str(o.time),
        group: str(o.group),
      }}
      fields={[
        {
          name: "state",
          label: "Situação da oferta",
          options: [
            "Aberta",
            "Inscrições encerradas",
            "Realizada",
            "Cancelada",
          ],
          required: true,
        },
        {
          name: "capacity",
          label: "Vagas",
          type: "number",
          required: true,
        },
        { name: "date", label: "Data", type: "date", required: true },
        { name: "time", label: "Horário", type: "time", required: true },
        {
          name: "group",
          label: "Grupo / turma",
          type: "text",
          required: true,
        },
        { name: "note", label: "Síntese / motivo", required: true },
      ]}
      onSubmit={async (v) => {
        if (
          !Number.isInteger(Number(v.capacity)) ||
          Number(v.capacity) < Math.max(1, Number(o.confirmadas ?? 0))
        )
          throw Error("As vagas não podem ser inferiores às confirmações.");
        if (
          v.state === "Realizada" &&
          (v.date > today || Boolean(o.pendenciasPresenca))
        )
          throw Error(
            "Confira a data e registre a presença de todos antes de concluir.",
          );
        await enviarApi(`/api/coordenacao/ofertas/${o.id}/alteracao/`, {
          chaveOperacao: novaChave(),
          versaoEsperada: Number(o.versao ?? o.version ?? 0),
          situacao: v.state,
          vagas: Number(v.capacity),
          grupo: v.group,
          datas:
            v.date && v.time ? [{ data: v.date, hora: v.time }] : undefined,
          sintese: v.note,
          atuacao: atuacao || undefined,
        });
      }}
    />
  );
}

/** Presença de um participante confirmado (`attendance`), após a data. */
export function AttendanceForm({
  offer: o,
  i,
  onSaved,
}: {
  offer: RecordData;
  i: RecordData;
  onSaved?: () => void;
}) {
  const { atuacao } = useAtuacao();
  return (
    <RecordForm
      key={JSON.stringify(i)}
      id={"attendance:" + i.id}
      onSaved={onSaved}
      fields={[
        {
          name: "attendance",
          label: "Presença",
          options: ["Presente", "Ausente"],
          required: true,
        },
        {
          name: "note",
          label: "Observação da participação",
          required: true,
        },
      ]}
      onSubmit={async (v) => {
        if (o.state === "Cancelada") throw Error("A oferta está cancelada.");
        if (str(o.date) > today)
          throw Error("Registre a presença após a data da oferta.");
        await enviarApi(`/api/coordenacao/indicacoes/${i.id}/presenca/`, {
          chaveOperacao: novaChave(),
          versaoEsperada: Number(i.versao ?? i.version ?? 0),
          presenca: v.attendance,
          observacao: v.note,
          atuacao: atuacao || undefined,
        });
      }}
    />
  );
}

/** Cadastro de tipo de oferta (só Direção; o servidor recusa os demais). */
export function OfferTypeCreateForm({ onSaved }: { onSaved?: () => void }) {
  return (
    <RecordForm
      id="offer-type-create"
      onSaved={onSaved}
      fields={[
        { name: "name", label: "Nome do tipo", type: "text", required: true },
        {
          name: "purpose",
          label: "Finalidade",
          help: "Para que serve este tipo de oferta. A Coordenação escolhe entre os tipos ativos ao criar uma oferta.",
          required: true,
        },
      ]}
      onSubmit={async (v) => {
        await enviarApi("/api/coordenacao/tipos-oferta/", {
          nome: v.name,
          finalidade: v.purpose,
        });
      }}
    />
  );
}
