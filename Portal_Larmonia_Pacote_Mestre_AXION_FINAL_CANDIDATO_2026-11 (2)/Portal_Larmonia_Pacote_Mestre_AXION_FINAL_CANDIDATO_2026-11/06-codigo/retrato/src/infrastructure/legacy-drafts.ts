import type { PortalState } from "@/domain/models";
import { approved, obj, str } from "@/domain/records";
export function legacyDraft(
  s: PortalState,
  id: string,
  initial: Record<string, string>,
): Record<string, string> {
  if (obj(s.professor.nextDraftResolved)[id.split(":").slice(0, 2).join(":")])
    return initial;
  const [kind, target] = id.split(":");
  const screen = (
    {
      lesson: "P-04",
      moment: "P-05",
      report: "P-09",
      issue: "P-14",
      experience: "P-07",
    } as Record<string, string>
  )[kind];
  if (!screen) return initial;
  const pid = kind === "lesson" ? s.person : target;
  const aliases: Record<string, string> = {
    type: "experience",
    evidence: "indication-evidence",
    other: "experience-other",
    reading: "recital-reading",
    bandRole: "band-role",
    kind: "issue-kind",
    name: "issue-name",
    description: "issue-text",
    relatedDate: "issue-date",
  };
  const entries = { ...obj(s.draft), ...obj(approved(s).forms) };
  const out = { ...initial };
  for (const [k, value] of Object.entries(entries)) {
    const parts = k.split(":");
    if (
      parts[0] !== screen ||
      (kind !== "lesson" && parts[1] !== pid) ||
      (kind === "lesson" && parts[2] !== target)
    )
      continue;
    const legacy = parts.at(-1) || "";
    let name = Object.keys(initial).find(
      (n) =>
        (kind === "moment"
          ? "moment-" + n.slice(1)
          : kind === "report"
            ? "report-" + n.slice(1)
            : aliases[n] || n) === legacy,
    );
    if (!name && kind === "issue")
      name = Object.keys(aliases).find((n) => aliases[n] === legacy);
    if (name)
      out[name] =
        typeof value === "boolean" ? (value ? "Sim" : "Não") : str(value);
  }
  return out;
}
