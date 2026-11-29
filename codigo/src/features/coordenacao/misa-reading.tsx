"use client";
/**
 * C-08 · Consulta da Evolução da Criança (MISA) pela Coordenação.
 * Lê o MESMO registro da P-16 final (state.professor.approved.evolution),
 * sem estrutura paralela e sem edição: a Coordenação não é autora da
 * observação docente. Mostra etapa (IM1/IM2/IM3 da matrícula), dimensões MISA
 * marcadas, referência oficial, resposta observada, mediação, próximo convite,
 * data, autoria e versões. Registros antigos sem dimensão aparecem como
 * "Dimensão não registrada" (sem inferência). MISA não é nivelamento: não há
 * níveis, nota, percentual, média ou promoção.
 */
import pedagogy from "@/data/pedagogy.json";
import { personById } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { approved, list, str } from "@/domain/records";
import { Observation, dimsOf, recent } from "./misa-observation";
import { dateLabel } from "@/domain/selectors";
import { teacherOf } from "@/features/coordenacao/directory";
import { misa } from "@/features/professor/evolution-view";
import { Disclosure, Empty, Section } from "@/components/molecules/section";
import { Select } from "@/components/molecules/field";
import { PortalLink } from "@/components/atoms/portal-link";

const im = pedagogy.im as Record<
  string,
  { age: string; summary: string; refs: string[] }
>;
export function MisaReading({ personId }: { personId: string }) {
  const { state } = usePortal();
  const p = personById(personId);
  const stage = p?.nucleus.match(/IM[123]/)?.[0];
  const view = useDraft("c08-misa:" + personId, { dim: "Todas" });
  if (!p || !stage) return null;
  const info = im[stage];
  const all = list(approved(state).evolution).filter((r) => r.person === p.id);
  const current = all.filter((r) => r.stage === stage).sort(recent);
  const earlier = all.filter((r) => r.stage !== stage).sort(recent);
  const dim = view.value.dim;
  const shown = current.filter(
    (r) => dim === "Todas" || dimsOf(r).includes(dim),
  );
  return (
    <>
      <Section title="Evolução da criança · MISA (consulta da Coordenação)">
        <p>
          {p.name} · {p.instrument} · Iniciação Musical — {stage} (
          {info.summary} · {info.age}) · Professor responsável:{" "}
          {teacherOf(state, p)}
        </p>
        <p className="muted">
          Leitura do registro do professor (P-16). A Coordenação consulta e
          orienta; não edita a observação docente. MISA não é nivelamento: sem
          níveis, nota, percentual ou passagem automática.
        </p>
      </Section>
      <Section title="Dimensões MISA">
        {misa.map((m) => {
          const rows = current.filter((r) => dimsOf(r).includes(m.key));
          const last = rows[0];
          return (
            <Disclosure
              key={m.key}
              title={m.key}
              meta={
                last
                  ? `Última observação · ${dateLabel(str(last.date))} · ${rows.length} ${rows.length === 1 ? "registro" : "registros"}`
                  : "Ainda sem observação marcada nesta dimensão"
              }
            >
              {last ? (
                <Observation r={last} />
              ) : (
                <p>Ainda sem observação marcada nesta dimensão.</p>
              )}
            </Disclosure>
          );
        })}
      </Section>
      <Section title={`Referências oficiais da etapa ${stage}`}>
        {info.refs.map((ref) => {
          const rows = current.filter((r) => r.reference === ref);
          return (
            <p key={ref}>
              {ref} ·{" "}
              {rows.length
                ? `${rows.length} ${rows.length === 1 ? "registro" : "registros"} · última em ${dateLabel(str(rows[0].date))}`
                : "Ainda não observada"}
            </p>
          );
        })}
      </Section>
      <Section title="Observações registradas">
        <Select
          label="Filtrar por dimensão MISA"
          options={["Todas", ...misa.map((m) => m.key)]}
          value={dim}
          onChange={(e) => view.save({ dim: e.target.value })}
        />
        {shown.length ? (
          shown.map((r) => <Observation key={str(r.id)} r={r} />)
        ) : (
          <Empty>
            {current.length
              ? "Nenhuma observação marcada com esta dimensão."
              : "Nenhuma observação registrada nesta etapa."}
          </Empty>
        )}
        {earlier.length > 0 && (
          <Disclosure
            title={`Registros de etapas anteriores (${earlier.length})`}
          >
            {earlier.map((r) => (
              <Observation key={str(r.id)} r={r} />
            ))}
          </Disclosure>
        )}
      </Section>
    </>
  );
}

/**
 * C-05 · Resumo da Evolução da criança na Jornada institucional. Mesma fonte e
 * mesmo componente de observação da C-08; recolhido por padrão (progressive
 * disclosure). A consulta completa, com filtros por dimensão, fica na C-08.
 */
export function MisaJourneySummary({ personId }: { personId: string }) {
  const { state } = usePortal();
  const p = personById(personId);
  const stage = p?.nucleus.match(/IM[123]/)?.[0];
  if (!p || !stage) return null;
  const current = list(approved(state).evolution)
    .filter((r) => r.person === p.id && r.stage === stage)
    .sort(recent);
  return (
    <Disclosure
      title={`Evolução da criança · MISA (${stage})`}
      meta={
        current.length
          ? `${current.length} ${current.length === 1 ? "observação" : "observações"} · última em ${dateLabel(str(current[0].date))}`
          : "Nenhuma observação registrada nesta etapa"
      }
    >
      <p className="muted">
        Registro do professor (P-16), em consulta. Movimento, Interação, Som e
        Acolhimento são dimensões de observação: sem níveis, nota ou percentual.
      </p>
      {current.slice(0, 3).map((r) => (
        <Observation key={str(r.id)} r={r} />
      ))}
      <PortalLink screen="C-08" params={{ j: p.id }}>
        Consultar evolução completa e filtros por dimensão
      </PortalLink>
    </Disclosure>
  );
}
