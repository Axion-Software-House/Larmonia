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
import { useBack } from "@/infrastructure/use-back";
import { areaEntries } from "@/domain/areas";
import type { Profile } from "@/domain/models";
import { Icon } from "@/components/atoms/icon";
import { PortalLink } from "@/components/atoms/portal-link";
import { SoftChip } from "@/components/molecules/record-layout";
import { Fact } from "./direction-light";
import { ScreenHero } from "./screen-hero";
import { Dropdown } from "@/components/molecules/dropdown";
import { AdjustFilters } from "@/components/molecules/adjust-filters";
import { PageLoading } from "@/components/molecules/page-loading";
import { useAvisos } from "./notices";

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
/**
 * Padrão leve (09/12/2026): o cartão fica no centro da área de conteúdo,
 * com o topo na cor do tom, selo de ícone, uma frase curta e mini-cartões
 * (`Fact`) no lugar de parágrafos. Os tons são os do padrão da Direção.
 */
type StateTone = "blue" | "green" | "coral" | "yellow";
function StateCard({
  icon,
  tone,
  kicker,
  title,
  lead,
  code,
  children,
  actions,
}: {
  icon: string;
  tone: StateTone;
  kicker: string;
  title: string;
  lead: ReactNode;
  /** Código do erro padronizado, útil ao suporte (sem detalhe técnico). */
  code?: string;
  children?: ReactNode;
  actions: ReactNode;
}) {
  return (
    <div className="dv ds-scope sx-stage">
      <section className={`sx-card tone-${tone}`} aria-labelledby="page-title">
        <header className="sx-card-head">
          <span className="sx-card-icon" aria-hidden>
            <Icon name={icon} size={30} />
          </span>
          <span className="sx-card-kicker">{kicker}</span>
          <h1 id="page-title" tabIndex={-1}>
            {title}
          </h1>
          <p className="sx-card-lead">{lead}</p>
        </header>
        {children && <div className="sx-card-body">{children}</div>}
        <div className="sx-actions">{actions}</div>
        {code && (
          <p className="sx-code">
            <Icon name="tag" size={16} />
            Código para o suporte: <strong>{code}</strong>
          </p>
        )}
      </section>
    </div>
  );
}
/** Mini-cartões do estado (mesma peça das telas da Direção). */
function StateFacts({ children }: { children: ReactNode }) {
  return <dl className="au-facts sx-facts">{children}</dl>;
}

/**
 * Falha ao ler dados do servidor dentro de uma tela (F2): mesma composição
 * da S-03 (E-PERM) e da S-07 (demais), com "Tentar novamente" refazendo a
 * leitura no lugar, sem sair da tela.
 */
export function FalhaLeitura({
  mensagem,
  codigo,
  profile,
  onRetry,
}: {
  mensagem: string;
  codigo?: string;
  profile: Profile;
  onRetry: () => void;
}) {
  const negado = codigo === "E-PERM";
  return (
    <StateCard
      icon={negado ? "lock" : "error"}
      tone={negado ? "yellow" : "coral"}
      kicker={negado ? "Acesso" : "Falha temporária"}
      title={negado ? "Acesso não autorizado" : "Não foi possível carregar agora"}
      lead={mensagem}
      code={codigo || undefined}
      actions={
        <>
          {!negado && (
            <button type="button" className="tv-btn tv-btn-primary" onClick={onRetry}>
              <Icon name="refresh" size={18} />
              Tentar novamente
            </button>
          )}
          <SupportLink profile={profile} />
        </>
      }
    />
  );
}
function SupportLink({ profile }: { profile: Profile }) {
  return (
    <PortalLink
      screen={profile === "professor" ? "P-15" : "S-11"}
      params={profile === "professor" ? {} : { requester: profile }}
      className="tv-btn tv-btn-ghost"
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
      className={primary ? "tv-btn tv-btn-primary" : "tv-btn tv-btn-ghost"}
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
    <button type="button" className="tv-btn tv-btn-primary" onClick={back}>
      <Icon name={icon} size={18} />
      {children}
    </button>
  );
}

