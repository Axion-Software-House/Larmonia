"use client";
/**
 * S-11 · Perfil e suporte das áreas institucionais (Direção, Coordenação,
 * Atendimento e Técnico). Decisão de 09/12/2026, comunicada pelo
 * responsável pelo projeto: a tela avulsa "Suporte técnico" deixou de
 * existir; cada área tem o seu "Perfil e suporte", no mesmo layout do
 * perfil do professor (P-15), com as adaptações da área.
 *
 * - Professor (ou sem `requester`): o mesmo P-15 (`ProfileView`).
 * - Demais áreas: identidade definida pela instituição, telas da área (do
 *   catálogo, nada inventado) e o mesmo fluxo de chamados técnicos
 *   (`TechnicalSupport`, solicitante = área).
 * - Foto opcional, como no P-15 (guardada na sessão, por área).
 * - Gráficos dos chamados técnicos (situação e assunto), para leitura de
 *   relance; o suporte é o mesmo painel do P-15 (`SupportTile`, com modal).
 * As preferências de avisos existem na base só para o professor, por isso
 * não aparecem aqui. Sair continua no menu do perfil (shell).
 */
import { useSearchParams } from "next/navigation";
import catalog from "@/data/screen-catalog.json";
import { areaEntries } from "@/domain/areas";
import { list, obj, str } from "@/domain/records";
import type { PortalState, Profile } from "@/domain/models";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { SoftChip } from "@/components/molecules/record-layout";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { Kpis } from "@/components/molecules/kpis";
import { Tile } from "@/components/molecules/tile";
import { RankedBars, SegmentedBar } from "@/components/organisms/charts";
import {
  ProfilePhoto,
  ProfileView,
  SupportTile,
} from "@/features/professor/profile-view";
import { ScreenHero } from "./screen-hero";
import { TechnicalSupport } from "./technical-support";

/** Áreas com "Perfil e suporte" próprio nesta tela. */
const STAFF: Profile[] = ["direcao", "coordenacao", "atendimento", "tecnico"];

/** Nome e papel exibidos (os mesmos do shell e da autoria demonstrativa). */
const IDENTITY: Record<string, { name: string; role: string; about: string }> =
  {
    direcao: {
      name: "Priscilla · Direção (demonstração)",
      role: "Direção",
      about:
        "Governança institucional. Ao acessar a Coordenação, a autoria continua registrada como Direção.",
    },
    coordenacao: {
      name: "Coordenação",
      role: "Coordenação Pedagógica",
      about:
        "Acompanhamento pedagógico das jornadas nos núcleos atribuídos à sua conta.",
    },
    atendimento: {
      name: "Atendimento",
      role: "Atendimento",
      about: "Conferência administrativa de dados e retornos à secretaria.",
    },
    tecnico: {
      name: "Técnico",
      role: "Técnico",
      about: "Funcionamento do Portal, integração e recuperação.",
    },
  };

/** Área de quem abriu a tela (`requester`, ou Direção quando age como ela). */
export function profileRequester(
  requester: string | null,
  actingDirection: boolean,
): Profile {
  if (actingDirection) return "direcao";
  return STAFF.includes(requester as Profile)
    ? (requester as Profile)
    : "professor";
}

/** Chamados da área (a Direção acompanha todos, como na TechnicalSupport). */
function ticketsOf(state: PortalState, profile: Profile) {
  const tickets = list(state.professor.supportTickets).filter(
    (t) =>
      profile === "direcao" || (str(t.requester) || "professor") === profile,
  );
  const waiting = tickets.filter((t) =>
    ["Correção disponibilizada", "Aguardando informação"].includes(
      str(t.state),
    ),
  ).length;
  const done = tickets.filter((t) => str(t.state) === "Resolvido").length;
  return { tickets, waiting, done };
}

/** Telas da área, na ordem do catálogo (mesmos nomes do menu). */
function areaScreens(profile: Profile) {
  const prefix = {
    direcao: "D-",
    coordenacao: "C-",
    atendimento: "A-",
    tecnico: "T-",
  }[profile as "direcao"];
  return catalog.filter((s) => prefix && s.id.startsWith(prefix));
}

export function ProfileAndSupport() {
  const q = useSearchParams();
  const acting = useActingAuthor();
  const profile = profileRequester(q.get("requester"), acting.direction);
  if (profile === "professor") return <ProfileView />;
  return <StaffProfile profile={profile} />;
}

const STATUS = [
  {
    key: "tk-analise",
    label: "Aguardando análise",
    states: ["Aguardando análise técnica"],
  },
  {
    key: "tk-andamento",
    label: "Em andamento",
    states: ["Em análise técnica"],
  },
  {
    key: "tk-voce",
    label: "Aguardam você",
    states: ["Correção disponibilizada", "Aguardando informação"],
  },
  { key: "tk-resolvido", label: "Resolvidos", states: ["Resolvido"] },
];

