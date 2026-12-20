"use client";
/**
 * F-10 · Síntese de desenvolvimento, ligada ao servidor em 11/12/2026 (V1.0
 * com autorização da Direção). Mesma composição de antes (leitura
 * qualitativa, ligações e o formulário "Leitura da Coordenação"), agora por
 * professor: os do núcleo da Coordenação; todos, para a Direção, que declara
 * a finalidade da consulta (categoria D, DI-08). Sem nota automática,
 * ranking nem selo de bom professor.
 */
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { useLeitura } from "@/infrastructure/api-portal";
import { Section, Empty } from "@/components/molecules/section";
import { Dropdown } from "@/components/molecules/dropdown";
import { RecordForm } from "@/components/organisms/record-form";
import type { GestaoFormacaoServidor } from "@/domain/formacao-servidor";
import { EsperaServidor } from "@/features/professor/servidor";
import { DesenvolvimentoProvider, FormacaoForm, useFormacao } from "./formacao-servidor";
import { History, Links, field } from "./shared";

export function FormationSynthesis() {
  const q = useSearchParams();
  const { direction } = useActingAuthor();
  const gestao = useLeitura<GestaoFormacaoServidor>("/api/formacao/gestao/");
  const [escolhido, setEscolhido] = useState(q.get("prof") || "");
  const [finalidade, setFinalidade] = useState("");
  const espera = EsperaServidor({
    leituras: [gestao],
    title: "Síntese de desenvolvimento",
    label: "Carregando os professores",
    profile: "coordenacao",
  });
  if (espera) return espera;
  const professores = gestao.dados?.professores ?? [];
  const prof = professores.find((p) => p.id === escolhido)?.id || professores[0]?.id || "";
  const seletor = (
    <Dropdown
      label="Professor"
      icon="person"
      value={prof}
      onChange={(v) => {
        setEscolhido(v);
        setFinalidade("");
      }}
      options={
        professores.length
          ? professores.map((p) => ({ value: p.id, label: p.nome }))
          : [{ value: "", label: "Nenhum professor acompanhado" }]
      }
    />
  );
  if (!prof)
    return (
      <Section title="Síntese qualitativa">
        {seletor}
        <Empty>Nenhum professor acompanhado.</Empty>
      </Section>
    );
  // Direção: finalidade declarada antes de abrir a formação individual (DI-08).
  if (direction && !finalidade)
    return (
      <Section title="Síntese qualitativa · finalidade da consulta">
        {seletor}
        <p>
          A formação individual do professor é informação de categoria D. Para a Direção, a consulta exige a
          finalidade declarada, registrada na auditoria.
        </p>
        <RecordForm
          id={"formacao-finalidade:" + prof}
          fields={[field("Finalidade da consulta")]}
          submit="Abrir a síntese"
          onSubmit={async (v) => setFinalidade(v["Finalidade da consulta"] || "")}
        />
      </Section>
    );
  return (
    <DesenvolvimentoProvider key={prof + finalidade} professorId={prof} finalidade={finalidade || undefined}>
      <Synthesis seletor={seletor} professorId={prof} finalidade={finalidade || undefined} />
    </DesenvolvimentoProvider>
  );
}

function Synthesis({
  seletor,
  professorId,
  finalidade,
}: {
  seletor: React.ReactNode;
  professorId: string;
  finalidade?: string;
}) {
  const { professores, offers, records } = useFormacao();
  const nome = professores[0]?.nome || "Professor";
  const evidencias = offers.flatMap((o) =>
    (["reflection", "application"] as const)
      .filter((k) => records[k + ":" + o.id])
      .map((k) => ({ o, k, r: records[k + ":" + o.id] })),
  );
  return (
    <>
      <Section title={"Síntese qualitativa · " + nome}>
        {seletor}
        <p>
          Participação, aprendizagem, aplicação, apropriação da MIL, cooperação e responsabilidade devem ser lidas
          com contexto, sem ranking docente.
        </p>
        <Links
          items={[
            ["F-03", "Histórico formativo"],
            ["F-07", "Reflexão e devolutiva"],
            ["F-09", "Aplicação na prática"],
          ]}
        />
      </Section>
      <Section title="Evidências registradas pelo professor">
        {evidencias.length ? (
          evidencias.map(({ o, k, r }) => (
            <div className="topic" key={k + o.id}>
              <strong>
                {(k === "reflection" ? "Reflexão · " : "Aplicação · ") + o.name}
              </strong>
              <History record={r} />
            </div>
          ))
        ) : (
          <Empty>Nenhuma reflexão ou aplicação registrada.</Empty>
        )}
      </Section>
      <FormacaoForm
        tipo="sintese"
        professorId={professorId}
        finalidade={finalidade}
        recordKey={"development:" + professorId}
        title="Leitura da Coordenação"
        fields={[
          field("Síntese a partir das evidências"),
          field("Próximos focos e apoio previsto"),
          field("Quando revisar", "date"),
        ]}
      />
    </>
  );
}
