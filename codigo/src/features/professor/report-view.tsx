"use client";
/**
 * P-09 · Relatório semestral (composição Stitch).
 * O relatório é escrito pelo professor: os cinco blocos começam com o texto
 * salvo pelo próprio professor (ou em branco). Os dados de apoio ficam à parte,
 * só para consulta, e nunca são copiados para os blocos.
 */
import type { ReactNode } from "react";
import pedagogy from "@/data/pedagogy.json";
import { momentLabels } from "@/data/catalog";
import type { Lesson, Person, PortalState } from "@/domain/models";
import { list, str, versions } from "@/domain/records";
import { dateLabel } from "@/domain/selectors";
import {
  RecordForm,
  type FormField,
  type FormSection,
  type Values,
} from "@/components/organisms/record-form";
import {
  ContextPanel,
  SoftChip,
} from "@/components/molecules/record-layout";
import { RecordHero } from "./record-hero";
import { RecordTopics } from "@/components/organisms/journey-history";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import {
  RECTIFICATION_DONE,
  RECTIFICATION_DURING,
  isFrozenReport,
  pendingRectification,
  rectificationHistory,
  rectificationStage,
  reportStateLabel,
} from "@/domain/report-rectification";

/** Nomes de exibição dos cinco blocos oficiais (a chave salva não muda). */
export const reportBlockTitles: Record<string, string> = {
  "Conteúdos e experiências": "Conteúdos e experiências trabalhados",
  "Evoluções percebidas": "Evoluções percebidas",
  "Aspectos em desenvolvimento": "Aspectos em desenvolvimento",
  "Próximos objetivos": "Próximos objetivos",
  Observações: "Observações",
};
const blockHelp: Record<string, string> = {
  "Conteúdos e experiências":
    "Estudos musicais, repertório e vivências do período, nas suas palavras.",
  "Evoluções percebidas":
    "Conquistas observadas no desenvolvimento musical, na segurança e na autonomia.",
  "Aspectos em desenvolvimento":
    "Desafios vigentes e caminhos de mediação, com evidências observáveis.",
  "Próximos objetivos": "Direções pedagógicas para o próximo período.",
  Observações: "Informações relevantes não contempladas nos blocos anteriores.",
};
const labels = pedagogy.reportLabels;

type Report = PortalState["professor"]["reports"][string];

function stateChip(report?: Report) {
  // Nomes institucionais da P-R7 (CT-19; E2 v1.3 §3).
  const label = reportStateLabel(report);
  if (!report?.state) return <SoftChip dot>{label}</SoftChip>;
  if (pendingRectification(report))
    return (
      <SoftChip tone="amber" dot>
        {label} · retificação solicitada
      </SoftChip>
    );
  if (
    report.state === "Devolvido para ajuste" ||
    rectificationStage(report) === "Ajustes solicitados"
  )
    return (
      <SoftChip tone="amber" dot>
        {report.state === "Em retificação"
          ? "Em retificação · ajustes solicitados"
          : "Ajustes solicitados pela Coordenação"}
      </SoftChip>
    );
  if (report.state === "Em retificação")
    return (
      <SoftChip tone="amber" dot>
        Em retificação
        {rectificationStage(report) === "Em revisão"
          ? " · em revisão pela Coordenação"
          : ""}
      </SoftChip>
    );
  if (report.state === "Em análise")
    return (
      <SoftChip tone="blue" dot>
        Em revisão pela Coordenação
      </SoftChip>
    );
  return (
    <SoftChip tone="blue" dot>
      {label}
    </SoftChip>
  );
}

/**
 * Retificação (CT-19, VT-20): solicitação com justificativa sobre versão
 * Aprovada ou Retificada; mensagens exatas do CA v1.6 durante e depois.
 */
