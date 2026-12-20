import type { Metadata } from "next";
import type { ReactNode } from "react";
import { connection } from "next/server";
import { serverReferenceDate } from "@/domain/records";
import { ReferenciaTemporal } from "@/infrastructure/referencia-temporal";
import { PortalProvider } from "@/infrastructure/portal-provider";
import "@fontsource-variable/nunito-sans";
import "@fontsource/material-symbols-outlined/400.css";
import "@/styles/tokens.css";
import "@/styles/portal.css";
import "@/styles/records.css";
import "@/styles/stitch.css";
import "@/styles/screens.css";
import "@/styles/access.css";
import "@/styles/ds-foundation.css";
import "@/styles/ds-shell.css";
import "@/styles/ds-components.css";
import "@/styles/ds-toast.css";
import "@/styles/ds-modal.css";
import "@/styles/p01.css";
import "@/styles/ds-charts.css";
import "@/styles/tv-home.css";
import "@/styles/ts-students.css";
import "@/styles/ta-agenda.css";
import "@/styles/tp-pending.css";
import "@/styles/p03.css";
import "@/styles/tj-journey.css";
import "@/styles/p04-p06.css";
import "@/styles/tr-record.css";
import "@/styles/trn-lesson.css";
import "@/styles/tlh-history.css";
import "@/styles/tmv-map.css";
import "@/styles/tsp-support.css";
import "@/styles/p07-p09.css";
import "@/styles/p10-p12.css";
import "@/styles/p13-p15.css";
import "@/styles/tpf-profile.css";
import "@/styles/p16-p19.css";
import "@/styles/tg-guidance.css";
import "@/styles/c01.css";
import "@/styles/c02-c03.css";
import "@/styles/c04-c05.css";
import "@/styles/c06-c07.css";
import "@/styles/c08.css";
import "@/styles/c09.css";
import "@/styles/c10.css";
import "@/styles/c11.css";
import "@/styles/c12.css";
import "@/styles/c13.css";
import "@/styles/c14.css";
import "@/styles/d01.css";
import "@/styles/d02.css";
import "@/styles/d03.css";
import "@/styles/d04.css";
import "@/styles/s-estados.css";
import "@/styles/rt-retificacao.css";
import "@/styles/tl-marco.css";
import "@/styles/c13-nucleos.css";
import "@/styles/c12-edicoes.css";
import "@/styles/orientation.css";
import "@/styles/c11-conselho.css";
import "@/styles/c02-fila.css";
import "@/styles/c05-jornada.css";
import "@/styles/d-controles.css";
import "@/styles/tpx-professor.css";
import "@/styles/tc-coordination.css";
import "@/styles/td-direction-system.css";
import "@/styles/ds-tiles.css";
import "@/styles/ds-avatar.css";
import "@/styles/pz-pauta.css";
import "@/styles/dv-direcao-visao.css";
import "@/styles/ch-coordenacao-inicio.css";
import "@/styles/cn-coordenacao-central.css";
import "@/styles/cd-coordenacao-pedido.css";
import "@/styles/ct-coordenacao-professores.css";
import "@/styles/ca-coordenacao-alunos.css";
import "@/styles/cj-coordenacao-jornada.css";
import "@/styles/ck-coordenacao-ciclos.css";
import "@/styles/cr-coordenacao-relatorios.css";
import "@/styles/nv-coordenacao-nivelamentos.css";
import "@/styles/xp-coordenacao-experiencias.css";
import "@/styles/iq-coordenacao-inconsistencias.css";
import "@/styles/sg-coordenacao-singular.css";
import "@/styles/rc-coordenacao-recital.css";
import "@/styles/ev-coordenacao-encontros.css";
import "@/styles/sw-coordenacao-trocas.css";
import "@/styles/gf-formacao-gestao.css";
import "@/styles/cr-telas-medias.css";
import "@/styles/ds-adjust-filters.css";
import "@/styles/fm-classroom.css";
import "@/styles/ds-state-modal.css";
import "@/styles/ds-responsive.css";
export const metadata: Metadata = {
  title: "Portal Larmonia | Música para a vida",
  description:
    "Jornadas musicais, rotina docente e acompanhamento da coordenação.",
  // Ícones pela convenção de arquivos do Next: src/app/favicon.ico, icon.png
  // e apple-icon.png (símbolo da logo, tools/marca/gerar_marca.py).
};
export default async function RootLayout({ children }: { children: ReactNode }) {
  // A data de hoje vem do relógio do servidor a cada requisição (nunca do build).
  await connection();
  const hoje = serverReferenceDate();
  return (
    <html lang="pt-BR">
      <body>
        <ReferenciaTemporal iso={hoje}>
          <PortalProvider>{children}</PortalProvider>
        </ReferenciaTemporal>
      </body>
    </html>
  );
}