/* ---------------- S-02 · Notificações ---------------- */
function Notifications({ profile }: { profile: Profile }) {
  const { notices, reads, markRead, erro, codigo, erroMarcacao, recarregar } = useAvisos(profile);
  const [tab, setTab] = useState<"new" | "read">("new");
  if (erro && !notices.length) {
    return <FalhaLeitura mensagem={erro} codigo={codigo} profile={profile} onRetry={recarregar} />;
  }
  const unread = notices.filter((n) => !reads[n.id]);
  const read = notices.filter((n) => reads[n.id]);
  const shown = tab === "new" ? unread : read;
  return (
    <div className="lp-rec ds-scope sx-screen">
      <ScreenHero
        title="Notificações"
        lead="Avisos com acesso direto à ação. Marcar como lido não resolve a pendência: ela continua aberta até a ação no fluxo de origem."
        tools={
          unread.length > 0 ? (
            <button
              type="button"
              className="tv-btn tv-btn-ghost tj-tool"
              onClick={() => markRead(unread.map((n) => n.id))}
            >
              <Icon name="done_all" size={18} />
              Marcar todos como lidos
            </button>
          ) : undefined
        }
      />
      {erroMarcacao && (
        <p className="sx-status" role="status">
          {erroMarcacao}
        </p>
      )}
      <div className="lp-rec-card sx-toolbar ct-adjust-host">
        <SoftChip tone="blue" dot>
          {unread.length === 1 ? "1 aviso novo" : unread.length + " avisos novos"}
        </SoftChip>
        <AdjustFilters id="sx-adjust">
          <Dropdown
            label="Avisos"
            icon="notifications"
            value={tab}
            onChange={(t) => setTab(t === "read" ? "read" : "new")}
            options={[
              { value: "new", label: "Não lidos", count: unread.length },
              { value: "read", label: "Histórico", count: read.length },
            ]}
          />
        </AdjustFilters>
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
                    className="tv-btn tv-btn-ghost"
                    onClick={() => markRead([n.id])}
                  >
                    Marcar como lido
                  </button>
                )}
                {/* A autorização é conferida de novo ao abrir o destino. */}
                <PortalLink
                  screen={n.screen}
                  params={n.params}
                  className="tv-btn tv-btn-primary lp-pend-go"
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
              className="tv-btn tv-btn-ghost"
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
      tone="yellow"
      kicker="Acesso"
      title="Sem acesso a este conteúdo"
      lead="Seu perfil não tem permissão para abrir este conteúdo, ou o vínculo que dava acesso não está mais vigente."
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
      <StateFacts>
        <Fact icon="key_off" tone="yellow" label="Motivo">
          Permissão ou vínculo
        </Fact>
        <Fact icon="visibility_off" tone="blue" label="Detalhes">
          Ocultos por segurança
        </Fact>
        <Fact icon="support_agent" tone="green" label="Quem pode ajudar">
          Coordenação ou suporte
        </Fact>
      </StateFacts>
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
      kicker="Seu dia"
      title="Tudo em dia"
      lead="Não há pendências nem avisos que precisem da sua ação agora."
      actions={
        <>
          {students && (
            <PortalLink screen={students} className="tv-btn tv-btn-primary">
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
      <StateFacts>
        <Fact icon="checklist" tone="green" label="Pendências">
          Nenhuma agora
        </Fact>
        <Fact icon="notifications" tone="blue" label="Avisos">
          Nenhum novo
        </Fact>
        <Fact icon="campaign" tone="yellow" label="Quando surgir algo">
          Aparece no início e nas notificações
        </Fact>
      </StateFacts>
    </StateCard>
  );
}

/* ---------------- S-06 · Carregamento ---------------- */
function Loading() {
  // Estado mantido para inspeção: estrutura e sinal de carregamento, sem
  // mostrar dados antigos de outra sessão (catálogo S-06).
  return (
    <div className="lp-rec ds-scope sx-screen">
      <ScreenHero
        title="Carregando"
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
      tone="coral"
      kicker="Falha temporária"
      title="Não foi possível concluir agora"
      lead="Houve uma falha temporária no servidor. Nada foi enviado."
      code="E-TMP"
      actions={
        <>
          <BackToOrigin profile={profile} icon="refresh">
            Tentar novamente
          </BackToOrigin>
          {profile === "professor" ? (
            <PortalLink screen="P-11" className="tv-btn tv-btn-ghost">
              <Icon name="edit_document" size={18} />
              Consultar rascunhos
            </PortalLink>
          ) : (
            <HomeLink profile={profile} />
          )}
        </>
      }
    >
      <StateFacts>
        <Fact icon="cloud_off" tone="coral" label="Envio">
          Não realizado
        </Fact>
        <Fact icon="save" tone="green" label="Rascunho">
          Guardado neste dispositivo
        </Fact>
        <Fact icon="refresh" tone="blue" label="Ao tentar novamente">
          Volta à tela de origem com o rascunho
        </Fact>
      </StateFacts>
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
      tone="yellow"
      kicker="Conexão"
      title="Conexão interrompida"
      lead="O envio não foi confirmado pelo servidor. Quando a conexão voltar, reabra a tela de origem e confirme o envio."
      code="E-TMP"
      actions={
        <>
          <button type="button" className="tv-btn tv-btn-primary" onClick={retry}>
            <Icon name="sync" size={18} />
            Tentar enviar de novo
          </button>
          <HomeLink profile={profile} />
        </>
      }
    >
      {/* Distingue rascunho de envio confirmado (catálogo S-08). */}
      <StateFacts>
        <Fact icon="save" tone="green" label="Rascunho">
          Guardado neste dispositivo
        </Fact>
        <Fact icon="schedule" tone="yellow" label="Envio">
          Aguardando conexão · não confirmado
        </Fact>
        <Fact icon={online ? "wifi" : "wifi_off"} tone={online ? "blue" : "coral"} label="Conexão agora">
          {online ? "Disponível" : "Sem conexão"}
        </Fact>
      </StateFacts>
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
      tone="blue"
      kicker="Conflito de versão"
      title="Este registro mudou enquanto você editava"
      lead="Outra pessoa salvou uma versão mais recente. Nada foi sobrescrito: as duas versões estão preservadas."
      code="E-VER"
      actions={
        <>
          <BackToOrigin profile={profile} icon="visibility">
            Abrir versão atual e revisar
          </BackToOrigin>
          {profile === "professor" ? (
            <PortalLink screen="P-11" className="tv-btn tv-btn-ghost">
              <Icon name="edit_document" size={18} />
              Manter rascunho para depois
            </PortalLink>
          ) : (
            <HomeLink profile={profile} />
          )}
        </>
      }
    >
      <div className="sx-compare">
        <div className="sx-compare-col" data-kc="blue">
          <span className="sx-compare-icon" aria-hidden>
            <Icon name="history" size={18} />
          </span>
          <strong>Versão atual</strong>
          <p>Salva por outra pessoa. Fica no histórico do registro.</p>
        </div>
        <div className="sx-compare-col" data-kc="yellow">
          <span className="sx-compare-icon" aria-hidden>
            <Icon name="edit_note" size={18} />
          </span>
          <strong>Seu rascunho</strong>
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
      kicker="Confirmação"
      title={outcome.label}
      lead={outcome.text}
      actions={
        profile === "professor" ? (
          <>
            <PortalLink screen="P-12" className="tv-btn tv-btn-primary">
              <Icon name="lightbulb" size={18} />
              Seguir para Orientações
            </PortalLink>
            <PortalLink screen="P-03" className="tv-btn tv-btn-ghost">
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
      {repeated && (
        // E-DUP: a mesma chave de operação já tinha sido processada.
        <p className="sx-status" role="status">
          Esta ação já tinha sido registrada. Mostramos o resultado original,
          sem gravar de novo.
        </p>
      )}
      <StateFacts>
        <Fact icon="flag" tone="green" label="Situação">
          {outcome.label}
        </Fact>
        <Fact icon="person_pin" tone="blue" label="Quem conduz a seguir">
          {outcome.who}
        </Fact>
        <Fact icon="tag" tone="yellow" label="Protocolo">
          {protocol || "Gerado pelo servidor na versão real"}
        </Fact>
      </StateFacts>
      <p className="sx-note">
        <Icon name="info" size={16} />
        {outcome.next}
      </p>
    </StateCard>
  );
}
