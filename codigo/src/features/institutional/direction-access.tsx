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
 *
 * F2 (10/12/2026): `GET /api/direcao/concessoes/` (só a Direção). Cada
 * concessão é o histórico de versões do servidor, com beneficiário
 * identificado (profissional com conta; homônimos separados, DI-07). Nova
 * concessão: `POST /api/direcao/concessoes/`; nova versão:
 * `POST …/{id}/versao/` (versão esperada; impedida não decide, CT-15);
 * impedimento: `POST …/{id}/impedimento/`. As gravações são recusadas pelo
 * servidor até a validação jurídica (C-01). Datas pelo hoje do servidor.
 */
import { useRef, useState } from "react";
import { enviarApi, novaChave, useLeitura } from "@/infrastructure/api-portal";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { EsperaServidor } from "@/features/professor/servidor";
import {
  concessaoComoConcession,
  concessaoParaEnvio,
  type ConcessaoServidor,
  type ConcessoesServidor,
} from "@/domain/direcao-servidor";
import {
  ChipsImpedimento,
  DecisaoIndisponivel,
  PainelImpedimento,
} from "./direcao-servidor";
import { RankedBars, SegmentedBar } from "@/components/organisms/charts";
import {
  ChartCard,
  Fact,
  kindColor,
  Kpi,
  screenName,
  SectionHead,
  SheetTitle,
} from "./direction-light";
import {
  RecordForm,
  type FormField,
  type FormSection,
} from "@/components/organisms/record-form";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { dateLabel } from "@/domain/selectors";
import { str, today, type RecordData } from "@/domain/records";
import {
  concessionPhase as phaseOn,
  noEnd,
  type Concession as ConcessionBase,
  type ConcessionPhase,
} from "@/domain/institutional-overview";

type Concession = ConcessionBase & { servidor: ConcessaoServidor };
import { Dropdown } from "@/components/molecules/dropdown";
import { AdjustFilters } from "@/components/molecules/adjust-filters";
import { ScreenHero } from "./screen-hero";

