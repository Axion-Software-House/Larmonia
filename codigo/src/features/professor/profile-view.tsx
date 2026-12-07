"use client";
/**
 * P-15 · Perfil e Suporte — layout próprio no novo padrão visual
 * (07/12/2026, pedido do responsável pelo projeto): cabeçalho `tv-welcome`
 * com a identidade (foto, nome, perfil), números `tv-kpis` e mosaico de
 * cartões tingidos no tom da seção (vínculos em coral, avisos em amarelo,
 * suporte em azul). Mesmas regras de antes: nome e perfil definidos pela
 * instituição e foto opcional; vínculos derivados da carteira real; as DUAS
 * preferências de aviso existentes na base; suporte técnico (mesmo fluxo de
 * chamados). Sem senha, tema, idioma, canais de notificação ou administração
 * de conta: não existem na base. Sair fica no menu do perfil (shell).
 */
import { useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { people, personById, demoDate } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { author, list, obj, str } from "@/domain/records";
import { dayLabel } from "@/domain/selectors";
import type { PortalState } from "@/domain/models";
import { teacherOf } from "@/features/coordenacao/directory";
import { TechnicalSupport } from "@/features/institutional/technical-support";
import { SoftChip } from "@/components/molecules/record-layout";
import { Avatar } from "@/components/molecules/ds";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { RankedBars } from "@/components/organisms/charts";

const PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"];

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/** Carteira derivada dos registros (mesma regra de antes; nada é editável aqui). */
function useCarteira() {
  const { state } = usePortal();
  const mine = people.filter((p) => !p.other && teacherOf(state, p) === author);
  return {
    mine,
    instruments: [...new Set(mine.map((p) => p.instrument))],
    nuclei: [...new Set(mine.map((p) => p.nucleus))],
    transitions: list(obj(state.coordination).transitions).filter(
      (t) => str(t.teacher) === author,
    ),
  };
}

/** Chamados técnicos do próprio professor e os que aguardam o retorno dele. */
function myTickets(state: PortalState) {
  const tickets = list(state.professor.supportTickets).filter(
    (t) => (str(t.requester) || "professor") === "professor",
  );
  const waiting = tickets.filter((t) =>
    ["Correção disponibilizada", "Aguardando informação"].includes(
      str(t.state),
    ),
  ).length;
  return { tickets, waiting };
}

/** Cabeçalho com a identidade: foto opcional, nome e perfil (da instituição). */
function ProfileHead() {
  const hoje = useHojeServidor();
  const { state, update } = usePortal();
  const photo = str(obj(state.professor.profile).photo);
  const [error, setError] = useState("");
  const setPhoto = (value: unknown) =>
    update((s) => ({
      ...s,
      professor: {
        ...s.professor,
        profile: { ...obj(s.professor.profile), photo: value },
      },
    }));
  return (
    <header className="tv-welcome tpf-head">
      <div className="tv-welcome-text">
        <p className="tv-eyebrow">
          <span className="tv-eyebrow-dot" aria-hidden />
          {hoje === undefined ? " " : (hoje?.rotulo ?? dayLabel(demoDate))}
        </p>
        <h1 id="page-title" tabIndex={-1}>
          Perfil e suporte
        </h1>
        <p className="tv-lead">
          Sua conta, vínculos, preferências de avisos e ajuda técnica do Portal.
        </p>
        <div className="tpf-id">
          <span className="tpf-photo">
            {photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photo} alt="Foto de perfil" width={96} height={96} />
            ) : (
              <Avatar name={author} tone="strong" size="lg" />
            )}
          </span>
          <div className="tpf-id-text">
            <strong className="tpf-name">{author}</strong>
            <span className="tpf-tags">
              <SoftChip tone="blue">Professor</SoftChip>
              <span className="tpf-lock">
                <Icon name="lock" size={14} />
                Nome e perfil definidos pela instituição
              </span>
            </span>
          </div>
        </div>
        <div className={"tpf-photo-actions" + (photo ? " is-pair" : "")}>
          <label className="tv-btn tv-btn-primary tpf-upload">
            <Icon name="photo_camera" size={18} />
            {photo ? "Alterar foto" : "Enviar foto"}
            <input
              type="file"
              className="visually-hidden"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (!PHOTO_TYPES.includes(f.type) || f.size > 2 * 1024 * 1024) {
                  setError("Escolha JPG, PNG ou WebP de até 2 MB.");
                  return;
                }
                const reader = new FileReader();
                reader.onload = () => {
                  try {
                    setPhoto(reader.result);
                    setError("");
                  } catch {
                    setError("Não foi possível salvar a foto.");
                  }
                };
                reader.readAsDataURL(f);
              }}
            />
          </label>
          {photo && (
            <button
              type="button"
              className="tv-btn tv-btn-ghost"
              onClick={() => setPhoto(null)}
            >
              <Icon name="delete" size={18} />
              Remover foto
            </button>
          )}
        </div>
        <p className="tpf-hint">
          Foto opcional, usada para identificação nas jornadas e aulas. JPG, PNG
          ou WebP de até 2 MB.
        </p>
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </div>
      <div className="tv-welcome-art" aria-hidden>
        <span className="tv-welcome-halo" />
        <img
          className="tv-art-s"
          src="/marca/marca-s.png"
          alt=""
          width="640"
          height="640"
        />
        <img
          className="tv-art-dots"
          src="/marca/marca-pontos.png"
          alt=""
          width="640"
          height="640"
        />
        <img
          className="tv-art-star"
          src="/marca/marca-estrela.png"
          alt=""
          width="640"
          height="640"
        />
      </div>
    </header>
  );
}

