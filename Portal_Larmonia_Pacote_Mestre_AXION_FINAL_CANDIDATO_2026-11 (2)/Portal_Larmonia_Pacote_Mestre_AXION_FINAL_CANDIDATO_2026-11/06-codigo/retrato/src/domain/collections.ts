export const searchText = (value: unknown) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();
export function pageSlice<T>(items: T[], requested: number, size = 20) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.max(
    1,
    Math.min(Number.isFinite(requested) ? requested : 1, pages),
  );
  return {
    page,
    pages,
    rows: items.slice((page - 1) * size, page * size),
    total: items.length,
    start: items.length ? (page - 1) * size + 1 : 0,
    end: Math.min(page * size, items.length),
  };
}
