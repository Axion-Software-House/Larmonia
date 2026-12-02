import type { LogEntry, Support } from "@/domain/models";
import { Badge } from "@/components/atoms/badge";
import {
  answeredBy,
  complementSituation,
  dayLabel,
  orientationSituation,
  orientationTitle,
  pertinenceLines,
  purposeLabel,
  replyTarget,
  responseOf,
  resumedAt,
  resumedLabel,
  WITHDRAWN_LABEL,
  withdrawnAt,
} from "@/domain/orientation";
import { isComplementRequest, originName } from "@/domain/support";
import { actOf } from "@/domain/act-nature";
import { shownAuthor } from "@/domain/direction-signature";

/**
 * B2.6 · identificação do ato nas telas do professor, só onde o histórico
 * ainda não o identificava (orientações com finalidade, complementos com
 * situação e retornos vinculados já têm rótulo próprio). Sem competência:
 * essa classificação é das telas C e D. Origem só quando registrada.
 */
function actLabel(support: Support, l: LogEntry): string {
  if (l.kind === "orientation" && purposeLabel(l)) return "";
  if (complementSituation(support, l)) return "";
  if (l.kind === "teacher-return" && answeredBy(support, l)) return "";
  const a = actOf(support, l);
  if (l.kind === "orientation")
    return originName(l) ? "Orientação da " + originName(l) : a.act;
  return a.origin && l.kind === "decision" ? a.act + " · " + a.origin : a.act;
}
/**
 * Histórico do pedido nas telas do professor. B2.3: com `support`, cada
 * orientação com finalidade gravada mostra origem, finalidade e situação;
 * registros sem finalidade ficam como antes.
 */
export function SupportTimeline({
  entries,
  support,
}: {
  entries: LogEntry[];
  support?: Support;
}) {
  return (
    <ol className="timeline">
      {entries.map((l, i) => (
        <li key={l.at + "-" + i}>
          <div className="timeline-meta">
            {/* B2.6: sem autoria registrada, rótulo neutro (nada presumido). */}
            <strong>{shownAuthor(l) || "Autoria não informada"}</strong>
            <time>
              {new Date(l.at).toLocaleString("pt-BR", {
                timeZone: "America/Fortaleza",
                dateStyle: "short",
                timeStyle: "short",
              })}
            </time>
            {/* Entradas restritas só chegam aqui na Coordenação (as telas P
                recebem publicLog). "decision-record" = justificativa da
                decisão; demais = registro restrito do formato antigo. */}
            {l.internal && (
              <Badge tone="neutral">
                {l.kind === "decision-record"
                  ? "Justificativa institucional · restrita à Coordenação"
                  : "Registro institucional anterior · restrito à Coordenação"}
              </Badge>
            )}
          </div>
          {support && l.kind === "orientation" && purposeLabel(l) && (
            <p className="op-line op-line-sm op-entry-purpose">
              <strong>{orientationTitle(l)}</strong> · {purposeLabel(l)}
              {orientationSituation(support, l) === "Aguardando resposta" && (
                <>
                  {" "}
                  · <strong>Aguardando sua resposta</strong>
                </>
              )}
              {orientationSituation(support, l) === "Respondida" && (
                <>
                  {" "}
                  · <strong>Respondida</strong> em{" "}
                  {dayLabel(responseOf(support, l)!.at)}
                </>
              )}
              {orientationSituation(support, l) === "Sem efeito" && (
                <>
                  {" "}
                  · <strong>{WITHDRAWN_LABEL}</strong> de{" "}
                  {dayLabel(withdrawnAt(support, l))}
                </>
              )}
              {resumedAt(support, l) && (
                <> · {resumedLabel(l, resumedAt(support, l))}</>
              )}
            </p>
          )}
          {support && l.kind === "teacher-return" && (
            <ReturnLink support={support} l={l} />
          )}
          {/* B2.5.1 · DB25-01: pedido de complemento com devolutiva própria. */}
          {support && complementSituation(support, l) && (
            <p className="op-line op-line-sm op-entry-purpose">
              <strong>Pedido de complemento</strong> ·{" "}
              {complementSituation(support, l) === "Atendido" ? (
                <>
                  <strong>Atendido</strong> em{" "}
                  {dayLabel(responseOf(support, l)!.at)}
                </>
              ) : complementSituation(support, l) === "Sem efeito" ? (
                <>
                  <strong>{WITHDRAWN_LABEL}</strong> de{" "}
                  {dayLabel(withdrawnAt(support, l))}
                </>
              ) : (
                <strong>Pendente</strong>
              )}
              {resumedAt(support, l) && (
                <> · {resumedLabel(l, resumedAt(support, l))}</>
              )}
            </p>
          )}
          {support && actLabel(support, l) && (
            <p className="op-line op-line-sm op-act">
              <strong>{actLabel(support, l)}</strong>
            </p>
          )}
          <p>{l.text}</p>
          {/* B2.5: motivo da reabertura, junto da decisão compartilhada. */}
          {typeof l.reason === "string" && l.reason && (
            <p className="op-line op-line-sm">
              <strong>Motivo da reabertura:</strong> {l.reason}
            </p>
          )}
          {/* B2.6.1 · DB26-01: avaliação das solicitações anteriores. */}
          {support &&
            pertinenceLines(support, l).map((t) => (
              <p className="op-line op-line-sm op-pertinence" key={t}>
                <strong>Pertinência:</strong> {t}
              </p>
            ))}
          {l.changes?.length ? (
            <details>
              <summary>Consultar alterações</summary>
              <ul>
                {l.changes.map((c, n) => (
                  <li key={n}>{c}</li>
                ))}
              </ul>
            </details>
          ) : null}
        </li>
      ))}
    </ol>
  );
}

/**
 * B2.4 · Retorno vinculado: a orientação respondida (origem registrada e
 * data) e o destinatário gravado. Retornos sem vínculo ficam como antes.
 */
export function ReturnLink({ support, l }: { support: Support; l: LogEntry }) {
  const o = answeredBy(support, l);
  if (!o) return null;
  // B2.5.1: o envio de complemento é identificado como tal.
  if (isComplementRequest(o))
    return (
      <p className="op-line op-line-sm op-entry-purpose">
        <strong>Complemento ao pedido de {dayLabel(o.at)}</strong>
        {originName(o) ? " · Origem do pedido: " + originName(o) : ""}
        {replyTarget(l) ? " · Destinatário: " + replyTarget(l) : ""}
      </p>
    );
  return (
    <p className="op-line op-line-sm op-entry-purpose">
      <strong>Retorno à orientação de {dayLabel(o.at)}</strong>
      {originName(o) ? " · Origem da orientação: " + originName(o) : ""}
      {replyTarget(l) ? " · Destinatário: " + replyTarget(l) : ""}
    </p>
  );
}
