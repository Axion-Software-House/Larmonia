"use client";
import { useState } from "react";
import { usePortal } from "@/infrastructure/portal-provider";
import { publications, validatePublication } from "@/domain/mural";
import { str, author } from "@/domain/records";
import { people } from "@/data/catalog";
import { SavedForm } from "@/features/institutional/shared";
import { Icon } from "@/components/atoms/icon";
import { Dropdown } from "@/components/molecules/dropdown";
import { AdjustFilters } from "@/components/molecules/adjust-filters";

/**
 * Formulário da publicação institucional. Sem "Texto da ação" e "Destino da
 * ação" (09/12/2026, pedido do usuário: não são usados no mural); a regra de
 * validação continua a mesma, com a ação vazia.
 */
export function MuralEditor({
  recordKey,
  initial = {},
}: {
  recordKey: string;
  initial?: Record<string, string>;
}) {
  return (
    <SavedForm
      plain
      recordKey={recordKey}
      title="Publicação institucional"
      initial={{
        status: "Rascunho",
        audience: "Todos os professores",
        priority: "Normal",
        order: "0",
        ...initial,
      }}
      fields={[
        {
          name: "category",
          label: "Categoria",
          type: "text",
          required: true,
          help: "Ex.: Formação MIL, Recital, Encontros Musicais ou Comunicado.",
        },
        { name: "title", label: "Título", type: "text", required: true },
        { name: "description", label: "Descrição breve", required: true },
        {
          name: "status",
          label: "Situação",
          options: ["Rascunho", "Publicado", "Programado", "Retirado"],
        },
        { name: "start", label: "Exibir a partir de · opcional", type: "date" },
        {
          name: "end",
          label: "Exibir até · opcional",
          type: "date",
          help: "Datas inclusivas, horário de Brasília. Sem fim: permanece até ser retirada.",
        },
        {
          name: "audience",
          label: "Público",
          options: [
            "Todos os professores",
            ...new Set([
              author,
              ...people.map((p) => p.teacher).filter((x): x is string => !!x),
            ]),
          ],
        },
        {
          name: "priority",
          label: "Prioridade",
          options: ["Normal", "Destaque"],
        },
        {
          name: "order",
          label: "Ordem dentro da prioridade",
          type: "number",
          required: true,
        },
      ]}
      effect={(s, v) => {
        validatePublication({
          ...v,
          cta: v.cta || "",
          destination: v.destination || "",
        });
        return s;
      }}
    />
  );
}

const CATEGORY_LOOK: Record<string, { tone: string; icon: string }> = {
  Recital: { tone: "coral", icon: "mic" },
  "Encontros Musicais": { tone: "blue", icon: "groups" },
  Evento: { tone: "yellow", icon: "celebration" },
  "Formação MIL": { tone: "green", icon: "school" },
  Comunicado: { tone: "blue", icon: "campaign" },
};
const STATUS_TONE: Record<string, string> = {
  Publicado: "green",
  Programado: "yellow",
  Rascunho: "blue",
  Retirado: "coral",
};
const shortDate = (d: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.slice(8) + "/" + d.slice(5, 7) : d;

/**
 * Publicações do mural em cartões. Criar e editar abrem no mesmo modal da
 * C-06 (`onEdit`); a lista não repete o formulário.
 */
export function MuralManagement({ onEdit }: { onEdit: (key: string) => void }) {
  const { state } = usePortal();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Todas");
  const all = publications(state).sort(
    (a, b) =>
      Number(str(b.priority) === "Destaque") -
        Number(str(a.priority) === "Destaque") ||
      Number(str(a.order) || 0) - Number(str(b.order) || 0),
  );
  const shown = all.filter(
    (p) =>
      (status === "Todas" || str(p.status) === status) &&
      (str(p.title) + " " + str(p.category))
        .toLocaleLowerCase("pt-BR")
        .includes(query.trim().toLocaleLowerCase("pt-BR")),
  );
  const statuses = [...new Set(all.map((p) => str(p.status)).filter(Boolean))];
  return (
    <div className="ck-mural">
      <div className="ck-mural-tools ct-adjust-host">
        <label className="lq-search lr-search">
          <Icon name="search" size={20} />
          <input
            type="search"
            aria-label="Buscar publicação"
            placeholder="Buscar publicação..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <AdjustFilters id="ck-mural-adjust">
          <Dropdown
            label="Situação"
            value={status}
            options={["Todas", ...statuses].map((o) => ({
              value: o,
              label: o,
              count: all.filter((p) => o === "Todas" || str(p.status) === o)
                .length,
            }))}
            onChange={setStatus}
          />
        </AdjustFilters>
      </div>
      <p className="ck-mural-note">
        Destaques aparecem primeiro; a menor ordem vem antes. Retirar preserva o
        registro.
      </p>
      {shown.length ? (
        <div className="ck-mural-grid">
          {shown.map((p) => {
            const look = CATEGORY_LOOK[str(p.category)] || {
              tone: "blue",
              icon: "campaign",
            };
            const start = str(p.start);
            const end = str(p.end);
            return (
              <article key={p.key} className={`ck-pub tone-${look.tone}`}>
                <div className="ck-pub-top">
                  <span className="ck-kind-icon" aria-hidden>
                    <Icon name={look.icon} size={20} />
                  </span>
                  <span className="ck-pub-cat">{str(p.category)}</span>
                  <span
                    className={`ck-pub-status tone-${STATUS_TONE[str(p.status)] || "blue"}`}
                  >
                    {str(p.status)}
                  </span>
                </div>
                <h4>
                  {str(p.priority) === "Destaque" && (
                    <Icon name="star" size={18} aria-label="Destaque" />
                  )}
                  {str(p.title)}
                </h4>
                <p className="ck-pub-desc">{str(p.description)}</p>
                <div className="ck-pub-foot">
                  <span className="ck-pub-meta">
                    <Icon name="groups" size={16} />
                    {str(p.audience) || "Todos os professores"}
                  </span>
                  <span className="ck-pub-meta">
                    <Icon name="event" size={16} />
                    {start || end
                      ? (start ? shortDate(start) : "Já") +
                        " até " +
                        (end ? shortDate(end) : "ser retirada")
                      : "Até ser retirada"}
                  </span>
                  <button
                    type="button"
                    className="ck-pub-edit"
                    onClick={() => onEdit(p.key)}
                  >
                    <Icon name="edit" size={18} />
                    Editar
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="lr-empty ca-empty">
          <Icon name="campaign" size={20} />
          <span>
            <strong>Nenhuma publicação encontrada</strong>
            Altere a busca ou a situação.
          </span>
        </p>
      )}
    </div>
  );
}
