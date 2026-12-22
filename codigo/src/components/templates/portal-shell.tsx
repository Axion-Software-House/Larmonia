"use client";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { limparCacheLeituras, useLeitura } from "@/infrastructure/api-portal";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useRoutePosition } from "@/infrastructure/use-route-position";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Home,
  Users,
  CalendarDays,
  Inbox,
  BookOpen,
  FileText,
  ArrowLeft,
  LifeBuoy,
  ClipboardList,
  MessageSquareText,
  CircleUserRound,
  RefreshCcw,
  ChartColumn,
  HeartHandshake,
  Sparkles,
  Mic,
  Music2,
  ArrowLeftRight,
  TriangleAlert,
  GraduationCap,
  Presentation,
  Landmark,
  ShieldCheck,
  History,
  Settings,
  BellRing,
  KeyRound,
  CircleCheck,
  LoaderCircle,
  CircleX,
  WifiOff,
  GitCompare,
  Plug,
  Layers,
  Wrench,
  Headset,
  IdCard,
  Library,
  Route,
  PenLine,
  Share2,
  UserRoundCheck,
  Lock,
  type LucideIcon,
} from "lucide-react";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Button } from "@/components/atoms/button";
import { SyncButton } from "@/components/molecules/sync-button";
import { sair } from "@/infrastructure/acesso-cliente";
import { useSincronizacaoEmusys } from "@/infrastructure/use-sincronizacao-emusys";
import { hrefFor } from "@/domain/navigation";
import { areaEntries, screenProfile } from "@/domain/areas";
import catalog from "@/data/screen-catalog.json";
import type { Profile } from "@/domain/models";
import { semesterLabel, today } from "@/domain/records";

type NavItem = readonly [string, string, string | LucideIcon];
/** Antecipa a tela inteira, como o `prefetch` do Link; o padrão traria só o `loading`. */
const TELA_INTEIRA = { kind: "full" } as Parameters<
  ReturnType<typeof useRouter>["prefetch"]
>[1];
type NavGroup = { label: string; items: readonly NavItem[] };
/** Navegação do Professor — ícones Material Symbols do Stitch (P-01). */
const professor = [
  {
    label: "Rotina",
    items: [
      ["P-01", "Início", "home"],
      ["P-02", "Meus alunos", "group"],
      ["P-18", "Agenda", "calendar_today"],
    ],
  },
  {
    label: "Acompanhamento",
    items: [
      ["P-11", "Pendências", "assignment_late"],
      ["P-12", "Orientações", "lightbulb"],
    ],
  },
  { label: "Formação", items: [["F-01", "Formação MIL", "school"]] },
] as const;
/**
 * Navegação da Coordenação (Stitch, telas C). Nomes e hierarquia aprovados;
 * destinos = rotas funcionais existentes. C-03 (detalhe) não é item de menu:
 * ativa "Central", de onde é aberta.
 */
const coordinationNav = [
  {
    label: "Jornada Musical",
    items: [
      ["C-01", "Visão Geral", "space_dashboard"],
      ["C-02", "Central", "timeline"],
      ["C-04", "Professores", "record_voice_over"],
      ["C-05", "Alunos", "school"],
      ["C-06", "Ciclos", "sync_alt"],
      ["C-07", "Relatórios", "description"],
      ["C-08", "Nivelamentos", "stairs"],
      ["C-09", "Experiências", "interests"],
      ["C-10", "Inconsistências", "warning"],
    ],
  },
  {
    label: "Expansão da Jornada",
    items: [
      ["C-11", "Núcleo Singular", "psychology"],
      ["C-12", "Recital", "theater_comedy"],
      ["C-13", "Encontros e Sessões", "event"],
      ["C-14", "Trocas e Substituições", "published_with_changes"],
    ],
  },
] as const;
/**
 * BC-X-01 (20/12/2026): a Direção navegando a Coordenação volta pela barra
 * lateral, no mesmo formato do grupo "Acesso à Coordenação" do menu dela, no
 * topo do menu (visível sem rolar). Substitui o aviso que ficava no topo da página.
 */