function RectificationNotice({
  report,
  onRequest,
}: {
  report?: Report;
  /** F2: POST /api/professor/jornadas/{id}/relatorio/retificacao/. */
  onRequest?: (v: Values) => Promise<void>;
}) {
  if (!report) return null;
  const pending = pendingRectification(report);
  const last = rectificationHistory(report).at(-1);
  const refused = !pending && str(last?.state) === "Recusada";
  if (report.state === "Em retificação")
    return (
      <section
        className="lp-rec-card rt-notice is-warm"
        aria-label="Retificação do relatório"
      >
        <span className="lp-rec-head-icon is-warm" aria-hidden>
          <Icon name="history_edu" size={22} />
        </span>
        <div>
          <h2>Retificação autorizada</h2>
          <p role="status">{RECTIFICATION_DURING}</p>
          {rectificationStage(report) === "Em revisão" && (
            <p className="lp-rec-muted">
              A nova versão está em revisão pela Coordenação.
            </p>
          )}
        </div>
      </section>
    );
  if (!isFrozenReport(report)) return null;
  return (
    <>
      {report.state === "Retificado" && (
        <section
          className="lp-rec-card rt-notice is-done"
          aria-label="Relatório retificado"
        >
          <span className="lp-rec-head-icon" aria-hidden>
            <Icon name="task_alt" size={22} />
          </span>
          <div>
            <h2>Retificado</h2>
            <p role="status">{RECTIFICATION_DONE}</p>
          </div>
        </section>
      )}
      {refused && (
        <section
          className="lp-rec-card rt-notice"
          aria-label="Retificação recusada"
        >
          <span className="lp-rec-head-icon" aria-hidden>
            <Icon name="block" size={22} />
          </span>
          <div>
            <h2>Retificação recusada pela Coordenação</h2>
            <p>
              O relatório continua {reportStateLabel(report)}.{" "}
              {str(last?.comment)}
            </p>
          </div>
        </section>
      )}
      {pending ? (
        <section
          className="lp-rec-card rt-notice is-warm"
          aria-label="Solicitação de retificação"
        >
          <span className="lp-rec-head-icon is-warm" aria-hidden>
            <Icon name="hourglass_top" size={22} />
          </span>
          <div>
            <h2>Solicitação de retificação aguardando decisão</h2>
            <p>
              A Coordenação vai autorizar ou recusar. Até lá, o relatório
              continua {reportStateLabel(report)}.
            </p>
            <p className="lp-rec-muted">
              Justificativa: {str(pending.justification)}
            </p>
          </div>
        </section>
      ) : (
        onRequest && (
          <section
            className="lp-rec-card rt-request"
            aria-labelledby="rt-request-title"
          >
            <h2 id="rt-request-title">
              <Icon name="history_edu" size={20} />
              Solicitar retificação
            </h2>
            <p className="lp-rec-muted">
              Esta versão foi aprovada e não pode ser reenviada. Para corrigir,
              solicite a retificação com a justificativa. Se a Coordenação
              autorizar, a correção vira uma nova versão e a aprovada fica no
              histórico.
            </p>
            <RecordForm
              key={report.version + ":" + rectificationHistory(report).length}
              id={"report-rectification:" + report.version}
              fields={[
                {
                  name: "justification",
                  label: "Justificativa da retificação",
                  placeholder: "Explique o que muda e por quê.",
                  required: true,
                },
              ]}
              submit="Conferir solicitação"
              reviewTitle="Conferir solicitação de retificação"
              onSubmit={onRequest}
            />
          </section>
        )
      )}
    </>
  );
}

/** Dados do período para consulta (não viram texto do relatório). */
/** Dados de apoio do período, lidos do servidor (jornada-servidor.tsx). */
export interface ApoioDoRelatorio {
  lessons: Lesson[];
  moment?: { date?: string; values: string[] };
  map?: { date?: string; contents: Record<string, unknown> };
  evolution: { date: string }[];
  indications: { id: string; type: string; state: string; participation: string }[];
}

