"use client";
/**
 * D-04 · Auditoria Institucional (composição Stitch final, desktop e mobile).
 *
 * Consulta, sem gravar nada, as duas fontes existentes
 * (`auditEntries` em `domain/institutional-overview.ts`): registros
 * institucionais versionados e eventos pedagógicos simples. Não é auditoria
 * imutável nem autenticada. Não há exportação (AUD-23), formulário, edição ou
 * correção de registros. Autoria ausente aparece como "Autoria não
 * informada" (AUD-22). Registros de formação mostram só metadados (decisão
 * E1); conteúdo restrito da D-02 e da D-03 só no detalhe. Desktop e mobile
 * leem a mesma lista e o mesmo registro selecionado.
 *
 * VT-19 (D-PD-06; EN-32): abaixo da consulta, o bloco "Eventos do Singular e
 * da C-03" lista os eventos referenciais da auditoria central (ato, data,
 * autoria e origem, sem conteúdo), com o caminho para a tela de origem. É
 * composição dentro da D-04, sem tela nova; a lista e o detalhe aprovados
 * não mudam.
 */
import { Dropdown } from "@/components/molecules/dropdown";
import { ScreenHero } from "./screen-hero";
import { useRef, useState } from "react";
import { usePortal } from "@/infrastructure/portal-provider";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { dateLabel } from "@/domain/selectors";
import { obj, str, today } from "@/domain/records";
import {
  auditEntries,
  changedFields,
  concessionPhase,
  recordFields,
  type AuditEntry,
} from "@/domain/institutional-overview";
import { CentralAuditBlock } from "./direction-controls";

const NO_AUTHOR = "Autoria não informada";
type Source = "" | "registro" | "evento";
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
const sourceLabel = (e: AuditEntry) =>
  e.source === "registro" ? "Registro institucional" : "Evento pedagógico";

