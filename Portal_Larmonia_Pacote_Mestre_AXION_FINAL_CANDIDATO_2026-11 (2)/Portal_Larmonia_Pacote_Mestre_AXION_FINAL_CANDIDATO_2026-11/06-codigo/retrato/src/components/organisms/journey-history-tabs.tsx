"use client";
/**
 * P-03 · Histórico de aulas / Linha do tempo (padrão Stitch).
 * Mesmos registros da Linha do tempo (useJourneyRecords); a P-03 oferece a
 * consulta por aulas ou por todos os tipos, e a P-13 continua sendo a memória
 * cronológica completa com filtro por tipo.
 */
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice } from "@/domain/collections";
import { Pagination } from "@/components/molecules/pagination";
import { Segmented } from "@/components/molecules/ds";
import { Icon } from "@/components/atoms/icon";
import { PortalLink } from "@/components/atoms/portal-link";
import { Empty } from "@/components/molecules/section";
import { useJourneyRecords } from "@/components/organisms/journey-history";

const typeIcon: Record<string, string> = {
  Aulas: "music_note",
  "Momento Atual": "psychology",
  Apoios: "support_agent",
  Experiências: "celebration",
  Nivelamento: "hub",
  Relatórios: "description",
  "Evolução individual": "eco",
};
export function longDate(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(date)) return "Data não informada";
  return new Date(date.slice(0, 10) + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function JourneyHistoryTabs({ personId }: { personId: string }) {
  const rows = useJourneyRecords(personId);
  const view = useDraft("journey-tab:" + personId, {
    tab: "Aulas" as "Aulas" | "Todos",
    page: 1,
  });
  const { tab } = view.value;
  const lessons = rows.filter((r) => r.type === "Aulas");
  const shown = (tab === "Aulas" ? lessons : rows).sort((a, b) =>
    b.date.localeCompare(a.date),
  );
  const page = pageSlice(shown, view.value.page);
  return (
    <section
      className="lp-journey-card lp-journey-history ds-scope"
      id="journey-history"
      aria-labelledby="journey-history-title"
    >
      <h2 id="journey-history-title" className="visually-hidden">
        Linha do tempo e histórico
      </h2>
      <div className="lp-history-head">
        <Segmented
          label="Registros da jornada"
          value={tab}
          options={[
            {
              value: "Aulas",
              label: "Histórico de aulas",
              count: lessons.length,
            },
            { value: "Todos", label: "Linha do tempo", count: rows.length },
          ]}
          onChange={(t) => view.save({ tab: t, page: 1 })}
        />
        <PortalLink screen="P-13" params={{ j: personId }} className="lp-link">
          Linha do tempo completa
          <Icon name="open_in_new" size={16} />
        </PortalLink>
      </div>
      <div className="lp-history-list">
        {page.rows.map((r) => (
          <details className="lp-history-item" key={r.id} data-type={r.type}>
            <summary>
              <span className="lp-history-icon" aria-hidden>
                <Icon name={typeIcon[r.type] || "description"} size={20} />
              </span>
              <span className="lp-history-text">
                <span className="lp-history-meta">
                  <strong>{longDate(r.date)}</strong>
                  {tab === "Todos" && (
                    <span className="lp-history-type">{r.type}</span>
                  )}
                  {r.author && (
                    <>
                      <span className="lp-sep" aria-hidden>
                        •
                      </span>
                      <span className="lp-history-author">{r.author}</span>
                    </>
                  )}
                </span>
                <span className="lp-history-title">{r.title}</span>
              </span>
              <span className="lp-history-toggle">
                <span className="d-only lp-history-toggle-text">
                  Expandir detalhes
                </span>
                <Icon name="expand_more" size={18} />
              </span>
            </summary>
            <div className="lp-history-body">{r.body}</div>
          </details>
        ))}
        {!shown.length && (
          <Empty>
            {tab === "Aulas"
              ? "Nenhuma aula registrada nesta jornada."
              : "Nenhum registro nesta jornada."}
          </Empty>
        )}
      </div>
      {shown.length > 0 && (
        <Pagination
          {...page}
          label="registros"
          onPage={(p) => view.save({ ...view.value, page: p })}
        />
      )}
    </section>
  );
}