function SupportData({ person, apoio }: { person: Person; apoio: ApoioDoRelatorio }) {
  const im = /IM[123]/.test(person.nucleus);
  const lessons = apoio.lessons;
  const moment = apoio.moment;
  const map = apoio.map;
  const count = (axis: number) => {
    const out: Record<string, number> = {};
    Object.entries(map?.contents || {}).forEach(([k, c]) => {
      if (k.split("-")[1] !== String(axis)) return;
      const s = str((c as { state?: string }).state);
      if (s && s !== "Não observado") out[s] = (out[s] || 0) + 1;
    });
    return Object.entries(out);
  };
  const evolution = apoio.evolution;
  const indications = apoio.indications;
  return (
    <ContextPanel
      icon="menu_book"
      title="Dados de apoio do período"
      meta={
        "Registros · Momento Atual · " +
        (im ? "Evolução da criança" : "Nivelamento") +
        " · Experiências"
      }
      tag={<span className="lp-ctx-action">Consultar</span>}
      className="lp-report-support"
      collapsed
    >
      <p className="lp-rec-note">
        <Icon name="verified_user" size={18} />
        <span>
          Memória do percurso para consulta. Nada daqui é escrito no relatório:
          o texto dos blocos é do professor.
        </span>
      </p>
      <section className="lp-support-block" aria-label="Registros de aula">
        <h3>
          <Icon name="event_note" size={18} />
          Registros de aula
          <small>{lessons.length}</small>
        </h3>
        {lessons.slice(0, 3).map((l) => (
          <p key={l.id}>
            <strong>{dateLabel(l.date)}</strong> ·{" "}
            {str(l.focus) || l.work.slice(0, 80)}
          </p>
        ))}
        {!lessons.length && (
          <p className="lp-rec-muted">Nenhuma aula registrada.</p>
        )}
        <PortalLink screen="P-13" params={{ j: person.id }} className="lp-link">
          Linha do tempo
          <Icon name="arrow_forward" size={16} />
        </PortalLink>
      </section>
      <section className="lp-support-block" aria-label="Momento Atual">
        <h3>
          <Icon name="psychology" size={18} />
          Momento Atual
          {moment?.date && <small>{dateLabel(moment.date)}</small>}
        </h3>
        <p>{moment?.values[1] || "Ainda não registrado."}</p>
        <span className="visually-hidden">{momentLabels[1]}</span>
        <PortalLink screen="P-05" params={{ j: person.id }} className="lp-link">
          Abrir Momento Atual
          <Icon name="arrow_forward" size={16} />
        </PortalLink>
      </section>
      {im ? (
        <section className="lp-support-block" aria-label="Evolução da criança">
          <h3>
            <Icon name="eco" size={18} />
            Evolução da criança
            <small>{evolution.length}</small>
          </h3>
          <p>
            {evolution.length
              ? "Última observação em " + dateLabel(str(evolution.at(-1)?.date))
              : "Nenhuma observação registrada."}
          </p>
          <PortalLink
            screen="P-16"
            params={{ j: person.id }}
            className="lp-link"
          >
            Abrir Evolução da criança
            <Icon name="arrow_forward" size={16} />
          </PortalLink>
        </section>
      ) : (
        <section className="lp-support-block" aria-label="Mapa de nivelamento">
          <h3>
            <Icon name="hub" size={18} />
            Mapa de nivelamento
            {map?.date ? <small>{dateLabel(str(map.date))}</small> : null}
          </h3>
          {map ? (
            [1, 2].map((axis) => (
              <div className="lp-support-dim" key={axis}>
                <span>
                  {axis === 1 ? "Conteúdo Musical" : "Conteúdo Técnico"}
                </span>
                <span className="lp-support-states">
                  {count(axis).length
                    ? count(axis).map(([s, n]) => (
                        <span key={s} className="lp-state-tag">
                          {s} · {n}
                        </span>
                      ))
                    : "Sem conteúdos observados"}
                </span>
              </div>
            ))
          ) : (
            <p className="lp-rec-muted">Leitura ainda não registrada.</p>
          )}
          <PortalLink
            screen="P-08"
            params={{ j: person.id }}
            className="lp-link"
          >
            Abrir mapa
            <Icon name="arrow_forward" size={16} />
          </PortalLink>
        </section>
      )}
      <section className="lp-support-block" aria-label="Experiências">
        <h3>
          <Icon name="celebration" size={18} />
          Experiências
          <small>{indications.length}</small>
        </h3>
        {indications.map((i) => (
          <p key={str(i.id)}>
            {str(i.type)} · {str(i.state)} · {str(i.participation)}
          </p>
        ))}
        {!indications.length && (
          <p className="lp-rec-muted">Nenhuma indicação registrada.</p>
        )}
        <PortalLink screen="P-07" params={{ j: person.id }} className="lp-link">
          Abrir Experiências
          <Icon name="arrow_forward" size={16} />
        </PortalLink>
      </section>
    </ContextPanel>
  );
}