/** Números informativos do vínculo (sem meta nem desempenho docente). */
function ProfileNumbers() {
  const { state } = usePortal();
  const { mine, instruments, nuclei } = useCarteira();
  const { tickets, waiting } = myTickets(state);
  return (
    <section className="tv-kpis" aria-label="Resumo do perfil">
      <div className="tv-kpi">
        <span className="tv-kpi-icon" aria-hidden>
          <Icon name="library_music" size={22} />
        </span>
        <span className="tv-kpi-value">{instruments.length}</span>
        <span className="tv-kpi-label">
          {plural(instruments.length, "Modalidade", "Modalidades")}
        </span>
        <span className="tv-kpi-note">Ensinadas na sua carteira</span>
      </div>
      <div className="tv-kpi tone-coral">
        <span className="tv-kpi-icon" aria-hidden>
          <Icon name="hub" size={22} />
        </span>
        <span className="tv-kpi-value">{nuclei.length}</span>
        <span className="tv-kpi-label">
          {plural(nuclei.length, "Núcleo", "Núcleos")}
        </span>
        <span className="tv-kpi-note">Das jornadas que você acompanha</span>
      </div>
      <div className="tv-kpi tone-yellow">
        <span className="tv-kpi-icon" aria-hidden>
          <Icon name="groups" size={22} />
        </span>
        <span className="tv-kpi-value">{mine.length}</span>
        <span className="tv-kpi-label">Jornadas na carteira</span>
        <span className="tv-kpi-note">Definidas pela secretaria</span>
      </div>
      <div className="tv-kpi tone-soft">
        <span className="tv-kpi-icon" aria-hidden>
          <Icon name="support_agent" size={22} />
        </span>
        <span className="tv-kpi-value">{tickets.length}</span>
        <span className="tv-kpi-label">
          {plural(tickets.length, "Chamado técnico", "Chamados técnicos")}
        </span>
        <span className="tv-kpi-note">
          {waiting > 0
            ? plural(waiting, "1 aguarda você", waiting + " aguardam você")
            : "Funcionamento do Portal"}
        </span>
      </div>
    </section>
  );
}

