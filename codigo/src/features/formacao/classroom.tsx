"use client";
/**
 * Formação MIL do professor (F-01 a F-09) em formato de turma, no estilo de
 * sala de aula virtual (08/12/2026, pedido da Direção): turmas em cartões,
 * Mural com avisos e anexos, Trilha por tópicos, atividade com "Seu trabalho"
 * e devolutiva. Cores e marca da Larmonia; somente tokens.
 *
 * Mesmas regras da versão anterior: estudar um material não gera presença
 * nem conclusão; a formação externa não é reconhecida automaticamente.
 * Materiais e avisos são de demonstração (src/data/demo-formacao.ts).
 *
 * F2 (11/12/2026, V1.0 com autorização da Direção): catálogo e registros
 * (interesse, reflexão, aplicação, formação externa) vêm do servidor
 * (`FormacaoProfessorProvider`), nas mesmas chaves do protótipo, e gravam
 * pelo `FormacaoForm`, só do próprio professor. Anexos não são guardados
 * (política de anexos pendente): a evidência é uma referência em texto.
 */
import { useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useLeitura } from "@/infrastructure/api-portal";
import { Icon } from "@/components/atoms/icon";
import { Dropdown } from "@/components/molecules/dropdown";
import { PortalLink } from "@/components/atoms/portal-link";
import { Avatar } from "@/components/molecules/ds";
import { Modal } from "@/components/organisms/modal";
import { obj, str } from "@/domain/records";
import { hrefFor } from "@/domain/navigation";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { dateLabel } from "@/domain/selectors";
import {
  classFor,
  formationClasses,
  topicsFor,
  type FormationClass,
  type FormationMaterial,
} from "@/data/demo-formacao";
import { EU, inscritosNa, ministranteDa, type AnexoFormacaoServidor } from "@/domain/formacao-servidor";
import { useJornadasProfessor } from "@/features/professor/servidor";
import {
  AnexosFormacao,
  FormacaoForm,
  FormacaoProfessorProvider,
  useFormacao,
} from "@/features/institutional/formacao-servidor";
import { History, field, choice } from "@/features/institutional/shared";

type Offer = { id: string; name: string; type: string; goal: string };
type Records = Record<string, unknown>;

const TYPES = ["Todas", "Formação", "LPM", "Protocolo"];
/** Nome da própria conta (sessão do servidor). */
const useTeacher = () =>
  useLeitura<{ nome?: string | null }>("/api/sessao/").dados?.nome || "Professor(a)";

/** Catálogo e registros do servidor (F2), nas chaves do protótipo. */
function useOffers(): { offers: Offer[]; records: Records } {
  const { offers, records } = useFormacao();
  return { offers, records };
}

/**
 * Turma da oferta. As ofertas de demonstração do protótipo mantêm os
 * materiais de `demo-formacao.ts`; as ofertas do banco usam só os arquivos
 * que o ministrante anexou ao material da oferta (F-12), sem conteúdo de
 * demonstração.
 */
function classOf(offer: Offer, index: number, anexos: AnexoFormacaoServidor[]): FormationClass {
  const base = classFor(offer.id, offer.name, index);
  if (formationClasses[offer.id]) return base;
  return {
    ...base,
    materials: anexos
      .filter((a) => a.tipo === "material" && a.ofertaId === offer.id)
      .map((a) => ({
        id: "anexo-" + a.id,
        kind: "file" as const,
        title: a.nome,
        meta: (a.mime === "application/pdf" ? "PDF" : a.mime === "text/plain" ? "Texto" : "Imagem") +
          " · " + Math.max(1, Math.round(a.tamanho / 1024)) + " KB",
        summary: "Material anexado por " + a.autorNome + ".",
        src: `/api/formacao/anexos/${a.id}/`,
      })),
    posts: [],
  };
}

/** Situação das atividades de uma oferta (só leitura dos registros). */
function progressOf(records: Records, id: string) {
  const reflection = obj(records["reflection:" + id]);
  const application = obj(records["application:" + id]);
  const feedback = str(obj(records["feedback:" + id]).Devolutiva);
  const observed = !!str(application["O que aconteceu"]);
  return {
    reflection: !!reflection.version,
    reflectionLabel: reflection.version ? "Reflexão registrada" : "A realizar",
    planned: !!application.version,
    observed,
    applicationLabel: observed
      ? "Observação registrada"
      : application.version
        ? "Plano registrado"
        : "A planejar",
    feedback,
  };
}

const kindIcon: Record<FormationMaterial["kind"], string> = {
  video: "play_circle",
  text: "article",
  file: "picture_as_pdf",
};
const kindLabel: Record<FormationMaterial["kind"], string> = {
  video: "Vídeo",
  text: "Texto",
  file: "Documento",
};

/* ------------------------------------------------------------------ */
/* Peças comuns                                                        */
/* ------------------------------------------------------------------ */

/** Assinatura da Larmonia: as três cores da marca, como na logo. */
function Signature() {
  return (
    <span className="fm-sign" aria-hidden>
      <i />
      <i />
      <i />
    </span>
  );
}

/** Abas da área de Formação (fora de uma turma). */
function AreaTabs({ screen }: { screen: string }) {
  const tabs: [string, string, string][] = [
    ["F-01", "Minhas turmas", "school"],
    ["F-04", "Catálogo", "local_library"],
    ["F-03", "Histórico", "history"],
    ["F-02", "Perfil acadêmico", "badge"],
    ["F-08", "Encaminhamentos", "near_me"],
  ];
  return (
    <nav className="fm-area-tabs" aria-label="Seções da Formação MIL">
      {tabs.map(([id, label, icon]) => (
        <PortalLink
          key={id}
          screen={id}
          className={`fm-area-tab ${screen === id ? "is-current" : ""}`}
          current={screen === id}
        >
          <Icon name={icon} size={18} />
          {label}
        </PortalLink>
      ))}
    </nav>
  );
}

function AreaHead({
  screen,
  title,
  lead,
  icon,
}: {
  screen: string;
  title: string;
  lead: string;
  icon: string;
}) {
  return (
    <header className="fm-area-head">
      <BannerArt />
      <div className="fm-area-title">
        <span className="fm-area-icon" aria-hidden>
          <Icon name={icon} size={26} />
        </span>
        <div>
          <p className="fm-kicker">
            <Signature />
            Formação MIL
          </p>
          <h1 id="page-title" tabIndex={-1}>
            {title}
          </h1>
          <p className="fm-lead">{lead}</p>
        </div>
      </div>
      <AreaTabs screen={screen} />
    </header>
  );
}

/**
 * Arte da marca no banner: o símbolo completo da Larmonia (S, estrela e
 * pontos), numa só imagem (09/12/2026: antes eram três peças soltas e a
 * estrela ficava longe do S).
 */
function BannerArt() {
  return (
    <span className="fm-banner-art" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="fm-art-s"
        src="/marca/marca-simbolo.png"
        alt=""
        width="640"
        height="640"
      />
    </span>
  );
}

