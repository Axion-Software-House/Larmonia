"use client";
/**
 * P-15 · Perfil e Suporte — composição Stitch final.
 * Conta (nome definido pela instituição e foto opcional), vínculos derivados
 * da carteira real, as DUAS preferências de aviso existentes na base, suporte
 * técnico (mesmo fluxo de chamados) e encerramento de sessão. Sem senha, tema,
 * idioma, canais de notificação ou administração de conta: não existem na base.
 */
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { people, personById, occurrences } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { author, list, obj, str } from "@/domain/records";
import { hrefFor } from "@/domain/navigation";
import { teacherOf } from "@/features/coordenacao/directory";
import { TechnicalSupport } from "@/features/institutional/technical-support";
import { RecordTitle, SoftChip } from "@/components/molecules/record-layout";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";

const PHOTO_TYPES = ["image/png", "image/jpeg", "image/webp"];

function Account() {
  const { state, update } = usePortal();
  const profile = obj(state.professor.profile);
  const photo = str(profile.photo);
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
    <section className="lp-rec-card lp-prof-card" aria-labelledby="prof-conta">
      <div className="lp-prof-head">
        <Icon name="badge" size={22} />
        <h2 id="prof-conta">Minha conta</h2>
        <span className="lp-prof-lock">
          <Icon name="lock" size={14} />
          Definido pela instituição
        </span>
      </div>
      <div className="lp-prof-id">
        <span className="lp-prof-photo">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="Foto de perfil" width={96} height={96} />
          ) : (
            <Icon name="person" size={40} />
          )}
        </span>
        <div className="lp-prof-id-text">
          <strong className="lp-prof-name">
            {author}
            <SoftChip tone="blue">Professor</SoftChip>
          </strong>
          <span className="lp-rec-muted">
            Foto opcional, usada para identificação nas jornadas e aulas. JPG,
            PNG ou WebP de até 2 MB.
          </span>
          <div className="lp-prof-photo-actions">
            <label className="lp-rec-primary lp-prof-upload">
              <Icon name="photo_camera" size={18} />
              {photo ? "Alterar foto" : "Enviar foto"}
              <input
                type="file"
                className="visually-hidden"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  if (
                    !PHOTO_TYPES.includes(f.type) ||
                    f.size > 2 * 1024 * 1024
                  ) {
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
                className="lp-link"
                onClick={() => setPhoto(null)}
              >
                Remover foto
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </div>
      </div>
      <dl className="lp-prof-fields">
        <div>
          <dt>
            Nome
            <Icon name="verified_user" size={16} />
          </dt>
          <dd>{author}</dd>
        </div>
        <div>
          <dt>
            Perfil de acesso
            <Icon name="school" size={16} />
          </dt>
          <dd>Professor</dd>
        </div>
      </dl>
    </section>
  );
}