export function DirectionAudit() {
  const { state } = usePortal();
  const all = auditEntries(state);
  const [selected, setSelected] = useState("");
  const [source, setSource] = useState<Source>("");
  const [kind, setKind] = useState("");
  const [query, setQuery] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const detailRef = useRef<HTMLDivElement>(null);

  const kinds = [...new Set(all.map((e) => e.origin.kind))].sort();
  const q = fold(query.trim());
  const rows = all.filter(
    (e) =>
      (!source || e.source === source) &&
      (!kind || e.origin.kind === kind) &&
      (!from || e.at.slice(0, 10) >= from) &&
      (!to || e.at.slice(0, 10) <= to) &&
      (!q ||
        fold(
          [e.title, e.subtitle, e.origin.area, e.author || NO_AUTHOR].join(" "),
        ).includes(q)),
  );
  // Sem escolha explícita, o registro mais recente da seleção fica aberto
  // (padrão do Stitch); desktop e mobile mostram o mesmo.
  const current = rows.find((e) => e.id === selected) || rows[0];
  const count = (s: Source) => all.filter((e) => !s || e.source === s).length;
  const choose = (id: string) => {
    setSelected(id);
    requestAnimationFrame(() => {
      const el = detailRef.current;
      if (!el) return;
      if (window.matchMedia("(max-width: 850px)").matches)
        el.scrollIntoView({ block: "start" });
      el.focus({ preventScroll: true });
    });
  };

  return (
    <div className="dg-page dz-page">
      <ScreenHero
        className="di-screen-hero"
        title="Auditoria Institucional"
        lead="Rastreabilidade das decisões e dos registros que sustentam a continuidade institucional."
      >
        <p className="di-eyebrow">
          <span className="di-chip di-chip--primary">
            <Icon name="policy" size={14} />
            <span>Direção · Registros e decisões</span>
          </span>
          <span className="di-chip di-chip--neutral">
            <Icon name="info" size={14} />
            <span>Demonstração sem autenticação</span>
          </span>
        </p>
            <p className="di-notice">
        <Icon name="shield" size={18} />
        <span>
          Consulta demonstrativa dos registros disponíveis no Portal. A
          auditoria institucional efetiva dependerá de autenticação, autorização
          e registro no servidor.
        </span>
      </p>
      </ScreenHero>

      <section className="dz-memory" aria-label="Memória e responsabilidade">
        <div>
          <p className="dz-memory-title">
            <Icon name="history_edu" size={18} />
            Memória e responsabilidade institucional
          </p>
          <p>
            Os registros ajudam a compreender decisões, preservar contextos e
            acompanhar a continuidade dos processos da Larmonia. Não são
            instrumento de avaliação individual.
          </p>
        </div>
        <blockquote>
          <Icon name="music_note" size={20} />
          <span>
            A música é o meio. O desenvolvimento humano é o propósito.
          </span>
        </blockquote>
      </section>

      <div className="dg-layout">
        <section className="dg-list" aria-label="Registros">
          <div className="dg-filters">
            <label className="dg-search">
              <Icon name="search" size={20} />
              <span className="visually-hidden">
                Buscar por registro, origem, Jornada ou autoria
              </span>
              <input
                type="search"
                value={query}
                placeholder="Buscar por registro, origem, Jornada ou autoria"
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <div className="dg-chips" role="group" aria-label="Fonte">
              {(
                [
                  ["", "Todos"],
                  ["registro", "Registros institucionais"],
                  ["evento", "Eventos pedagógicos"],
                ] as [Source, string][]
              ).map(([k, label]) => (
                <button
                  key={k || "todos"}
                  type="button"
                  className="dg-chip"
                  aria-pressed={source === k}
                  onClick={() => setSource(k)}
                >
                  {label} ({count(k)})
                </button>
              ))}
            </div>
            <Dropdown
              label="Tipo"
              icon="filter_list"
              value={kind}
              allValue=""
              onChange={setKind}
              options={[
                { value: "", label: "Todos os tipos" },
                ...kinds.map((x) => ({ value: x, label: x })),
              ]}
            />
            <div className="dz-dates">
              <label>
                <span>De</span>
                <input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                />
              </label>
              <label>
                <span>Até</span>
                <input
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                />
              </label>
            </div>
            <p className="dg-cut-note">
              Datas dos carimbos reais de cada registro, não da data de
              referência ({dateLabel(today)}).
            </p>
          </div>
          <p className="dz-count">
            {rows.length} {rows.length === 1 ? "registro" : "registros"} nesta
            consulta
          </p>
          {rows.length ? (
            <ul className="dg-rows">
              {rows.map((e) => (
                <li key={e.id}>
                  <button
                    type="button"
                    className="dg-row"
                    aria-pressed={current?.id === e.id}
                    data-entry={e.id}
                    onClick={() => choose(e.id)}
                  >
                    <span className="da-row-head">
                      <span
                        className={`di-status ${e.source === "registro" ? "di-tone--primary" : "di-tone--tertiary"}`}
                      >
                        {e.origin.kind}
                      </span>
                      <span className="dz-row-date">{when(e.at)}</span>
                    </span>
                    <strong className="dg-row-title">
                      {e.title}
                      {e.source === "registro" && " · versão " + e.version}
                    </strong>
                    {e.subtitle && (
                      <span className="da-row-scope">{e.subtitle}</span>
                    )}
                    <span className="da-row-foot">
                      <span>
                        <Icon name="person_outline" size={16} />
                        {e.author || NO_AUTHOR}
                      </span>
                      <span>
                        {e.source === "registro"
                          ? e.isCurrent
                            ? "Versão vigente"
                            : "Versão anterior"
                          : "Sem versões"}
                      </span>
                    </span>
                    {current?.id === e.id && (
                      <span className="dg-row-selected m-only">
                        Registro selecionado · detalhes abaixo
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="dg-empty" role="status">
              <strong>Nenhum registro nesta seleção</strong>
              <p>
                Não há registros ou eventos disponíveis no Portal para os
                filtros utilizados.
              </p>
            </div>
          )}
        </section>

        <div
          className="dg-detail"
          ref={detailRef}
          tabIndex={-1}
          aria-label="Registro selecionado"
        >
          {current ? (
            <Detail e={current} all={all} onSelect={choose} />
          ) : (
            <div className="dg-empty dg-empty--detail">
              <Icon name="touch_app" size={28} />
              <strong>Selecione um registro</strong>
              <p>
                Consulte sua origem, sua autoria, suas versões e seu histórico.
              </p>
            </div>
          )}
        </div>
      </div>
      <CentralAuditBlock />
    </div>
  );
}

function Detail({
  e,
  all,
  onSelect,
}: {
  e: AuditEntry;
  all: AuditEntry[];
  onSelect: (id: string) => void;
}) {
  const { state } = usePortal();
  const o = e.origin;
  const versions = all
    .filter((x) => x.source === "registro" && x.key === e.key)
    .sort((a, b) => b.version - a.version);
  const vigente = versions[0]?.record || {};
  const changes = changedFields(e.record, e.previous);
  const fields = recordFields(e.record);
  const support =
    e.key.startsWith("decision:") &&
    state.supports.find((s) => s.id === e.key.slice(9));
  return (
    <>
      <div className="dg-selected">
        <span className="dg-card-icon" aria-hidden>
          <Icon
            name={e.source === "registro" ? "inventory_2" : "event_note"}
            size={20}
          />
        </span>
        <div>
          <p className="dg-eyebrow">
            {sourceLabel(e)} ·{" "}
            {e.source === "registro"
              ? `versão ${e.version} de ${e.versions}${e.isCurrent ? " · vigente" : ""}`
              : "sem versões"}
          </p>
          <h2 className="dg-selected-title">{e.title}</h2>
          {e.subtitle && <p className="dz-sub">{e.subtitle}</p>}
        </div>
      </div>

      <section className="dg-card" aria-label="Identificação do registro">
        <div className="dg-card-head">
          <span className="dg-card-icon" aria-hidden>
            <Icon name="fingerprint" size={20} />
          </span>
          <h2>1. Identificação</h2>
        </div>
        <dl className="dg-facts">
          {/* B2.6: área da tela, distinta da origem institucional do ato. */}
          <div>
            <dt>Área do registro</dt>
            <dd>{o.area}</dd>
          </div>
          <div>
            <dt>Natureza do ato</dt>
            <dd>
              {e.act
                ? (e.act.nature || "Natureza não informada") +
                  (e.act.act !== e.act.nature ? " · " + e.act.act : "")
                : "Não classificada nesta etapa"}
            </dd>
          </div>
          <div>
            <dt>Origem institucional</dt>
            <dd>
              {e.act
                ? e.act.origin || "Origem não registrada"
                : "Não registrada neste tipo de registro"}
            </dd>
          </div>
          <div>
            <dt>Competência exercida</dt>
            <dd>
              {e.act ? e.act.competence : "Não registrada neste tipo de registro"}
            </dd>
          </div>
          <div>
            <dt>Data e hora do registro</dt>
            <dd>{when(e.at)}</dd>
          </div>
          <div>
            <dt>Autor registrado</dt>
            <dd>{e.author || NO_AUTHOR}</dd>
          </div>
          <div>
            <dt>Fonte</dt>
            <dd>
              {e.source === "registro"
                ? "Registro institucional versionado"
                : "Evento pedagógico simples"}
            </dd>
          </div>
        </dl>
        <p className="dg-muted">
          <Icon name="info" size={14} />
          <span>
            Autoria demonstrativa, gravada pelo navegador. Não é autoria
            autenticada.
          </span>
        </p>
      </section>

      <section className="dg-card" aria-label="Conteúdo registrado">
        <div className="dg-card-head">
          <span className="dg-card-icon" aria-hidden>
            <Icon name="subject" size={20} />
          </span>
          <h2>2. Conteúdo registrado</h2>
        </div>
        {o.content === "metadata" ? (
          <p className="dg-muted">
            <Icon name="lock" size={14} />
            <span>
              Conteúdo não exibido na D-04: registro de formação ou com dado
              pessoal. Consulte no módulo de origem, conforme o compartilhamento
              definido lá.
            </span>
          </p>
        ) : e.source === "evento" ? (
          <p className="dg-narrative">
            {e.text || "Sem descrição registrada."}
          </p>
        ) : fields.length ? (
          <dl className="dz-fields">
            {fields.map(([k, v]) => (
              <div
                key={k}
                data-restricted={o.restrictedFields.includes(k) || undefined}
              >
                <dt>
                  {k}
                  {o.restrictedFields.includes(k) && (
                    <span className="dz-restricted">Restrito à Direção</span>
                  )}
                </dt>
                <dd>{v || "Não informado"}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="dg-muted">Sem campos registrados.</p>
        )}
      </section>

      <section className="dg-card" aria-label="Alterações e versões">
        <div className="dg-card-head">
          <span className="dg-card-icon" aria-hidden>
            <Icon name="compare_arrows" size={20} />
          </span>
          <h2>3. Alterações e versões</h2>
          {e.source === "registro" && (
            <span className="dg-pill">
              {e.versions} {e.versions === 1 ? "versão" : "versões"}
            </span>
          )}
        </div>
        {e.source === "evento" ? (
          <p className="dg-muted">
            Evento simples: o Portal não guarda versões nem alterações deste
            tipo de registro.
          </p>
        ) : (
          <>
            {!Object.keys(e.previous).length ? (
              <p className="dg-muted">
                Registro original: não há versão anterior.
              </p>
            ) : o.content === "metadata" ? (
              <p className="dg-muted">
                {changes.length}{" "}
                {changes.length === 1 ? "campo alterado" : "campos alterados"}{" "}
                em relação à versão {Number(e.version) - 1}; conteúdo não
                exibido.
              </p>
            ) : changes.length ? (
              <ul className="dz-changes">
                {changes.map((c) => (
                  <li key={c.field}>
                    <strong>
                      {c.field}
                      {o.restrictedFields.includes(c.field) && (
                        <span className="dz-restricted">
                          Restrito à Direção
                        </span>
                      )}
                    </strong>
                    <span className="dz-before">
                      Antes: {c.before || "vazio"}
                    </span>
                    <span className="dz-after">
                      Depois: {c.after || "vazio"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="dg-muted">
                Nenhum campo mudou em relação à versão anterior.
              </p>
            )}
            <ol className="dg-timeline">
              {versions.map((v) => (
                <li
                  key={v.id}
                  data-kind={v.id === e.id ? "direction" : undefined}
                >
                  <p className="dg-tl-head">
                    <strong>
                      Versão {v.version}
                      {v.isCurrent ? " · vigente" : ""}
                      {v.version === 1 ? " · registro original" : ""}
                    </strong>
                    <span>{when(v.at)}</span>
                  </p>
                  <p className="dg-tl-author">{v.author || NO_AUTHOR}</p>
                  {v.id !== e.id && (
                    <button
                      type="button"
                      className="dz-link-button"
                      onClick={() => onSelect(v.id)}
                    >
                      Consultar esta versão
                    </button>
                  )}
                </li>
              ))}
            </ol>
          </>
        )}
      </section>

      <section
        className="dg-card"
        aria-label="Situação atual e encaminhamentos"
      >
        <div className="dg-card-head">
          <span className="dg-card-icon" aria-hidden>
            <Icon name="event_upcoming" size={20} />
          </span>
          <h2>4. Situação atual e encaminhamentos</h2>
        </div>
        {e.key.startsWith("decision:") ? (
          <dl className="dg-facts">
            <div>
              <dt>Situação do pedido</dt>
              <dd>{support ? support.state : "Pedido não encontrado"}</dd>
            </div>
            <div>
              <dt>Responsável pela continuidade</dt>
              <dd>
                {str(vigente["Responsável pela continuidade"]) ||
                  "Não informado"}
              </dd>
            </div>
            <div>
              <dt>Próxima revisão</dt>
              <dd>
                {str(vigente["Próxima revisão"])
                  ? dateLabel(str(vigente["Próxima revisão"]))
                  : "Não informada"}
              </dd>
            </div>
            <div>
              <dt>Encaminhamento</dt>
              <dd>{str(vigente["Compartilhamento"]) || "Não informado"}</dd>
            </div>
          </dl>
        ) : e.key.startsWith("access:") ? (
          <dl className="dg-facts">
            <div>
              <dt>Situação na data de referência</dt>
              <dd>{concessionPhase(obj(vigente))}</dd>
            </div>
            <div>
              <dt>Vigência registrada</dt>
              <dd>
                {(str(vigente["Início"])
                  ? dateLabel(str(vigente["Início"]))
                  : "Início não informado") +
                  " a " +
                  (str(vigente["Expiração"])
                    ? dateLabel(str(vigente["Expiração"]))
                    : "término não registrado")}
              </dd>
            </div>
          </dl>
        ) : e.source === "registro" ? (
          <p className="dg-muted">
            Versão vigente: {versions[0]?.version}. Nenhum encaminhamento
            estruturado neste tipo de registro.
          </p>
        ) : (
          <p className="dg-muted">
            Nenhum encaminhamento registrado neste tipo de evento.
          </p>
        )}
        {o.screen && (
          <PortalLink screen={o.screen} params={o.params} className="dg-link">
            <Icon name="open_in_new" size={20} />
            <span>
              <strong>Consultar na tela de origem</strong>
              <small>{o.area}</small>
            </span>
            <Icon name="chevron_right" size={18} />
          </PortalLink>
        )}
        {e.source === "evento" && e.members.length === 1 && (
          <PortalLink
            screen="C-05"
            params={{ j: e.members[0] }}
            className="dg-link"
          >
            <Icon name="route" size={20} />
            <span>
              <strong>Jornada na Coordenação (C-05)</strong>
              <small>{e.subtitle}</small>
            </span>
            <Icon name="chevron_right" size={18} />
          </PortalLink>
        )}
        <p className="dg-muted">
          <Icon name="block" size={14} />
          <span>
            A D-04 só consulta: não registra decisões, não altera concessões nem
            corrige registros históricos.
          </span>
        </p>
      </section>
    </>
  );
}