/** Cartão de material anexado (miniatura + título), abre o visualizador. */
function MaterialCard({
  m,
  onOpen,
  compact = false,
}: {
  m: FormationMaterial;
  onOpen: (m: FormationMaterial) => void;
  compact?: boolean;
}) {
  return (
    <button
      type="button"
      className={`fm-material kind-${m.kind} ${compact ? "is-compact" : ""}`}
      aria-haspopup="dialog"
      onClick={() => onOpen(m)}
    >
      <span className="fm-material-thumb" aria-hidden>
        <Icon name={kindIcon[m.kind]} size={compact ? 22 : 30} />
      </span>
      <span className="fm-material-text">
        <strong>{m.title}</strong>
        <small>{m.meta}</small>
      </span>
    </button>
  );
}

/** Visualizador de vídeo, texto ou documento, em modal. */
function MaterialViewer({
  m,
  offer,
  tone,
  onClose,
}: {
  m: FormationMaterial;
  offer: Offer;
  tone: FormationClass["tone"];
  onClose: () => void;
}) {
  return (
    <Modal
      className="fm-viewer"
      icon={kindIcon[m.kind]}
      tone={tone}
      eyebrow={kindLabel[m.kind] + " · " + offer.name}
      title={m.title}
      lead={m.summary}
      closeLabel="Fechar o material"
      onClose={onClose}
    >
      {m.kind === "video" &&
        (m.src ? (
          <video
            className="fm-player"
            src={m.src}
            controls
            preload="metadata"
          />
        ) : (
          <div
            className="fm-player is-demo"
            role="img"
            aria-label="Vídeo de demonstração"
          >
            <BannerArt />
            <span className="fm-player-play" aria-hidden>
              <Icon name="play_arrow" size={40} />
            </span>
            <span className="fm-player-time">
              {m.meta.replace("Vídeo · ", "")}
            </span>
          </div>
        ))}
      {m.kind === "text" && (
        <article className="fm-reading">
          {(m.body || []).map((p, i) => (
            <p key={i} className={i === 0 ? "fm-demo-note" : ""}>
              {p}
            </p>
          ))}
        </article>
      )}
      {m.kind === "file" && (
        <div className="fm-file">
          <span className="fm-file-icon" aria-hidden>
            <Icon name="picture_as_pdf" size={36} />
          </span>
          <div>
            <strong>{m.title}</strong>
            <p className="fm-muted">{m.meta}</p>
          </div>
        </div>
      )}
      {!m.src && m.kind !== "text" && (
        <p className="fm-demo-note">
          <Icon name="info" size={16} />
          Material de demonstração: o arquivo oficial é anexado pela equipe
          formadora.
        </p>
      )}
      <p className="fm-muted fm-viewer-foot">
        <Icon name="info" size={16} />
        Estudar um material não registra presença nem conclusão.
      </p>
    </Modal>
  );
}

function useViewer(offer: Offer | undefined, tone: FormationClass["tone"]) {
  const [open, setOpen] = useState<FormationMaterial | null>(null);
  return {
    open: setOpen,
    node:
      open && offer ? (
        <MaterialViewer
          m={open}
          offer={offer}
          tone={tone}
          onClose={() => setOpen(null)}
        />
      ) : null,
  };
}

/* ------------------------------------------------------------------ */
/* F-01 · Minhas turmas                                                */
/* ------------------------------------------------------------------ */

function ClassCard({
  offer,
  cls,
  records,
}: {
  offer: Offer;
  cls: FormationClass;
  records: Records;
}) {
  const p = progressOf(records, offer.id);
  const next = !p.reflection
    ? (["F-07", "Reflexão sobre a prática"] as const)
    : !p.planned
      ? (["F-09", "Planejar aplicação"] as const)
      : !p.observed
        ? (["F-09", "Compartilhar o que foi observado"] as const)
        : null;
  return (
    <article className={`fm-card tone-${cls.tone}`}>
      <div className="fm-card-banner">
        <BannerArt />
        <PortalLink
          screen="F-05"
          params={{ f: offer.id }}
          className="fm-card-title"
        >
          {offer.name}
        </PortalLink>
        <span className="fm-card-sub">{offer.type} · Equipe formadora</span>
      </div>
      <span className="fm-card-badge" aria-hidden>
        <Icon name={cls.icon} size={28} />
      </span>
      <div className="fm-card-body">
        {next ? (
          <>
            <span className="fm-card-label">Próxima atividade</span>
            <PortalLink
              screen={next[0]}
              params={{ f: offer.id }}
              className="fm-card-next"
            >
              <Icon name="assignment" size={18} />
              {next[1]}
            </PortalLink>
          </>
        ) : (
          <>
            <span className="fm-card-label">Atividades</span>
            <span className="fm-card-done">
              <Icon name="task_alt" size={18} />
              Reflexão e aplicação registradas
            </span>
          </>
        )}
        <span className="fm-card-meta">
          {cls.materials.length}{" "}
          {cls.materials.length === 1 ? "material" : "materiais"}
          {p.feedback ? " · devolutiva recebida" : ""}
        </span>
      </div>
      <footer className="fm-card-foot">
        <PortalLink
          screen="F-05"
          params={{ f: offer.id }}
          className="fm-icon-link"
          title="Mural"
        >
          <Icon name="forum" size={20} />
          <span className="fm-sr">Mural de {offer.name}</span>
        </PortalLink>
        <PortalLink
          screen="F-06"
          params={{ f: offer.id }}
          className="fm-icon-link"
          title="Trilha"
        >
          <Icon name="account_tree" size={20} />
          <span className="fm-sr">Trilha de {offer.name}</span>
        </PortalLink>
        <PortalLink
          screen="F-07"
          params={{ f: offer.id }}
          className="fm-icon-link"
          title="Reflexão"
        >
          <Icon name="edit_note" size={20} />
          <span className="fm-sr">Reflexão de {offer.name}</span>
        </PortalLink>
        <PortalLink
          screen="F-09"
          params={{ f: offer.id }}
          className="fm-icon-link"
          title="Aplicação"
        >
          <Icon name="music_note" size={20} />
          <span className="fm-sr">Aplicação de {offer.name}</span>
        </PortalLink>
      </footer>
    </article>
  );
}