export function ReportView({
  person: p,
  report: old,
  values,
  currentVersion,
  onSubmit,
  onRequestRectification,
  steps,
  apoio,
  docente,
}: {
  person: Person;
  report?: Report;
  values: string[];
  currentVersion: number;
  /** F2: POST /api/professor/jornadas/{id}/relatorio/ (ESC-04, também na retificação). */
  onSubmit: (v: Values) => Promise<void>;
  /** ESC-77: solicitar retificação de versão Aprovada ou Retificada. */
  onRequestRectification?: (v: Values) => Promise<void>;
  /** Etapas do relatório (componente existente). */
  steps?: ReactNode;
  apoio: ApoioDoRelatorio;
  /** Autoria exibida (titular da Jornada, pelo servidor). */
  docente: string;
}) {
  const returned =
    old?.state === "Devolvido para ajuste" ||
    rectificationStage(old) === "Ajustes solicitados";
  const lastReturn = list(old?.decisions)
    .filter((d) =>
      ["Devolvido para ajuste", "Ajuste solicitado na retificação"].includes(
        str(d.action),
      ),
    )
    .at(-1);
  // Versão aprovada fica congelada; durante a revisão da retificação também.
  const frozen =
    isFrozenReport(old) ||
    (old?.state === "Em retificação" &&
      rectificationStage(old) === "Em revisão");
  const block = str(old?.reviewBlock) || str(lastReturn?.block);
  const request = str(old?.request);
  const note = (label: string) =>
    returned && block === label ? (
      <div className="lp-report-return" role="note">
        <span className="lp-report-return-head">
          <Icon name="rate_review" size={18} />
          <strong>Ajuste solicitado pela Coordenação</strong>
          {lastReturn && (
            <small>
              {str(lastReturn.author)} · {dateLabel(str(lastReturn.at))}
            </small>
          )}
        </span>
        <p>
          {str(lastReturn?.comment) ||
            request.replace(new RegExp("^" + label + ":\\s*"), "")}
        </p>
      </div>
    ) : undefined;
  const fields: FormField[] = labels.map((label, i) => ({
    name: "r" + i,
    label: "Texto do professor · " + (reportBlockTitles[label] || label),
    required: i < 4,
    group: label,
    help: blockHelp[label],
  }));
  const sections: Record<string, FormSection> = Object.fromEntries(
    labels.map((label, i) => {
      const target = returned && block === label;
      return [
        label,
        {
          number: i + 1,
          title: reportBlockTitles[label] || label,
          tone: target ? "attention" : undefined,
          lead: note(label),
          collapsible: returned && !!block && !target,
          open: !(returned && !!block && !target && values[i]),
          status: (v: Values) =>
            target ? (
              <span className="lp-block-status is-attention">
                <Icon name="edit_note" size={16} />
                Ajuste solicitado
              </span>
            ) : v["r" + i]?.trim() ? (
              <span className="lp-block-status is-done">
                <Icon name="check_circle" size={16} />
                Preenchido
              </span>
            ) : i < 4 ? (
              <span className="lp-block-status">A preencher</span>
            ) : (
              <span className="lp-block-status">Opcional</span>
            ),
        } satisfies FormSection,
      ];
    }),
  );
  const deliveries = list(old?.deliveries);
  const history: ReactNode = (
    <ContextPanel
      icon="history"
      title="Versões e entrega"
      meta={
        old
          ? `Versão ${old.version} · ${dateLabel(str(old.date))}`
          : "Nenhuma versão enviada"
      }
      className="lp-report-versions"
    >
      <p className="lp-rec-muted">
        Cada envio gera uma versão; as anteriores ficam preservadas. Aprovação e
        entrega à família cabem à Coordenação.
      </p>
      <div className="lp-report-delivery">
        <span className="ds-label">Entrega à família</span>
        <strong>
          {deliveries.length
            ? str(deliveries.at(-1)?.result)
            : "Entrega não registrada"}
        </strong>
        {deliveries.map((d, n) => (
          <small key={n}>
            {str(d.date)} · {str(d.result)} · {str(d.medium)} · {str(d.owner)}
          </small>
        ))}
      </div>
      <ul className="lp-rec-versions" id="report-history">
        {versions(old).map((r, i) => (
          <li key={i}>
            <details>
              <summary className="lp-rec-version-row">
                <span className="lp-rec-version-text">
                  <strong>Versão {str(r.version)}</strong>
                  <small>
                    {reportStateLabel(r)}
                    {str(r.date) ? " · " + dateLabel(str(r.date)) : ""}
                  </small>
                </span>
                <Icon name="visibility" size={18} />
              </summary>
              <div className="lp-rec-topics">
                <RecordTopics
                  record={r}
                  labels={labels.map((l) => reportBlockTitles[l] || l)}
                />
                {list(r.decisions).map((d, n) => (
                  <p key={n}>
                    {str(d.action)} · {str(d.block)} · {str(d.comment)} ·{" "}
                    {str(d.at)}
                  </p>
                ))}
              </div>
            </details>
          </li>
        ))}
      </ul>
    </ContextPanel>
  );
  return (
    <div className="lp-rec lp-rec-report tpx-rec ds-scope">
      <RecordHero
        title="Relatório Semestral"
        lead="Síntese autoral do professor sobre a trajetória pedagógica do período."
        journey={{ j: p.id }}
        person={p}
        tools={
          old ? (
            <a className="tv-btn tv-btn-ghost tj-tool" href="#report-history">
              <Icon name="history" size={18} />
              Histórico (v{old.version})
            </a>
          ) : undefined
        }
        tags={stateChip(old)}
        meta={
          <span>
            <Icon name="person" size={16} />
            {docente} (autoria)
          </span>
        }
      />
      {steps}
      <RectificationNotice
        report={old}
        onRequest={onRequestRectification}
      />
      {returned && (
        <section
          className="lp-rec-card lp-report-alert"
          aria-label="Orientação da Coordenação"
        >
          <span className="lp-rec-head-icon is-warm" aria-hidden>
            <Icon name="feedback" size={22} />
          </span>
          <div>
            <h2>Ajuste pontual solicitado pela Coordenação</h2>
            <p>
              {block ? (
                <>
                  O ajuste foi pedido no bloco{" "}
                  <strong>
                    {labels.indexOf(block) + 1}.{" "}
                    {reportBlockTitles[block] || block}
                  </strong>
                  . Os demais blocos permanecem como você escreveu.
                </>
              ) : (
                request
              )}
            </p>
          </div>
        </section>
      )}
      <div className="lp-rec-grid">
        <aside className="lp-rec-side" aria-label="Dados de apoio e versões">
          <SupportData person={p} apoio={apoio} />
          {history}
        </aside>
        <div className="lp-rec-main">
          {frozen ? (
            <section
              className="lp-rec-card rt-frozen"
              aria-label="Texto da versão atual"
            >
              <p className="lp-rec-kicker">
                Versão {currentVersion} · {reportStateLabel(old)} · somente
                leitura
              </p>
              <RecordTopics
                record={old}
                labels={labels.map((l) => reportBlockTitles[l] || l)}
              />
            </section>
          ) : (
            <RecordForm
              key={currentVersion + ":" + old?.state}
              id={"report:" + p.id + ":" + currentVersion}
              initial={Object.fromEntries(
                labels.map((_, i) => ["r" + i, values[i] || ""]),
              )}
              fields={fields}
              variant="stitch"
              sections={sections}
              draftLabel="Rascunho salvo"
              submitIcon="send"
              submit={
                old?.state === "Em retificação"
                  ? "Conferir e enviar a retificação"
                  : old
                    ? "Conferir e reenviar à Coordenação"
                    : "Conferir e enviar à Coordenação"
              }
              reviewTitle="Conferir envio do relatório"
              onSubmit={onSubmit}
            />
          )}
          <p className="lp-rec-footnote lp-report-foot">
            <Icon name="info" size={16} />A autoria pedagógica deste relatório é
            do professor. A Coordenação revisa, aprova e registra a entrega à
            família.
          </p>
        </div>
      </div>
    </div>
  );
}