function StaffProfile({ profile }: { profile: Profile }) {
  const { state, update } = usePortal();
  const id = IDENTITY[profile];
  const home = areaEntries.find((a) => a.profile === profile)?.screen;
  const { tickets, waiting, done } = ticketsOf(state, profile);
  const screens = areaScreens(profile);
  const photo = str(obj(obj(state.staffProfiles)[profile]).photo);
  const setPhoto = (value: unknown) =>
    update((s) => {
      const all = obj(s.staffProfiles);
      return {
        ...s,
        staffProfiles: {
          ...all,
          [profile]: { ...obj(all[profile]), photo: value },
        },
      };
    });
  const known = STATUS.flatMap((st) => st.states);
  const byStatus = STATUS.map((st) => ({
    key: st.key,
    label: st.label,
    value: tickets.filter((t) =>
      st.key === "tk-andamento"
        ? !known.includes(str(t.state)) || st.states.includes(str(t.state))
        : st.states.includes(str(t.state)),
    ).length,
  }));
  const kinds = [
    ...new Set(tickets.map((t) => str(t.kind) || "Outro problema")),
  ];
  const byKind = kinds.map((k) => ({
    label: k,
    value: tickets.filter((t) => (str(t.kind) || "Outro problema") === k)
      .length,
  }));
  return (
    <div className="lp-rec lp-rec-prof tpf-profile tpf-staff ds-scope">
      <ScreenHero
        className="tpf-head"
        title="Perfil e suporte"
        lead="Sua conta, as telas da sua área e a ajuda técnica do Portal."
      >
        <div className="tpf-id">
          <ProfilePhoto
            photo={photo}
            name={id.name}
            onChange={setPhoto}
            hint="Foto opcional, usada para identificação no Portal. JPG, PNG ou WebP de até 2 MB."
          />
          <div className="tpf-id-text">
            <strong className="tpf-name">{id.name}</strong>
            <span className="tpf-tags">
              <SoftChip tone="blue">{id.role}</SoftChip>
              <span className="tpf-lock">
                <Icon name="lock" size={14} />
                Nome e perfil definidos pela instituição
              </span>
            </span>
          </div>
        </div>
      </ScreenHero>
      <Kpis
        label="Resumo do perfil"
        items={[
          {
            icon: "apps",
            value: screens.length,
            label: screens.length === 1 ? "Tela da área" : "Telas da área",
            note: id.role,
          },
          {
            icon: "support_agent",
            value: tickets.length,
            label:
              tickets.length === 1 ? "Chamado técnico" : "Chamados técnicos",
            note:
              profile === "direcao"
                ? "De todo o Portal"
                : "Abertos pela sua área",
          },
          {
            icon: "pending_actions",
            value: waiting,
            label: "Aguardam retorno",
            note: "Correção para conferir ou informação",
          },
          {
            icon: "task_alt",
            value: done,
            label: done === 1 ? "Resolvido" : "Resolvidos",
            note: "Confirmados pelo solicitante",
          },
        ]}
      />
      <div className="tpf-mosaic">
        <Tile
          id="perfil-graficos"
          tone="coral"
          icon="bar_chart"
          title="Chamados técnicos em gráficos"
          lead={
            profile === "direcao"
              ? "Todos os chamados do Portal, por situação e por assunto."
              : "Os chamados da sua área, por situação e por assunto."
          }
          className="tpf-links"
        >
          {tickets.length ? (
            <div className="tpf-links-body">
              <div className="ds-box">
                <SegmentedBar
                  percent={false}
                  caption="Chamados por situação"
                  data={byStatus}
                />
              </div>
              <div className="ds-box">
                <RankedBars caption="Chamados por assunto" data={byKind} />
              </div>
            </div>
          ) : (
            <p className="tpf-empty">
              <Icon name="insights" size={20} />
              Nenhum chamado técnico ainda. Os gráficos aparecem quando o
              primeiro chamado for aberto.
            </p>
          )}
        </Tile>
        <Tile
          id="perfil-area"
          tone="yellow"
          icon="account_tree"
          title="Sua área no Portal"
          lead={id.about}
          className="tpf-prefs"
        >
          <div className="tpf-chips">
            <p>
              {screens.map((s) => (
                <PortalLink key={s.id} screen={s.id} className="ds-pill">
                  <Icon name="chevron_right" size={14} />
                  {s.title}
                </PortalLink>
              ))}
            </p>
          </div>
          {home && (
            <PortalLink screen={home} className="tv-btn tv-btn-ghost tpf-cta">
              Voltar ao início da área
              <Icon name="chevron_right" size={18} />
            </PortalLink>
          )}
        </Tile>
        <SupportTile
          tickets={tickets}
          note="Canal só para o sistema. Assuntos pedagógicos e institucionais seguem pelas telas da sua área."
        >
          <TechnicalSupport />
        </SupportTile>
      </div>
    </div>
  );
}