const coordinationNavDirection: readonly NavGroup[] = [
  {
    label: "Acesso à Direção",
    items: [["D-01", "Voltar à Direção", ArrowLeftRight]],
  },
  ...coordinationNav,
];
/** Item de menu que representa a tela atual (C-03 pertence à Central). */
const navTarget = (screen: string) => (screen === "C-03" ? "C-02" : screen);
/** Período letivo da data de referência do portal (sem seletor funcional). */
/** Ícones distintos por tela (padrão Stitch); só aparência. */
const screenIcons: Record<string, LucideIcon> = {
  "D-01": Landmark,
  "D-02": ShieldCheck,
  "D-03": KeyRound,
  "D-04": History,
  "D-05": Settings,
  "S-01": Lock,
  "S-02": BellRing,
  "S-03": CircleX,
  "S-04": KeyRound,
  "S-05": CircleCheck,
  "S-06": LoaderCircle,
  "S-07": TriangleAlert,
  "S-08": WifiOff,
  "S-09": GitCompare,
  "S-10": UserRoundCheck,
  "S-11": CircleUserRound,
  "A-01": Headset,
  "T-01": Plug,
  "T-02": IdCard,
  "T-03": Layers,
  "T-04": Wrench,
  "F-01": Sparkles,
  "F-02": CircleUserRound,
  "F-03": History,
  "F-04": Library,
  "F-05": BookOpen,
  "F-06": Route,
  "F-07": PenLine,
  "F-08": Share2,
  "F-09": Music2,
  "F-10": ChartColumn,
  "F-11": GraduationCap,
  "F-12": Presentation,
};
/** Ícone e cor do cabeçalho de cada tela (padrão Stitch). Só aparência. */
const extraIcons: Record<string, LucideIcon> = {
  "P-01": Home,
  "P-02": Users,
  "P-03": Route,
  "P-04": PenLine,
  "P-05": Sparkles,
  "P-06": LifeBuoy,
  "P-07": Music2,
  "P-08": ChartColumn,
  "P-09": FileText,
  "P-10": ArrowLeftRight,
  "P-11": ClipboardList,
  "P-12": MessageSquareText,
  "P-13": History,
  "P-14": TriangleAlert,
  "P-15": CircleUserRound,
  "P-16": Sparkles,
  "P-17": BookOpen,
  "P-18": CalendarDays,
  "P-19": ClipboardList,
  "C-01": Home,
  "C-02": Inbox,
  "C-03": MessageSquareText,
  "C-04": GraduationCap,
  "C-05": Users,
  "C-06": RefreshCcw,
  "C-07": FileText,
  "C-08": ChartColumn,
  "C-09": Sparkles,
  "C-10": TriangleAlert,
  "C-11": HeartHandshake,
  "C-12": Mic,
  "C-13": Music2,
  "C-14": ArrowLeftRight,
};
/**
 * Shell único da Direção (Stitch D-01 a D-04, menu consolidado). Os nomes das
 * telas D vêm do catálogo funcional; D-05 continua no menu, sem incorporação
 * visual nesta fase. "Acessar Coordenação" abre a C-01 com `acting=direcao`
 * (PortalLink): é acesso entre ambientes, não troca de pessoa, de
 * titularidade nem de autoria. O retorno é o grupo "Acesso à Direção" no topo
 * da barra lateral da Coordenação (BC-X-01, 20/12/2026).
 */
const dTitle = (id: string) => catalog.find((s) => s.id === id)?.title || id;
const directionNav: readonly NavGroup[] = [
  {
    label: "Governança institucional",
    items: (["D-01", "D-02", "D-03", "D-04"] as const).map(
      (id) => [id, dTitle(id), screenIcons[id]] as const,
    ),
  },
  // 09/12/2026: como a Formação MIL do Professor, cada área vira um item
  // com sub-links (botão ao lado): Acesso à Coordenação (C-01 e F-11) e
  // Técnico e administrativo (T-01 e A-01). Mesmas telas e mesmos links.
  {
    label: "Acesso à Coordenação",
    items: [["C-01", "Acessar Coordenação", ArrowLeftRight]],
  },
  // Área Técnica e Conferência administrativa só abrem a lista das suas
  // telas (não carregam página): a Direção navega por elas sem sair deste
  // menu lateral (09/12/2026).
  {
    label: "Técnico e administrativo",
    items: [
      ["grupo-tecnico", "Área Técnica", Wrench],
      ["grupo-atendimento", "Conferência administrativa", Headset],
    ],
  },
  { label: "Configurações", items: [["D-05", dTitle("D-05"), Settings]] },
];
/**
 * Sub-links da Direção. Com `toggleOnly`, o item principal só abre e fecha a
 * lista (não é link); sem ele, o item abre a tela e o botão ao lado, a lista.
 */
