"use client";
import { ProfileAndSupport } from "./staff-profile";
import { Direction } from "./direction";
import { TechnicalArea } from "./technical-area";
import { Formation } from "./formation";
import { FormationManagement } from "./formation-management";
import { FormationClassroom } from "@/features/formacao/classroom";
import { MinisterArea } from "@/features/formacao/minister-area";
import { SystemScreen } from "./system-screens";
import { AttendanceQueue } from "./attendance-queue";

export function ExtendedScreen({ screen }: { screen: string }) {
  // S-11: "Perfil e suporte" da área de quem abriu (09/12/2026); a tela
  // avulsa "Suporte técnico" deixou de existir.
  if (screen === "S-11") return <ProfileAndSupport />;
  if (screen.startsWith("D-")) return <Direction screen={screen} />;
  // A-01: Fila do Atendimento no padrão leve (09/12/2026), mesmas regras.
  if (screen === "A-01") return <AttendanceQueue />;
  // T-01 a T-04: Área Técnica no padrão leve (09/12/2026), mesmas regras.
  if (/^T-/.test(screen)) return <TechnicalArea screen={screen} />;
  // F-01 a F-09: Formação MIL do professor em formato de turma (08/12/2026).
  if (/^F-0[1-9]$/.test(screen)) return <FormationClassroom screen={screen} />;
  if (screen === "F-11") return <FormationManagement />;
  // F-12 · Área do ministrante, reaberta em 11/12/2026.
  if (screen === "F-12") return <MinisterArea />;
  if (screen.startsWith("F-")) return <Formation screen={screen} />;
  // S-01 e S-04 abrem fora do shell (ScreenPage); as demais telas S, aqui.
  return <SystemScreen screen={screen} />;
}