function Home() {
  const { offers, records } = useOffers();
  const anexosTurma = useFormacao().anexos;
  // Cada atividade leva a cor da turma e o ícone do tipo (09/12/2026: o
  // "Para fazer" parecia apagado, tudo no mesmo azul claro).
  const todo = offers.flatMap((o, i) => {
    const p = progressOf(records, o.id);
    const tone = classOf(o, i, anexosTurma).tone;
    const items: {
      screen: string;
      label: string;
      icon: string;
      tone: string;
      offer: Offer;
    }[] = [];
    if (!p.reflection)
      items.push({
        screen: "F-07",
        label: "Reflexão sobre a prática",
        icon: "edit_note",
        tone,
        offer: o,
      });
    if (!p.planned)
      items.push({
        screen: "F-09",
        label: "Planejar aplicação",
        icon: "music_note",
        tone,
        offer: o,
      });
    else if (!p.observed)
      items.push({
        screen: "F-09",
        label: "Compartilhar o que foi observado",
        icon: "campaign",
        tone,
        offer: o,
      });
    return items;
  });
  const feedbacks = offers.filter((o) => progressOf(records, o.id).feedback);
  return (
    <div className="fm fm-home">
      <AreaHead
        screen="F-01"
        icon="school"
        title="Minhas turmas"
        lead="Materiais, avisos e atividades das formações em que você participa."
      />
      <div className="fm-home-grid">
        <aside className="fm-todo" aria-labelledby="fm-todo-title">
          <h2 id="fm-todo-title">
            <span className="fm-todo-head-icon" aria-hidden>
              <Icon name="checklist" size={20} />
            </span>
            Para fazer
            {todo.length > 0 && (
              <span className="fm-todo-count">{todo.length}</span>
            )}
          </h2>
          {todo.length ? (
            <ul>
              {todo.slice(0, 6).map((t) => (
                <li key={t.offer.id + t.label}>
                  <PortalLink
                    screen={t.screen}
                    params={{ f: t.offer.id }}
                    className={`fm-todo-item tone-${t.tone}`}
                  >
                    <span className="fm-todo-icon" aria-hidden>
                      <Icon name={t.icon} size={18} />
                    </span>
                    <span>
                      <strong>{t.label}</strong>
                      <small>{t.offer.name}</small>
                    </span>
                  </PortalLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className="fm-muted">Nenhuma atividade aberta.</p>
          )}
          {todo.length > 6 && (
            <p className="fm-muted">E mais {todo.length - 6}.</p>
          )}
          {feedbacks.length > 0 && (
            <>
              <h3>Devolutivas recebidas</h3>
              <ul>
                {feedbacks.map((o) => (
                  <li key={o.id}>
                    <PortalLink
                      screen="F-07"
                      params={{ f: o.id }}
                      className="fm-todo-item tone-green"
                    >
                      <span className="fm-todo-icon is-feedback" aria-hidden>
                        <Icon name="rate_review" size={18} />
                      </span>
                      <span>
                        <strong>Ler devolutiva</strong>
                        <small>{o.name}</small>
                      </span>
                    </PortalLink>
                  </li>
                ))}
              </ul>
            </>
          )}
        </aside>
        <section className="fm-cards" aria-label="Turmas">
          {offers.map((o, i) => (
            <ClassCard
              key={o.id}
              offer={o}
              cls={classOf(o, i, anexosTurma)}
              records={records}
            />
          ))}
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Turma: banner + abas (F-05, F-06, F-07, F-09)                       */
/* ------------------------------------------------------------------ */

function useClass() {
  const q = useSearchParams();
  const { offers, records } = useOffers();
  const { anexos } = useFormacao();
  const id = q.get("f") || offers[0]?.id || "";
  const index = offers.findIndex((o) => o.id === id);
  const offer = offers[index];
  const cls = offer ? classOf(offer, index, anexos) : undefined;
  return { offer, cls, records, offers };
}

function ClassShell({
  screen,
  offer,
  cls,
  children,
}: {
  screen: string;
  offer: Offer;
  cls: FormationClass;
  children: ReactNode;
}) {
  const tabs: [string, string, string][] = [
    ["F-05", "Mural", "forum"],
    ["F-06", "Trilha", "account_tree"],
    ["F-07", "Reflexão", "edit_note"],
    ["F-09", "Aplicação", "music_note"],
  ];
  return (
    <div className={`fm fm-class tone-${cls.tone}`}>
      <div className="fm-classbar">
        <nav className="fm-crumbs" aria-label="Caminho">
          <Signature />
          <PortalLink screen="F-01" className="fm-crumb">
            Minhas turmas
          </PortalLink>
          <Icon name="chevron_right" size={16} />
          <span aria-current="page">{offer.name}</span>
        </nav>
        {/* No celular, as seções viram um menu suspenso (09/12/2026). */}
        <SectionMenu
          screen={screen}
          offerId={offer.id}
          options={tabs.map(([id, label]) => ({ value: id, label }))}
        />
        <nav className="fm-tabs" aria-label="Seções da turma">
          {tabs.map(([id, label, icon]) => (
            <PortalLink
              key={id}
              screen={id}
              params={{ f: offer.id }}
              className={`fm-tab ${screen === id ? "is-current" : ""}`}
              current={screen === id}
            >
              <Icon name={icon} size={18} />
              {label}
            </PortalLink>
          ))}
        </nav>
      </div>
      {children}
    </div>
  );
}

/** Seções da turma em menu suspenso (só aparece no celular, pelo CSS). */
function SectionMenu({
  screen,
  offerId,
  options,
}: {
  screen: string;
  offerId: string;
  options: { value: string; label: string }[];
}) {
  const router = useRouter();
  const { direction } = useActingAuthor();
  return (
    <div className="fm-section-menu">
      <Dropdown
        label="Seção"
        icon="menu_book"
        options={options}
        value={screen}
        onChange={(id) =>
          router.push(
            hrefFor(id, {
              f: offerId,
              ...(direction ? { acting: "direcao" } : {}),
            }),
          )
        }
      />
    </div>
  );
}

function ClassBanner({ offer, records }: { offer: Offer; records: Records }) {
  const meta = obj(records["offer:" + offer.id]);
  // F-05: o ministrante designado na F-11; sem designação, o campo da oferta.
  const { ministrantes } = useFormacao();
  const designado = ministranteDa(ministrantes, offer.id)?.nome;
  return (
    <header className="fm-banner">
      <BannerArt />
      <span className="fm-banner-type">{offer.type}</span>
      <h1 id="page-title" tabIndex={-1}>
        {offer.name}
      </h1>
      <p>{offer.goal}</p>
      <span className="fm-banner-meta">
        <Icon name="groups" size={18} />
        {designado || str(meta.Ministrante) || "Equipe formadora"}
        <span aria-hidden>·</span>
        {str(meta["Datas e carga horária"]) || "Conforme edição institucional"}
      </span>
    </header>
  );
}

function MissingClass() {
  return (
    <div className="fm">
      <div className="fm-empty">
        <Icon name="search_off" size={32} />
        <h1 id="page-title" tabIndex={-1}>
          Turma não encontrada
        </h1>
        <p className="fm-muted">Volte às suas turmas e escolha uma formação.</p>
        <PortalLink screen="F-01" className="fm-btn is-primary">
          Minhas turmas
        </PortalLink>
      </div>
    </div>
  );
}

/* F-05 · Mural */
function Stream() {
  const { offer, cls, records } = useClass();
  const { inscritos } = useFormacao();
  const TEACHER = useTeacher();
  const viewer = useViewer(offer, cls?.tone || "blue");
  if (!offer || !cls) return <MissingClass />;
  const p = progressOf(records, offer.id);
  const meta = obj(records["offer:" + offer.id]);
  const material = obj(records["material:" + offer.id]);
  const byId = (id: string) => cls.materials.find((m) => m.id === id);
  const interest = str(obj(records["interest:" + offer.id]).Interesse);
  const upcoming = [
    !p.reflection && {
      screen: "F-07",
      label: "Reflexão sobre a prática",
      icon: "edit_note",
    },
    !p.planned && {
      screen: "F-09",
      label: "Planejar aplicação",
      icon: "music_note",
    },
    p.planned &&
      !p.observed && {
        screen: "F-09",
        label: "Compartilhar o que foi observado",
        icon: "visibility",
      },
  ].filter(Boolean) as { screen: string; label: string; icon: string }[];
  return (
    <ClassShell screen="F-05" offer={offer} cls={cls}>
      <ClassBanner offer={offer} records={records} />
      <div className="fm-stream">
        <aside className="fm-stream-side">
          {/* Lateral do Mural (09/12/2026): cartões brancos com ícone, e
              as atividades como itens clicáveis na cor da turma. */}
          <section className="fm-side-card is-lead">
            <h2>
              <span className="fm-side-icon" aria-hidden>
                <Icon name="event_upcoming" size={18} />
              </span>
              Próximas atividades
              {upcoming.length ? (
                <span className="fm-side-count">{upcoming.length}</span>
              ) : null}
            </h2>
            {upcoming.length ? (
              <ul className="fm-side-list fm-next-list">
                {upcoming.map((u) => (
                  <li key={u.label}>
                    <PortalLink screen={u.screen} params={{ f: offer.id }}>
                      <span className="fm-next-icon" aria-hidden>
                        <Icon name={u.icon} size={18} />
                      </span>
                      <span className="fm-next-label">{u.label}</span>
                      <Icon name="chevron_right" size={18} />
                    </PortalLink>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="fm-muted">Nenhuma atividade aberta.</p>
            )}
            <PortalLink
              screen="F-06"
              params={{ f: offer.id }}
              className="fm-side-more"
            >
              Ver trilha
              <Icon name="arrow_forward" size={16} />
            </PortalLink>
          </section>
          <section className="fm-side-card">
            <h2>
              <span className="fm-side-icon" aria-hidden>
                <Icon name="info" size={18} />
              </span>
              Sobre a formação
            </h2>
            <dl className="fm-about">
              <div>
                <dt>
                  <Icon name="groups" size={18} className="fm-about-icon" />
                  Público
                </dt>
                <dd>{str(meta.Público) || "Corpo docente da Larmonia"}</dd>
              </div>
              <div>
                <dt>
                  <Icon name="schedule" size={18} className="fm-about-icon" />
                  Datas e carga horária
                </dt>
                <dd>
                  {str(meta["Datas e carga horária"]) ||
                    "Conforme edição institucional"}
                </dd>
              </div>
              <div>
                <dt>
                  <Icon name="task_alt" size={18} className="fm-about-icon" />
                  Critérios
                </dt>
                <dd>
                  {str(meta["Critérios de conclusão"]) ||
                    "Percurso, atividade e aplicação conforme edição"}
                </dd>
              </div>
              <div>
                <dt>
                  <Icon name="event_seat" size={18} className="fm-about-icon" />
                  Vagas
                </dt>
                <dd>
                  {str(meta.Vagas)
                    ? `${inscritosNa(inscritos, offer.id)} com interesse · ${str(meta.Vagas)} vagas`
                    : `${inscritosNa(inscritos, offer.id)} com interesse · vagas não informadas`}
                </dd>
              </div>
            </dl>
          </section>
        </aside>
        <div className="fm-feed">
          <details className="fm-participation">
            <summary>
              <Avatar name={TEACHER} tone="strong" size="sm" />
              <span>
                <strong>Sua participação nesta edição</strong>
                <small>{interest || "Informe seu interesse na oferta"}</small>
              </span>
              <Icon name="expand_more" size={20} className="fm-chev" />
            </summary>
            <div className="fm-work">
              <FormacaoForm
                tipo="interesse"
                ofertaId={offer.id}
                recordKey={"interest:" + offer.id}
                title="Interesse na oferta"
                fields={[
                  choice("Interesse", [
                    "Tenho interesse",
                    "Preciso de informações",
                    "Não participarei nesta edição",
                  ]),
                  field("Observação", "textarea", false),
                ]}
                initial={{ Interesse: "Tenho interesse" }}
              />
            </div>
          </details>
          {!!str(material.Orientação) && (
            <article className="fm-post is-pinned">
              <header className="fm-post-head">
                <Avatar icon="campaign" tone="strong" size="md" />
                <span>
                  <strong>{str(material.author) || "Coordenação"}</strong>
                  <small>Orientação sobre os materiais</small>
                </span>
              </header>
              {!!str(material["Título do material"]) && (
                <h3 className="fm-post-title">
                  {str(material["Título do material"])}
                </h3>
              )}
              <p>{str(material.Orientação)}</p>
              {!!str(material["Referência no Classroom"]) && (
                <p className="fm-muted">
                  Referência: {str(material["Referência no Classroom"])}
                </p>
              )}
              <AnexosFormacao tipo="material" ofertaId={offer.id} recordKey={"material:" + offer.id} />
            </article>
          )}
          {cls.posts.length === 0 && !str(material.Orientação) && (
            <div className="fm-empty">
              <Icon name="forum" size={32} />
              <p>Os avisos da equipe formadora aparecerão aqui.</p>
            </div>
          )}
          {[...cls.posts].reverse().map((post) => (
            <article className="fm-post" key={post.id}>
              <header className="fm-post-head">
                <Avatar icon="school" tone="strong" size="md" />
                <span>
                  <strong>Equipe formadora</strong>
                  <small>{dateLabel(post.at)}</small>
                </span>
              </header>
              <p>{post.text}</p>
              {post.materials.length > 0 && (
                <div className="fm-attachments">
                  {post.materials.map((id) => {
                    const m = byId(id);
                    return m ? (
                      <MaterialCard key={id} m={m} onOpen={viewer.open} />
                    ) : null;
                  })}
                </div>
              )}
              {post.activity && (
                <PortalLink
                  screen={post.activity}
                  params={{ f: offer.id }}
                  className="fm-post-activity"
                >
                  <span className="fm-item-icon" aria-hidden>
                    <Icon name="assignment" size={18} />
                  </span>
                  {post.activity === "F-07"
                    ? "Reflexão sobre a prática"
                    : "Aplicação na prática"}
                  <Icon name="arrow_forward" size={18} />
                </PortalLink>
              )}
            </article>
          ))}
        </div>
      </div>
      {viewer.node}
    </ClassShell>
  );
}

/* F-06 · Trilha */
function Trail() {
  const { offer, cls, records } = useClass();
  const viewer = useViewer(offer, cls?.tone || "blue");
  const [topic, setTopic] = useState("Todos");
  if (!offer || !cls) return <MissingClass />;
  const p = progressOf(records, offer.id);
  const topics = topicsFor(cls);
  const byId = (id: string) => cls.materials.find((m) => m.id === id);
  const activities = topics.filter((t) => t.screen !== "F-05").length;
  const statusOf = (i: number) =>
    i === 2
      ? p.reflectionLabel
      : i === 3
        ? p.planned
          ? "Plano registrado"
          : "A planejar"
        : i === 4
          ? p.observed
            ? "Observação registrada"
            : "Após aplicação"
          : "Consultar material";
  return (
    <ClassShell screen="F-06" offer={offer} cls={cls}>
      {/* Cabeçalho em cartão, com contagens de relance e o filtro de tópico
          no menu suspenso do Portal (09/12/2026). */}
      <header className="fm-page-hero">
        <span className="fm-assignment-icon" aria-hidden>
          <Icon name="route" size={26} />
        </span>
        <div className="fm-page-hero-text">
          <h1 id="page-title" tabIndex={-1}>
            Trilha formativa
          </h1>
          <p className="fm-muted">
            Materiais e atividades por tópico, na ordem sugerida. As etapas de
            estudo não geram presença nem conclusão automática.
          </p>
          <ul className="fm-hero-facts">
            <li>
              <Icon name="format_list_numbered" size={16} />
              <strong>{topics.length}</strong> tópicos
            </li>
            <li>
              <Icon name="perm_media" size={16} />
              <strong>{cls.materials.length}</strong> materiais
            </li>
            <li>
              <Icon name="assignment" size={16} />
              <strong>{activities}</strong> atividades
            </li>
          </ul>
        </div>
        <Dropdown
          label="Tópico"
          icon="filter_list"
          options={[
            { value: "Todos", label: "Todos os tópicos" },
            ...topics.map((t) => ({ value: t.title, label: t.title })),
          ]}
          value={topic}
          allValue="Todos"
          onChange={setTopic}
        />
      </header>
      <div className="fm-topics is-path">
        {topics.map((t, i) =>
          topic !== "Todos" && topic !== t.title ? null : (
            <section
              className="fm-topic"
              key={t.title}
              aria-labelledby={"fm-topic-" + i}
            >
              <h2 id={"fm-topic-" + i}>
                <span className="fm-topic-n">{i + 1}</span>
                <span className="fm-topic-title">{t.title}</span>
                <small className="fm-topic-count">
                  {t.materials.length + (t.screen !== "F-05" ? 1 : 0)}{" "}
                  {t.materials.length + (t.screen !== "F-05" ? 1 : 0) === 1
                    ? "item"
                    : "itens"}
                </small>
              </h2>
              <ul className="fm-items">
                {t.materials.map((id) => {
                  const m = byId(id);
                  if (!m) return null;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        className={`fm-item kind-${m.kind}`}
                        aria-haspopup="dialog"
                        onClick={() => viewer.open(m)}
                      >
                        <span className="fm-item-icon" aria-hidden>
                          <Icon name={kindIcon[m.kind]} size={20} />
                        </span>
                        <span className="fm-item-text">
                          <strong>{m.title}</strong>
                          <small>{m.summary}</small>
                        </span>
                        <span className="fm-item-meta">{m.meta}</span>
                      </button>
                    </li>
                  );
                })}
                {t.screen !== "F-05" && (
                  <li>
                    <PortalLink
                      screen={t.screen}
                      params={{ f: offer.id }}
                      className="fm-item kind-activity"
                    >
                      <span className="fm-item-icon" aria-hidden>
                        <Icon
                          name={
                            t.screen === "F-07" ? "edit_note" : "music_note"
                          }
                          size={20}
                        />
                      </span>
                      <span className="fm-item-text">
                        <strong>{t.title}</strong>
                        <small>{t.description}</small>
                      </span>
                      <span
                        className={`fm-status ${/registrad/.test(statusOf(i)) ? "is-done" : ""}`}
                      >
                        <Icon
                          name={
                            /registrad/.test(statusOf(i))
                              ? "task_alt"
                              : "schedule"
                          }
                          size={14}
                        />
                        {statusOf(i)}
                      </span>
                    </PortalLink>
                  </li>
                )}
                {t.screen === "F-05" && t.materials.length === 0 && (
                  <li className="fm-muted fm-items-empty">
                    Sem materiais neste tópico ainda.
                  </li>
                )}
              </ul>
            </section>
          ),
        )}
      </div>
      {viewer.node}
    </ClassShell>
  );
}

/** Página de atividade (F-07 e F-09): instruções, materiais, seu trabalho e situação. */
function Assignment({
  screen,
  offer,
  cls,
  icon,
  title,
  prompt,
  materials,
  status,
  done,
  work,
  aside,
}: {
  screen: string;
  offer: Offer;
  cls: FormationClass;
  icon: string;
  title: string;
  prompt: ReactNode;
  materials: FormationMaterial[];
  status: string;
  done: boolean;
  work: ReactNode;
  aside: ReactNode;
}) {
  const viewer = useViewer(offer, cls.tone);
  return (
    <ClassShell screen={screen} offer={offer} cls={cls}>
      <div className="fm-assignment">
        <div className="fm-assignment-main">
          {/* Cabeçalho e proposta no mesmo cartão (09/12/2026). */}
          <section className="fm-page-hero is-stacked">
            <header className="fm-assignment-head">
              <span className="fm-assignment-icon" aria-hidden>
                <Icon name={icon} size={26} />
              </span>
              <div>
                <h1 id="page-title" tabIndex={-1}>
                  {title}
                </h1>
                <p className="fm-muted">Equipe formadora · {offer.name}</p>
              </div>
              <span className={`fm-status ${done ? "is-done" : ""}`}>
                <Icon name={done ? "task_alt" : "schedule"} size={14} />
                {status}
              </span>
            </header>
            <div className="fm-prompt">
              <span className="fm-prompt-label">
                <Icon name="lightbulb" size={16} />
                Proposta
              </span>
              {prompt}
            </div>
          </section>
          {materials.length > 0 && (
            <section className="fm-support">
              <h2>
                <Icon name="perm_media" size={18} />
                Materiais de apoio
              </h2>
              <div className="fm-attachments">
                {materials.map((m) => (
                  <MaterialCard key={m.id} m={m} onOpen={viewer.open} />
                ))}
              </div>
            </section>
          )}
          <section
            className={`fm-work-card is-${screen.toLowerCase()}`}
            aria-labelledby={"fm-work-" + screen}
          >
            <h2 id={"fm-work-" + screen}>
              <span className="fm-side-icon" aria-hidden>
                <Icon name="person_edit" size={18} />
              </span>
              Seu trabalho
            </h2>
            <div className="fm-work">{work}</div>
          </section>
        </div>
        <aside className="fm-assignment-side">{aside}</aside>
      </div>
      {viewer.node}
    </ClassShell>
  );
}

/* F-07 · Atividade e devolutiva */
function Reflection() {
  const { offer, cls, records } = useClass();
  if (!offer || !cls) return <MissingClass />;
  const p = progressOf(records, offer.id);
  const reflection = obj(records["reflection:" + offer.id]);
  const offerMeta = obj(records["offer:" + offer.id]);
  const feedbackRecord = records["feedback:" + offer.id];
  const study = cls.materials.filter(
    (m) => m.kind !== "file" && m.id !== "guia" && m.id !== "boas-vindas",
  );
  return (
    <Assignment
      screen="F-07"
      offer={offer}
      cls={cls}
      icon="edit_note"
      title="Reflexão sobre a prática"
      prompt={
        <p>
          Escolha uma situação em que precisou adaptar a proposta. O que
          observou, como decidiu e o que mudou na resposta musical?
        </p>
      }
      materials={study}
      status={p.reflectionLabel}
      done={p.reflection}
      work={
        <>
          <FormacaoForm
            tipo="reflexao"
            ofertaId={offer.id}
            recordKey={"reflection:" + offer.id}
            title="Minha reflexão"
            fields={[
              field("Minha reflexão"),
              field("Referência da evidência", "text", false),
            ]}
          />
          <AnexosFormacao tipo="reflexao" ofertaId={offer.id} recordKey={"reflection:" + offer.id} podeEnviar />
        </>
      }
      aside={
        <>
          {/* Guia F-07: a atividade tem prazo e critério explícitos (da oferta). */}
          <section className="fm-side-card">
            <h2>
              <span className="fm-side-icon" aria-hidden>
                <Icon name="event" size={18} />
              </span>
              Prazo e critério
            </h2>
            <p className="fm-muted">
              Prazo: {str(offerMeta["Prazo da atividade"])
                ? str(offerMeta["Prazo da atividade"]).split("-").reverse().join("/")
                : "não informado"}
            </p>
            <p className="fm-muted">
              Critério: {str(offerMeta["Critérios de conclusão"]) || "conforme a edição"}
            </p>
          </section>
          <section className="fm-side-card">
            <h2>
              <span className="fm-side-icon" aria-hidden>
                <Icon name="flag" size={18} />
              </span>
              Situação
            </h2>
            <p className={`fm-state ${p.reflection ? "is-done" : ""}`}>
              <Icon
                name={p.reflection ? "task_alt" : "radio_button_unchecked"}
                size={20}
              />
              {p.reflectionLabel}
            </p>
            {p.reflection && (
              <p className="fm-muted">
                Versão {str(reflection.version)} · {str(reflection.at)}
              </p>
            )}
          </section>
          <section className="fm-side-card">
            <h2>
              <span className="fm-side-icon" aria-hidden>
                <Icon name="forum" size={18} />
              </span>
              Devolutiva
            </h2>
            {p.feedback ? (
              <div className="fm-comment">
                <Avatar icon="school" tone="strong" size="sm" />
                <div>
                  <strong>Equipe formadora</strong>
                  <p>{p.feedback}</p>
                </div>
              </div>
            ) : (
              <p className="fm-muted">
                Aguardando devolutiva da equipe formadora.
              </p>
            )}
            {!!feedbackRecord && <History record={feedbackRecord} />}
          </section>
          <PortalLink
            screen="F-09"
            params={{ f: offer.id }}
            className="fm-btn is-primary fm-wide"
          >
            <Icon name="music_note" size={18} />
            Planejar aplicação
          </PortalLink>
        </>
      }
    />
  );
}

/* F-09 · Aplicação na prática */
function Application() {
  const { offer, cls, records } = useClass();
  if (!offer || !cls) return <MissingClass />;
  const p = progressOf(records, offer.id);
  const meta = obj(records["offer:" + offer.id]);
  const support = cls.materials.filter((m) => m.kind === "file");
  return (
    <Assignment
      screen="F-09"
      offer={offer}
      cls={cls}
      icon="music_note"
      title="Aplicação na prática"
      prompt={
        <>
          <p>O estudo encontra a aula e retorna como observação.</p>
          <ol className="fm-steps">
            <li>
              <strong>Antes da aula:</strong> o que vai experimentar, em que
              contexto e quando revisar.
            </li>
            <li>
              <strong>Depois da aula:</strong> o que aconteceu e o que manter ou
              ajustar.
            </li>
          </ol>
          {!!str(meta["Aplicação esperada"]) && (
            <p className="fm-muted">
              Aplicação esperada: {str(meta["Aplicação esperada"])}
            </p>
          )}
        </>
      }
      materials={support}
      status={p.applicationLabel}
      done={p.observed}
      work={
        <>
          <FormacaoForm
            tipo="aplicacao"
            ofertaId={offer.id}
            recordKey={"application:" + offer.id}
            title="Plano e observação da aplicação"
            fields={[
              field("O que vou experimentar"),
              field("Contexto de aplicação"),
              field("Quando revisar", "date"),
              field("O que aconteceu", "textarea", false),
              field("O que manter ou ajustar", "textarea", false),
              field("Referência da evidência", "text", false),
              {
                // Guia F-09: enviar para revisão de efeito; o ministrante responde na devolutiva.
                name: "Situação da aplicação",
                label: "Situação da aplicação",
                options: ["Em planejamento", "Enviada para revisão de efeito"],
                required: false,
              },
            ]}
            initial={{ "Situação da aplicação": "Em planejamento" }}
          />
          <AnexosFormacao tipo="aplicacao" ofertaId={offer.id} recordKey={"application:" + offer.id} podeEnviar />
        </>
      }
      aside={
        <>
          <section className="fm-side-card">
            <h2>
              <span className="fm-side-icon" aria-hidden>
                <Icon name="flag" size={18} />
              </span>
              Situação
            </h2>
            <ol className="fm-progress">
              <li className={p.planned ? "is-done" : ""}>
                <Icon
                  name={p.planned ? "task_alt" : "radio_button_unchecked"}
                  size={20}
                />
                Plano registrado
              </li>
              <li className={p.observed ? "is-done" : ""}>
                <Icon
                  name={p.observed ? "task_alt" : "radio_button_unchecked"}
                  size={20}
                />
                Observação registrada
              </li>
            </ol>
          </section>
          <section className="fm-side-card">
            <h2>
              <span className="fm-side-icon" aria-hidden>
                <Icon name="event" size={18} />
              </span>
              Para aplicar
            </h2>
            <p className="fm-muted">
              Escolha a aula nas suas jornadas e na agenda.
            </p>
            <PortalLink screen="P-02" className="fm-side-more">
              Consultar minhas jornadas
              <Icon name="arrow_forward" size={16} />
            </PortalLink>
          </section>
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ */
/* F-02, F-03, F-04, F-08                                              */
/* ------------------------------------------------------------------ */

/**
 * Filtro por tipo de oferta (Catálogo e Histórico): menu suspenso no canto
 * direito, com a contagem à esquerda (09/12/2026, no lugar dos quatro
 * botões de tipo).
 */
function TypeFilter({
  offers,
  value,
  onChange,
  shown,
  noun,
}: {
  offers: { type: string }[];
  value: string;
  onChange: (v: string) => void;
  shown: number;
  noun: [string, string];
}) {
  return (
    <div className="fm-type-filter">
      <p className="fm-muted">
        <strong>{shown}</strong> {shown === 1 ? noun[0] : noun[1]}
      </p>
      <Dropdown
        label="Tipo"
        icon="filter_list"
        options={TYPES.map((t) => ({
          value: t,
          label: t,
          count:
            t === "Todas"
              ? offers.length
              : offers.filter((o) => o.type === t).length,
        }))}
        value={value}
        allValue="Todas"
        onChange={onChange}
      />
    </div>
  );
}

function Catalog() {
  const { offers } = useOffers();
  const anexosTurma = useFormacao().anexos;
  const [filter, setFilter] = useState("Todas");
  const shown = offers
    .map((o, i) => ({ o, cls: classOf(o, i, anexosTurma) }))
    .filter(({ o }) => filter === "Todas" || o.type === filter);
  return (
    <div className="fm">
      <AreaHead
        screen="F-04"
        icon="local_library"
        title="Catálogo de formações"
        lead="Formações, laboratórios e protocolos oferecidos ao corpo docente."
      />
      <TypeFilter
        offers={offers}
        value={filter}
        onChange={setFilter}
        shown={shown.length}
        noun={["formação no catálogo", "formações no catálogo"]}
      />
      <div className="fm-catalog">
        {shown.map(({ o, cls }) => (
          <article key={o.id} className={`fm-offer tone-${cls.tone}`}>
            <div className="fm-offer-banner">
              <BannerArt />
              <span className="fm-card-badge is-inline" aria-hidden>
                <Icon name={cls.icon} size={24} />
              </span>
            </div>
            <div className="fm-offer-body">
              <span className="fm-banner-type">{o.type}</span>
              <h2>{o.name}</h2>
              <p>{o.goal}</p>
              <span className="fm-card-meta">
                <Icon name="perm_media" size={16} />
                {cls.materials.length}{" "}
                {cls.materials.length === 1 ? "material" : "materiais"}
              </span>
            </div>
            <PortalLink
              screen="F-05"
              params={{ f: o.id }}
              className="fm-btn is-primary"
            >
              Conhecer oferta
              <Icon name="arrow_forward" size={18} />
            </PortalLink>
          </article>
        ))}
      </div>
    </div>
  );
}

function FormationHistory() {
  const { offers, records } = useOffers();
  const anexosTurma = useFormacao().anexos;
  const [filter, setFilter] = useState("Todas");
  const shown = offers
    .map((o, i) => ({ o, cls: classOf(o, i, anexosTurma) }))
    .filter(({ o }) => filter === "Todas" || o.type === filter);
  return (
    <div className="fm">
      <AreaHead
        screen="F-03"
        icon="history"
        title="Histórico formativo"
        lead="Participação, aprendizagem e aplicação em cada formação."
      />
      <TypeFilter
        offers={offers}
        value={filter}
        onChange={setFilter}
        shown={shown.length}
        noun={["formação no histórico", "formações no histórico"]}
      />
      <ul className="fm-history fm-history-grid">
        {shown.map(({ o, cls }) => {
          const p = progressOf(records, o.id);
          const presenceRec = obj(records["presence:" + o.id]);
          const presence = str(presenceRec["Situação"]);
          const justification = str(presenceRec.Justificativa);
          const completion = str(obj(records["completion:" + o.id])["Situação"]);
          const steps = [
            {
              label: "Participação",
              icon: "event_available",
              done: !!presence,
              value: (presence || "Não registrada") + (justification ? " · " + justification : ""),
            },
            {
              label: "Aprendizagem",
              icon: "edit_note",
              done: !!p.reflection,
              value: p.reflection ? "Reflexão registrada" : "Não registrada",
            },
            {
              label: "Aplicação",
              icon: "music_note",
              done: !!p.observed,
              value: p.observed ? "Observação registrada" : "A acompanhar",
            },
            {
              // Conclusão registrada pelo ministrante ou pela gestão, pelos critérios da oferta.
              label: "Conclusão",
              icon: "verified",
              done: completion === "Concluída",
              value: completion || "Não registrada",
            },
          ];
          const done = steps.filter((st) => st.done).length;
          return (
            // Cartão no estilo das turmas (09/12/2026): topo na cor da
            // turma, progresso das três etapas e uma linha por etapa.
            <li key={o.id} className={`fm-history-card tone-${cls.tone}`}>
              <div className="fm-history-head">
                <span className="fm-banner-type">{o.type}</span>
                <h2>{o.name}</h2>
                <span className="fm-history-icon" aria-hidden>
                  <Icon name={cls.icon} size={22} />
                </span>
              </div>
              <div className="fm-history-body">
                <p className="fm-history-progress">
                  <span className="fm-history-bar" aria-hidden>
                    {steps.map((st) => (
                      <i key={st.label} className={st.done ? "is-done" : ""} />
                    ))}
                  </span>
                  <span>
                    <strong>{done}</strong> de 3 etapas registradas
                  </span>
                </p>
                <dl className="fm-history-steps">
                  {steps.map((st) => (
                    <div key={st.label} className={st.done ? "is-done" : ""}>
                      <span className="fm-history-step-icon" aria-hidden>
                        <Icon
                          name={st.done ? "check_circle" : st.icon}
                          size={18}
                        />
                      </span>
                      <dt>{st.label}</dt>
                      <dd>{st.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <footer className="fm-history-foot">
                <PortalLink
                  screen="F-06"
                  params={{ f: o.id }}
                  className="fm-btn fm-history-link"
                >
                  Ver percurso
                  <Icon name="arrow_forward" size={18} />
                </PortalLink>
              </footer>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * F-02 · Perfil acadêmico (09/12/2026, padrão leve): cartão do perfil com
 * três números de relance; a formação externa mostra só a situação e abre
 * o formulário num modal (montado, como os demais registros); e o percurso
 * em cada formação, com as três etapas em barra.
 */
function AcademicProfile() {
  const { offers, records } = useOffers();
  // F-02: modalidades e núcleos da carteira (Jornadas como titular) e ofertas ministradas.
  const jornadas = useJornadasProfessor().dados?.jornadas ?? [];
  const minhas = jornadas.filter((j) => j.papel === "titular");
  const modalidades = [...new Set(minhas.map((j) => j.descricao))];
  const nucleos = [...new Set(minhas.map((j) => j.nucleoNome))];
  const { ministrantes } = useFormacao();
  const eu = useLeitura<{ profissionalId?: string }>("/api/sessao/").dados?.profissionalId;
  const ministradas = offers.filter((o) => ministranteDa(ministrantes, o.id)?.profissionalId === eu);
  const anexosTurma = useFormacao().anexos;
  const TEACHER = useTeacher();
  const [sending, setSending] = useState(false);
  const rows = offers.map((o, i) => ({
    o,
    cls: classOf(o, i, anexosTurma),
    p: progressOf(records, o.id),
    presence: str(obj(records["presence:" + o.id])["Situação"]) === "Presente",
  }));
  const reflections = rows.filter((r) => r.p.reflection).length;
  const observed = rows.filter((r) => r.p.observed).length;
  const external = obj(records["external:" + EU]);
  const review = obj(records["external-review:" + EU]);
  const sent = !!external.version;
  const verdict = str(review["Situação"]);
  const status = !sent
    ? {
        tone: "neutral",
        icon: "upload_file",
        title: "Nenhuma formação externa enviada",
        text: "Envie um curso, oficina ou formação feita fora da Larmonia para a Coordenação conferir.",
      }
    : !verdict
      ? {
          tone: "yellow",
          icon: "hourglass_top",
          title: "Aguardando conferência da Coordenação",
          text: str(external["Atividade e instituição"]) || "Formação enviada",
        }
      : {
          tone: verdict === "Reconhecida" ? "green" : "coral",
          icon: verdict === "Reconhecida" ? "verified" : "rule",
          title: verdict,
          text:
            str(review["Justificativa"]) ||
            str(external["Atividade e instituição"]),
        };
  return (
    <div className="fm">
      <AreaHead
        screen="F-02"
        icon="badge"
        title="Perfil acadêmico"
        lead="Sua atuação e as formações externas que você envia para conferência."
      />
      <div className="fm-profile">
        <section className="fm-profile-card">
          <div className="fm-profile-banner">
            <BannerArt />
          </div>
          <Avatar name={TEACHER} tone="strong" size="lg" />
          <h2>{TEACHER}</h2>
          <p className="fm-muted">
            {["Docente", ...nucleos].join(" · ")}
            {modalidades.length ? " · " + modalidades.join(", ") : ""}
          </p>
          {ministradas.length > 0 && (
            <p className="fm-muted">
              Ministrante de: {ministradas.map((o) => o.name).join("; ")}
            </p>
          )}
          <dl className="fm-profile-stats">
            <div className="tone-blue">
              <dt>Formações</dt>
              <dd>{offers.length}</dd>
            </div>
            <div className="tone-coral">
              <dt>Reflexões</dt>
              <dd>{reflections}</dd>
            </div>
            <div className="tone-green">
              <dt>Aplicações</dt>
              <dd>{observed}</dd>
            </div>
          </dl>
        </section>
        <div className="fm-profile-main">
          <section className="fm-profile-tile">
            <header className="fm-profile-tile-head">
              <span className="fm-profile-tile-icon tone-yellow" aria-hidden>
                <Icon name="workspace_premium" size={22} />
              </span>
              <div>
                <h2>Formação externa para validação</h2>
                <p className="fm-muted">
                  A Coordenação confere o comprovante; o envio não reconhece a
                  formação automaticamente.
                </p>
              </div>
            </header>
            <div className={`fm-external-status tone-${status.tone}`}>
              <span className="fm-external-status-icon" aria-hidden>
                <Icon name={status.icon} size={22} />
              </span>
              <div>
                <strong>{status.title}</strong>
                <p>{status.text}</p>
              </div>
              <button
                type="button"
                className="fm-btn is-primary"
                onClick={() => setSending(true)}
              >
                <Icon name={sent ? "edit" : "add"} size={18} />
                {sent ? "Atualizar envio" : "Enviar formação"}
              </button>
            </div>
            {sent && verdict ? (
              <History record={records["external-review:" + EU]} />
            ) : null}
          </section>
          <section className="fm-profile-tile">
            <header className="fm-profile-tile-head">
              <span className="fm-profile-tile-icon tone-blue" aria-hidden>
                <Icon name="timeline" size={22} />
              </span>
              <div>
                <h2>Percurso nas formações</h2>
                <p className="fm-muted">
                  Participação, aprendizagem e aplicação em cada uma.
                </p>
              </div>
            </header>
            <ul className="fm-path">
              {rows.map(({ o, cls, p, presence }) => {
                const steps = [presence, p.reflection, p.observed];
                return (
                  <li key={o.id} className={`tone-${cls.tone}`}>
                    <span className="fm-path-icon" aria-hidden>
                      <Icon name={cls.icon} size={20} />
                    </span>
                    <div className="fm-path-main">
                      <PortalLink screen="F-06" params={{ f: o.id }}>
                        {o.name}
                      </PortalLink>
                      <span className="fm-history-bar" aria-hidden>
                        {steps.map((d, i) => (
                          <i key={i} className={d ? "is-done" : ""} />
                        ))}
                      </span>
                    </div>
                    <span className="fm-path-count">
                      <strong>{steps.filter(Boolean).length}</strong> de 3
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
      <Modal
        open={sending}
        icon="workspace_premium"
        tone="yellow"
        eyebrow="Perfil acadêmico"
        title="Formação externa para validação"
        lead="O comprovante deve ser conferido pela Coordenação. Este registro não reconhece automaticamente a formação."
        closeLabel="Fechar o envio"
        onClose={() => setSending(false)}
      >
        <div className="fm-work">
          <FormacaoForm
            tipo="formacao_externa"
            recordKey={"external:" + EU}
            title="Formação externa"
            fields={[
              field("Atividade e instituição", "text"),
              field("Carga horária", "number"),
              field("Relação com a prática pedagógica"),
              field("Referência do comprovante", "text"),
            ]}
          />
          <AnexosFormacao tipo="formacao_externa" ofertaId={null} recordKey={"external:" + EU} podeEnviar />
        </div>
      </Modal>
    </div>
  );
}

function Referrals() {
  const { offers, records } = useOffers();
  const anexosTurma = useFormacao().anexos;
  return (
    <div className="fm">
      <AreaHead
        screen="F-08"
        icon="near_me"
        title="Encaminhamentos formativos"
        lead="Necessidades reais da sua prática ligadas a um percurso de formação."
      />
      <ul className="fm-history">
        {offers.map((o, i) => {
          const cls = classOf(o, i, anexosTurma);
          const r = records["referral:" + o.id];
          const need = str(obj(r).Necessidade);
          return (
            <li key={o.id} className={`fm-history-row tone-${cls.tone}`}>
              <span className="fm-history-icon" aria-hidden>
                <Icon name={cls.icon} size={24} />
              </span>
              <div className="fm-history-main">
                <span className="fm-banner-type">{o.type}</span>
                <h2>{o.name}</h2>
                <p className={need ? "" : "fm-muted"}>
                  {need ||
                    "Sem encaminhamento registrado. Consulte com a Coordenação a necessidade de formação e a aplicação esperada."}
                </p>
                {!!r && <History record={r} />}
              </div>
              <div className="fm-row-actions">
                <PortalLink
                  screen="F-05"
                  params={{ f: o.id }}
                  className="fm-btn"
                >
                  Conhecer oferta
                </PortalLink>
                <PortalLink
                  screen="F-09"
                  params={{ f: o.id }}
                  className="fm-btn is-primary"
                >
                  Planejar aplicação
                </PortalLink>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function FormationClassroom({ screen }: { screen: string }) {
  return (
    <FormacaoProfessorProvider>
      <ClassroomScreen screen={screen} />
    </FormacaoProfessorProvider>
  );
}

function ClassroomScreen({ screen }: { screen: string }) {
  if (screen === "F-01") return <Home />;
  if (screen === "F-02") return <AcademicProfile />;
  if (screen === "F-03") return <FormationHistory />;
  if (screen === "F-04") return <Catalog />;
  if (screen === "F-05") return <Stream />;
  if (screen === "F-06") return <Trail />;
  if (screen === "F-07") return <Reflection />;
  if (screen === "F-08") return <Referrals />;
  return <Application />;
}