/** Cartão do mosaico, tingido no tom da seção, com ícone em bloco de cor. */
function Tile({
  id,
  tone,
  icon,
  title,
  lead,
  className = "",
  children,
}: {
  id: string;
  tone: "blue" | "coral" | "yellow";
  icon: string;
  title: string;
  lead: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`tpf-tile tone-${tone} ${className}`}
      aria-labelledby={id}
    >
      <div className="tpf-tile-head">
        <span className="tpf-tile-icon" aria-hidden>
          <Icon name={icon} size={22} />
        </span>
        <div>
          <h2 id={id}>{title}</h2>
          <p>{lead}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function Links() {
  const { mine, instruments, nuclei, transitions } = useCarteira();
  const byNucleus = nuclei.map((n) => ({
    label: n,
    value: mine.filter((p) => p.nucleus === n).length,
  }));
  return (
    <Tile
      id="prof-vinculos"
      tone="coral"
      icon="account_tree"
      title="Vínculos na Larmonia"
      lead="Definidos pela secretaria e pela Coordenação a partir da sua carteira. Divergência? Use “Informar inconsistência”."
      className="tpf-links"
    >
      <div className="tpf-links-body">
        <div className="tpf-box">
          {mine.length ? (
            <RankedBars
              caption="Jornadas da carteira por núcleo"
              data={byNucleus}
            />
          ) : (
            <p className="lp-rec-muted">Nenhuma jornada na sua carteira.</p>
          )}
        </div>
        <div className="tpf-links-side">
          {instruments.length > 0 && (
            <div className="tpf-chips">
              <h3>{plural(instruments.length, "Modalidade", "Modalidades")}</h3>
              <p>
                {instruments.map((i) => (
                  <span key={i} className="tpf-chip">
                    <Icon name="music_note" size={14} />
                    {i}
                  </span>
                ))}
              </p>
            </div>
          )}
          {transitions.length > 0 && (
            <div className="tpf-chips">
              <h3>Substituições autorizadas</h3>
              <ul>
                {transitions.map((t, i) => (
                  <li key={str(t.id) || i}>
                    {str(t.type)} · {personById(str(t.pid))?.name || "Jornada"}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <PortalLink screen="P-02" className="tv-btn tv-btn-primary tpf-cta">
            Consultar Meus alunos
            <Icon name="chevron_right" size={18} />
          </PortalLink>
        </div>
      </div>
    </Tile>
  );
}

/** As duas preferências existentes na base (mesmo rascunho e mesmo registro). */
function Preferences() {
  const { state, update } = usePortal();
  const profile = obj(state.professor.profile);
  const saved = {
    mural: profile.mural === false ? "Não" : "Sim",
    events: profile.events === false ? "Não" : "Sim",
  };
  const d = useDraft("profile-preferences", saved);
  const [done, setDone] = useState(false);
  const changed =
    d.value.mural !== saved.mural || d.value.events !== saved.events;
  const items = [
    {
      name: "mural" as const,
      icon: "campaign",
      label: "Novidades do mural",
      help: "Avisos e publicações institucionais do mural do Início.",
    },
    {
      name: "events" as const,
      icon: "event",
      label: "Lembretes de formações e encontros",
      help: "Lembretes de formações MIL e encontros da escola.",
    },
  ];
  return (
    <Tile
      id="prof-avisos"
      tone="yellow"
      icon="notifications_active"
      title="Preferências de avisos"
      lead="Avisos internos do Portal. Não alteram suas pendências, que vêm dos registros."
      className="tpf-prefs"
    >
      <form
        className="lp-prof-prefs"
        onSubmit={(e) => {
          e.preventDefault();
          update((s) => ({
            ...s,
            professor: {
              ...s.professor,
              profile: {
                ...obj(s.professor.profile),
                mural: d.value.mural === "Sim",
                events: d.value.events === "Sim",
              },
            },
          }));
          d.clear(false);
          setDone(true);
        }}
      >
        {items.map((i) => (
          <label className="lp-prof-pref tpf-box" key={i.name}>
            <Icon name={i.icon} size={20} />
            <span>
              <strong>{i.label}</strong>
              <small>{i.help}</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              className="lp-switch"
              checked={d.value[i.name] === "Sim"}
              onChange={(e) => {
                setDone(false);
                d.save({
                  ...d.value,
                  [i.name]: e.target.checked ? "Sim" : "Não",
                });
              }}
            />
          </label>
        ))}
        <div className="lp-prof-prefs-actions">
          {done && !changed && <p role="status">Preferências salvas.</p>}
          <button
            type="submit"
            className="tv-btn tv-btn-primary"
            disabled={!changed || !d.ready}
          >
            <Icon name="check" size={18} />
            Salvar preferências
          </button>
        </div>
      </form>
    </Tile>
  );
}

function Support() {
  const { state } = usePortal();
  const q = useSearchParams();
  const { tickets, waiting } = myTickets(state);
  const open = !!q.get("item-tech-mine-professor") || waiting > 0;
  return (
    <Tile
      id="prof-suporte"
      tone="blue"
      icon="support_agent"
      title="Ajuda e suporte técnico"
      lead="Funcionamento do Portal"
      className="lp-prof-support tpf-support"
    >
      <div className="lp-prof-notice tpf-box">
        <Icon name="info" size={18} />
        <p>
          <strong>Canal exclusivo para o sistema.</strong> Necessidade
          pedagógica com um aluno é <strong>Pedido de Apoio</strong>, na
          Jornada. Divergência de cadastro, horário ou vínculo é{" "}
          <strong>Informar inconsistência</strong>. Use este canal para dúvidas
          de uso ou falhas do Portal.
        </p>
      </div>
      <details className="lp-prof-ticket" open={open}>
        <summary className="tv-btn tv-btn-primary">
          <Icon name="support_agent" size={18} />
          Solicitar suporte técnico
          {tickets.length > 0 && (
            <small>
              ·{" "}
              {tickets.length === 1
                ? "1 chamado"
                : tickets.length + " chamados"}
            </small>
          )}
        </summary>
        <div className="lp-prof-ticket-body tpf-box">
          <TechnicalSupport professor />
        </div>
      </details>
    </Tile>
  );
}

export function ProfileView() {
  return (
    <div className="lp-rec lp-rec-prof tpf-profile ds-scope">
      <ProfileHead />
      <ProfileNumbers />
      <div className="tpf-mosaic">
        <Links />
        <Preferences />
        <Support />
      </div>
    </div>
  );
}
