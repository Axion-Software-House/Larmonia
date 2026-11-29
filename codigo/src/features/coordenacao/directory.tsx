"use client";
import { initials } from "@/components/atoms/initials";
import { people, journeyLabel } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { Collection } from "@/components/organisms/collection";
import { PortalLink } from "@/components/atoms/portal-link";
import { Badge } from "@/components/atoms/badge";
import { currentTeacher } from "@/domain/people";
import { nucleusOf } from "@/domain/guidance";
import type { Person, PortalState } from "@/domain/models";
/**
 * Professor titular atual da Jornada. Fonte única em `domain/people.ts`
 * (troca definitiva da C-14 → titularidade da Coordenação → cadastro).
 */
export const teacherOf = (s: PortalState, p: Person) =>
  currentTeacher(s, p) || "Professor não informado nesta base";
/** Cor por situação (padrão Stitch): só aparência. */
export function statusTone(status: string) {
  if (/^(Sem|Não) /i.test(status)) return "neutral";
  if (/Devolvido|Ajuste|atraso|vencid/i.test(status)) return "red";
  if (/Em análise|Enviado|Aguardando|pendente/i.test(status)) return "amber";
  if (
    /Aprovado|Entregue|Acompanhamento ativo|Mapa registrado|Conclu/i.test(
      status,
    )
  )
    return "green";
  return status ? "blue" : undefined;
}
const badgeTone = (t?: string) =>
  t === "red"
    ? "red"
    : t === "amber"
      ? "amber"
      : t === "neutral"
        ? "neutral"
        : "blue";
export function JourneyDirectory({ screen }: { screen: string }) {
  const { state } = usePortal();
  const rows = people
    .filter((p) => !p.other)
    .sort(
      (a, b) =>
        a.name.localeCompare(b.name, "pt-BR") ||
        a.instrument.localeCompare(b.instrument, "pt-BR"),
    );
  const status = (p: Person) =>
    screen === "C-07"
      ? state.professor.reports[p.id]?.state || "Sem relatório"
      : screen === "C-11"
        ? state.professor.singular[p.id]?.active
          ? "Acompanhamento ativo"
          : "Sem acompanhamento ativo"
        : screen === "C-08"
          ? /IM[123]/.test(p.nucleus)
            ? "Evolução individual"
            : state.maps[p.id]?.contents
              ? "Mapa registrado"
              : "Sem mapa registrado"
          : "";
  return (
    <Collection
      id={"directory-" + screen}
      media={(p) => initials(p.name)}
      tone={(p) => statusTone(status(p))}
      items={rows}
      getId={(p) => p.id}
      search={(p) =>
        [p.name, p.id, p.instrument, p.nucleus, teacherOf(state, p)].join(" ")
      }
      searchLabel="Buscar aluno, modalidade ou professor"
      label="jornadas"
      filters={[
        { key: "nucleus", label: "Núcleo", value: nucleusOf },
        { key: "instrument", label: "Modalidade", value: (p) => p.instrument },
        {
          key: "teacher",
          label: "Professor",
          value: (p) => teacherOf(state, p),
        },
        ...(["C-07", "C-08", "C-11"].includes(screen)
          ? [{ key: "status", label: "Situação", value: status }]
          : []),
      ]}
      renderRow={(p) => (
        <>
          <div>
            <h2>{p.name}</h2>
            {journeyLabel(p).includes(" · jornada ") && (
              <small>Jornada {p.id}</small>
            )}
            <p>
              {p.instrument} · {p.nucleus}
            </p>
            <small>{teacherOf(state, p)}</small>
          </div>
          {status(p) && (
            <Badge tone={badgeTone(statusTone(status(p)))}>{status(p)}</Badge>
          )}
          <PortalLink
            screen={screen}
            params={{ j: p.id }}
            className="button secondary"
          >
            {screen === "C-07"
              ? "Revisar relatório"
              : screen === "C-08"
                ? "Consultar evolução"
                : screen === "C-11"
                  ? "Consultar suporte"
                  : screen === "C-14"
                    ? "Abrir transições"
                    : "Abrir jornada"}
          </PortalLink>
        </>
      )}
    />
  );
}
export function TeacherDirectory() {
  const { state } = usePortal();
  const active = people.filter((p) => !p.other);
  const names = [...new Set(active.map((p) => teacherOf(state, p)))].sort(
    (a, b) => a.localeCompare(b, "pt-BR"),
  );
  return (
    <Collection
      id="teachers"
      media={(n) => initials(n.replace(/^Prof\(a\)\s*/, ""))}
      items={names}
      getId={(n) => n}
      search={(n) => n}
      searchLabel="Buscar professor"
      label="professores"
      renderRow={(n) => (
        <div>
          <h2>{n}</h2>
          <p>
            {active.filter((p) => teacherOf(state, p) === n).length} jornadas
            vinculadas
          </p>
        </div>
      )}
      renderDetail={(n) => (
        <>
          <h2>{n}</h2>
          <Collection
            id={"teacher-journeys:" + n}
            media={(p) => initials(p.name)}
            items={active.filter((p) => teacherOf(state, p) === n)}
            getId={(p) => p.id}
            search={(p) => p.name + " " + p.instrument}
            label="jornadas"
            searchLabel="Buscar aluno ou modalidade"
            renderRow={(p) => (
              <>
                <div>
                  <h3>{p.name}</h3>
                  <p>
                    {p.instrument} · {p.nucleus}
                  </p>
                </div>
                <PortalLink screen="C-05" params={{ j: p.id }}>
                  Consultar jornada
                </PortalLink>
              </>
            )}
          />
        </>
      )}
    />
  );
}
