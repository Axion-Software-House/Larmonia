/**
 * Protótipo clicável do Portal Larmonia — arquivo único.
 * Reaproveita integralmente as telas, regras e dados de src/; apenas o
 * roteamento do Next.js é trocado por um roteador em memória.
 */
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
import "@/styles/p01.css";
import "@/styles/p02.css";
import "@/styles/p03.css";
import "@/styles/tj-journey.css";
import "@/styles/p04-p06.css";
import "@/styles/tr-record.css";
import "@/styles/trn-lesson.css";
import "@/styles/tlh-history.css";
import "@/styles/tmv-map.css";
import "@/styles/pz-pauta.css";
import "@/styles/fm-classroom.css";
import "@/styles/tsp-support.css";
import "@/styles/ds-modal.css";
import "@/styles/p07-p09.css";
import "@/styles/p10-p12.css";
import "@/styles/p13-p15.css";
import "@/styles/tpf-profile.css";
import "@/styles/p16-p19.css";
import "@/styles/tpx-professor.css";
import "@/styles/tc-coordination.css";
import "@/styles/td-direction-system.css";
import "@/styles/ds-tiles.css";
import "@/styles/ds-avatar.css";
import { createRoot } from "react-dom/client";
import { PortalProvider } from "@/infrastructure/portal-provider";
import { ScreenPage } from "@/components/templates/screen-page";
import { hrefFor, screenRoutes } from "@/domain/navigation";
import { STORAGE_KEY } from "@/infrastructure/session-repository";
import { initialState } from "@/data/catalog";
import { navigate, useRoute } from "./router";
import demoMural from "./mural-exemplo.json";

// Publicações de exemplo do Mural, só neste protótipo: os dados iniciais do
// portal não têm publicações (a seção fica oculta). Podem ser editadas ou
// retiradas pela Coordenação (C-06), como qualquer publicação.
try {
  if (!sessionStorage.getItem(STORAGE_KEY))
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...initialState, institutional: demoMural }),
    );
} catch {}

// Links comuns (<a href="/nova/...">, destinos do Mural, atalhos antigos "/#P-01").
document.addEventListener("click", (e) => {
  const a = (e.target as Element | null)?.closest?.("a");
  if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
  const href = a.getAttribute("href") || "";
  const legacy = href.match(/^\/#([A-Z]-\d+)(\?.*)?$/);
  if (legacy) {
    e.preventDefault();
    navigate(hrefFor(legacy[1]) + (legacy[2] || ""));
    return;
  }
  if (href.startsWith("/") && navigate(href)) e.preventDefault();
});

const byPath = Object.fromEntries(
  Object.entries(screenRoutes).map(([id, path]) => [path, id]),
);

function App() {
  const { path, search } = useRoute();
  const screen = byPath[path] || "P-01";
  return <ScreenPage key={path + "?" + search} screen={screen} />;
}

createRoot(document.getElementById("portal-root")!).render(
  <PortalProvider>
    <App />
  </PortalProvider>,
);
