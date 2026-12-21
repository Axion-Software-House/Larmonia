"use client";
/**
 * C-14 · Trocas e Substituições no padrão leve (10/12/2026), irmã da C-07 à
 * C-13: painel com a logo, quatro números, gráficos, transições em linhas de
 * passagem (quem entrega → quem recebe), a transição aberta em modo de
 * leitura e o registro de nova transição num modal sempre montado, aberto
 * pela URL. Estilos em `sw-coordenacao-trocas.css`. Organiza as mudanças de responsabilidade das Jornadas: substituição
 * temporária (não transfere a titularidade e expira no término) e troca
 * definitiva (transfere a titularidade a partir da data efetiva). O acesso
 * extraordinário é competência da Direção (D-03): a C-14 só consulta.
 *
 * Fonte e formulário: `coordination.transitions`, gravados pelo formulário
 * `transition:<jornada>` (mesma estrutura, campos aditivos `reason`, `author`
 * e `pending`). A titularidade é lida da regra única `currentTeacher`.
 */
import { useState, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { occurrences } from "@/data/catalog";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { enviarApi, limparCacheLeituras, novaChave } from "@/infrastructure/api-portal";
import { useDraft } from "@/infrastructure/use-draft";
import { pageSlice, searchText } from "@/domain/collections";
import { dateLabel } from "@/domain/selectors";
import {
  list,
  obj,
  str,
  stamp,
  today,
  uid,
} from "@/domain/records";
import { currentTeacher } from "@/domain/people";
import {
  DEFINITIVE,
  KINDS,
  STATUSES,
  SUBSTITUTION,
  kindLabel,
  overlapping,
  pendingFor,
  statusOf,
  transitionsOfJourney,
} from "@/domain/transitions";
export { statusOf };
import type {
  JornadaCoordenacaoServidor,
  ProfessorCoordenacaoServidor,
  TransicaoCoordenacaoServidor,
} from "@/domain/coordenacao-servidor";
import {
  useJornadaDetalheCoordenacao,
  useJornadasCoordenacao,
  useMomentoDaJornada,
  useProfessoresCoordenacao,
  useTransicoesCoordenacao,
} from "./servidor";
import { RecordForm, type Values } from "@/components/organisms/record-form";
import { type Person, type PortalState } from "@/domain/models";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import { ScreenHero } from "@/features/institutional/screen-hero";
import { Modal } from "@/components/organisms/modal";
import { initials } from "@/components/atoms/initials";
import {
  DonutChart,
  StageBars,
  type StageStep,
} from "@/components/organisms/charts";
import {
  ChartCard,
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import { hrefFor } from "@/domain/navigation";
import { momentLabels } from "@/data/catalog";
import { AdjustPills, Pages, Pill } from "./registry-ui";

const OTHER = "Outro professor (informar o nome)";
const initial = {
  query: "",
  kind: "Todos",
  status: "Todas",
  teacher: "Todos",
  page: 1,
};
/** Cor, ícone e explicação de cada situação da transição. */
const STATUS_LOOK: Record<string, { tone: Tone; icon: string; hint: string }> =
  {
    "Em vigor": {
      tone: "blue",
      icon: "sync",
      hint: "Substituto conduzindo as aulas do período",
    },
    Programada: {
      tone: "yellow",
      icon: "event_upcoming",
      hint: "Começa numa data futura",
    },
    Efetivada: {
      tone: "green",
      icon: "task_alt",
      hint: "Titularidade transferida",
    },
    Encerrada: {
      tone: "neutral",
      icon: "event_busy",
      hint: "Período de substituição concluído",
    },
  };
const look = (s: string) =>
  STATUS_LOOK[s] || { tone: "neutral" as Tone, icon: "help", hint: "" };
const kindTag = (k: string) =>
  k === DEFINITIVE ? "is-definitive" : "is-temporary";
const d = (x: string) => (x ? dateLabel(x) : "");
const period = (t: TransicaoCoordenacaoServidor) =>
  t.tipo === DEFINITIVE
    ? "A partir de " + d(t.inicio)
    : d(t.inicio) + " a " + d(t.fim || "");
const pl = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

export function TransitionsView() {
  const transLeitura = useTransicoesCoordenacao();
  const jornadasLeitura = useJornadasCoordenacao();
  const profLeitura = useProfessoresCoordenacao();
  const q = useSearchParams();
  const router = useRouter();
  const { direction } = useActingAuthor();
  const draft = useDraft("c14-transitions", initial);
  const v = { ...initial, ...draft.value };
  const set = (patch: Partial<typeof initial>) =>
    draft.save({ ...v, page: 1, ...patch });
  const all = transLeitura.dados?.transicoes ?? [];
  const refToday = transLeitura.dados?.dataReferencia || today;
  const jornadas = jornadasLeitura.dados?.jornadas ?? [];
  const professores = profLeitura.dados?.professores ?? [];
  const picked = all.find((t) => t.id === (q.get("t") || ""));
  const journey = jornadas.find((j) => j.id === (q.get("j") || ""));
  const composing = !picked && (!!journey || q.get("novo") === "1");
  const query = searchText(v.query);
  const teachers = [
    ...new Set(
      all
        .flatMap((t) => [t.professorNovo.nome, t.professorAnterior?.nome || ""])
        .filter(Boolean),
    ),
  ].sort((a, b) => a.localeCompare(b, "pt-BR"));
  const filtered = all.filter(
    (t) =>
      searchText(
        [
          t.pessoaNome,
          t.descricao,
          t.professorNovo.nome,
          t.professorAnterior?.nome || "",
          t.motivo || "",
        ].join(" "),
      ).includes(query) &&
      (v.teacher === "Todos" ||
        t.professorNovo.nome === v.teacher ||
        t.professorAnterior?.nome === v.teacher) &&
      (v.status === "Todas" || t.situacao === v.status),
  );
  const rows = filtered
    .filter((t) => v.kind === "Todos" || t.tipo === v.kind)
    .sort(
      (a, b) =>
        ["Em vigor", "Programada", "Efetivada", "Encerrada"].indexOf(
          a.situacao,
        ) -
          ["Em vigor", "Programada", "Efetivada", "Encerrada"].indexOf(
            b.situacao,
          ) || b.inicio.localeCompare(a.inicio),
    );
  const slice = pageSlice(rows, v.page, 20);
  const count = (f: (t: TransicaoCoordenacaoServidor) => boolean) =>
    all.filter(f).length;
  const idx = picked ? rows.findIndex((x) => x.id === picked.id) : -1;
  const back = () =>
    router.push(
      hrefFor("C-14", {
        acting: direction ? "direcao" : undefined,
      }),
    );
  const kpis: {
    label: string;
    value: number;
    note: string;
    icon: string;
    tone: Tone;
  }[] = [
    {
      label: "Registradas",
      value: all.length,
      note: "Trocas e substituições da Coordenação",
      icon: "swap_horiz",
      tone: "blue",
    },
    {
      label: "Substituições em vigor",
      value: count((t) => t.situacao === "Em vigor"),
      note: "Titular mantido, substituto nas aulas",
      icon: "sync",
      tone: "coral",
    },
    {
      label: "Trocas definitivas",
      value: count((t) => t.tipo === DEFINITIVE),
      note: "Titularidade transferida ou a transferir",
      icon: "sync_alt",
      tone: "green",
    },
    {
      label: "Programadas",
      value: count((t) => t.situacao === "Programada"),
      note: "Começam numa data futura",
      icon: "event_upcoming",
      tone: "yellow",
    },
  ];
  const steps: StageStep[] = STATUSES.map((st) => ({
    key: st,
    label: st,
    hint: look(st).hint,
    value: count((t) => t.situacao === st),
    tone: look(st).tone,
    icon: look(st).icon,
  }));
  const kindData = KINDS.map((k, n) => ({
    key: k,
    label: kindLabel(k),
    value: count((t) => t.tipo === k),
    tone: (n === 0 ? "blue" : "green") as Tone,
  })).filter((x) => x.value > 0);
  const recarregarTudo = () => {
    transLeitura.recarregar();
    jornadasLeitura.recarregar();
  };
  return (
    <div className="lr-page lk-page ct-page ca-page cr-page lw-page sw-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Trocas e Substituições"
        lead="Organize transições entre professores e preserve a integridade pedagógica e o histórico das Jornadas Musicais."
      >
        <p className="dv-hero-period">
          <Icon name="swap_horiz" size={16} />
          <span>
            {pl(all.length, "transição registrada", "transições registradas")}
          </span>
        </p>
        <div className="tv-welcome-actions dv-hero-actions">
          <PortalLink
            screen="C-14"
            params={{ ...(journey ? { j: journey.id } : {}), novo: "1" }}
            className="tv-btn tv-btn-primary"
          >
            <Icon name="add_circle" size={18} />
            <span>Nova transição</span>
          </PortalLink>
        </div>
      </ScreenHero>

      <Modal
        open={composing}
        onClose={back}
        icon="swap_horiz"
        eyebrow="Trocas e Substituições"
        title={
          journey
            ? `Nova transição · ${journey.pessoaNome} · ${journey.descricao}`
            : "Nova transição"
        }
        lead="A operação atinge só a Jornada escolhida. Outras modalidades da mesma pessoa continuam com seus próprios professores."
        closeLabel="Fechar nova transição"
        className="sw-modal"
      >
        <label className="field sw-pick">
          <span>Jornada da nova transição</span>
          <select
            aria-label="Selecionar Jornada"
            value={journey?.id || ""}
            onChange={(e) =>
              e.target.value &&
              router.push(
                hrefFor("C-14", {
                  j: e.target.value,
                  novo: "1",
                  acting: direction ? "direcao" : undefined,
                }),
              )
            }
          >
            <option value="">Escolha a Jornada (pessoa · modalidade)</option>
            {[...jornadas]
              .sort(
                (a, b) =>
                  a.pessoaNome.localeCompare(b.pessoaNome, "pt-BR") ||
                  a.descricao.localeCompare(b.descricao, "pt-BR"),
              )
              .map((j) => (
                <option key={j.id} value={j.id}>
                  {j.pessoaNome} · {j.descricao} · {j.nucleoNome} · titular:{" "}
                  {j.titular?.nome || "não informado"}
                </option>
              ))}
          </select>
        </label>
        {journey && !picked && (
          <Composer
            key={journey.id}
            j={journey}
            professores={professores}
            onSaved={() => {
              recarregarTudo();
              back();
            }}
          />
        )}
      </Modal>

      {picked ? (
        <TransitionDetail
          key={picked.id}
          t={picked}
          all={all}
          refToday={refToday}
          recarregar={transLeitura.recarregar}
          nav={
            <ReaderNav
              prev={idx > 0 ? rows[idx - 1] : undefined}
              next={idx >= 0 ? rows[idx + 1] : undefined}
            />
          }
        />
      ) : (
        <>
          <section
            className="dv-kpis ch-kpis ct-kpis sw-kpis"
            aria-label="Resumo das transições"
          >
            {kpis.map((k) => (
              <div key={k.label} className={`dv-kpi tone-${k.tone}`}>
                <span className="dv-kpi-icon" aria-hidden>
                  <Icon name={k.icon} size={22} />
                </span>
                <span className="dv-kpi-value">{k.value}</span>
                <span className="dv-kpi-label">{k.label}</span>
                <span className="dv-kpi-note">{k.note}</span>
              </div>
            ))}
          </section>

          {/* BC-C-05: origem das substituições, a pedido da Coordenação (20/12/2026). */}
          <p className="cr-note sw-emusys">
            <span className="cr-note-icon" aria-hidden>
              <Icon name="sync" size={18} />
            </span>
            <span>
              <strong>As substituições vêm do Emusys.</strong> Quando um
              professor assume a aula de outro na agenda do Emusys, a
              substituição chega ao Portal sozinha na sincronização e aparece
              aqui marcada como &ldquo;Emusys&rdquo;. As trocas de professor
              feitas no Emusys também chegam sozinhas. Se a substituição não
              passou pelo Emusys, registre-a pelo Portal em &ldquo;Nova
              transição&rdquo;.
            </span>
          </p>

          <p className="cr-note sw-principle">
            <span className="cr-note-icon" aria-hidden>
              <Icon name="info" size={18} />
            </span>
            <span>
              <strong>Três operações diferentes:</strong> a substituição
              temporária dá acesso às aulas do período e não transfere a
              titularidade; a troca definitiva transfere a titularidade a partir
              da data efetiva; o acesso extraordinário é concedido pela Direção
              e não transfere nada. Nenhuma operação apaga registros ou altera a
              autoria.
            </span>
          </p>

          {all.length > 0 && (
            <section className="dv-section" aria-labelledby="sw-charts">
              <SectionHead
                id="sw-charts"
                icon="insights"
                tone="blue"
                title="Como estão as transições"
              />
              <div className="ch-panels sw-panels">
                <ChartCard
                  id="sw-ch-status"
                  tone="blue"
                  title="Transições por situação"
                  sub={pl(all.length, "transição", "transições")}
                >
                  <StageBars
                    caption="Transições por situação"
                    steps={steps}
                    renderIcon={(name) => <Icon name={name} size={18} />}
                  />
                </ChartCard>
                <ChartCard
                  id="sw-ch-kinds"
                  tone="green"
                  title="Transições por tipo"
                  sub="Substituições temporárias e trocas definitivas"
                >
                  <DonutChart
                    caption="Transições por tipo"
                    data={kindData}
                    centerLabel={all.length === 1 ? "transição" : "transições"}
                  />
                </ChartCard>
              </div>
            </section>
          )}

          <section
            className="dv-section sw-queue"
            aria-labelledby="lw-queue-title"
          >
            <SectionHead
              id="lw-queue-title"
              icon="swap_horiz"
              tone="coral"
              title="Transições registradas"
              count={slice.total}
            />
            <div
              className="lr-filters ct-adjust-host cr-toolbar"
              role="search"
              aria-label="Filtros das transições"
            >
              <label className="lq-search lr-search">
                <Icon name="search" size={20} />
                <input
                  type="search"
                  aria-label="Buscar professor, aluno ou orientação"
                  placeholder="Buscar professor, aluno ou orientação..."
                  value={v.query}
                  onChange={(e) => set({ query: e.target.value })}
                />
              </label>
              <AdjustPills id="lw-adjust">
                <Pill
                  label="Tipo"
                  value={v.kind}
                  options={["Todos", ...KINDS]}
                  onChange={(x) => set({ kind: x })}
                />
                <Pill
                  label="Situação"
                  value={v.status}
                  options={["Todas", ...STATUSES]}
                  onChange={(x) => set({ status: x })}
                />
                <Pill
                  label="Docente"
                  value={v.teacher}
                  options={["Todos", ...teachers]}
                  onChange={(x) => set({ teacher: x })}
                />
              </AdjustPills>
            </div>

            {slice.total ? (
              <div className="sw-list">
                {slice.rows.map((t) => {
                  const st = t.situacao;
                  const lk = look(st);
                  const from =
                    t.professorAnterior?.nome || "Titular não registrado";
                  return (
                    <article
                      key={t.id}
                      className={`lr-row lw-row sw-row tone-${lk.tone} ${kindTag(t.tipo)}`}
                      data-transition={t.id}
                      data-journey={t.jornadaId}
                      data-kind={t.tipo}
                    >
                      <div className="sw-handoff" aria-hidden>
                        <span className="sw-face is-from">
                          {initials(from)}
                        </span>
                        <span className="sw-arrow">
                          <Icon
                            name={
                              t.tipo === DEFINITIVE ? "arrow_forward" : "sync"
                            }
                            size={18}
                          />
                        </span>
                        <span className="sw-face is-to">
                          {initials(t.professorNovo.nome)}
                        </span>
                      </div>
                      <div className="sw-row-main">
                        <p className={`sw-kind ${kindTag(t.tipo)}`}>
                          {kindLabel(t.tipo)}
                          {t.origem === "emusys" ? " · Emusys" : ""}
                        </p>
                        <h3>
                          {from} <span aria-hidden>→</span>
                          <span className="visually-hidden"> para </span>{" "}
                          {t.professorNovo.nome}
                        </h3>
                        <p className="sw-row-sub">
                          {t.pessoaNome} · {t.descricao} · {t.nucleoNome}
                        </p>
                      </div>
                      <div className="sw-row-side">
                        <span className={`sw-pill tone-${lk.tone}`}>
                          <Icon name={lk.icon} size={14} />
                          <span>{st}</span>
                        </span>
                        <p className="sw-row-when">
                          <Icon name="calendar_today" size={14} />
                          {period(t)}
                        </p>
                        <p className="sw-row-when">
                          <Icon name="event_note" size={14} />
                          {pl(
                            t.aulasNoPeriodo.length,
                            "aula vinculada",
                            "aulas vinculadas",
                          )}
                        </p>
                      </div>
                      <PortalLink
                        screen="C-14"
                        params={{ t: t.id }}
                        className="sw-open"
                      >
                        <span className="visually-hidden">
                          Abrir transição de {t.pessoaNome}
                        </span>
                        <Icon name="chevron_right" size={22} />
                      </PortalLink>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="lr-card cr-empty">
                <span className="cr-placeholder-icon" aria-hidden>
                  <Icon name="swap_horiz" size={26} />
                </span>
                <h3>Nenhuma transição nesta seleção</h3>
                <p>
                  Registre uma substituição ou troca pelo botão “Nova
                  transição”.
                </p>
              </div>
            )}
            <Pages
              {...slice}
              label="transições"
              onPage={(n) => draft.save({ ...v, page: n })}
            />
          </section>
        </>
      )}
    </div>
  );
}

function ReaderNav({
  prev,
  next,
}: {
  prev?: TransicaoCoordenacaoServidor;
  next?: TransicaoCoordenacaoServidor;
}) {
  return (
    <nav className="cr-reader-nav" aria-label="Navegação entre transições">
      <PortalLink screen="C-14" className="cr-nav-back">
        <Icon name="arrow_back" size={18} />
        Voltar às transições
      </PortalLink>
      <span className="cr-nav-steps">
        {prev && (
          <PortalLink
            screen="C-14"
            params={{ t: prev.id }}
            className="cr-nav-step"
            title="Transição anterior"
          >
            <Icon name="chevron_left" size={20} />
            <span className="cr-nav-text">Anterior</span>
          </PortalLink>
        )}
        {next && (
          <PortalLink
            screen="C-14"
            params={{ t: next.id }}
            className="cr-nav-step"
            title="Próxima transição"
          >
            <span className="cr-nav-text">Próxima</span>
            <Icon name="chevron_right" size={20} />
          </PortalLink>
        )}
      </span>
    </nav>
  );
}

function Section({
  id,
  n,
  title,
  icon,
  meta,
  collapsed = false,
  children,
}: {
  id: string;
  n?: number;
  title: string;
  icon: string;
  meta?: ReactNode;
  collapsed?: boolean;
  children: ReactNode;
}) {
  const [closed, setClosed] = useState(collapsed);
  return (
    <section
      className={`lr-card lw-fold sw-fold ${closed ? "is-collapsed" : ""}`}
      data-section={id}
      aria-labelledby={"lw-" + id}
    >
      <div className="lw-section-head cr-card-head sw-fold-head">
        {n ? (
          <span className="sw-num" aria-hidden>
            {n}
          </span>
        ) : null}
        <span className="cr-card-icon" aria-hidden>
          <Icon name={icon} size={20} />
        </span>
        <h3 id={"lw-" + id}>{title}</h3>
        {meta}
        <button
          type="button"
          className="lr-fold-toggle m-only"
          aria-expanded={!closed}
          aria-controls={"lw-" + id + "-body"}
          aria-label={(closed ? "Abrir " : "Recolher ") + title}
          onClick={() => setClosed(!closed)}
        >
          <Icon name={closed ? "expand_more" : "expand_less"} size={22} />
        </button>
      </div>
      <div className="lw-fold-body" id={"lw-" + id + "-body"}>
        {children}
      </div>
    </section>
  );
}

/** Concessões da Direção (D-03) para os professores envolvidos, só consulta. */
function Concessions() {
  return (
    <p className="lr-empty-inline">
      Concessões extraordinárias ficam registradas na governança de acessos da
      Direção (D-03).
    </p>
  );
}

function TransitionDetail({
  t,
  all,
  refToday,
  recarregar,
  nav,
}: {
  t: TransicaoCoordenacaoServidor;
  all: TransicaoCoordenacaoServidor[];
  refToday: string;
  recarregar: () => void;
  nav: ReactNode;
}) {
  const [desfazendo, setDesfazendo] = useState(false);
  const [erroDesfazer, setErroDesfazer] = useState("");
  /** BC-C-05: desfaz a substituição que a sincronização do Emusys registrou. */
  const desfazer = async () => {
    setDesfazendo(true);
    setErroDesfazer("");
    try {
      await enviarApi(`/api/coordenacao/transicoes/${t.id}/cancelar/`, {
        chaveOperacao: novaChave(),
        versaoEsperada: t.jornadaVersao,
      });
      limparCacheLeituras();
      recarregar();
    } catch (e) {
      setErroDesfazer(e instanceof Error ? e.message : "Não foi possível desfazer agora.");
    } finally {
      setDesfazendo(false);
    }
  };
  const detalheLeitura = useJornadaDetalheCoordenacao(t.jornadaId);
  const momentoLeitura = useMomentoDaJornada(t.jornadaId);
  const detalhe = detalheLeitura.dados;
  const isDef = t.tipo === DEFINITIVE;
  const s = t.situacao;
  const others = detalhe?.outrasJornadasDaPessoa ?? [];
  const moment = momentoLeitura.momento;
  const linked = t.aulasNoPeriodo;
  const history = all.filter((x) => x.jornadaId === t.jornadaId);
  const lk = look(s);
  const from = t.professorAnterior?.nome || "Titular não registrado";
  const titularAtual = detalhe?.titular?.nome || t.professorNovo.nome;
  const pendingCount = detalhe
    ? detalhe.acompanhamentos.apoiosAbertos +
      detalhe.acompanhamentos.inconsistenciasAbertas +
      (["Enviado", "Em análise"].includes(detalhe.acompanhamentos.relatorioSituacao)
        ? 1
        : 0)
    : 0;
  const titularesSeq = (detalhe?.historicoTitularidade ?? [])
    .filter((pt) => pt.tipo === "titular")
    .map((pt) => pt.profissionalNome);
  return (
    <div className="cr-reader sw-reader" aria-label="Transição aberta">
      {nav}
      <section
        className={`lr-card ca-sheet cr-sheet sw-sheet tone-${lk.tone}`}
        aria-labelledby="lw-title"
      >
        <div className="ca-sheet-head">
          <span
            className="lr-avatar lr-avatar--lg ca-sheet-avatar cr-avatar"
            aria-hidden
          >
            {initials(t.pessoaNome)}
          </span>
          <div className="ca-sheet-id">
            <p className="cr-kicker">
              {kindLabel(t.tipo)}
              {t.origem === "emusys" ? " · Emusys" : ""}
            </p>
            <h2 id="lw-title" className="lr-profile-name">
              {t.pessoaNome} · {t.descricao}
            </h2>
            <p className="ca-sheet-sub">
              {t.nucleoNome} · registrada em{" "}
              {d(t.registradoEm.slice(0, 10)) || "data não registrada"}
              {t.origem === "emusys"
                ? " · origem Emusys"
                : t.registradoPorNome
                  ? " por " + t.registradoPorNome
                  : ""}
            </p>
            {t.origem === "emusys" && !isDef && (
              <p className="ca-row-chips">
                <button
                  type="button"
                  className="tv-btn tv-btn-ghost"
                  onClick={desfazer}
                  disabled={desfazendo}
                >
                  <Icon name="undo" size={16} />
                  <span>Desfazer substituição do Emusys</span>
                </button>
                {erroDesfazer && <span role="alert">{erroDesfazer}</span>}
              </p>
            )}
            <p className="ca-row-chips">
              <span className={`sw-pill tone-${lk.tone}`}>
                <Icon name={lk.icon} size={14} />
                <span>{s}</span>
              </span>
            </p>
          </div>
          <div
            className="sw-handoff is-large"
            aria-label={`${isDef ? "Troca" : "Substituição"}: ${from} para ${t.professorNovo.nome}`}
          >
            <span className="sw-person">
              <span className="sw-face is-from">{initials(from)}</span>
              <small>{isDef ? "Titular anterior" : "Titular"}</small>
              <strong>{from}</strong>
            </span>
            <span className="sw-arrow" aria-hidden>
              <Icon name={isDef ? "arrow_forward" : "sync"} size={22} />
            </span>
            <span className="sw-person">
              <span className="sw-face is-to">
                {initials(t.professorNovo.nome)}
              </span>
              <small>{isDef ? "Novo titular" : "Substituto"}</small>
              <strong>{t.professorNovo.nome}</strong>
            </span>
          </div>
        </div>
        <dl className="ca-quick cr-quick">
          <div className="tone-blue">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="date_range" size={18} />
            </span>
            <dt>{isDef ? "Data efetiva" : "Período"}</dt>
            <dd>{period(t)}</dd>
          </div>
          <div className="tone-yellow">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="event_note" size={18} />
            </span>
            <dt>Aulas vinculadas</dt>
            <dd>{linked.length}</dd>
          </div>
          <div className="tone-green">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="person" size={18} />
            </span>
            <dt>Titular atual</dt>
            <dd>{titularAtual}</dd>
          </div>
          <div className="tone-coral">
            <span className="ca-quick-icon" aria-hidden>
              <Icon name="checklist" size={18} />
            </span>
            <dt>Pendências</dt>
            <dd>{pendingCount}</dd>
          </div>
        </dl>
      </section>
      <div className="cr-reader-grid sw-grid">
        <div className="cr-reader-main sw-main">
          <Section
            id="professores"
            n={1}
            title="Professores envolvidos"
            icon="group"
          >
            <div className="lw-grid">
              <div className="lw-box">
                <p className="ln-box-label">
                  {isDef ? "Titular anterior" : "Titular da Jornada"}
                </p>
                <p className="lw-big">{from}</p>
                <p className="lx-meta">
                  {isDef
                    ? "Deixa a Jornada na carteira ativa a partir da data efetiva; o vínculo anterior continua no histórico."
                    : "Mantém a titularidade e a autoria de todos os seus registros."}
                </p>
              </div>
              <div className="lw-box">
                <p className="ln-box-label">
                  {isDef ? "Novo titular" : "Professor substituto"}
                </p>
                <p className="lw-big">{t.professorNovo.nome}</p>
                <p className="lx-meta">
                  {isDef
                    ? "Recebe a Jornada na carteira ativa a partir da data efetiva."
                    : "Acessa só as aulas vinculadas do período; assina apenas os próprios registros."}
                </p>
              </div>
            </div>
          </Section>

          <Section id="escopo" n={2} title="Escopo da transição" icon="target">
            <div className="lw-grid">
              <div className="lw-box">
                <p className="ln-box-label">Jornada</p>
                <p className="lw-big">
                  {t.pessoaNome} · {t.descricao}
                </p>
                <p className="lx-meta">{t.nucleoNome}</p>
              </div>
              <div className="lw-box">
                <p className="ln-box-label">Outras Jornadas da mesma pessoa</p>
                {others.length ? (
                  others.map((o) => (
                    <p key={o.id}>
                      {o.descricao} · {o.nucleoNome} · não incluída
                    </p>
                  ))
                ) : (
                  <p>Nenhuma outra Jornada vinculada a esta pessoa.</p>
                )}
              </div>
            </div>
          </Section>

          <Section
            id="periodo"
            n={3}
            title={isDef ? "Data efetiva" : "Período e expiração do acesso"}
            icon="date_range"
            meta={
              <span className="lw-chip">
                {pl(linked.length, "aula vinculada", "aulas vinculadas")}
              </span>
            }
          >
            <div className="lw-grid">
              <div className="lw-box">
                <p className="ln-box-label">
                  {isDef ? "Data efetiva" : "Início"}
                </p>
                <p className="lw-big">{d(t.inicio)}</p>
              </div>
              <div className="lw-box">
                <p className="ln-box-label">
                  {isDef ? "Término" : "Término do acesso"}
                </p>
                <p className="lw-big">
                  {isDef ? "Sem término (titularidade)" : d(t.fim || "")}
                </p>
              </div>
            </div>
            <p className="lx-meta">
              {isDef
                ? "A titularidade passa a valer na data efetiva; datas anteriores não são alteradas."
                : "O acesso termina na data de término, sem renovação automática e sem virar troca definitiva."}
            </p>
            <ul className="lw-lessons">
              {linked.map((o) => (
                <li key={o.id}>
                  {d(o.data)} · {o.horaInicio} ·{" "}
                  {o.registrada
                    ? "Registro recebido"
                    : o.data < refToday
                      ? "Sem registro"
                      : "Aula prevista"}
                </li>
              ))}
            </ul>
          </Section>

          <Section
            id="continuidade"
            n={4}
            title="Continuidade pedagógica"
            icon="psychology"
            collapsed
          >
            <div className="lw-grid">
              <div className="lw-box">
                <p className="ln-box-label">Motivo</p>
                <p>{t.motivo || "Não registrado."}</p>
              </div>
              <div className="lw-box">
                <p className="ln-box-label">Momento Atual da Jornada</p>
                <p>
                  {moment
                    ? moment.values[1] || moment.values[0]
                    : "Momento Atual não registrado."}
                </p>
                {moment && (
                  <p className="lx-meta">
                    {momentLabels[1]} · versão {String(moment.version || 1)}
                  </p>
                )}
              </div>
            </div>
          </Section>

          <Section
            id="pendencias"
            n={5}
            title="Pendências da Jornada"
            icon="checklist"
          >
            {detalhe ? (
              <p className="lx-meta">
                Apoios em aberto: {detalhe.acompanhamentos.apoiosAbertos} ·
                Relatório: {detalhe.acompanhamentos.relatorioSituacao} ·
                Inconsistências abertas:{" "}
                {detalhe.acompanhamentos.inconsistenciasAbertas}
              </p>
            ) : (
              <p className="lr-empty-inline">
                Nenhuma pendência em aberto nesta Jornada.
              </p>
            )}
          </Section>
        </div>
        <aside className="cr-reader-side sw-side">
          <Section
            id="acesso"
            n={6}
            title="Acesso e acesso extraordinário"
            icon="shield"
            collapsed
          >
            <div className="lw-grid">
              <div className="lw-box">
                <p className="ln-box-label">Permitido nesta operação</p>
                <ul>
                  {isDef ? (
                    <>
                      <li>Jornada na carteira ativa do novo titular</li>
                      <li>
                        Continuidade dos relatórios e orientações pelo titular
                        atual
                      </li>
                    </>
                  ) : (
                    <>
                      <li>Aulas vinculadas do período</li>
                      <li>Registro próprio de cada aula conduzida</li>
                    </>
                  )}
                </ul>
              </div>
              <div className="lw-box">
                <p className="ln-box-label">Não muda</p>
                <ul>
                  <li>Autoria e versões dos registros anteriores</li>
                  <li>Outras Jornadas da mesma pessoa</li>
                  {!isDef && <li>Titularidade e carteira ativa do titular</li>}
                </ul>
              </div>
            </div>
            <p className="ln-box-label">
              Concessões extraordinárias da Direção
            </p>
            <Concessions />
            <p className="lx-meta">
              Acesso extraordinário é concedido pela Direção e não transfere
              titularidade. Esta tela não concede acesso.
            </p>
          </Section>

          <Section
            id="historico"
            n={7}
            title="Histórico da Jornada"
            icon="history"
            collapsed
          >
            <ol className="ls-history lk-history lw-history">
              {[...history].reverse().map((h) => (
                <li
                  key={h.id}
                  className={h.id === t.id ? "is-current" : ""}
                  data-history={h.id}
                >
                  <p className="ls-history-meta">
                    <time>{d(h.inicio)}</time>
                    <span>
                      {kindLabel(h.tipo)} · {h.situacao}
                    </span>
                  </p>
                  <p className="ls-history-author">
                    {h.origem === "emusys"
                      ? "Emusys"
                      : h.registradoPorNome || "Autoria não registrada"}{" "}
                    · registrada em{" "}
                    {d(h.registradoEm.slice(0, 10)) || "data não registrada"}
                  </p>
                  <p className="lk-decision-line">
                    {h.professorAnterior?.nome || "Titular não registrado"} →{" "}
                    {h.professorNovo.nome} · {period(h)}
                  </p>
                </li>
              ))}
            </ol>
            {titularesSeq.length > 0 && (
              <p className="lx-meta">Titulares: {titularesSeq.join(" → ")}</p>
            )}
          </Section>
          <p className="sw-links">
            <PortalLink
              screen="C-05"
              params={{ j: t.jornadaId }}
              className="lr-link"
            >
              Ver a Jornada completa <Icon name="north_east" size={16} />
            </PortalLink>
          </p>
        </aside>
      </div>
    </div>
  );
}

function Composer({
  j,
  professores,
  onSaved,
}: {
  j: JornadaCoordenacaoServidor;
  professores: ProfessorCoordenacaoServidor[];
  onSaved: () => void;
}) {
  const { author } = useActingAuthor();
  const titular = j.titular?.nome || "Professor não informado";
  const label = `${j.pessoaNome} · ${j.descricao}`;
  const options = [
    ...professores.map((pr) => pr.nome).filter((x) => x !== titular),
    OTHER,
  ];
  const nameOf = (v: Values) =>
    (v.teacher === OTHER ? str(v.other) : str(v.teacher)).trim();
  const effects = (v: Values) => {
    const def = v.type === DEFINITIVE;
    return def
      ? [
          `A titularidade passa de ${titular} para ${nameOf(v) || "o novo titular"} a partir de ${d(v.start) || "data efetiva"}.`,
          `${titular} deixa de ter a Jornada na carteira ativa; o vínculo anterior fica no histórico.`,
          "Registros, relatórios, decisões e orientações anteriores mantêm a autoria.",
        ]
      : [
          `${titular} continua titular; a carteira ativa não muda.`,
          `${nameOf(v) || "O substituto"} acessa só as aulas de ${d(v.start) || "início"} a ${d(v.end) || "término"}.`,
          "O acesso termina no término, sem renovação automática e sem troca definitiva.",
        ];
  };
  return (
    <section
      className="lw-composer sw-composer"
      aria-label={"Nova transição · " + label}
    >
      <p className="sw-titular">
        <Icon name="person" size={18} />
        <span>
          Titular atual: <strong>{titular}</strong>. Antes de confirmar, confira
          o resumo da operação.
        </span>
      </p>
      <RecordForm
        id={"transition:" + j.id}
        initial={{ type: SUBSTITUTION, teacher: options[0] }}
        submit="Revisar e registrar"
        reviewTitle="Conferir transição"
        onSaved={onSaved}
        fields={[
          {
            name: "type",
            label: "Tipo",
            options: [SUBSTITUTION, DEFINITIVE],
          },
          {
            name: "teacher",
            label: "Professor que receberá",
            options,
            required: true,
          },
          {
            name: "other",
            label: "Nome do professor",
            type: "text",
            required: true,
            when: (v) => v.teacher === OTHER,
          },
          { name: "start", label: "Início", type: "date", required: true },
          {
            name: "end",
            label: "Fim do acesso temporário",
            type: "date",
            required: true,
            when: (v) => v.type !== DEFINITIVE,
          },
          { name: "reason", label: "Motivo", required: true },
          {
            name: "note",
            label: "Orientação de continuidade",
            required: true,
          },
        ]}
        preview={(v) => (
          <div className="lw-preview" data-preview>
            <p className="ln-box-label">Resumo da operação</p>
            <p>
              <strong>
                {v.type === DEFINITIVE
                  ? "Troca definitiva"
                  : "Substituição temporária"}
              </strong>{" "}
              · {label} · somente esta Jornada
            </p>
            <ul>
              {effects(v).map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <p className="lx-meta">
              Responsável pelo registro: {author}. Operação de competência da
              Coordenação; acesso extraordinário segue a Direção.
            </p>
          </div>
        )}
        onSubmit={async (v) => {
          const nome = nameOf(v);
          const prof = professores.find(
            (pr) => pr.nome === nome || pr.id === nome,
          );
          await enviarApi(`/api/coordenacao/jornadas/${j.id}/transicao/`, {
            chaveOperacao: novaChave(),
            versaoEsperada: j.versao,
            tipo: v.type,
            profissionalId: prof?.id || nome,
            inicio: v.start,
            fim: v.type === DEFINITIVE ? undefined : v.end,
            motivo: v.reason || v.note || undefined,
          });
        }}
      />
    </section>
  );
}

export function saveTransition(
  s: PortalState,
  p: Person,
  raw: Values,
  author: string,
): PortalState {
  const v: Values = {
    ...raw,
    teacher: (raw.teacher === OTHER ? str(raw.other) : str(raw.teacher)).trim(),
  };
  const def = v.type === DEFINITIVE;
  const titular = currentTeacher(s, p);
  if (!v.teacher) throw Error("Informe o professor que receberá.");
  if (v.teacher === titular)
    throw Error("O professor escolhido já é o titular desta Jornada.");
  const matches = occurrences.filter(
    (o) =>
      o.members.includes(p.id) &&
      o.state !== "Cancelada" &&
      o.date >= v.start &&
      (def || o.date <= v.end),
  );
  if ((!def && (!v.end || v.end < v.start)) || !matches.length)
    throw Error("Informe vigência válida com aulas previstas.");
  if (!def && overlapping(s, p.id, v.start, v.end).length)
    throw Error("Já existe substituição desta Jornada nesse período.");
  if (
    def &&
    transitionsOfJourney(s, p.id).some(
      (t) => str(t.type) === DEFINITIVE && str(t.start) > v.start,
    )
  )
    throw Error(
      "Há troca definitiva posterior a esta data. Uma nova troca não reescreve a linha do tempo.",
    );
  return {
    ...s,
    coordination: {
      ...obj(s.coordination),
      transitions: [
        ...list(obj(s.coordination).transitions),
        {
          type: v.type,
          teacher: v.teacher,
          start: v.start,
          end: def ? "" : v.end,
          note: v.note,
          reason: v.reason || "",
          // Titular antes da transição: preserva o professor anterior.
          previous: titular,
          pid: p.id,
          id: uid(),
          at: stamp(),
          author,
          occurrences: matches.map((o) => o.id),
          pending: pendingFor(s, p),
        },
      ],
      teachers:
        def && v.start <= today
          ? {
              ...obj(obj(s.coordination).teachers),
              [p.id]: v.teacher,
            }
          : obj(obj(s.coordination).teachers),
    },
  };
}
