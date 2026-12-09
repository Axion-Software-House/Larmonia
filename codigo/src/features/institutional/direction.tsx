"use client";
import { DirectionHome } from "./direction-home";
import { DirectionSensitive } from "./direction-sensitive";
import { DirectionAccess } from "./direction-access";
import { DirectionAudit } from "./direction-audit";
import { DirectionSettings } from "./direction-settings";
export function Direction({ screen }: { screen: string }) {
  // D-01: composição Stitch final, só leitura (docs/INCORPORACAO-STITCH-D01.md).
  if (screen === "D-01") return <DirectionHome />;
  // D-02: composição Stitch final sobre o mesmo domínio (docs/INCORPORACAO-STITCH-D02.md).
  if (screen === "D-02") return <DirectionSensitive />;
  // D-03: composição Stitch final sobre o mesmo domínio (docs/INCORPORACAO-STITCH-D03.md).
  if (screen === "D-03") return <DirectionAccess />;
  // D-04: composição Stitch final, só consulta (docs/INCORPORACAO-STITCH-D04.md).
  if (screen === "D-04") return <DirectionAudit />;
  // D-05: padrão leve da Direção, mesmos campos e versões (09/12/2026).
  return <DirectionSettings />;
}
