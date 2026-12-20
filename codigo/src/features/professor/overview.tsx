"use client";
/**
 * P-01 · Início do Professor.
 *
 * F2 (09/12/2026): aulas da semana, pendências e mural vêm do servidor
 * (`/api/professor/agenda/`, `/api/professor/pendencias/` e
 * `/api/professor/mural/`), só do professor da sessão e com a data de
 * referência do servidor.
 */
import { dayLabel } from "@/domain/selectors";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { atencaoDaAula, pessoasDasJornadas, semanaDe } from "@/domain/professor-servidor";
import {
  EsperaServidor,
  useAgendaProfessor,
  useJornadasProfessor,
  useMuralProfessor,
  usePendenciasProfessor,
} from "./servidor";
import { Empty } from "@/components/molecules/section";
import { PortalLink } from "@/components/atoms/portal-link";
import { Mural } from "@/components/organisms/mural";
import { DayTimeline } from "@/components/organisms/day-timeline";
import { ColumnChart, RankedBars } from "@/components/organisms/charts";
import { Icon } from "@/components/atoms/icon";
import type { Attention } from "@/domain/models";
/** Rótulos de apresentação por tipo de item (derivados da tela de destino). */
function attentionKind(a: Attention) {
  if (!a.pending)
    return {
      icon: "mark_email_unread",
      mobileIcon: "tips_and_updates",
      tone: "blue",
      tag: "Orientação",
      action: "Abrir orientação",
      short: "Acessar",
    };
  if (a.screen === "P-04" || a.screen === "P-10")
    return {
      icon: "edit_note",
      tone: "orange",
      tag: "Aula",
      short: "Registrar",
    };
  if (a.id.startsWith("reply-"))
    return {
      icon: "chat_bubble",
      tone: "yellow",
      tag:
        a.title === "Complementar pedido" ? "Complemento" : "Retorno esperado",
      short: a.title === "Complementar pedido" ? "Complementar" : "Responder",
    };
  if (a.screen === "P-09")
    return {
      icon: "description",
      tone: "orange",
      tag: "Relatório",
      short: "Abrir",
    };
  if (a.screen === "P-08")
    return {
      icon: "map",
      tone: "orange",
      tag: "Nivelamento",
      short: "Revisar",
    };
  if (a.screen === "P-05")
    return {
      icon: "auto_awesome",
      tone: "orange",
      tag: "Momento Atual",
      short: "Revisar",
    };
  if (a.screen === "P-07")
    return {
      icon: "music_note",
      tone: "orange",
      tag: "Experiência",
      short: "Informar",
    };
  return { icon: "assignment_late", tone: "orange", tag: "", short: "Abrir" };
}
const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;
/** Rótulo do tipo de pendência no gráfico (derivado da tela de destino). */
function pendingType(a: Attention) {
  const tag = attentionKind(a).tag;
  if (tag === "Aula") return "Registro de aula";
  if (tag === "Retorno esperado" || tag === "Complemento") return "Retornos de apoio";
  return tag || "Outras";
}
const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
/** Segunda a sábado da semana da data de referência (AAAA-MM-DD). */
function weekOf(date: string) {
  const d = new Date(date + "T12:00:00Z");
  const monday = new Date(d);
  monday.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return Array.from({ length: 6 }, (_, i) => {
    const x = new Date(monday);
    x.setUTCDate(monday.getUTCDate() + i);
    return { date: x.toISOString().slice(0, 10), label: WEEKDAYS[x.getUTCDay()] };
  });
}
export function ProfessorHome({ title }: { title: string }) {
  const hojeReal = useHojeServidor();
  const pend = usePendenciasProfessor();
  const jornadas = useJornadasProfessor();
  const mural = useMuralProfessor();
  const referencia = hojeReal?.iso || pend.dados?.dataReferencia || "";
  const agenda = useAgendaProfessor(referencia ? semanaDe(referencia) : null);
  // Só o que é do professor (AUD-01): o servidor filtra as aulas que ele
  // conduz e as pendências das Jornadas sob a titularidade dele.
  const dataReferencia = agenda.dados?.dataReferencia || referencia;
  const rows = agenda.aulas;
  const items = pend.itens;
  const pessoas = pessoasDasJornadas(jornadas.dados?.jornadas ?? [], agenda.dados?.aulas ?? []);
  const pendingItems = items.filter((a) => a.pending);
  const shown = [...pendingItems.slice(0, 4), ...items.filter((a) => !a.pending).slice(0, 1)];
  const today = rows.filter((o) => o.date === dataReferencia);
  const active = today.filter((o) => o.state !== "Cancelada");
  const lessonsToday = active.length;
  const pendingCount = pendingItems.length;
  const guidanceCount = items.length - pendingCount;
  const studentsToday = new Set(active.flatMap((o) => o.members)).size;
  const firstLesson = active[0]?.time;
  const day = dataReferencia ? dayLabel(dataReferencia) : "";
  // O primeiro item é a próxima ação; a lista mostra os demais.
  const next = shown[0];
  const rest = shown.slice(1);
  const [nextName, ...nextMeta] = (next?.note || "").split(" · ");
  const week = weekOf(dataReferencia || "2026-01-05").map((d) => {
    const all = rows.filter((o) => o.date === d.date);
    const value = all.filter((o) => o.state !== "Cancelada").length;
    const cancelled = all.length - value;
    return {
      label: d.label,
      value,
      emphasis: d.date === dataReferencia,
      hint: `${d.label} ${d.date.slice(8, 10)}/${d.date.slice(5, 7)}: ${plural(value, "aula", "aulas")}${
        cancelled ? `, ${plural(cancelled, "cancelada", "canceladas")}` : ""
      }`,
    };
  });
  const weekTotal = week.reduce((n, d) => n + d.value, 0);
  const byType = Object.entries(
    pendingItems.reduce<Record<string, number>>((acc, a) => {
      const k = pendingType(a);
      acc[k] = (acc[k] || 0) + 1;
      return acc;
    }, {}),
  ).map(([label, value]) => ({ label, value }));
  const summary = [
    plural(lessonsToday, "aula", "aulas"),
    plural(pendingCount, "pendência", "pendências"),
  ].join(" e ");
  const espera = EsperaServidor({
    leituras: [agenda, pend, jornadas, mural],
    title,
    label: "Abrindo o seu início…",
  });
  if (espera) return espera;
  return (
    <div className="tv-home">
      <header className="tv-welcome">
        <div className="tv-welcome-text">
          <p className="tv-eyebrow">
            <span className="tv-eyebrow-dot" aria-hidden />
            {hojeReal === undefined ? "\u00a0" : (hojeReal?.rotulo ?? day)}
          </p>
          <h1 id="page-title" tabIndex={-1}>
            {title}
          </h1>
          <p className="tv-lead">
            Na sua agenda: <strong>{summary}</strong>. Comece pelo que está em destaque.
          </p>
          <div className="tv-welcome-actions">
            <PortalLink screen="P-18" className="tv-btn tv-btn-primary">
              <Icon name="calendar_month" size={18} />
              Abrir agenda
            </PortalLink>
            <PortalLink screen="P-11" className="tv-btn tv-btn-ghost">
              Ver pendências
            </PortalLink>
          </div>
        </div>
        {/* Símbolo da logo em camadas, com o mesmo movimento das telas de acesso. */}
        <div className="tv-welcome-art" aria-hidden>
          <span className="tv-welcome-halo" />
          <img className="tv-art-s" src="/marca/marca-s.png" alt="" width="640" height="640" />
          <img className="tv-art-dots" src="/marca/marca-pontos.png" alt="" width="640" height="640" />
          <img className="tv-art-star" src="/marca/marca-estrela.png" alt="" width="640" height="640" />
        </div>
      </header>

      <section className="tv-kpis" aria-label="Resumo do dia">
        <PortalLink screen="P-18" className="tv-kpi tone-blue">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="music_note" size={22} />
          </span>
          <span className="tv-kpi-value">{lessonsToday}</span>
          <span className="tv-kpi-label">{lessonsToday === 1 ? "Aula no dia" : "Aulas no dia"}</span>
          <span className="tv-kpi-note">{firstLesson ? `Primeira às ${firstLesson}` : "Sem aulas no dia"}</span>
        </PortalLink>
        <PortalLink screen="P-11" className="tv-kpi tone-coral">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="assignment_late" size={22} />
          </span>
          <span className="tv-kpi-value">{pendingCount}</span>
          <span className="tv-kpi-label">{pendingCount === 1 ? "Pendência" : "Pendências"}</span>
          <span className="tv-kpi-note">Registros, retornos e relatórios</span>
        </PortalLink>
        <PortalLink screen="P-12" className="tv-kpi tone-yellow">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="lightbulb" size={22} />
          </span>
          <span className="tv-kpi-value">{guidanceCount}</span>
          <span className="tv-kpi-label">{guidanceCount === 1 ? "Orientação nova" : "Orientações novas"}</span>
          <span className="tv-kpi-note">Da coordenação para você</span>
        </PortalLink>
        <PortalLink screen="P-02" className="tv-kpi tone-soft">
          <span className="tv-kpi-icon" aria-hidden>
            <Icon name="group" size={22} />
          </span>
          <span className="tv-kpi-value">{studentsToday}</span>
          <span className="tv-kpi-label">{studentsToday === 1 ? "Aluno no dia" : "Alunos no dia"}</span>
          <span className="tv-kpi-note">Nas aulas previstas</span>
        </PortalLink>
      </section>

      <div className="tv-grid">
        <section className="tv-card tv-today" aria-labelledby="today-title">
          <div className="tv-card-head">
            <div>
              <h2 id="today-title">Sua agenda do dia</h2>
              <p className="tv-card-sub">{day}</p>
            </div>
            <PortalLink screen="P-18" className="tv-link">
              Ver agenda
              <Icon name="chevron_right" size={16} />
            </PortalLink>
          </div>
          <DayTimeline
            rows={today}
            attention={(o) => atencaoDaAula(items, o)}
            personOf={(id) => pessoas.get(id)}
          />
        </section>

        <div className="tv-stack">
          {next ? (
            <section className="tv-card tv-next" aria-labelledby="next-action-title">
              <span className="tv-next-icon" aria-hidden>
                <Icon name={attentionKind(next).icon} size={26} />
              </span>
              <div className="tv-next-body">
                <p className="tv-next-tag">Comece por aqui · {next.pending ? "Pendência" : "Orientação"}</p>
                <h2 id="next-action-title">{next.title}</h2>
                {next.note && (
                  <p className="tv-next-person">
                    <strong>{nextName}</strong>
                    {nextMeta.length > 0 && <span> · {nextMeta.join(" · ")}</span>}
                  </p>
                )}
              </div>
              <div className="tv-next-actions">
                <PortalLink
                  screen={next.screen}
                  params={{ j: next.person, o: next.occurrence, s: next.support }}
                  className="tv-btn tv-btn-primary"
                >
                  {next.pending ? "Resolver agora" : "Abrir orientação"}
                  <Icon name="arrow_forward" size={18} />
                </PortalLink>
                {next.person && (
                  <PortalLink screen="P-03" params={{ j: next.person }} className="tv-btn tv-btn-ghost">
                    Ver jornada
                  </PortalLink>
                )}
              </div>
            </section>
          ) : (
            <section className="tv-card tv-next is-calm" aria-label="Próxima ação">
              <span className="tv-next-icon" aria-hidden>
                <Icon name="task_alt" size={26} />
              </span>
              <div className="tv-next-body">
                <p className="tv-next-tag">Próxima ação</p>
                <h2>Tudo em dia por aqui.</h2>
                <p className="tv-next-person">Nenhum registro ou retorno aguardando você.</p>
              </div>
            </section>
          )}

          <section className="tv-card" aria-labelledby="types-title">
            <div className="tv-card-head">
              <div>
                <h2 id="types-title">Pendências por tipo</h2>
                <p className="tv-card-sub">{plural(pendingCount, "item aguardando", "itens aguardando")} você</p>
              </div>
              <PortalLink screen="P-11" className="tv-link">
                Ver todas
                <Icon name="chevron_right" size={16} />
              </PortalLink>
            </div>
            {byType.length ? (
              <RankedBars caption="Pendências por tipo" data={byType} tone="coral" />
            ) : (
              <Empty>Nenhuma pendência no momento.</Empty>
            )}
          </section>
        </div>

        <section className="tv-card tv-week" aria-labelledby="week-title">
          <div className="tv-card-head">
            <div>
              <h2 id="week-title">Aulas da semana</h2>
              <p className="tv-card-sub">{plural(weekTotal, "aula prevista", "aulas previstas")} de segunda a sábado</p>
            </div>
          </div>
          <ColumnChart caption="Aulas previstas por dia da semana" data={week} tone="blue" />
        </section>

        <section className="tv-card tv-attention" aria-labelledby="attention-title">
          <div className="tv-card-head">
            <h2 id="attention-title">Precisa da sua atenção</h2>
            <span className="tv-count" aria-label={plural(items.length, "item", "itens")}>
              {items.length}
            </span>
          </div>
          <div className="tv-attention-list">
            {rest.map((a) => {
              const k = attentionKind(a);
              return (
                <PortalLink
                  key={a.id}
                  screen={a.screen}
                  params={{ j: a.person, o: a.occurrence, s: a.support }}
                  className={`tv-attention-item tone-${k.tone}`}
                >
                  <span className="tv-attention-icon" aria-hidden>
                    <Icon name={k.icon} size={18} />
                  </span>
                  <span className="tv-attention-text">
                    <strong>{a.title}</strong>
                    <span>{a.note}</span>
                  </span>
                  {k.tag && <span className="tv-chip is-muted">{k.tag}</span>}
                </PortalLink>
              );
            })}
            {!items.length && <Empty>Tudo em dia por aqui.</Empty>}
            {items.length > 0 && !rest.length && (
              <Empty>O item que precisa de você está em destaque acima.</Empty>
            )}
          </div>
          <div className="tv-card-foot">
            <PortalLink screen="P-11" className="tv-link">
              Ver todas as pendências
              <Icon name="chevron_right" size={16} />
            </PortalLink>
            <PortalLink screen="P-12" className="tv-link tv-link-muted">
              Orientações
            </PortalLink>
          </div>
        </section>
      </div>

      <Mural
        rows={(mural.dados ?? []).map((p) => ({
          key: p.id,
          category: p.categoria,
          title: p.titulo,
          description: p.descricao,
          priority: p.prioridade,
          cta: p.acaoTexto,
          destination: p.acaoDestino,
        }))}
      />
    </div>
  );
}
export { Students } from "./roster";
