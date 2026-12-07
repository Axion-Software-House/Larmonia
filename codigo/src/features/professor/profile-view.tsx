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
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { people, personById } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { author, list, obj, str } from "@/domain/records";
import type { PortalState } from "@/domain/models";
import { teacherOf } from "@/features/coordenacao/directory";
import { TechnicalSupport } from "@/features/institutional/technical-support";
import { SoftChip } from "@/components/molecules/record-layout";
import { Avatar } from "@/components/molecules/ds";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { RankedBars } from "@/components/organisms/charts";
import { Kpis } from "@/components/molecules/kpis";
import { Tile } from "@/components/molecules/tile";
import { ScreenHero } from "@/features/institutional/screen-hero";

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
    <ScreenHero
      className="tpf-head"
      title="Perfil e suporte"
      lead="Sua conta, vínculos, preferências de avisos e ajuda técnica do Portal."
    >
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
    </ScreenHero>
  );
}

/** Números informativos do vínculo (sem meta nem desempenho docente). */
function ProfileNumbers() {
  const { state } = usePortal();
  const { mine, instruments, nuclei } = useCarteira();
  const { tickets, waiting } = myTickets(state);
  return (
    <Kpis
      label="Resumo do perfil"
      items={[
        {
          icon: "library_music",
          value: instruments.length,
          label: plural(instruments.length, "Modalidade", "Modalidades"),
          note: "Ensinadas na sua carteira",
        },
        {
          icon: "hub",
          value: nuclei.length,
          label: plural(nuclei.length, "Núcleo", "Núcleos"),
          note: "Das jornadas que você acompanha",
        },
        {
          icon: "groups",
          value: mine.length,
          label: "Jornadas na carteira",
          note: "Definidas pela secretaria",
        },
        {
          icon: "support_agent",
          value: tickets.length,
          label: plural(tickets.length, "Chamado técnico", "Chamados técnicos"),
          note:
            waiting > 0
              ? plural(waiting, "1 aguarda você", waiting + " aguardam você")
              : "Funcionamento do Portal",
        },
      ]}
    />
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
        <div className="ds-box">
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
                  <span key={i} className="ds-pill">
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
          <label className="lp-prof-pref ds-box" key={i.name}>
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
      <div className="lp-prof-notice ds-box">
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
        <div className="lp-prof-ticket-body ds-box">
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