const subScreens = (prefix: string) =>
  catalog
    .filter((s) => s.id.startsWith(prefix))
    .map((s) => [s.id, s.title, screenIcons[s.id] || FileText] as const);
const directionSub: Record<
  string,
  { label: string; items: readonly NavItem[]; toggleOnly?: boolean }
> = {
  "C-01": {
    label: "Acesso à Coordenação",
    items: [["F-11", "Gestão da formação", BookOpen]],
  },
  "grupo-tecnico": {
    label: "Área Técnica",
    items: subScreens("T-"),
    toggleOnly: true,
  },
  "grupo-atendimento": {
    label: "Conferência administrativa",
    items: subScreens("A-"),
    toggleOnly: true,
  },
};
const iconFor = (id: string): LucideIcon =>
  extraIcons[id] || screenIcons[id] || FileText;
/**
 * Formação MIL dentro do menu do Professor (pedido do responsável pelo
 * projeto, 07/12/2026): "Formação MIL" abre a F-01 e as telas F-02 a F-09
 * aparecem como sub-links logo abaixo, sem trocar de menu lateral.
 */
const isFormation = (id: string) => /^F-0[1-9]$/.test(id);
const formationSub: readonly NavItem[] = catalog
  .filter((s) => (isFormation(s.id) && s.id !== "F-01") || s.id === "F-12")
  .map((s) => [s.id, s.title, iconFor(s.id)] as const);
const toneFor = (id: string) =>
  /^(P-11|P-14|C-10|S-07|S-08|S-09|D-02|P-06|C-02)$/.test(id)
    ? "orange"
    : /^(P-07|C-09|C-12|C-13|F-)/.test(id)
      ? "yellow"
      : /^(C-11|S-05|S-10|P-19)$/.test(id)
        ? "green"
        : "";
