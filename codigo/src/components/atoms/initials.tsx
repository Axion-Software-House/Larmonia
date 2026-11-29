/** Iniciais para avatar (padrão Stitch). Ignora conectores e sinais. */
export function initials(name?: string) {
  return (name || "")
    .split(/[\s·-]+/)
    .filter((w) => /^[A-Za-zÀ-ÿ]/.test(w) && !/^(de|da|do|das|dos|e)$/i.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}
