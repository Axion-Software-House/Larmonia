"use client";
/**
 * D-03 · Governança de Acessos (composição Stitch final, desktop e mobile).
 *
 * Fonte funcional preservada (a mesma da D-03 anterior):
 * - concessões = `institutional["access:<nome>"]`, uma por nome registrado
 *   (AUD-20: sem cadastro docente nem identificador administrativo);
 * - registro = `saveRecord` (versão, autor, carimbo real, `previous` e
 *   evento em `institutional.audit`, consultado na D-04), com os mesmos seis
 *   campos (Papel, Escopo, Início, Expiração, Situação, Justificativa) e a
 *   mesma validação de datas;
 * - "editar vigência/escopo" e "encerrar" são a operação que já existia: um
 *   novo registro do mesmo nome cria a versão seguinte (Situação "Encerrado"
 *   ou "Revogado"). Nada é apagado.
 * A D-03 não toca em `coordination.transitions` nem em titularidade: a C-14
 * só consulta estas concessões. Nenhuma permissão técnica é aplicada.
 * Situação temporal sempre pela data de referência (`today`).
 *
 * VC-14 (CT-15), onde houver decisão: impedimento das diretoras sobre a
 * concessão ("5. Impedimento"). A diretora impedida consulta tudo, mas a nova
 * versão (decisão sobre a concessão) fica indisponível para ela e a gravação
 * recusa (E-PERM); com as duas impedidas, "Decisão pendente de
 * encaminhamento institucional". Ativação condicionada à validação jurídica
 * (E8 C-01).
 */
import { useRef, useState } from "react";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { RecordForm, type FormField } from "@/components/organisms/record-form";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { personById } from "@/data/catalog";
import { dateLabel } from "@/domain/selectors";
import { str, today, type RecordData } from "@/domain/records";
import { allTransitions, kindLabel } from "@/domain/transitions";
import {
  accessSubject,
  assertCanDecide,
  canDecide,
} from "@/domain/impediments";
import {
  ImpededActionNotice,
  ImpedimentChips,
  ImpedimentPanel,
} from "./direction-controls";
import {
  concessionPhase,
  concessions,
  noEnd,
  type Concession,
  type ConcessionPhase,
} from "@/domain/institutional-overview";
import { data, saveRecord } from "./shared";

const NO_AUTHOR = "Autoria não informada";
const PHASES: ConcessionPhase[] = ["Em vigor", "Programada", "Encerrada"];
const PLURAL: Record<ConcessionPhase, string> = {
  "Em vigor": "Em vigor",
  Programada: "Programadas",
  Encerrada: "Encerradas",
};
const ROLES = [
  "Professor",
  "Professor substituto",
  "Apoio autorizado",
  "Atendimento",
  "Técnico",
  "Coordenação",
  "Direção",
];
/** Campos do domínio D-03 (nomes inalterados; só os rótulos explicam o uso). */
const FIELDS: FormField[] = [
  { name: "Papel", label: "Papel", options: ROLES, required: true },
  {
    name: "Escopo",
    label: "Escopo registrado",
    type: "text",
    required: true,
    help: "Texto descritivo dos limites. Não aplica permissão técnica.",
  },
  { name: "Início", label: "Início", type: "date", required: true },
  { name: "Expiração", label: "Término", type: "date", required: true },
  {
    name: "Situação",
    label: "Situação registrada",
    options: ["Ativo", "Revogado", "Encerrado"],
    required: true,
    help: "Para encerrar antes do término, registre uma nova versão com Encerrado ou Revogado.",
  },
  {
    name: "Justificativa",
    label: "Finalidade e justificativa",
    type: "textarea",
    required: true,
    help: "Registro da Direção. Não é copiado para outras telas.",
  },
];
const when = (at: string) => {
  if (!at) return "Data não informada";
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return at;
  return (
    d.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" }) +
    " · " +
    d.toLocaleTimeString("pt-BR", {
      timeZone: "America/Fortaleza",
      hour: "2-digit",
      minute: "2-digit",
    })
  );
};
const fold = (t: string) =>
  t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
const period = (r: RecordData) =>
  (str(r["Início"]) ? dateLabel(str(r["Início"])) : "Início não informado") +
  " a " +
  (str(r["Expiração"])
    ? dateLabel(str(r["Expiração"]))
    : "término não registrado");
const tone = (p: ConcessionPhase) =>
  p === "Em vigor"
    ? "di-tone--primary"
    : p === "Programada"
      ? "di-tone--tertiary"
      : "da-tone--neutral";

