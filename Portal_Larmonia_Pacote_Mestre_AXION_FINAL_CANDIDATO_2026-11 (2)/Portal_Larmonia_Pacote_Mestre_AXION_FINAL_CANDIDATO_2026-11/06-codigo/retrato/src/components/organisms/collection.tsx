"use client";
import type { ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { Field, Select } from "@/components/molecules/field";
import { Pagination } from "@/components/molecules/pagination";
import { Button } from "@/components/atoms/button";
import { Empty } from "@/components/molecules/section";
export interface CollectionFilter<T> {
  key: string;
  label: string;
  value: (row: T) => string;
  options?: string[];
}
export function Collection<T>({
  id,
  items,
  getId,
  search,
  filters = [],
  renderRow,
  renderDetail,
  label = "registros",
  searchLabel = "Buscar",
  size = 20,
  searchable = true,
  media,
  tone,
}: {
  id: string;
  items: T[];
  getId: (row: T) => string;
  search: (row: T) => string;
  filters?: CollectionFilter<T>[];
  renderRow: (row: T) => ReactNode;
  renderDetail?: (row: T) => ReactNode;
  label?: string;
  searchLabel?: string;
  size?: number;
  searchable?: boolean;
  /** Avatar ou ícone do cartão (padrão Stitch). Só aparência. */
  media?: (row: T) => ReactNode;
  /** Cor da faixa lateral do cartão: blue | amber | red | green | neutral. */
  tone?: (row: T) => string | undefined;
}) {
  const draft = useDraft("collection:" + id, {
    query: "",
    filters: {} as Record<string, string>,
    page: 1,
  });
  const v = draft.value;
  const router = useRouter();
  const path = usePathname();
  const q = useSearchParams();
  const param = "item-" + id;
  const selected = items.find((r) => getId(r) === q.get(param));
  const select = (key?: string) => {
    const params = new URLSearchParams(q.toString());
    if (key) params.set(param, key);
    else params.delete(param);
    router.push(path + (params.size ? "?" + params.toString() : ""));
  };
  const filtered = items.filter(
    (r) =>
      searchText(search(r)).includes(searchText(v.query)) &&
      filters.every(
        (f) => !v.filters[f.key] || f.value(r) === v.filters[f.key],
      ),
  );
  const result = pageSlice(filtered, v.page, size);
  if (renderDetail && q.get(param))
    return (
      <section className="collection-detail">
        <Button variant="quiet" onClick={() => select()}>
          ← Voltar à lista de {label}
        </Button>
        {selected ? (
          renderDetail(selected)
        ) : (
          <Empty>
            Este registro não está disponível nesta seleção. Volte à lista.
          </Empty>
        )}
      </section>
    );
  return (
    <section className="collection" aria-label={label}>
      <div className="collection-controls">
        {searchable && (
          <Field
            type="search"
            label={searchLabel}
            value={v.query}
            onChange={(e) =>
              draft.save({ ...v, query: e.target.value, page: 1 })
            }
          />
        )}{" "}
        {filters.map((f) => (
          <Select
            key={f.key}
            label={f.label}
            value={v.filters[f.key] || "Todos"}
            options={[
              "Todos",
              ...(f.options ||
                [...new Set(items.map(f.value).filter(Boolean))].sort((a, b) =>
                  a.localeCompare(b, "pt-BR"),
                )),
            ]}
            onChange={(e) =>
              draft.save({
                ...v,
                page: 1,
                filters: {
                  ...v.filters,
                  [f.key]: e.target.value === "Todos" ? "" : e.target.value,
                },
              })
            }
          />
        ))}
      </div>
      <div className="collection-summary">
        <span>
          {filtered.length} de {items.length} {label}
        </span>
        {(v.query || Object.values(v.filters).some(Boolean)) && (
          <>
            <span className="active-filters">
              {[
                v.query && "Busca: " + v.query,
                ...filters
                  .filter((f) => v.filters[f.key])
                  .map((f) => f.label + ": " + v.filters[f.key]),
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <Button
              variant="quiet"
              onClick={() => draft.save({ query: "", filters: {}, page: 1 })}
            >
              Limpar filtros
            </Button>
          </>
        )}
      </div>
      {draft.error && (
        <p role="alert">Não foi possível preservar os filtros desta lista.</p>
      )}
      <div className="collection-rows">
        {result.rows.map((row) => (
          <article
            className="collection-row"
            key={getId(row)}
            data-tone={tone?.(row) || undefined}
          >
            {media && (
              <span className="row-media" aria-hidden>
                {media(row)}
              </span>
            )}
            {renderRow(row)}
            {renderDetail && (
              <Button onClick={() => select(getId(row))}>Abrir detalhes</Button>
            )}
          </article>
        ))}
      </div>
      {!filtered.length && (
        <Empty>Nenhum resultado. Altere a busca ou limpe os filtros.</Empty>
      )}
      <Pagination
        {...result}
        size={size}
        label={label}
        onPage={(page) => draft.save({ ...v, page })}
      />
    </section>
  );
}
