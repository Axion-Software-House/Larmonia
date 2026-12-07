import type { PortalState } from "./models";
import { obj, referenceDate, str } from "./records";
import { screenRoutes } from "./navigation";

export function publications(
  s: PortalState,
): Array<Record<string, unknown> & { key: string }> {
  const saved = obj(s.institutional);
  const legacy = Object.fromEntries(
    s.notices.map((n, i) => [
      "mural:legacy:" + i,
      {
        ...n,
        description: n.text,
        status: "Publicado",
        category: "Comunicado",
        priority: "Normal",
        order: String(i),
        audience: n.audience || "Todos os professores",
      },
    ]),
  );
  return Object.entries({ ...legacy, ...saved })
    .filter(([key]) => key.startsWith("mural:"))
    .map(([key, value]) => ({ ...obj(value), key }));
}
export function activePublication(
  p: Record<string, unknown>,
  teacher: string,
  // Vigência pela data de referência do Portal (AUD-05), meio-dia em Teresina.
  now = Date.parse(referenceDate() + "T12:00:00-03:00"),
) {
  if (!["Publicado", "Programado"].includes(str(p.status))) return false;
  if (p.audience !== "Todos os professores" && p.audience !== teacher)
    return false;
  const start = p.start
    ? Date.parse(str(p.start) + "T00:00:00-03:00")
    : -Infinity;
  const end = p.end ? Date.parse(str(p.end) + "T23:59:59.999-03:00") : Infinity;
  return now >= start && now <= end;
}
export function validatePublication(v: Record<string, string>) {
  for (const key of ["start", "end"])
    if (
      v[key] &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(v[key]) ||
        !Number.isFinite(Date.parse(v[key])))
    )
      throw Error("Informe uma data válida.");
  if (v.start && v.end && v.end < v.start)
    throw Error("O fim da exibição deve ser posterior ao início.");
  if (v.status === "Programado" && !v.start)
    throw Error("Informe a data de início para programar.");
  if (!!v.cta.trim() !== !!v.destination.trim())
    throw Error(
      "Preencha juntos o texto da ação e seu destino, ou deixe ambos vazios.",
    );
  if (
    v.destination &&
    !/^https:\/\//i.test(v.destination) &&
    !/^\/(?!\/)[a-z0-9/?=&_%.-]+$/i.test(v.destination)
  )
    throw Error(
      "Use um endereço HTTPS ou uma rota interna do Portal (/professor/...).",
    );
  if (v.destination) {
    const url = new URL(v.destination, "https://portal.invalid");
    if (url.username || url.password)
      throw Error("O endereço não pode conter credenciais.");
    if (
      v.destination.startsWith("/") &&
      !Object.entries(screenRoutes).some(
        ([code, path]) =>
          code.startsWith("P-") && url.pathname === path,
      )
    )
      throw Error(
        "Escolha uma rota existente do professor. Formação MIL ainda é um módulo em preparação.",
      );
  }
  if (!Number.isFinite(Number(v.order)) || Number(v.order) < 0)
    throw Error("A ordem deve ser um número positivo ou zero.");
}
