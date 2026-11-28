import type { Profile } from "./models";
export const areaEntries: { profile: Profile; name: string; screen: string }[] =
  [
    { profile: "professor", name: "Professor", screen: "P-01" },
    { profile: "coordenacao", name: "Coordenação", screen: "C-01" },
    { profile: "direcao", name: "Direção", screen: "D-01" },
    { profile: "atendimento", name: "Atendimento", screen: "A-01" },
    { profile: "tecnico", name: "Técnica", screen: "T-01" },
    { profile: "formacao", name: "Formação MIL", screen: "F-01" },
    { profile: "ministrante", name: "Ministrante", screen: "F-12" },
    { profile: "compartilhado", name: "Acesso e estados", screen: "S-01" },
  ];
export function screenProfile(screen: string): Profile {
  if (screen === "F-12") return "ministrante";
  if (["F-10", "F-11"].includes(screen)) return "coordenacao";
  return (
    (
      {
        P: "professor",
        C: "coordenacao",
        D: "direcao",
        A: "atendimento",
        T: "tecnico",
        F: "formacao",
        S: "compartilhado",
      } as Record<string, Profile>
    )[screen[0]] || "professor"
  );
}
