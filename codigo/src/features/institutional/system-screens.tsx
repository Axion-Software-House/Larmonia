"use client";
/**
 * Telas compartilhadas de sistema: S-02, S-03 e S-05 a S-10 (VT-01 a VT-08).
 *
 * Sem referência Stitch: criadas no padrão aprovado (decisão VIS-AX, E1 v1.6;
 * VIS_TAREFAS_AXION_V1.6 §2), só com componentes, classes e tokens já
 * existentes no DS-LARMONIA. Registro: docs/RECONSTRUCAO-TELAS-S.md.
 *
 * Abrem dentro do shell da área de quem chegou (`requester`), para manter
 * menu, barra e navegação aprovados. Os textos seguem o catálogo de telas
 * (finalidade e regras) e os erros padronizados do servidor:
 *   E-PERM → S-03 · E-TMP → S-07/S-08 · E-VER → S-09 · E-DUP → S-10.
 * Protótipo: nada é enviado ao servidor; a autorização real é da F1.4.
 */
import { useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { people, occurrences, personById } from "@/data/catalog";
import { usePortal } from "@/infrastructure/portal-provider";
import { useBack } from "@/infrastructure/use-back";
import { schedule } from "@/domain/selectors";
import { teacherAttention } from "@/domain/responsibility";
import { actor } from "@/domain/support";
import { author, obj, stamp } from "@/domain/records";
import { areaEntries } from "@/domain/areas";
import type { Profile } from "@/domain/models";
import { Icon } from "@/components/atoms/icon";
import { PortalLink } from "@/components/atoms/portal-link";
import { RecordTitle, SoftChip } from "@/components/molecules/record-layout";
import { Segmented } from "@/components/molecules/ds";
import { PageLoading } from "@/components/molecules/page-loading";
import { data } from "./shared";

/** Áreas que abrem as telas S dentro do próprio shell. */
const SHELL_AREAS: Profile[] = ["professor", "coordenacao", "direcao"];
export function systemRequester(value: string | null): Profile {
  return SHELL_AREAS.includes(value as Profile)
    ? (value as Profile)
    : "professor";
}
const homeOf = (p: Profile) =>
  areaEntries.find((a) => a.profile === p)?.screen || "P-01";

export function SystemScreen({ screen }: { screen: string }) {
  const q = useSearchParams();
  const profile = systemRequester(q.get("requester"));
  if (screen === "S-02") return <Notifications profile={profile} />;
  if (screen === "S-03") return <NoAccess profile={profile} />;
  if (screen === "S-05") return <AllClear profile={profile} />;
  if (screen === "S-06") return <Loading />;
  if (screen === "S-07") return <RecoverableError profile={profile} />;
  if (screen === "S-08") return <ConnectionLost profile={profile} />;
  if (screen === "S-09") return <VersionConflict profile={profile} />;
  return <Confirmation profile={profile} />;
}

/* ---------------- Composição de estado (S-03, S-05, S-07 a S-10) ---------------- */
function StateCard({
  icon,
  tone,
  title,
  code,
  children,
  actions,
}: {
  icon: string;
  tone: "blue" | "green" | "red" | "orange";
  title: string;
  /** Código do erro padronizado, útil ao suporte (sem detalhe técnico). */
  code?: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  return (
    <div className="lp-rec ds-scope sx-screen">
      <section className="lp-rec-card sx-state" aria-labelledby="page-title">
        <span className={`sx-state-icon is-${tone}`} aria-hidden>
          <Icon name={icon} size={32} />
        </span>
        <h1 id="page-title" tabIndex={-1}>
          {title}
        </h1>
        <div className="sx-state-body">{children}</div>
        <div className="sx-actions">{actions}</div>
        {code && (
          <p className="sx-code">
            <span className="lp-tag">Código para o suporte: {code}</span>
          </p>
        )}
      </section>
    </div>
  );
}
function SupportLink({ profile }: { profile: Profile }) {
  return (
    <PortalLink
      screen="S-11"
      params={{ requester: profile }}
      className="lp-rec-soft-button"
    >
      <Icon name="support_agent" size={18} />
      Falar com o suporte
    </PortalLink>
  );
}
function HomeLink({
  profile,
  primary = false,
  children = "Voltar à minha área",
}: {
  profile: Profile;
  primary?: boolean;
  children?: ReactNode;
}) {
  return (
    <PortalLink
      screen={homeOf(profile)}
      className={primary ? "lp-rec-primary" : "lp-rec-soft-button"}
    >
      <Icon name="home" size={18} />
      {children}
    </PortalLink>
  );
}
/** Volta à tela de origem (onde o rascunho fica preservado). */
function BackToOrigin({
  profile,
  children,
  icon = "arrow_back",
}: {
  profile: Profile;
  children: ReactNode;
  icon?: string;
}) {
  const { back } = useBack(homeOf(profile));
  return (
    <button type="button" className="lp-rec-primary" onClick={back}>
      <Icon name={icon} size={18} />
      {children}
    </button>
  );
}

/* ---------------- S-02 · Notificações ---------------- */
interface Notice {
  id: string;
  kicker: string;
  name: string;
  meta?: string;
  icon: string;
  tone: "orange" | "blue" | "yellow";
  action: string;
  screen: string;
  params: Record<string, string | undefined>;
}
const teacherIcon = (screen: string, pending: boolean) =>
  screen === "P-04" || screen === "P-10"
    ? (["edit_note", "orange"] as const)
    : screen === "P-09"
      ? (["description", "orange"] as const)
      : screen === "P-08"
        ? (["tune", "yellow"] as const)
        : screen === "P-07"
          ? (["celebration", "yellow"] as const)
          : pending
            ? (["forum", "blue"] as const)
            : (["lightbulb", "blue"] as const);

function useNotices(profile: Profile): Notice[] {
  const { state } = usePortal();
  if (profile === "professor") {
    // Mesma fonte da P-01 e da P-11: só o que é do professor (AUD-01).
    const rows = schedule(state, occurrences);
    return teacherAttention(state, people, rows, author).map((a) => {
      const [name, ...rest] = a.note.split(" · ");
      const [icon, tone] = teacherIcon(a.screen, a.pending);
      return {
        id: "p:" + a.id,
        kicker: a.title,
        name,
        meta: rest.join(" · "),
        icon,
        tone,
        action: a.pending ? "Resolver" : "Abrir",
        screen: a.screen,
        params: { j: a.person, o: a.occurrence, s: a.support },
      };
    });
  }
  if (profile === "coordenacao")
    // Pedidos que aguardam ação da Coordenação (mesma fila da C-02).
    return state.supports
      .filter((r) => actor(r) === "Ação da coordenação")
      .map((r) => {
        const p = personById(r.person);
        return {
          id: "c:" + r.id,
          kicker: "Pedido de apoio · " + r.state,
          name: p ? p.name + " · " + p.instrument : "Jornada",
          meta: r.kind,
          icon: "forum",
          tone: "blue" as const,
          action: "Analisar",
          screen: "C-03",
          params: { s: r.id },
        };
      });
  // Direção: não há fonte de avisos própria no protótipo (sem inventar).
  return [];
}

function Notifications({ profile }: { profile: Profile }) {
  const { state, update } = usePortal();
  const notices = useNotices(profile);
  const reads = obj(data(state).notificationReads) as Record<string, string>;
  const [tab, setTab] = useState<"new" | "read">("new");
  const unread = notices.filter((n) => !reads[n.id]);
  const read = notices.filter((n) => reads[n.id]);
  const shown = tab === "new" ? unread : read;
  const markRead = (ids: string[]) =>
    update((s) => {
      const current = obj(data(s).notificationReads);
      const at = stamp();
      return {
        ...s,
        institutional: {
          ...data(s),
          notificationReads: {
            ...current,
            ...Object.fromEntries(ids.map((id) => [id, at])),
          },
        },
      };
    });
  return (
    <div className="lp-rec ds-scope sx-screen">
      <RecordTitle
        title="Notificações"
        icon="notifications"
        lead="Avisos com acesso direto à ação. Marcar como lido não resolve a pendência: ela continua aberta até a ação no fluxo de origem."
        side={
          unread.length > 0 ? (
            <button
              type="button"
              className="lp-rec-soft-button"
              onClick={() => markRead(unread.map((n) => n.id))}
            >
              <Icon name="done_all" size={18} />
              Marcar todos como lidos
            </button>
          ) : undefined
        }
      />
      <div className="lp-rec-card sx-toolbar">
        <SoftChip tone="blue" dot>
          {unread.length === 1 ? "1 aviso novo" : unread.length + " avisos novos"}
        </SoftChip>
        <Segmented
          label="Filtrar avisos"
          value={tab}
          onChange={setTab}
          options={[
            { value: "new", label: "Não lidos", count: unread.length },
            { value: "read", label: "Histórico", count: read.length },
          ]}
        />
      </div>
      {shown.length > 0 ? (
        <ul className="lp-pend-list sx-list" aria-label="Avisos">
          {shown.map((n) => (
            <li key={n.id} className="lp-rec-card lp-pend-card">
              <span className={`lp-pend-icon tone-${n.tone}`} aria-hidden>
                <Icon name={n.icon} size={22} />
              </span>
              <div className="lp-pend-body">
                <span className="lp-pend-kicker">{n.kicker}</span>
                <strong className="lp-pend-name">{n.name}</strong>
                {n.meta && <span className="lp-pend-meta">{n.meta}</span>}
                {reads[n.id] && (
                  <span className="lp-pend-meta">
                    Lido em{" "}
                    {new Date(reads[n.id]).toLocaleDateString("pt-BR")}
                  </span>
                )}
              </div>
              <div className="lp-pend-actions">
                {!reads[n.id] && (
                  <button
                    type="button"
                    className="lp-rec-soft-button"
                    onClick={() => markRead([n.id])}
                  >
                    Marcar como lido
                  </button>
                )}
                {/* A autorização é conferida de novo ao abrir o destino. */}
                <PortalLink
                  screen={n.screen}
                  params={n.params}
                  className="lp-rec-primary lp-pend-go"
                >
                  {n.action}
                  <Icon name="arrow_forward" size={18} />
                </PortalLink>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="lp-rec-card lp-pend-empty">
          <Icon name="notifications_off" size={28} />
          <p>
            {tab === "new"
              ? "Nenhum aviso novo."
              : "Nenhum aviso lido ainda."}
          </p>
          {tab === "new" && notices.length === 0 && (
            <PortalLink
              screen="S-05"
              params={{ requester: profile }}
              className="lp-rec-soft-button"
            >
              Ver situação geral
            </PortalLink>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- S-03 · Sem acesso (E-PERM) ---------------- */
function NoAccess({ profile }: { profile: Profile }) {
  return (
    <StateCard
      icon="lock"
      tone="orange"
      title="Sem acesso a este conteúdo"
      code="E-PERM"
      actions={
        <>
          <HomeLink profile={profile} primary />
          <SupportLink profile={profile} />
        </>
      }
    >
      {/* Não revela conteúdo, aluno nem detalhe protegido; não sugere
          que a pessoa possa conceder acesso a si mesma (catálogo S-03). */}
      <p>
        Seu perfil não tem permissão para abrir este conteúdo, ou o vínculo
        que dava acesso não está mais vigente.
      </p>
      <p className="lp-rec-muted">
        Por segurança, não mostramos detalhes do que foi solicitado. Se você
        acredita que deveria ter acesso, fale com a Coordenação ou com o
        suporte.
      </p>
    </StateCard>
  );
}

/* ---------------- S-05 · Tudo em dia ---------------- */
function AllClear({ profile }: { profile: Profile }) {
  const students =
    profile === "professor" ? "P-02" : profile === "coordenacao" ? "C-05" : "";
  return (
    <StateCard
      icon="task_alt"
      tone="green"
      title="Tudo em dia"
      actions={
        <>
          {students && (
            <PortalLink screen={students} className="lp-rec-primary">
              <Icon name="group" size={18} />
              Consultar alunos
            </PortalLink>
          )}
          <HomeLink profile={profile} primary={!students}>
            Voltar ao início
          </HomeLink>
        </>
      }
    >
      {/* Ausência real de tarefas: sem alertas, metas ou números de enchimento. */}
      <p>Não há pendências nem avisos que precisem da sua ação agora.</p>
      <p className="lp-rec-muted">
        Quando surgir algo novo, ele aparece no início e nas notificações.
      </p>
    </StateCard>
  );
}

/* ---------------- S-06 · Carregamento ---------------- */
function Loading() {
  // Estado mantido para inspeção: estrutura e sinal de carregamento, sem
  // mostrar dados antigos de outra sessão (catálogo S-06).
  return (
    <div className="lp-rec ds-scope sx-screen">
      <RecordTitle
        title="Carregando"
        icon="hourglass_top"
        lead="A estrutura da tela fica no lugar enquanto os dados chegam. Se a busca falhar, aparece um erro recuperável, sem perder o que você preencheu."
      />
      <div className="lp-rec-card sx-loading">
        <PageLoading label="Carregando as jornadas…" />
      </div>
    </div>
  );
}

/* ---------------- S-07 · Erro recuperável (E-TMP) ---------------- */
function RecoverableError({ profile }: { profile: Profile }) {
  return (
    <StateCard
      icon="error"
      tone="red"
      title="Não foi possível concluir agora"
      code="E-TMP"
      actions={
        <>
          <BackToOrigin profile={profile} icon="refresh">
            Tentar novamente
          </BackToOrigin>
          {profile === "professor" ? (
            <PortalLink screen="P-11" className="lp-rec-soft-button">
              <Icon name="edit_document" size={18} />
              Consultar rascunhos
            </PortalLink>
          ) : (
            <HomeLink profile={profile} />
          )}
        </>
      }
    >
      <p>Houve uma falha temporária no servidor. Nada foi enviado.</p>
      <p className="lp-rec-muted">
        O que você preencheu continua guardado como rascunho neste
        dispositivo. Ao tentar novamente, você volta à tela de origem com o
        rascunho preservado.
      </p>
    </StateCard>
  );
}

/* ---------------- S-08 · Conexão interrompida (E-TMP) ---------------- */
function ConnectionLost({ profile }: { profile: Profile }) {
  const { back } = useBack(homeOf(profile));
  const [online, setOnline] = useState(true);
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);
  const retry = () => {
    setChecked(true);
    if (navigator.onLine) back();
  };
  return (
    <StateCard
      icon="wifi_off"
      tone="orange"
      title="Conexão interrompida"
      code="E-TMP"
      actions={
        <>
          <button type="button" className="lp-rec-primary" onClick={retry}>
            <Icon name="sync" size={18} />
            Tentar enviar de novo
          </button>
          <HomeLink profile={profile} />
        </>
      }
    >
      <p>O envio não foi confirmado pelo servidor.</p>
      {/* Distingue rascunho de envio confirmado (catálogo S-08). */}
      <dl className="sx-summary">
        <div>
          <dt>Rascunho</dt>
          <dd>
            <Icon name="save" size={18} />
            Guardado neste dispositivo
          </dd>
        </div>
        <div>
          <dt>Envio</dt>
          <dd>
            <Icon name="schedule" size={18} />
            Aguardando conexão · não confirmado
          </dd>
        </div>
      </dl>
      <p className="lp-rec-muted">
        O Portal não funciona sem conexão. Quando ela voltar, reabra a tela de
        origem e confirme o envio.
      </p>
      {checked && !online && (
        <p className="sx-status" role="status">
          Ainda sem conexão. Seu rascunho continua guardado.
        </p>
      )}
    </StateCard>
  );
}

/* ---------------- S-09 · Conflito de versão (E-VER) ---------------- */
function VersionConflict({ profile }: { profile: Profile }) {
  return (
    <StateCard
      icon="difference"
      tone="orange"
      title="Este registro mudou enquanto você editava"
      code="E-VER"
      actions={
        <>
          <BackToOrigin profile={profile} icon="visibility">
            Abrir versão atual e revisar
          </BackToOrigin>
          {profile === "professor" ? (
            <PortalLink screen="P-11" className="lp-rec-soft-button">
              <Icon name="edit_document" size={18} />
              Manter rascunho para depois
            </PortalLink>
          ) : (
            <HomeLink profile={profile} />
          )}
        </>
      }
    >
      <p>
        Outra pessoa salvou uma versão mais recente. Nada foi sobrescrito: as
        duas versões estão preservadas.
      </p>
      <div className="sx-compare">
        <div className="sx-compare-col">
          <span className="lp-rec-kicker">Versão atual</span>
          <p>Salva por outra pessoa. Fica no histórico do registro.</p>
        </div>
        <div className="sx-compare-col is-draft">
          <span className="lp-rec-kicker">Seu rascunho</span>
          <p>Não enviado. Continua guardado na tela de origem.</p>
        </div>
      </div>
      <ol className="sx-steps">
        <li>Abra a versão atual e leia o que mudou.</li>
        <li>Reaplique os seus ajustes sobre ela.</li>
        <li>Revise e salve de novo.</li>
      </ol>
    </StateCard>
  );
}

/* ---------------- S-10 · Confirmação e próximo passo (E-DUP) ---------------- */
const OUTCOMES = {
  salvo: {
    label: "Salvo",
    text: "O registro foi salvo. Ninguém mais foi avisado.",
    next: "Você pode continuar ou revisar o registro quando quiser.",
    who: "Você",
  },
  enviado: {
    label: "Enviado para análise",
    text: "O registro foi enviado e aguarda a análise da Coordenação.",
    next: "Você recebe um aviso quando houver retorno.",
    who: "Coordenação",
  },
  aprovado: {
    label: "Aprovado",
    text: "O registro foi aprovado pela Coordenação.",
    next: "Nenhuma ação sua é necessária agora.",
    who: "Coordenação",
  },
  entregue: {
    label: "Entregue",
    text: "O registro foi entregue e faz parte do histórico da jornada.",
    next: "Nenhuma ação sua é necessária agora.",
    who: "—",
  },
} as const;
type Outcome = keyof typeof OUTCOMES;
function Confirmation({ profile }: { profile: Profile }) {
  const q = useSearchParams();
  const key = (q.get("situacao") || "salvo") as Outcome;
  const outcome = OUTCOMES[key] || OUTCOMES.salvo;
  const repeated = q.get("repetida") === "1";
  const protocol = q.get("protocolo");
  return (
    <StateCard
      icon="check_circle"
      tone="green"
      title={outcome.label}
      actions={
        profile === "professor" ? (
          <>
            <PortalLink screen="P-12" className="lp-rec-primary">
              <Icon name="lightbulb" size={18} />
              Seguir para Orientações
            </PortalLink>
            <PortalLink screen="P-03" className="lp-rec-soft-button">
              <Icon name="person" size={18} />
              Voltar à ficha
            </PortalLink>
          </>
        ) : (
          <HomeLink profile={profile} primary>
            Voltar ao início
          </HomeLink>
        )
      }
    >
      <p>{outcome.text}</p>
      {repeated && (
        // E-DUP: a mesma chave de operação já tinha sido processada.
        <p className="sx-status" role="status">
          Esta ação já tinha sido registrada. Mostramos o resultado original,
          sem gravar de novo.
        </p>
      )}
      <dl className="sx-summary">
        <div>
          <dt>Situação</dt>
          <dd>{outcome.label}</dd>
        </div>
        <div>
          <dt>Quem conduz a seguir</dt>
          <dd>{outcome.who}</dd>
        </div>
        <div>
          <dt>Protocolo</dt>
          <dd>{protocol || "Gerado pelo servidor na versão real"}</dd>
        </div>
      </dl>
      <p className="lp-rec-muted">{outcome.next}</p>
    </StateCard>
  );
}