const NO_AUTHOR = "Autoria não informada";
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
const PHASES: ConcessionPhase[] = [
  "Solicitada",
  "Em vigor",
  "Programada",
  "Recusada",
  "Encerrada",
];
const PLURAL: Record<ConcessionPhase, string> = {
  Solicitada: "Solicitadas",
  "Em vigor": "Em vigor",
  Programada: "Programadas",
  Recusada: "Recusadas",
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
const G_ROLE = "Papel e escopo";
const G_TIME = "Vigência";
const G_WHY = "Situação e finalidade";
const FIELDS: FormField[] = [
  {
    name: "Papel",
    label: "Papel",
    options: ROLES,
    required: true,
    group: G_ROLE,
  },
  {
    name: "Escopo",
    label: "Escopo registrado",
    type: "text",
    required: true,
    help: "Texto descritivo dos limites. Não aplica permissão técnica.",
    group: G_ROLE,
  },
  {
    name: "Início",
    label: "Início",
    type: "date",
    required: true,
    group: G_TIME,
  },
  {
    name: "Expiração",
    label: "Término",
    type: "date",
    required: true,
    group: G_TIME,
  },
  {
    name: "Situação",
    label: "Situação registrada",
    options: ["Ativo", "Revogado", "Encerrado"],
    required: true,
    help: "Para encerrar antes do término, registre uma nova versão com Encerrado ou Revogado.",
    group: G_WHY,
  },
  {
    name: "Justificativa",
    label: "Finalidade e justificativa",
    type: "textarea",
    required: true,
    help: "Registro da Direção. Não é copiado para outras telas.",
    group: G_WHY,
  },
];
const SECTIONS: Record<string, FormSection> = {
  [G_ROLE]: { title: G_ROLE, number: 2 },
  [G_TIME]: {
    title: G_TIME,
    number: 3,
    lead: "Sem renovação automática: a concessão termina na data registrada.",
  },
  [G_WHY]: { title: G_WHY, number: 4 },
};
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
/** Ícone de cada papel (lista e detalhe). */
const ROLE_ICON: Record<string, string> = {
  Professor: "school",
  "Professor substituto": "swap_horiz",
  "Apoio autorizado": "handshake",
  Atendimento: "support_agent",
  Técnico: "build",
  Coordenação: "groups",
  Direção: "account_balance",
};
const roleIcon = (r: string) => ROLE_ICON[r] || "badge";
const PHASE_ICON: Record<ConcessionPhase, string> = {
  Solicitada: "pending_actions",
  "Em vigor": "check_circle",
  Programada: "schedule",
  Recusada: "cancel",
  Encerrada: "do_not_disturb_on",
};

export function DirectionAccess() {
  const leitura = useLeitura<ConcessoesServidor>("/api/direcao/concessoes/");
  const pessoas = useLeitura<{ id: string; nome: string }[]>("/api/direcao/profissionais/");
  const hoje = useHojeServidor()?.iso ?? today;
  const chave = useRef(novaChave());
  const [selected, setSelected] = useState("");
  const [phase, setPhase] = useState<"" | ConcessionPhase>("");
  const [role, setRole] = useState("");
  const [query, setQuery] = useState("");
  const [who, setWho] = useState("");
  const detailRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLElement>(null);
  const espera = EsperaServidor({
    leituras: [leitura, pessoas],
    title: "Governança de Acessos",
    label: "Carregando as concessões",
    profile: "direcao",
  });
  if (espera) return espera;
  const dados = leitura.dados!;
  const all: Concession[] = dados.concessoes.map(concessaoComoConcession);
  // Situação na data de hoje do servidor (mesma regra de `concessionPhase`).
  const concessionPhase = (r: RecordData) => phaseOn(r, hoje);
  const author = dados.diretoras.find((d) => d.id === dados.eu)?.nome || "Direção";
  const destinatarios = (pessoas.dados ?? []).filter((x) => x.id !== dados.eu);

  const count = (p: ConcessionPhase) =>
    all.filter((c) => concessionPhase(c.record) === p).length;
  const roles = [
    ...new Set(all.map((c) => str(c.record.Papel)).filter(Boolean)),
  ].sort();
  const byRole = roles
    .map((r) => ({
      label: r,
      value: all.filter((c) => str(c.record.Papel) === r).length,
    }))
    .sort((a, b) => b.value - a.value);
  const noEndCount = all.filter(
    (c) => concessionPhase(c.record) === "Em vigor" && noEnd(c.record),
  ).length;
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
      if (el.classList.contains("dg-detail")) el.scrollTop = 0;
      if (scroll || window.matchMedia("(max-width: 1150px)").matches)
        el.scrollIntoView({ block: "start" });
      el.focus({ preventScroll: true });
    });
  const choose = (key: string) => {
    setSelected(key);
    reveal(detailRef.current, false);
  };
  // `who`: "v:<concessão>" para nova versão ou o profissional da nova concessão.
  const newVersion = (c: Concession) => {
    setWho("v:" + c.servidor.id);
    reveal(formRef.current, true);
  };

  const alvo = who.startsWith("v:")
    ? all.find((c) => c.servidor.id === who.slice(2))
    : undefined;
  const destinatario = alvo ? undefined : destinatarios.find((x) => x.id === who);
  const name = alvo?.name ?? destinatario?.nome ?? "";
  const existing = alvo?.record;
  const existingVersion = alvo ? alvo.servidor.versao : 0;

  return (
    <div className="dg-page da-page dv">
      <ScreenHero
        className="di-screen-hero dv-hero"
        title="Governança de Acessos"
        lead="Concessões extraordinárias definidas com finalidade, responsabilidade e limites claros."
      >
        <p className="dv-hero-period">
          <Icon name="policy" size={16} />
          <span>Direção · Concessões extraordinárias</span>
        </p>
        <div className="tv-welcome-actions dv-hero-actions">
          <button
            type="button"
            className="tv-btn tv-btn-primary"
            onClick={() => {
              setWho("");
              reveal(formRef.current, true);
            }}
          >
            <Icon name="add_circle" size={18} />
            Registrar concessão
          </button>
        </div>
        <p className="dv-hero-note">
          <Icon name="info" size={16} />
          <span>
            Registro de decisão: o Portal não aplica permissão técnica.
          </span>
        </p>
      </ScreenHero>

      <section className="dv-kpis" aria-label="Panorama de concessões">
        {/* A4: título de seção para a hierarquia (h1 → h2 → h3), sem efeito visual. */}
        <h2 className="visually-hidden">Panorama de concessões</h2>
        <Kpi
          icon="inventory_2"
          tone="blue"
          value={all.length}
          label={
            all.length === 1 ? "Concessão registrada" : "Concessões registradas"
          }
          note="Cada uma com suas versões"
        />
        <Kpi
          icon="lock_open"
          tone="green"
          value={count("Em vigor")}
          label="Em vigor"
          note={
            noEndCount
              ? plural(
                  noEndCount,
                  "sem término registrado",
                  "sem término registrado",
                )
              : "Na data de referência"
          }
        />
        <Kpi
          icon="schedule"
          tone="yellow"
          value={count("Programada")}
          label={count("Programada") === 1 ? "Programada" : "Programadas"}
          note="Começam depois da data de referência"
        />
        <Kpi
          icon="lock"
          tone="coral"
          value={count("Encerrada")}
          label={count("Encerrada") === 1 ? "Encerrada" : "Encerradas"}
          note="Término passado, encerradas ou revogadas"
        />
      </section>

      <section className="dv-section" aria-labelledby="da-charts">
        <SectionHead
          id="da-charts"
          icon="bar_chart"
          tone="blue"
          title="Como estão as concessões"
        />
        <div className="dv-charts">
          <ChartCard
            id="da-ch-role"
            tone="blue"
            title="Concessões por papel"
            sub={plural(
              all.length,
              "concessão registrada",
              "concessões registradas",
            )}
          >
            {byRole.length ? (
              <RankedBars
                caption="Concessões por papel"
                data={byRole}
                tone="blue"
              />
            ) : (
              <p className="dv-chart-empty">Nenhuma concessão registrada.</p>
            )}
          </ChartCard>
          <ChartCard
            id="da-ch-phase"
            tone="green"
            title="Situação na data de referência"
            sub="Em vigor, programadas e encerradas"
          >
            {all.length ? (
              <SegmentedBar
                percent={false}
                caption="Concessões por situação na data de referência"
                data={[
                  { key: "vigor", label: "Em vigor", value: count("Em vigor") },
                  {
                    key: "programada",
                    label: "Programadas",
                    value: count("Programada"),
                  },
                  {
                    key: "encerrada",
                    label: "Encerradas",
                    value: count("Encerrada"),
                  },
                ]}
              />
            ) : (
              <p className="dv-chart-empty">Nenhuma concessão registrada.</p>
            )}
          </ChartCard>
        </div>
      </section>

      <section
        className="dv-board au-board tone-coral"
        aria-labelledby="da-list-title"
      >
        <div className="dv-board-head au-head">
          <div className="au-head-row">
            <SectionHead
              id="da-list-title"
              icon="key"
              tone="coral"
              title="Concessões"
              count={rows.length}
              countLabel={rows.length === 1 ? "concessão" : "concessões"}
            />
          </div>
          <div className="au-tools ct-adjust-host">
            <label className="dg-search au-search">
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
            <AdjustFilters id="da-adjust">
              <Dropdown
                label="Situação"
                icon="tune"
                keepMounted
                value={phase}
                allValue=""
                onChange={setPhase}
                options={[
                  { value: "" as const, label: `Todas (${all.length})` },
                  ...PHASES.map((p) => ({
                    value: p,
                    label: `${PLURAL[p]} (${count(p)})`,
                  })),
                ]}
              />
              <Dropdown
                label="Papel"
                icon="badge"
                value={role}
                allValue=""
                onChange={setRole}
                options={[
                  { value: "", label: "Todos os papéis" },
                  ...roles.map((x) => ({ value: x, label: x })),
                ]}
              />
            </AdjustFilters>
          </div>
        </div>
        <div className="dg-layout dv-board-body au-body">
          <section
            className="dg-list au-list au-timeline"
            aria-label="Concessões"
          >
            {rows.length ? (
              PHASES.map((ph) => ({
                ph,
                items: rows.filter((c) => concessionPhase(c.record) === ph),
              }))
                .filter((g) => g.items.length)
                .map((g) => (
                  <div className="au-tl-day" key={g.ph}>
                    <h3 className="au-tl-date" data-phase={g.ph}>
                      <Icon name={PHASE_ICON[g.ph]} size={14} />
                      {PLURAL[g.ph]} · {g.items.length}
                    </h3>
                    <ol className="au-tl">
                      {g.items.map((c) => {
                        const p = concessionPhase(c.record);
                        const papel = str(c.record.Papel);
                        return (
                          <li key={c.key}>
                            <button
                              type="button"
                              className="au-tl-item"
                              data-kc={kindColor(papel || "Concessão")}
                              aria-pressed={c.key === selected}
                              data-concession={c.name}
                              onClick={() => choose(c.key)}
                            >
                              <span className="au-tl-icon" aria-hidden>
                                <Icon name={roleIcon(papel)} size={20} />
                              </span>
                              <span className="au-tl-card">
                                <span className="au-tl-top">
                                  <span className="au-tl-kind">
                                    {papel || "Papel não informado"}
                                  </span>
                                  <span className="au-phase" data-phase={p}>
                                    {p}
                                  </span>
                                  {p === "Em vigor" && noEnd(c.record) && (
                                    <span className="au-warn">
                                      <Icon name="warning" size={14} />
                                      Sem término registrado
                                    </span>
                                  )}
                                </span>
                                <strong className="au-tl-title">
                                  {c.name}
                                </strong>
                                <span className="au-tl-scope">
                                  {str(c.record.Escopo) ||
                                    "Escopo não informado"}
                                </span>
                                <span className="au-tl-meta">
                                  <Icon name="calendar_today" size={14} />
                                  {period(c.record)}
                                  <span aria-hidden>·</span>
                                  <Icon name="edit_note" size={14} />
                                  Registro: {str(c.record.author) || NO_AUTHOR}
                                </span>
                              </span>
                              {c.key === selected && (
                                <span className="visually-hidden">
                                  Concessão selecionada · detalhes abaixo
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ))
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
              <Detail
                c={current}
                today={hoje}
                diretoras={dados.diretoras}
                eu={dados.eu}
                onNewVersion={() => newVersion(current)}
                onChange={leitura.recarregar}
              />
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
      </section>

      <section
        className="dv-form da-form pz-form"
        aria-label="Registrar concessão"
        ref={formRef}
        tabIndex={-1}
      >
        <div className="dv-form-head">
          <span className="dv-form-icon" aria-hidden>
            <Icon name="key" size={24} />
          </span>
          <div className="dv-form-title">
            <h2>Registrar concessão</h2>
            <p>
              Registra uma decisão institucional com finalidade, escopo e
              vigência. Não libera acesso no Portal.
            </p>
          </div>
          {existingVersion > 0 && (
            <span className="dv-chip" data-tone="yellow">
              Nova versão {existingVersion + 1}
            </span>
          )}
        </div>
        <div className="dv-form-who">
          <span className="lp-form-num" aria-hidden>
            1
          </span>
          <label className="da-who">
            <span>Destinatário</span>
            {alvo ? (
              <input value={alvo.name} readOnly />
            ) : (
              <select value={who} onChange={(e) => setWho(e.target.value)}>
                <option value="">Escolha o profissional</option>
                {destinatarios.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.nome}
                  </option>
                ))}
              </select>
            )}
            <small>
              Profissional com conta no Portal, pelo identificador (homônimos
              separados, DI-07). A própria diretora não recebe concessão.
            </small>
          </label>
          {existingVersion > 0 && (
            <p className="dg-muted">
              <Icon name="history" size={14} />
              <span>
                Nova versão desta concessão: o registro cria a versão{" "}
                {existingVersion + 1} e preserva as anteriores.{" "}
                <button
                  type="button"
                  className="lq-link"
                  onClick={() => setWho("")}
                >
                  Registrar outra concessão
                </button>
              </span>
            </p>
          )}
        </div>
        <RecordForm
          variant="stitch"
          sections={SECTIONS}
          key={"access:" + who + ":" + existingVersion}
          id={
            "institutional:access:" +
            (alvo ? alvo.servidor.id : who) +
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
          validate={(v) =>
            (v["Expiração"] ?? "") < (v["Início"] ?? "")
              ? "A expiração deve ocorrer após o início."
              : !name
                ? "Informe o destinatário da concessão."
                : ""
          }
          onSubmit={async (v) => {
            // CT-15 e DI-07 (pendências 2 e 5): nova concessão nasce como
            // Solicitada (para aprovação por outra diretora); nova versão
            // altera uma concessão já decidida.
            if (alvo)
              await enviarApi(`/api/direcao/concessoes/${alvo.servidor.id}/versao/`, {
                chaveOperacao: chave.current,
                versaoEsperada: alvo.servidor.versao,
                ...concessaoParaEnvio(v),
              });
            else
              await enviarApi("/api/concessoes/solicitar/", {
                chaveOperacao: chave.current,
                beneficiarioId: who,
                ...concessaoParaEnvio(v),
              });
            chave.current = novaChave();
          }}
          onSaved={() => {
            setWho("");
            leitura.recarregar();
          }}
        />
        <p className="dv-form-foot">
          <Icon name="person" size={16} />
          <span>Registrado como {author}.</span>
        </p>
      </section>
    </div>
  );
}

function Detail({
  c,
  today,
  diretoras,
  eu,
  onNewVersion,
  onChange,
}: {
  c: Concession;
  /** Hoje do servidor. */
  today: string;
  diretoras: { id: string; nome: string }[];
  eu: string;
  onNewVersion: () => void;
  onChange: () => void;
}) {
  const r = c.record;
  const p = phaseOn(r, today);
  const alvo = { ...c.servidor, diretoras, eu };
  const registered = str(r["Situação"]) || "Não informada";
  const history = c.versions.slice(1);
  const papel = str(r.Papel);
  const versions = [r, ...history];
  return (
    <article className="au-sheet" data-kc={kindColor(papel || "Concessão")}>
      <header className="dg-selected au-sheet-head">
        <p className="au-eyebrow">
          <span className="au-dot" aria-hidden />
          Concessão · versão {str(r.version) || "1"}
          {r.at ? " · registrada em " + when(str(r.at)) : ""}
        </p>
        <h2 className="dg-selected-title">{c.name}</h2>
        <p className="au-chips">
          <span className="au-phase" data-phase={p}>
            {p}
          </span>
          <span className="au-tl-kind">{papel || "Papel não informado"}</span>
          <ChipsImpedimento
            impedidas={alvo.impedimentos.length}
            situacaoInstitucional={alvo.situacaoInstitucional}
            total={diretoras.length}
          />
        </p>
      </header>

      <section className="au-block" aria-label="Identificação e vigência">
        <SheetTitle icon="fingerprint" tone="blue">
          Identificação e vigência
        </SheetTitle>
        <dl className="au-facts">
          <Fact icon="person_outline" tone="blue" label="Destinatário">
            {c.name}
          </Fact>
          <Fact icon={roleIcon(papel)} tone="orange" label="Papel">
            {papel || "Não informado"}
          </Fact>
          <Fact icon="flag" tone="coral" label="Situação registrada">
            {registered}
          </Fact>
          {c.servidor.solicitante && (
            <Fact icon="person_add" tone="blue" label="Solicitante">
              {c.servidor.solicitante.nome}
            </Fact>
          )}
          <Fact icon="verified_user" tone="green" label="Aprovador">
            {c.servidor.aprovador
              ? c.servidor.aprovador.nome
              : p === "Solicitada"
                ? "Pendente de decisão por outra diretora"
                : str(r.author) || NO_AUTHOR}
          </Fact>
          <Fact icon="play_circle" tone="green" label="Início">
            {str(r["Início"]) ? dateLabel(str(r["Início"])) : "Não informado"}
          </Fact>
          <Fact icon="stop_circle" tone="yellow" label="Término">
            {noEnd(r) ? "Não registrado" : dateLabel(str(r["Expiração"]))}
          </Fact>
          <Fact
            icon="today"
            tone="olive"
            label={`Na data de referência (${dateLabel(today)})`}
          >
            {p}
          </Fact>
        </dl>
        <p className="au-note">
          <Icon name="info" size={14} />
          <span>
            Destinatário identificado pelo profissional com conta no Portal.
            Sem renovação automática.
            {noEnd(r)
              ? " Sem término registrado: não é considerada permanente."
              : ""}
          </span>
        </p>
      </section>

      <section className="au-block" aria-label="Escopo e finalidade">
        <SheetTitle icon="article" tone="green">
          Escopo e finalidade
        </SheetTitle>
        <div className="au-doc">
          <dl className="au-doc-long">
            <div>
              <dt>Escopo registrado</dt>
              <dd>{str(r.Escopo) || "Escopo não informado."}</dd>
            </div>
            <div>
              <dt>Finalidade e justificativa</dt>
              <dd>{str(r.Justificativa) || "Sem justificativa registrada."}</dd>
            </div>
          </dl>
          <p className="au-note">
            <Icon name="info" size={14} />
            <span>
              Texto registrado como decisão. A matriz de escopos e operações da
              DI-07 ainda não foi definida; um texto livre não amplia acesso.
            </span>
          </p>
        </div>
      </section>

      <section className="au-block" aria-label="Responsabilidade e histórico">
        <SheetTitle icon="history" tone="orange">
          Histórico
          <span className="au-badge">{versions.length}</span>
        </SheetTitle>
        <ol className="au-versions">
          {versions.map((v, i) => (
            <li key={i} aria-current={i === 0 || undefined}>
              <span className="au-v-dot" aria-hidden />
              <span className="au-v-main">
                <strong>
                  Versão {str(v.version) || (i ? "anterior" : "1")}
                  {i === 0 ? " · vigente" : ""}
                </strong>
                <span>
                  {str(v.author) || NO_AUTHOR} · {when(str(v.at))}
                </span>
                {i > 0 && (
                  <span>
                    {[
                      str(v.Papel),
                      str(v.Escopo),
                      period(v),
                      str(v["Situação"]),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ol>
        <div className="au-links">
          <PortalLink screen="D-04" className="au-link">
            <Icon name="policy" size={18} />
            <span>{screenName("D-04")}</span>
            <small>Cada versão também aparece na consulta</small>
          </PortalLink>
        </div>
        {p === "Solicitada" ? (
          <ApprovalPanel c={c} onDone={onChange} />
        ) : (
          <>
            <DecisaoIndisponivel sit={alvo} action="Nova versão da concessão" />
            {p !== "Recusada" && (
              <>
                {alvo.podeDecidir && (
                  <button type="button" className="da-secondary" onClick={onNewVersion}>
                    <Icon name="edit_calendar" size={18} />
                    Registrar nova versão (vigência, escopo ou situação)
                  </button>
                )}
              </>
            )}
          </>
        )}
      </section>
      <PainelImpedimento
        sit={alvo}
        rota={`/api/direcao/concessoes/${c.servidor.id}/impedimento/`}
        id={"access:" + c.servidor.id}
        n={5}
        numbered="always"
        onDone={onChange}
      />
    </article>
  );
}

function ApprovalPanel({ c, onDone }: { c: Concession; onDone: () => void }) {
  const [justificativa, setJustificativa] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState<"aprovar" | "recusar" | null>(null);
  const chave = useRef(novaChave());

  if (!c.servidor.podeAprovar) {
    return (
      <div className="dc-unavailable" role="note" data-unavailable="Decisão da concessão">
        <Icon name="block" size={20} />
        <div>
          <strong>Aprovação ou recusa indisponível</strong>
          <p>
            {c.servidor.motivoSemAprovacao ||
              "Esta solicitação precisa ser decidida por outra integrante da Direção."}
          </p>
        </div>
      </div>
    );
  }

  const decidir = async (decisao: "aprovar" | "recusar") => {
    const texto = justificativa.trim();
    if (!texto) {
      setErro("Informe a justificativa da decisão.");
      return;
    }
    setErro("");
    setEnviando(decisao);
    try {
      await enviarApi(`/api/direcao/concessoes/${c.servidor.id}/decisao/`, {
        chaveOperacao: chave.current,
        versaoEsperada: c.servidor.versao,
        decisao,
        justificativa: texto,
      });
      chave.current = novaChave();
      setJustificativa("");
      onDone();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível registrar a decisão.");
    } finally {
      setEnviando(null);
    }
  };

  return (
    <div className="au-doc">
      <label className="da-who">
        <span>Justificativa da decisão (aprovar ou recusar)</span>
        <textarea
          rows={3}
          value={justificativa}
          placeholder="Registre o fundamento institucional para aprovar ou recusar esta solicitação."
          onChange={(e) => setJustificativa(e.target.value)}
        />
      </label>
      {erro && (
        <p className="au-warn" role="alert">
          <Icon name="error" size={14} />
          <span>{erro}</span>
        </p>
      )}
      <div className="tv-welcome-actions">
        <button
          type="button"
          className="tv-btn tv-btn-primary"
          disabled={enviando !== null}
          onClick={() => decidir("aprovar")}
        >
          <Icon name="check_circle" size={18} />
          {enviando === "aprovar" ? "Aprovando…" : "Aprovar concessão"}
        </button>
        <button
          type="button"
          className="da-secondary"
          disabled={enviando !== null}
          onClick={() => decidir("recusar")}
        >
          <Icon name="cancel" size={18} />
          {enviando === "recusar" ? "Recusando…" : "Recusar concessão"}
        </button>
      </div>
    </div>
  );
}
