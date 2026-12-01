"use client";
import { TechnicalSupport } from "./technical-support";
import { Direction } from "./direction";
import { Operations } from "./operations";
import { Formation } from "./formation";
import { SystemScreen } from "./system-screens";
export function ExtendedScreen({ screen }: { screen: string }) {
  if (screen === "S-11") return <TechnicalSupport />;
  if (screen.startsWith("D-")) return <Direction screen={screen} />;
  if (/^[AT]-/.test(screen)) return <Operations screen={screen} />;
  if (screen.startsWith("F-")) return <Formation screen={screen} />;
  // S-01 e S-04 abrem fora do shell (ScreenPage); as demais telas S, aqui.
  return <SystemScreen screen={screen} />;
}
