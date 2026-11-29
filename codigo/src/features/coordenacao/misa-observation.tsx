"use client";
/**
 * Observação MISA da P-16 final em modo consulta (Coordenação).
 * Componente ÚNICO usado pela C-05 (Jornada institucional) e pela C-08
 * (acompanhamento da evolução): as duas telas mostram a mesma observação,
 * lida do mesmo registro (state.professor.approved.evolution). Sem edição,
 * sem inferência de dimensão, sem níveis.
 */
import { list, str, type RecordData } from "@/domain/records";
import { dateLabel } from "@/domain/selectors";
import { Disclosure } from "@/components/molecules/section";

export const dimsOf = (r: RecordData) =>
  Array.isArray(r.dimensions) ? (r.dimensions as string[]) : [];
export const recent = (a: RecordData, b: RecordData) =>
  str(b.date).localeCompare(str(a.date)) || str(b.at).localeCompare(str(a.at));

export function Observation({ r }: { r: RecordData }) {
  const dims = dimsOf(r);
  const versions = list(r.versions);
  return (
    <div className="topic misa-observation" data-observation={str(r.id)}>
      <p>
        <strong>{dateLabel(str(r.date))}</strong> ·{" "}
        {str(r.author) || "Autoria não informada"} · {str(r.stage)}
      </p>
      <p>Referência observada: {str(r.reference)}</p>
      <p>
        Dimensões MISA:{" "}
        {dims.length ? dims.join(", ") : "Dimensão não registrada"}
      </p>
      <p>Resposta observada: {str(r.text)}</p>
      <p>Mediação: {str(r.support) || "Não registrada"}</p>
      <p>Próximo convite: {str(r.next) || "Não registrado"}</p>
      {versions.length > 0 && (
        <Disclosure title={`Versões anteriores (${versions.length})`}>
          {versions.map((v, i) => (
            <div className="topic" key={i}>
              <p>
                <strong>{dateLabel(str(v.date))}</strong>
              </p>
              <p>Resposta observada: {str(v.text)}</p>
              <p>Mediação: {str(v.support) || "Não registrada"}</p>
              {str(v.next) && <p>Próximo convite: {str(v.next)}</p>}
              {Array.isArray(v.dimensions) && v.dimensions.length > 0 && (
                <p>Dimensões MISA: {(v.dimensions as string[]).join(", ")}</p>
              )}
            </div>
          ))}
        </Disclosure>
      )}
    </div>
  );
}
