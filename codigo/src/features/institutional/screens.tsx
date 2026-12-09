"use client";
import type { ReactNode } from "react";
import { TechnicalSupport } from "./technical-support";
import { Direction } from "./direction";
import { TechnicalArea } from "./technical-area";
import { Formation } from "./formation";
import { FormationClassroom } from "@/features/formacao/classroom";
import { SystemScreen } from "./system-screens";
import { ScreenHero } from "./screen-hero";
import { AttendanceQueue } from "./attendance-queue";
import catalog from "@/data/screen-catalog.json";

/** Telas operacionais que ganharam o cabeçalho do novo padrão (07/12/2026). */
export const HERO_SCREENS = ["S-11"];

function WithHero({ screen, children }: { screen: string; children: ReactNode }) {
  const info = catalog.find((s) => s.id === screen);
  return (
    <>
      <ScreenHero title={info?.title || screen} lead={info?.purpose} className="td-hero" />
      {children}
    </>
  );
}
export function ExtendedScreen({ screen }: { screen: string }) {
  if (screen === "S-11")
    return (
      <WithHero screen={screen}>
        <TechnicalSupport />
      </WithHero>
    );
  if (screen.startsWith("D-")) return <Direction screen={screen} />;
  // A-01: Fila do Atendimento no padrão leve (09/12/2026), mesmas regras.
  if (screen === "A-01") return <AttendanceQueue />;
  // T-01 a T-04: Área Técnica no padrão leve (09/12/2026), mesmas regras.
  if (/^T-/.test(screen)) return <TechnicalArea screen={screen} />;
  // F-01 a F-09: Formação MIL do professor em formato de turma (08/12/2026).
  if (/^F-0[1-9]$/.test(screen)) return <FormationClassroom screen={screen} />;
  if (screen.startsWith("F-")) return <Formation screen={screen} />;
  // S-01 e S-04 abrem fora do shell (ScreenPage); as demais telas S, aqui.
  return <SystemScreen screen={screen} />;
}
