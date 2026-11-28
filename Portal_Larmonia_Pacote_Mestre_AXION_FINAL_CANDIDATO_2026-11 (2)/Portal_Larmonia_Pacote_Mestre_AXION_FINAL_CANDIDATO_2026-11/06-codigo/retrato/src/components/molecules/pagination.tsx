"use client";
import { Button } from "@/components/atoms/button";
export function Pagination({
  page,
  pages,
  total,
  size = 20,
  onPage,
  label = "resultados",
}: {
  page: number;
  pages: number;
  total: number;
  size?: number;
  onPage: (page: number) => void;
  label?: string;
}) {
  return (
    <nav className="pagination" aria-label={"Paginação de " + label}>
      <span role="status">
        {total ? (page - 1) * size + 1 : 0}–{Math.min(page * size, total)} de{" "}
        {total} {label}
      </span>
      <div>
        <Button disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Anterior
        </Button>
        <span>
          Página {page} de {pages}
        </span>
        <Button disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Próxima
        </Button>
      </div>
    </nav>
  );
}