function Links() {
  const { state } = usePortal();
  const mine = people.filter((p) => !p.other && teacherOf(state, p) === author);
  const instruments = [...new Set(mine.map((p) => p.instrument))];
  const nuclei = [...new Set(mine.map((p) => p.nucleus))];
  const transitions = list(obj(state.coordination).transitions).filter(
    (t) => str(t.teacher) === author,
  );
  return (
    <section
      className="lp-rec-card lp-prof-card"
      aria-labelledby="prof-vinculos"
    >
      <div className="lp-prof-head">
        <Icon name="account_tree" size={22} />
        <div>
          <h2 id="prof-vinculos">Vínculos na Larmonia</h2>
          <p className="lp-rec-muted">
            Definidos pela secretaria e pela Coordenação a partir da sua
            carteira. Divergência? Use “Informar inconsistência”.
          </p>
        </div>
      </div>
      <dl className="lp-prof-sum">
        <div className="tone-blue">
          <dt>
            <Icon name="library_music" size={18} />
            {instruments.length === 1 ? "Modalidade" : "Modalidades"}
          </dt>
          <dd>{instruments.length}</dd>
        </div>
        <div className="tone-orange">
          <dt>
            <Icon name="hub" size={18} />
            {nuclei.length === 1 ? "Núcleo" : "Núcleos"}
          </dt>
          <dd>{nuclei.length}</dd>
        </div>
        <div className="tone-yellow">
          <dt>
            <Icon name="groups" size={18} />
            Jornadas na carteira
          </dt>
          <dd>{mine.length}</dd>
        </div>
        {transitions.length > 0 && (
          <div className="tone-blue">
            <dt>
              <Icon name="swap_horiz" size={18} />
              Substituições autorizadas
            </dt>
            <dd>{transitions.length}</dd>
          </div>
        )}
      </dl>
      <div className="lp-prof-more-row">
        <details className="lp-prof-more">
          <summary>
            Ver detalhes dos vínculos
            <Icon name="expand_more" size={18} />
          </summary>
          <div className="lp-prof-more-body">
            <div>
              <h3>{instruments.length === 1 ? "Modalidade" : "Modalidades"}</h3>
              <p>{instruments.join(", ") || "Nenhuma"}</p>
            </div>
            <div>
              <h3>{nuclei.length === 1 ? "Núcleo" : "Núcleos"}</h3>
              <p>{nuclei.join(", ") || "Nenhum"}</p>
            </div>
            <div>
              <h3>Jornadas na sua carteira</h3>
              <p>
                {mine.length === 1 ? "1 jornada" : mine.length + " jornadas"}
              </p>
            </div>
            {transitions.length > 0 && (
              <div>
                <h3>Substituições autorizadas</h3>
                <ul>
                  {transitions.map((t, i) => (
                    <li key={str(t.id) || i}>
                      {str(t.type)} ·{" "}
                      {personById(str(t.pid))?.name || "Jornada"}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </details>
        <PortalLink screen="P-02" className="lp-link">
          Consultar Meus alunos
          <Icon name="chevron_right" size={16} />
        </PortalLink>
      </div>
    </section>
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
      label: "Novidades do mural",
      help: "Avisos e publicações institucionais do mural do Início.",
    },
    {
      name: "events" as const,
      label: "Lembretes de formações e encontros",
      help: "Lembretes de formações MIL e encontros da escola.",
    },
  ];
  return (
    <section className="lp-rec-card lp-prof-card" aria-labelledby="prof-avisos">
      <div className="lp-prof-head">
        <Icon name="notifications_active" size={22} />
        <div>
          <h2 id="prof-avisos">Preferências de avisos</h2>
          <p className="lp-rec-muted">
            Avisos internos do Portal. Não alteram suas pendências, que vêm dos
            registros.
          </p>
        </div>
      </div>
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
          <label className="lp-prof-pref" key={i.name}>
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
            className="lp-rec-primary"
            disabled={!changed || !d.ready}
          >
            <Icon name="check" size={18} />
            Salvar preferências
          </button>
        </div>
      </form>
    </section>
  );
}

function Support() {
  const { state } = usePortal();
  const q = useSearchParams();
  const tickets = list(state.professor.supportTickets).filter(
    (t) => (str(t.requester) || "professor") === "professor",
  );
  const waiting = tickets.filter((t) =>
    ["Correção disponibilizada", "Aguardando informação"].includes(
      str(t.state),
    ),
  ).length;
  const open = !!q.get("item-tech-mine-professor") || waiting > 0;
  return (
    <section
      className="lp-rec-card lp-prof-card lp-prof-support"
      aria-labelledby="prof-suporte"
    >
      <div className="lp-prof-head">
        <span className="lp-prof-head-icon" aria-hidden>
          <Icon name="support_agent" size={22} />
        </span>
        <div>
          <h2 id="prof-suporte">Ajuda e suporte técnico</h2>
          <p className="lp-rec-muted">Funcionamento do Portal</p>
        </div>
      </div>
      <div className="lp-prof-notice">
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
        <summary className="lp-rec-primary">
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
        <div className="lp-prof-ticket-body">
          <TechnicalSupport professor />
        </div>
      </details>
    </section>
  );
}

const draftKinds: Record<string, string> = {
  lesson: "Registro de aula",
  moment: "Momento Atual",
  report: "Relatório",
  map: "Mapa",
  evolution: "Evolução",
  issue: "Inconsistência",
  experience: "Experiência",
};
/** Encerrar sessão: avisa sobre rascunhos em andamento (mesmas chaves da P-11). */
function Session() {
  const router = useRouter();
  const [drafts, setDrafts] = useState<string[] | undefined>(undefined);
  const leave = () => router.push(hrefFor("S-01"));
  return (
    <section className="lp-rec-card lp-prof-card" aria-labelledby="prof-sessao">
      <div className="lp-prof-head">
        <Icon name="logout" size={22} />
        <h2 id="prof-sessao">Sessão</h2>
      </div>
      {drafts === undefined ? (
        <button
          type="button"
          className="lp-rec-soft-button lp-prof-logout"
          onClick={() => {
            let found: string[] = [];
            try {
              found = Object.keys(sessionStorage)
                .filter(
                  (k) =>
                    k.startsWith("larmonia-next-draft:") &&
                    /lesson:|moment:|report:|map:|evolution:|issue:|experience:/.test(
                      k,
                    ),
                )
                .map((k) => {
                  const [kind, ref] = k
                    .replace("larmonia-next-draft:", "")
                    .split(":");
                  const o = occurrences.find((o) => o.id === ref);
                  const who = personById(o?.members[0] || ref)?.name;
                  return (
                    (draftKinds[kind] || "Registro") + (who ? " · " + who : "")
                  );
                });
            } catch {}
            if (found.length) setDrafts(found);
            else leave();
          }}
        >
          <Icon name="logout" size={18} />
          Encerrar sessão
        </button>
      ) : (
        <div className="lp-prof-drafts" role="alert">
          <p>
            <Icon name="warning" size={18} />
            <strong>Você tem rascunhos não enviados:</strong>
          </p>
          <ul>
            {drafts.map((d, i) => (
              <li key={i}>{d}</li>
            ))}
          </ul>
          <div className="lp-prof-drafts-actions">
            <PortalLink screen="P-11" className="lp-rec-primary">
              Continuar no Portal
            </PortalLink>
            <button type="button" className="lp-link is-danger" onClick={leave}>
              Sair mesmo assim
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export function ProfileView() {
  return (
    <div className="lp-rec lp-rec-prof ds-scope">
      <RecordTitle
        title="Perfil e suporte"
        lead="Sua conta, vínculos, preferências de avisos e ajuda técnica do Portal."
      />
      <div className="lp-rec-grid lp-prof-grid">
        <div className="lp-rec-main">
          <Account />
          <Links />
          <Preferences />
        </div>
        <div className="lp-rec-side">
          <Support />
          <Session />
        </div>
      </div>
    </div>
  );
}