export function PortalShell({
  profile,
  screen,
  title,
  children,
  customHeading = false,
  bell,
}: {
  profile: Profile;
  screen: string;
  title: string;
  children: ReactNode;
  /** A tela desenha o próprio cabeçalho (padrão Stitch, ex.: P-01). */
  customHeading?: boolean;
  /** Sino com o painel de avisos (S-02); sem ele, o sino leva à tela S-02. */
  bell?: ReactNode;
}) {
  const acting = useActingAuthor();
  // F2: nome da própria conta, lido da sessão do servidor.
  const sessao = useLeitura<{
    autenticado: boolean;
    nome?: string | null;
    competencias?: string[];
  }>("/api/sessao/");
  // BC-X-01: a conta da Direção vê "Voltar para a Direção" na Coordenação
  // por qualquer caminho, não só quando o endereço traz `acting=direcao`.
  const contaDirecao = !!sessao.dados?.competencias?.includes("direcao");
  // Contador da C-02 no menu da Direção: fila do servidor (11/12/2026), não o estado de demonstração.
  const filaC02 = useLeitura<{ ator: string }[]>(profile === "direcao" ? "/api/coordenacao/apoio/" : null);
  // BC-D-01: sincronização com o Emusys no menu, ao lado de "Governança de
  // acessos" (Direção) e de "Visão Geral" (Coordenação), a pedido da Direção
  // (20/12/2026). Sincroniza sozinha ao abrir; o ícone força.
  const ancoraSync = profile === "direcao" ? "D-03" : profile === "coordenacao" ? "C-01" : null;
  const sync = useSincronizacaoEmusys(ancoraSync !== null);
  const nomeSessao = sessao.dados?.nome || "";
  const [menu, setMenu] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const [perfilAberto, setPerfilAberto] = useState(false);
  // Menu lateral recolhido (só ícones), escolha guardada neste navegador.
  // Lida já na montagem (o shell só aparece no navegador, depois do
  // PortalProvider): a cada troca de página o menu nasce no estado certo,
  // sem animar. A animação só acontece quando a pessoa clica no botão.
  const [compacto, setCompacto] = useState(() => {
    try {
      return localStorage.getItem("larmonia-menu-compacto") === "1";
    } catch {
      return false;
    }
  });
  // Sub-links da Formação MIL: abertos/fechados pelo botão ao lado do item,
  // escolha guardada neste navegador. Sem escolha, abrem dentro da formação.
  // Lidos na montagem para o menu não "pular" a cada troca de página.
  const [formacaoAberta, setFormacaoAberta] = useState(() => {
    try {
      const v = localStorage.getItem("larmonia-menu-formacao");
      if (v) return v === "1";
    } catch {}
    return isFormation(screen);
  });
  const alternarFormacao = () =>
    setFormacaoAberta((a) => {
      try {
        localStorage.setItem("larmonia-menu-formacao", a ? "0" : "1");
      } catch {}
      return !a;
    });
  // Sub-links da Direção: mesma lógica, uma escolha por item principal.
  // Sem escolha, abrem quando a tela atual é o item ou um dos sub-links.
  const [subAberto, setSubAberto] = useState<Record<string, boolean>>(() => {
    const open: Record<string, boolean> = {};
    for (const [id, sub] of Object.entries(directionSub)) {
      let v: string | null = null;
      try {
        v = localStorage.getItem("larmonia-menu-sub-" + id);
      } catch {}
      open[id] = v
        ? v === "1"
        : screen === id || sub.items.some(([subId]) => subId === screen);
    }
    return open;
  });
  const alternarSub = (id: string) =>
    setSubAberto((o) => {
      try {
        localStorage.setItem("larmonia-menu-sub-" + id, o[id] ? "0" : "1");
      } catch {}
      return { ...o, [id]: !o[id] };
    });
  // O menu nasce de novo a cada página: mantém a rolagem dele no mesmo lugar.
  const rolagemMenu = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = rolagemMenu.current;
    if (!el) return;
    try {
      el.scrollTop = Number(sessionStorage.getItem("larmonia-menu-rolagem") || 0);
    } catch {}
    const guardar = () => {
      try {
        sessionStorage.setItem("larmonia-menu-rolagem", String(el.scrollTop));
      } catch {}
    };
    el.addEventListener("scroll", guardar, { passive: true });
    return () => el.removeEventListener("scroll", guardar);
  }, []);
  const [animando, setAnimando] = useState(false);
  useEffect(() => {
    if (!animando) return;
    const t = setTimeout(() => setAnimando(false), 400);
    return () => clearTimeout(t);
  }, [animando]);
  const alternarCompacto = () => {
    setPerfilAberto(false);
    setAnimando(true);
    setCompacto((c) => {
      try {
        localStorage.setItem("larmonia-menu-compacto", c ? "0" : "1");
      } catch {}
      return !c;
    });
  };
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const currentUrl = path + "?" + params.toString();
  useRoutePosition(currentUrl);
  useEffect(() => {
    setMenu(false);
    try {
      const trail: string[] = JSON.parse(
        sessionStorage.getItem("larmonia-next-trail") || "[]",
      );
      const index = trail.lastIndexOf(currentUrl);
      sessionStorage.setItem(
        "larmonia-next-trail",
        JSON.stringify(
          index >= 0
            ? trail.slice(0, index + 1)
            : [...trail, currentUrl].slice(-50),
        ),
      );
    } catch {}
    document.title = title + " | Portal Larmonia";
    document
      .querySelector<HTMLElement>("#page-title")
      ?.focus({ preventScroll: true });
  }, [currentUrl, title]);
  useEffect(() => setPerfilAberto(false), [currentUrl]);
  // O Next só antecipa links visíveis: os itens do fim do menu (fora da
  // rolagem) são antecipados aqui, depois que a tela já pediu os dados dela.
  // Repetir não pesa: o que já está no cache do Next não é pedido de novo.
  useEffect(() => {
    const t = setTimeout(() => {
      rolagemMenu.current
        ?.querySelectorAll<HTMLAnchorElement>("a.ds-nav-item[href^='/']")
        .forEach((a) => router.prefetch(a.getAttribute("href")!, TELA_INTEIRA));
    }, 1200);
    return () => clearTimeout(t);
  }, [currentUrl, router]);
  useEffect(() => {
    if (!perfilAberto) return;
    document
      .querySelector<HTMLElement>("#profile-menu [role=menuitem]")
      ?.focus();
    const fora = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.(".ds-profile")) setPerfilAberto(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPerfilAberto(false);
        document.querySelector<HTMLElement>("#profile-button")?.focus();
      }
    };
    document.addEventListener("mousedown", fora);
    window.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fora);
      window.removeEventListener("keydown", esc);
    };
  }, [perfilAberto]);
  useEffect(() => {
    if (!menu) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenu(false);
        document.querySelector<HTMLElement>("#mobile-menu")?.focus();
      }
    };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [menu]);
  const goBack = () => {
    try {
      const trail: string[] = JSON.parse(
        sessionStorage.getItem("larmonia-next-trail") || "[]",
      );
      if (trail.length > 1) {
        router.push(trail.at(-2)!);
        return;
      }
    } catch {}
    router.push(
      hrefFor(areaEntries.find((a) => a.profile === profile)!.screen),
    );
  };
  // Sair: encerra a sessão no servidor e volta ao acesso (S-01, /login/).
  // Mesmo sem resposta do servidor, a pessoa volta ao acesso; a sessão
  // expira sozinha e nenhuma tela confia no navegador para autorizar.
  const sairDoPortal = async () => {
    setSaindo(true);
    try {
      await sair();
    } catch {}
    limparCacheLeituras();
    try {
      sessionStorage.removeItem("larmonia-next-trail");
    } catch {}
    router.replace(hrefFor("S-01"));
  };
  const area = areaEntries.find((a) => a.profile === profile)!;
  const isCoord = profile === "coordenacao";
  const comFormacao = profile === "professor";
  const formationOpen = comFormacao && formacaoAberta;
  const isCurrent = (id: string) =>
    screen === id || (isCoord && navTarget(screen) === id);
  const purpose = catalog.find((s) => s.id === screen)?.purpose;
  const screenTitle = catalog.find((s) => s.id === screen)?.title || title;
  const extended = [
    {
      label: area.name,
      items: catalog
        .filter((s) => screenProfile(s.id) === profile)
        .map((s) => [s.id, s.title, screenIcons[s.id] || FileText] as const),
    },
  ];
  const groups: readonly NavGroup[] =
    profile === "professor"
      ? professor
      : profile === "coordenacao"
        ? acting.direction || contaDirecao
          ? coordinationNavDirection
          : coordinationNav
        : profile === "direcao"
          ? directionNav
          : extended;
  // AUD-23: a exportação integral da sessão foi retirada da interface. Ela
  // entregava a qualquer perfil os registros restritos. Cópia da sessão para
  // QA só por ferramenta técnica fora do Portal (docs/CORRECAO-AUD-23-EXPORTACAO.md).
  // Identificação de autoria demonstrativa preservada literalmente (contrato testado).
  // F2: com a sessão do servidor, o nome da própria conta; sem resposta
  // (renderização sem navegador), o rótulo anterior.
  const personName = nomeSessao
    ? nomeSessao
    : profile === "professor"
      ? "Professor(a)"
      : acting.direction
        ? "Direção"
        : area.name;
  const personRole = acting.direction
    ? area.name
    : profile === "professor"
      ? "Docente"
      : isCoord
        ? "Coordenação Pedagógica"
        : area.name;
  const initialsLabel = nomeSessao
    ? nomeSessao
        .split(/\s+/)
        .filter((x) => /^\p{L}/u.test(x))
        .slice(0, 2)
        .map((x) => x[0])
        .join("")
        .toUpperCase()
    : profile === "professor"
      ? "PR"
      : (acting.direction ? "Direção" : area.name).slice(0, 2).toUpperCase();
  const glyph = (icon: string | LucideIcon, size = 20) => {
    if (typeof icon === "string") return <Icon name={icon} size={size} />;
    const Lucide = icon;
    return <Lucide size={size} aria-hidden />;
  };
  return (
    <div
      className={`portal-shell ds-shell ${isCoord ? "ds-shell--coord" : ""} ${menu ? "menu-open" : ""} ${compacto ? "is-compact" : ""} ${animando ? "is-animating" : ""}`}
    >
      <a className="skip-link" href="#main">
        Ir para o conteúdo
      </a>
      <aside className="ds-sidebar" id="portal-navigation">
        {/* Recolher/expandir: na borda do menu, alinhado à linha da marca. */}
        <button
          type="button"
          className="ds-collapse"
          onClick={alternarCompacto}
          aria-pressed={compacto}
          aria-label={compacto ? "Expandir menu" : "Recolher menu"}
          title={compacto ? "Expandir menu" : "Recolher menu"}
        >
          <Icon name={compacto ? "chevron_right" : "chevron_left"} size={18} />
        </button>
        <div className="ds-sidebar-scroll" ref={rolagemMenu}>
          <div className="ds-brand">
            {isCoord ? (
              <PortalLink screen={area.screen} className="ds-brand-link">
                <span className="ds-brand-mark" aria-hidden>
                  <img src="/marca/marca-simbolo.png" alt="" width="40" height="40" />
                </span>
                <span className="ds-brand-text">
                  <strong>Larmonia</strong>
                  <small>música para a vida</small>
                  <span className="ds-brand-pill">Coordenação</span>
                </span>
              </PortalLink>
            ) : (
              <PortalLink screen={area.screen} className="ds-brand-link">
                <span className="ds-brand-mark" aria-hidden>
                  <img src="/marca/marca-simbolo.png" alt="" width="40" height="40" />
                </span>
                <span className="ds-brand-text">
                  <strong>Portal Larmonia</strong>
                  <small>
                    {profile === "professor" ? "Docente" : area.name}
                  </small>
                </span>
              </PortalLink>
            )}
            <Button
              variant="quiet"
              className="ds-drawer-close"
              onClick={() => setMenu(false)}
              aria-label="Fechar menu"
            >
              <Icon name="close" size={22} />
            </Button>
          </div>
          <nav aria-label="Navegação principal" className="ds-nav">
            {groups.map((g) => (
              <div className="ds-nav-group" key={g.label}>
                <p>{g.label}</p>
                {g.items.map(([id, label, icon]) => (
                  <Fragment key={id}>
                    {profile === "direcao" && directionSub[id]?.toggleOnly ? (
                      <button
                        type="button"
                        className={`ds-nav-item ds-nav-group-toggle ${directionSub[id].items.some(([subId]) => subId === screen) ? "is-ancestor" : ""}`}
                        aria-expanded={!!subAberto[id]}
                        aria-controls={"nav-sub-" + id}
                        title={compacto ? label : undefined}
                        onClick={() => alternarSub(id)}
                      >
                        {glyph(icon)}
                        <span>{label}</span>
                        <Icon name="expand_more" size={20} className="ds-nav-group-chev" />
                      </button>
                    ) : profile === "direcao" && directionSub[id] ? (
                      <div className="ds-nav-row">
                        <PortalLink
                          screen={id}
                          className={`ds-nav-item ${directionSub[id].items.some(([subId]) => subId === screen) ? "is-ancestor" : ""}`}
                          current={isCurrent(id)}
                          title={compacto ? label : undefined}
                        >
                          {glyph(icon)}
                          <span>{label}</span>
                        </PortalLink>
                        <button
                          type="button"
                          className="ds-nav-toggle"
                          aria-expanded={!!subAberto[id]}
                          aria-controls={"nav-sub-" + id}
                          aria-label={(subAberto[id] ? "Fechar links de " : "Abrir links de ") + directionSub[id].label}
                          title={(subAberto[id] ? "Fechar links de " : "Abrir links de ") + directionSub[id].label}
                          onClick={() => alternarSub(id)}
                        >
                          <Icon name="expand_more" size={20} />
                        </button>
                      </div>
                    ) : comFormacao && id === "F-01" ? (
                      <div className="ds-nav-row">
                        <PortalLink
                          screen={id}
                          className={`ds-nav-item ${isFormation(screen) && screen !== "F-01" ? "is-ancestor" : ""}`}
                          current={isCurrent(id)}
                          title={compacto ? label : undefined}
                        >
                          {glyph(icon)}
                          <span>{label}</span>
                        </PortalLink>
                        <button
                          type="button"
                          className="ds-nav-toggle"
                          aria-expanded={formationOpen}
                          aria-controls="nav-formacao"
                          aria-label={formationOpen ? "Fechar links da Formação MIL" : "Abrir links da Formação MIL"}
                          title={formationOpen ? "Fechar links da Formação MIL" : "Abrir links da Formação MIL"}
                          onClick={alternarFormacao}
                        >
                          <Icon name="expand_more" size={20} />
                        </button>
                      </div>
                    ) : id === ancoraSync ? (
                      <div className="ds-nav-row ds-nav-row-sync">
                        <PortalLink
                          screen={id}
                          className="ds-nav-item"
                          current={isCurrent(id)}
                          title={compacto ? label : undefined}
                        >
                          {glyph(icon)}
                          <span>{label}</span>
                        </PortalLink>
                        <SyncButton
                          fase={sync.fase}
                          ultima={sync.ultima}
                          aviso={sync.aviso}
                          onSync={sync.sincronizar}
                        />
                      </div>
                    ) : (
                    <PortalLink
                      screen={id}
                      className="ds-nav-item"
                      current={isCurrent(id)}
                      title={compacto ? label : undefined}
                    >
                      {glyph(icon)}
                      <span>{label}</span>
                      {id === "C-02" && !isCoord && (
                        <span className="ds-nav-counter">
                          {(filaC02.dados ?? []).filter((s) => s.ator === "Ação da coordenação").length}
                        </span>
                      )}
                    </PortalLink>
                    )}
                    {/* Sub-links da Formação MIL (botão ao lado do item). */}
                    {formationOpen && id === "F-01" && (
                      <div className="ds-nav-sub" id="nav-formacao" role="group" aria-label="Formação MIL">
                        {formationSub.map(([subId, subLabel, subIcon]) => (
                          <PortalLink
                            key={subId}
                            screen={subId}
                            className="ds-nav-item ds-nav-subitem"
                            current={screen === subId}
                            title={compacto ? subLabel : undefined}
                          >
                            {glyph(subIcon, 18)}
                            <span>{subLabel}</span>
                          </PortalLink>
                        ))}
                      </div>
                    )}
                    {/* Sub-links da Direção (botão ao lado do item). */}
                    {/* Sempre no HTML (links rastreáveis); fechado, fica oculto. */}
                    {profile === "direcao" && directionSub[id] && (
                      <div className="ds-nav-sub" id={"nav-sub-" + id} role="group" aria-label={directionSub[id].label} hidden={!subAberto[id]}>
                        {directionSub[id].items.map(([subId, subLabel, subIcon]) => (
                          <PortalLink
                            key={subId}
                            screen={subId}
                            className="ds-nav-item ds-nav-subitem"
                            current={screen === subId}
                            title={compacto ? subLabel : undefined}
                          >
                            {glyph(subIcon, 18)}
                            <span>{subLabel}</span>
                          </PortalLink>
                        ))}
                      </div>
                    )}
                  </Fragment>
                ))}
                {profile === "direcao" &&
                  g.label === "Acesso à Coordenação" && (
                    <small className="ds-nav-hint">
                      Mantém a autoria da Direção. Não troca a pessoa nem a
                      titularidade.
                    </small>
                  )}
              </div>
            ))}
          </nav>
        </div>
        <div className="ds-sidebar-foot">
          {isCoord && (
            <>
              <span className="ds-period">
                <Icon name="calendar_today" size={18} />
                <span>{semesterLabel(today)}</span>
              </span>
              <PortalLink
                screen="F-11"
                className="ds-support-link"
                current={screen === "F-11"}
                title={compacto ? "Gestão da formação" : undefined}
              >
                <Icon name="auto_stories" size={20} />
                <span>Gestão da formação</span>
              </PortalLink>
            </>
          )}
          {/* Perfil: abre o menu com "Perfil e suporte" (professor: P-15;
              demais áreas: S-11, o perfil da área) e "Sair". */}
          <div className="ds-profile">
            {perfilAberto && (
              <div id="profile-menu" className="ds-profile-menu" role="menu" aria-labelledby="profile-button">
                {profile === "professor" ? (
                  <PortalLink screen="P-15" className="ds-profile-item" role="menuitem">
                    <Icon name="manage_accounts" size={20} />
                    <span>Perfil e suporte</span>
                  </PortalLink>
                ) : (
                  <PortalLink
                    screen="S-11"
                    className="ds-profile-item"
                    role="menuitem"
                    params={{
                      requester: acting.direction
                        ? "direcao"
                        : params.get("requester") || profile,
                      acting: acting.direction ? "direcao" : "",
                    }}
                  >
                    <Icon name="manage_accounts" size={20} />
                    <span>Perfil e suporte</span>
                  </PortalLink>
                )}
                <button
                  type="button"
                  role="menuitem"
                  className="ds-profile-item is-signout"
                  onClick={() => void sairDoPortal()}
                  disabled={saindo}
                  aria-busy={saindo || undefined}
                >
                  <Icon name="logout" size={20} />
                  <span>{saindo ? "Saindo…" : "Sair"}</span>
                </button>
              </div>
            )}
            <button
              type="button"
              id="profile-button"
              className="ds-person"
              title={compacto ? personName : undefined}
              aria-haspopup="menu"
              aria-expanded={perfilAberto}
              aria-controls={perfilAberto ? "profile-menu" : undefined}
              onClick={() => setPerfilAberto(!perfilAberto)}
            >
              <span className="ds-avatar" aria-hidden>
                {initialsLabel}
              </span>
              <span className="ds-person-text">
                <strong title={personName}>{personName}</strong>
                <small>{personRole}</small>
              </span>
              <Icon name={perfilAberto ? "expand_more" : "expand_less"} size={20} />
            </button>
          </div>
        </div>
      </aside>
      <div className="ds-workspace" inert={menu || undefined}>
        <header className="ds-topbar">
          {/* Celular: o menu abre pelo botão ao lado da marca (sem barra fixa embaixo). */}
          <button
            type="button"
            id="mobile-menu"
            className="ds-icon-button ds-menu-toggle m-only"
            aria-expanded={menu}
            aria-controls="portal-navigation"
            aria-label={menu ? "Fechar menu" : "Abrir menu"}
            onClick={() => setMenu(!menu)}
          >
            <Icon name="menu" size={24} />
          </button>
          {isCoord && (
            <span className="ds-topbar-coord m-only">
              <span className="ds-topbar-brand m-only">
                <strong>
                  <img
                    className="ds-topbar-logo"
                    src="/marca/marca-simbolo.png"
                    alt=""
                    width="24"
                    height="24"
                  />
                  Larmonia
                </strong>
                <small>Coordenação Pedagógica</small>
              </span>
            </span>
          )}
          {/* Desktop: onde a pessoa está (a marca já está no menu lateral). */}
          <nav className="ds-topbar-crumb d-only" aria-label="Você está em">
            {(() => {
              const PageIcon = iconFor(screen);
              return (
                <span className={"ds-topbar-crumb-icon " + toneFor(screen)} aria-hidden>
                  <PageIcon size={18} />
                </span>
              );
            })()}
            <span className="ds-topbar-crumb-area">
              {isFormation(screen) ? "Formação MIL" : area.name}
            </span>
            <Icon name="chevron_right" size={18} className="ds-topbar-crumb-sep" />
            <strong aria-current="page">{screenTitle}</strong>
          </nav>
          {/* Celular: o menu lateral fica escondido, então a marca aparece aqui. */}
          <span className="ds-topbar-title m-only">
            <span className="ds-topbar-mark" aria-hidden>
              <img src="/marca/marca-simbolo.png" alt="" width="28" height="28" />
            </span>
            <strong>Portal Larmonia</strong>
          </span>
          <span className="ds-topbar-actions">
            {isCoord && (
              <PortalLink
                screen="S-11"
                className="ds-icon-button ds-topbar-help"
                params={{ requester: profile }}
              >
                <Icon name="help_outline" size={20} />
                <span className="visually-hidden">Perfil e suporte</span>
              </PortalLink>
            )}
            {bell ?? (
              <PortalLink
                screen="S-02"
                className="ds-icon-button ds-topbar-bell"
                params={{ requester: profile }}
              >
                <Icon name="notifications" size={24} />
                <span className="visually-hidden">Notificações</span>
              </PortalLink>
            )}
          </span>
        </header>
        <main
          id="main"
          className={`main-content ${customHeading ? "ds-main" : ""}`}
        >
          {!customHeading && (
            <div className="page-heading">
              <div className="breadcrumb">
                <Button variant="quiet" onClick={goBack}>
                  <ArrowLeft size={16} />
                  Voltar
                </Button>
                <span>
                  {area.name} / {title}
                </span>
              </div>
              <div className="page-title-row">
                {(() => {
                  const PageIcon = iconFor(screen);
                  return (
                    <span
                      className={"icon-chip page-icon " + toneFor(screen)}
                      aria-hidden
                    >
                      <PageIcon size={26} />
                    </span>
                  );
                })()}
                <div className="page-title-text">
                  <h1 id="page-title" tabIndex={-1}>
                    {title}
                  </h1>
                  {purpose && <p className="page-purpose">{purpose}</p>}
                </div>
              </div>
              <span
                className="screen-reference"
                aria-label={`Identificação da tela ${screen}`}
              >
                {screen} · {title}
              </span>
            </div>
          )}
          {/* Área Técnica e Conferência administrativa abrem com o menu da
              Direção: sem aviso no topo (09/12/2026); a A-01 traz "Voltar à
              Direção" no próprio cabeçalho. */}
          {children}
        </main>
      </div>
      {menu && (
        <button
          className="ds-backdrop"
          aria-label="Fechar menu"
          onClick={() => setMenu(false)}
        />
      )}
    </div>
  );
}