export function DirectionAccess() {
  const { state } = usePortal();
  const { author } = useActingAuthor();
  const all = concessions(state);
  const [selected, setSelected] = useState("");
  const [phase, setPhase] = useState<"" | ConcessionPhase>("");
  const [role, setRole] = useState("");
  const [query, setQuery] = useState("");
  const [who, setWho] = useState("");
  const detailRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLElement>(null);

  const count = (p: ConcessionPhase) =>
    all.filter((c) => concessionPhase(c.record) === p).length;
  const roles = [
    ...new Set(all.map((c) => str(c.record.Papel)).filter(Boolean)),
  ].sort();
  const q = fold(query.trim());
  const rows = all.filter(
    (c) =>
      (!phase || concessionPhase(c.record) === phase) &&
      (!role || str(c.record.Papel) === role) &&
      (!q ||
        fold(
          [c.name, c.record.Papel, c.record.Escopo, c.record.Justificativa]
            .map(str)
            .join(" "),
        ).includes(q)),
  );
  const current = all.find((c) => c.key === selected);
  const reveal = (el: HTMLElement | null, scroll: boolean) =>
    requestAnimationFrame(() => {
      if (!el) return;
      if (scroll || window.matchMedia("(max-width: 850px)").matches)
        el.scrollIntoView({ block: "start" });
      el.focus({ preventScroll: true });
    });
  const choose = (key: string) => {
    setSelected(key);
    reveal(detailRef.current, false);
  };
  const newVersion = (c: Concession) => {
    setWho(c.name);
    reveal(formRef.current, true);
  };

  const name = who.trim();
  const existing = name ? data(state)["access:" + name] : undefined;
  const existingVersion = Number(
    (existing as RecordData | undefined)?.version || 0,
  );

  return (
    <div className="dg-page da-page">
      <header className="di-hero da-hero">
        <div>
          <p className="di-eyebrow">
            <span className="di-chip di-chip--primary">
              <Icon name="policy" size={14} />
              <span>Direção · Concessões extraordinárias</span>
            </span>
            <span className="di-chip di-chip--neutral">
              <Icon name="info" size={14} />
              <span>Demonstração sem autenticação</span>
            </span>
          </p>
          <h1 id="page-title" tabIndex={-1}>
            Governança de Acessos
          </h1>
          <p className="di-intro">
            Concessões extraordinárias definidas com finalidade,
            responsabilidade e limites claros.
          </p>
        </div>
        <div className="da-hero-action">
          <button
            type="button"
            className="da-primary"
            onClick={() => {
              setWho("");
              reveal(formRef.current, true);
            }}
          >
            <Icon name="add_circle" size={20} />
            Registrar concessão
          </button>
          <small>
            Registro demonstrativo de decisão. Não aplica permissão técnica.
          </small>
        </div>
      </header>
      <p className="di-notice">
        <Icon name="shield" size={18} />
        <span>
          Concessões desta sessão do navegador, com data de referência{" "}
          {dateLabel(today)}. O protótipo não tem autenticação nem controle de
          acesso no servidor: o escopo é um texto registrado e o Portal não
          aplica permissões.
        </span>
      </p>

      <section className="da-cards" aria-label="Panorama de concessões">
        {/* A4: título de seção para a hierarquia (h1 → h2 → h3), sem efeito visual. */}
        <h2 className="visually-hidden">Panorama de concessões</h2>
        <article className="di-card">
          <div className="di-card-head">
            <h3>Registradas</h3>
            <span className="di-card-icon" aria-hidden>
              <Icon name="inventory_2" size={20} />
            </span>
          </div>
          <p className="di-card-value">{all.length}</p>
          <div className="di-card-foot">
            <p>Uma por nome registrado</p>
          </div>
        </article>
        {PHASES.map((p) => (
          <article className="di-card" key={p}>
            <div className="di-card-head">
              <h3>{PLURAL[p]}</h3>
              <span className="di-card-icon" aria-hidden>
                <Icon
                  name={
                    p === "Em vigor"
                      ? "lock_open"
                      : p === "Programada"
                        ? "schedule"
                        : "lock"
                  }
                  size={20}
                />
              </span>
            </div>
            <p className="di-card-value">{count(p)}</p>
            <div className="di-card-foot">
              <p>Na data de referência</p>
            </div>
          </article>
        ))}
      </section>

      <div className="dg-layout">
        <section className="dg-list" aria-label="Concessões">
          <div className="dg-filters">
            <label className="dg-search">
              <Icon name="search" size={20} />
              <span className="visually-hidden">
                Buscar por pessoa, papel, escopo ou finalidade
              </span>
              <input
                type="search"
                value={query}
                placeholder="Buscar por pessoa, papel, escopo ou finalidade"
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <div
              className="dg-chips"
              role="group"
              aria-label="Situação na data de referência"
            >
              <button
                type="button"
                className="dg-chip"
                aria-pressed={phase === ""}
                onClick={() => setPhase("")}
              >
                Todas ({all.length})
              </button>
              {PHASES.map((p) => (
                <button
                  key={p}
                  type="button"
                  className="dg-chip"
                  aria-pressed={phase === p}
                  onClick={() => setPhase(p)}
                >
                  {PLURAL[p]} ({count(p)})
                </button>
              ))}
            </div>
            <label className="dg-select">
              <span>Papel</span>
              <select value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="">Todos</option>
                {roles.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
          </div>
          {rows.length ? (
            <ul className="dg-rows">
              {rows.map((c) => {
                const p = concessionPhase(c.record);
                return (
                  <li key={c.key}>
                    <button
                      type="button"
                      className="dg-row"
                      aria-pressed={c.key === selected}
                      data-concession={c.name}
                      onClick={() => choose(c.key)}
                    >
                      <span className="da-row-head">
                        <strong className="dg-row-title">{c.name}</strong>
                        <span className={`di-status ${tone(p)}`}>{p}</span>
                      </span>
                      <span className="dg-row-person">
                        {str(c.record.Papel) || "Papel não informado"}
                      </span>
                      <span className="da-row-scope">
                        {str(c.record.Escopo) || "Escopo não informado"}
                      </span>
                      <span className="da-row-foot">
                        <span>
                          <Icon name="calendar_today" size={16} />
                          {period(c.record)}
                        </span>
                        <span>
                          Registro: {str(c.record.author) || NO_AUTHOR}
                        </span>
                      </span>
                      {c.key === selected && (
                        <span className="dg-row-selected m-only">
                          Concessão selecionada · detalhes abaixo
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="dg-empty" role="status">
              <strong>Nenhuma concessão registrada</strong>
              <p>Não há concessões extraordinárias nesta seleção.</p>
            </div>
          )}
        </section>

        <div
          className="dg-detail"
          ref={detailRef}
          tabIndex={-1}
          aria-label="Concessão selecionada"
        >
          {current ? (
            <Detail c={current} onNewVersion={() => newVersion(current)} />
          ) : (
            <div className="dg-empty dg-empty--detail">
              <Icon name="touch_app" size={28} />
              <strong>Selecione uma concessão</strong>
              <p>
                Consulte sua finalidade, seu escopo, sua vigência e seu
                histórico.
              </p>
            </div>
          )}
        </div>
      </div>

      <section
        className="dg-card dg-decision da-form"
        aria-label="Registrar concessão"
        ref={formRef}
        tabIndex={-1}
      >
        <div className="dg-card-head">
          <span className="dg-card-icon" aria-hidden>
            <Icon name="edit_note" size={20} />
          </span>
          <h2>Registrar concessão</h2>
          {existingVersion > 0 && (
            <span className="dg-pill">Nova versão {existingVersion + 1}</span>
          )}
        </div>
        <label className="da-who">
          <span>Destinatário</span>
          <input
            value={who}
            onChange={(e) => setWho(e.target.value)}
            placeholder="Nome registrado da pessoa"
          />
          <small>
            Identificado só pelo nome: o Portal não tem cadastro docente nem
            identificador da pessoa (AUD-20). Nomes iguais formam o mesmo
            registro.
          </small>
        </label>
        {existingVersion > 0 && (
          <p className="dg-muted">
            <Icon name="history" size={14} />
            <span>
              Já existe concessão para este nome. O registro cria a versão{" "}
              {existingVersion + 1} e preserva as anteriores.
            </span>
          </p>
        )}
        <RecordForm
          key={"access:" + name + ":" + existingVersion}
          id={
            "institutional:access:" +
            name +
            ":" +
            str((existing as RecordData | undefined)?.version)
          }
          fields={FIELDS}
          submit="Registrar concessão"
          submitIcon="add_circle"
          reviewTitle={
            "Conferir concessão · destinatário: " +
            (name || "não informado") +
            " · registro de " +
            author
          }
          initial={{
            Papel: "Professor",
            Situação: "Ativo",
            ...Object.fromEntries(
              Object.entries((existing as RecordData | undefined) || {}).filter(
                ([, v]) => typeof v === "string",
              ),
            ),
          }}
          onSave={(s, v) => {
            if (v.Expiração < v.Início)
              throw Error("A expiração deve ocorrer após o início.");
            if (!name) throw Error("Informe o destinatário da concessão.");
            // CT-15: nova versão de concessão existente é decisão; a
            // diretora impedida recebe E-PERM (a consulta continua).
            if (existing) assertCanDecide(s, accessSubject(name), author);
            return saveRecord(s, "access:" + name, v, author, existing);
          }}
        />
        <p className="dg-muted">
          Registrado como {author}. Identificação demonstrativa, sem
          autenticação. A operação registra uma decisão institucional; não
          libera acesso.
        </p>
      </section>

      <section
        className="dg-card da-kinds"
        aria-label="Acessos e responsabilidades institucionais"
      >
        <div className="dg-card-head">
          <span className="dg-card-icon" aria-hidden>
            <Icon name="admin_panel_settings" size={20} />
          </span>
          <h2>Acessos e responsabilidades institucionais</h2>
        </div>
        <div className="da-kind-grid">
          <article>
            <h3>
              <Icon name="key" size={18} />
              Acesso extraordinário
            </h3>
            <p>
              Concessão excepcional registrada pela Direção nesta tela, com
              finalidade, escopo e vigência. Não transfere a titularidade da
              Jornada.
            </p>
          </article>
          <article>
            <h3>
              <Icon name="swap_horiz" size={18} />
              Substituição temporária
            </h3>
            <p>
              Atuação delimitada em aulas de um período. Registrada na
              Coordenação (C-14). Não transfere a titularidade.
            </p>
          </article>
          <article>
            <h3>
              <Icon name="published_with_changes" size={18} />
              Troca definitiva
            </h3>
            <p>
              Transfere a titularidade da Jornada a partir da data efetiva e
              preserva o histórico anterior. Registrada na Coordenação (C-14).
            </p>
          </article>
        </div>
        <PortalLink screen="C-14" className="dg-link">
          <Icon name="swap_horiz" size={20} />
          <span>
            <strong>Trocas e substituições na Coordenação (C-14)</strong>
            <small>
              A C-14 consulta estas concessões; a D-03 não cria transições.
            </small>
          </span>
          <Icon name="chevron_right" size={18} />
        </PortalLink>
      </section>
    </div>
  );
}

function Detail({
  c,
  onNewVersion,
}: {
  c: Concession;
  onNewVersion: () => void;
}) {
  const { state } = usePortal();
  const { author } = useActingAuthor();
  const r = c.record;
  const p = concessionPhase(r);
  const subject = accessSubject(c.name);
  const registered = str(r["Situação"]) || "Não informada";
  const related = allTransitions(state).filter(
    (t) => str(t.teacher) === c.name || str(t.previous) === c.name,
  );
  const history = c.versions.slice(1);
  return (
    <>
      <div className="dg-selected">
        <span className="dg-card-icon" aria-hidden>
          <Icon name="verified_user" size={20} />
        </span>
        <div>
          <p className="dg-eyebrow">
            Concessão · versão {str(r.version) || "1"}
            {r.at ? " · registrada em " + when(str(r.at)) : ""}
          </p>
          <h2 className="dg-selected-title">{c.name}</h2>
          <p className="dg-selected-chips">
            <span className={`di-status ${tone(p)}`}>{p}</span>
            <span className="di-status da-tone--neutral">
              {str(r.Papel) || "Papel não informado"}
            </span>
            <ImpedimentChips subject={subject} />
          </p>
        </div>
      </div>

      <section className="dg-card" aria-label="Identificação e finalidade">
        <div className="dg-card-head">
          <span className="dg-card-icon" aria-hidden>
            <Icon name="help" size={20} />
          </span>
          <h2>1. Identificação e finalidade</h2>
        </div>
        <dl className="dg-facts">
          <div>
            <dt>Destinatário</dt>
            <dd>{c.name} (nome registrado, sem cadastro docente)</dd>
          </div>
          <div>
            <dt>Papel</dt>
            <dd>{str(r.Papel) || "Não informado"}</dd>
          </div>
        </dl>
        <h3 className="dg-sub">Finalidade e justificativa registradas</h3>
        <p className="dg-narrative">
          {str(r.Justificativa) || "Sem justificativa registrada."}
        </p>
      </section>

      <section className="dg-card" aria-label="Escopo">
        <div className="dg-card-head">
          <span className="dg-card-icon" aria-hidden>
            <Icon name="tune" size={20} />
          </span>
          <h2>2. Escopo registrado</h2>
        </div>
        <p className="dg-narrative">
          {str(r.Escopo) || "Escopo não informado."}
        </p>
        <p className="dg-muted">
          <Icon name="info" size={14} />
          <span>
            Texto descritivo. O Portal não tem matriz de permissões por módulo e
            não aplica este escopo tecnicamente.
          </span>
        </p>
        {related.length > 0 && (
          <ul className="dg-links">
            {related.map((t) => {
              const j = personById(str(t.pid));
              return (
                <li key={str(t.id)}>
                  <PortalLink
                    screen="C-14"
                    params={{ j: str(t.pid) }}
                    className="dg-link"
                  >
                    <Icon name="swap_horiz" size={20} />
                    <span>
                      <strong>
                        {kindLabel(str(t.type))} na C-14
                        {j ? " · " + j.name + " · " + j.instrument : ""}
                      </strong>
                      <small>
                        Mesmo nome registrado; registro da Coordenação, não
                        alterado pela concessão.
                      </small>
                    </span>
                    <Icon name="chevron_right" size={18} />
                  </PortalLink>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="dg-card" aria-label="Vigência">
        <div className="dg-card-head">
          <span className="dg-card-icon" aria-hidden>
            <Icon name="date_range" size={20} />
          </span>
          <h2>3. Vigência</h2>
          <span className={`di-status ${tone(p)}`}>{p}</span>
        </div>
        <dl className="dg-facts">
          <div>
            <dt>Início</dt>
            <dd>
              {str(r["Início"]) ? dateLabel(str(r["Início"])) : "Não informado"}
            </dd>
          </div>
          <div>
            <dt>Término</dt>
            <dd>
              {noEnd(r) ? "Não registrado" : dateLabel(str(r["Expiração"]))}
            </dd>
          </div>
          <div>
            <dt>Situação registrada</dt>
            <dd>{registered}</dd>
          </div>
          <div>
            <dt>Na data de referência ({dateLabel(today)})</dt>
            <dd>{p}</dd>
          </div>
        </dl>
        <p className="dg-muted">
          <Icon name="event_repeat" size={14} />
          <span>
            Sem renovação automática.
            {noEnd(r)
              ? " Sem término registrado: não é considerada permanente."
              : ""}
          </span>
        </p>
      </section>

      <section className="dg-card" aria-label="Responsabilidade e histórico">
        <div className="dg-card-head">
          <span className="dg-card-icon" aria-hidden>
            <Icon name="history" size={20} />
          </span>
          <h2>4. Responsabilidade e histórico</h2>
        </div>
        <p className="dg-muted">
          <Icon name="badge" size={14} />
          <span>
            Versão vigente registrada por {str(r.author) || NO_AUTHOR} em{" "}
            {when(str(r.at))}.
          </span>
        </p>
        {history.length ? (
          <ol className="dg-timeline">
            {history.map((v, i) => (
              <li key={i} data-kind="direction">
                <p className="dg-tl-head">
                  <strong>Versão {str(v.version) || "anterior"}</strong>
                  <span>{when(str(v.at))}</span>
                </p>
                <p className="dg-tl-author">{str(v.author) || NO_AUTHOR}</p>
                <p>
                  {[str(v.Papel), str(v.Escopo), period(v), str(v["Situação"])]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="dg-muted">Nenhuma movimentação adicional registrada.</p>
        )}
        <PortalLink screen="D-04" className="dg-link">
          <Icon name="policy" size={20} />
          <span>
            <strong>Auditoria (D-04)</strong>
            <small>
              Cada versão também aparece na consulta da sessão. Não é auditoria
              imutável.
            </small>
          </span>
          <Icon name="chevron_right" size={18} />
        </PortalLink>
        <ImpededActionNotice
          subject={subject}
          action="Nova versão da concessão"
        />
        {canDecide(state, subject, author) && (
          <button
            type="button"
            className="da-secondary"
            onClick={onNewVersion}
          >
            <Icon name="edit_calendar" size={18} />
            Registrar nova versão (vigência, escopo ou situação)
          </button>
        )}
      </section>
      <ImpedimentPanel subject={subject} n={5} numbered="always" />
    </>
  );
}
