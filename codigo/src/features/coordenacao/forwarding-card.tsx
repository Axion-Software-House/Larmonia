"use client";
/**
 * C-03 · cartão "Encaminhamento da Direção" (B2.2; VIS-02 aprovada com ajuste).
 *
 * - Aparece só quando há encaminhamento vinculado ao pedido; sem ele, a C-03
 *   fica exatamente como a versão aprovada.
 * - Posição: no computador, entre "Contexto da Jornada Musical" e "Histórico
 *   da situação"; no celular, depois do histórico e antes de "Condução da
 *   situação" (a C-03 renderiza o cartão nas duas posições, com `d-only` e
 *   `m-only`, como já faz em outros blocos).
 * - Mostra só a providência compartilhável e os dados de execução; a
 *   fundamentação da Direção nunca chega aqui.
 * - Abrir a tela não confirma o recebimento (DEC-03). As ações seguem
 *   `allowedActions` do domínio; a Direção atuando na Coordenação acompanha,
 *   mas não confirma nem executa o próprio encaminhamento.
 * - Não é uma ação da condução pedagógica: o formulário "Condução da
 *   situação" não muda.
 * - F2: os encaminhamentos chegam com o pedido (`GET
 *   /api/coordenacao/apoio/{id}/`) e cada ato vai ao servidor
 *   (`/api/coordenacao/encaminhamentos/{id}/ato/`), com os eventos esperados.
 */
import { useRef, useState } from "react";
import { usePortal } from "@/infrastructure/portal-provider";
import { enviarApi, novaChave } from "@/infrastructure/api-portal";
import { useAtuacao } from "@/features/coordenacao/servidor";
import { Icon } from "@/components/atoms/icon";
import { Button } from "@/components/atoms/button";
import { TextArea, Select } from "@/components/molecules/field";
import { ConfirmDialog } from "@/components/organisms/confirm-dialog";
import { dateLabel } from "@/domain/selectors";
import { shortDate } from "@/features/coordenacao/overview";
import {
  allowedActions,
  eventLabel,
  forwardingCurrent,
  forwardingStatus,
  isOpen,
  lastEvent,
  type ForwardingAction,
  type ForwardingStatus,
} from "@/domain/forwarding";
import type { Forwarding } from "@/domain/models";

const TZ = "America/Fortaleza";
/** Data e hora gravadas, no fuso de Fortaleza (sem alterar o dado). */
export const when = (at: string) => {
  const d = new Date(at);
  if (!at || Number.isNaN(d.getTime())) return at || "Data não informada";
  return (
    d.toLocaleDateString("pt-BR", { timeZone: TZ }) +
    " · " +
    d.toLocaleTimeString("pt-BR", {
      timeZone: TZ,
      hour: "2-digit",
      minute: "2-digit",
    })
  );
};
/** Formato de data da C-03 ("02 nov · 14:00"), no fuso de Fortaleza. */
const stamp = (at: string) => {
  const d = new Date(at);
  if (!at || Number.isNaN(d.getTime())) return at || "Data não informada";
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const g = (t: string) => f.find((p) => p.type === t)?.value || "";
  return (
    shortDate(g("year") + "-" + g("month") + "-" + g("day")) +
    " · " +
    g("hour") +
    ":" +
    g("minute")
  );
};
export const forwardingTone = (s: ForwardingStatus) =>
  s === "Enviado"
    ? "tertiary"
    : s === "Concluído"
      ? "outline"
      : s === "Devolvido à Direção"
        ? "tertiary"
        : s === "Recebido"
          ? "secondary"
          : "primary";

const COORD_ACTIONS: Partial<Record<ForwardingAction, [string, string]>> = {
  providencia: ["Registrar providência", "Providência registrada"],
  conclusao: ["Concluir", "Registro de conclusão"],
  devolucao: ["Devolver à Direção", "Motivo da devolução"],
};

function Acts({ f, onDone }: { f: Forwarding; onDone: () => void }) {
  const { notice } = usePortal();
  const { atuacao, direcao: direction } = useAtuacao();
  const origin = direction ? "direcao" : "coordenacao";
  const chave = useRef(novaChave());
  const allowed = allowedActions(f, origin);
  const options = allowed.filter((a) => COORD_ACTIONS[a]);
  const [choice, setChoice] = useState<ForwardingAction | "">("");
  const [text, setText] = useState("");
  const [review, setReview] = useState<ForwardingAction | "">("");
  const [expected, setExpected] = useState(f.events.length);
  const current = (choice || options[0]) as ForwardingAction;
  const confirm = async () => {
    await enviarApi(`/api/coordenacao/encaminhamentos/${f.id}/ato/`, {
      chaveOperacao: chave.current,
      eventosEsperados: expected,
      acao: review,
      texto: text,
      ...(atuacao ? { atuacao } : {}),
    });
    chave.current = novaChave();
  };
  if (direction)
    return (
      <p className="ls-muted">
        A Direção acompanha este encaminhamento. O recebimento e as providências
        são registrados pela Coordenação.
      </p>
    );
  return (
    <>
      {allowed.includes("recebimento") && (
        <div className="lf-actions">
          <p className="ls-muted">
            <strong>Abrir esta tela não confirma o recebimento.</strong>
          </p>
          <Button
            variant="primary"
            onClick={() => {
              setExpected(f.events.length);
              setReview("recebimento");
            }}
          >
            <Icon name="task_alt" size={20} />
            Confirmar recebimento
          </Button>
        </div>
      )}
      {options.length > 0 && (
        <form
          className="lf-form"
          aria-label="Registro do encaminhamento"
          onSubmit={(e) => {
            e.preventDefault();
            setExpected(f.events.length);
            setReview(current);
          }}
        >
          <Select
            label="Registro"
            options={options.map((a) => COORD_ACTIONS[a]![0])}
            value={COORD_ACTIONS[current]![0]}
            onChange={(e) =>
              setChoice(
                options.find((a) => COORD_ACTIONS[a]![0] === e.target.value) ||
                  "",
              )
            }
          />
          <TextArea
            label={COORD_ACTIONS[current]![1]}
            value={text}
            required
            rows={3}
            onChange={(e) => setText(e.target.value)}
          />
          <Button type="submit" variant="primary">
            <Icon name="check_circle" size={20} />
            Conferir registro
          </Button>
        </form>
      )}
      {review && (
        <ConfirmDialog
          title={
            review === "recebimento"
              ? "Confirmar recebimento"
              : COORD_ACTIONS[review]![0]
          }
          onClose={() => setReview("")}
          onConfirm={async () => {
            await confirm();
            setText("");
            setChoice("");
            notice(
              review === "recebimento"
                ? "Recebimento confirmado. A Direção acompanha o encaminhamento."
                : "Registro incluído no encaminhamento.",
            );
            onDone();
          }}
        >
          {review === "recebimento" ? (
            <p>
              Registra que a Coordenação recebeu o encaminhamento, com sua
              identificação e a data de agora.
            </p>
          ) : (
            <p>
              <strong>{COORD_ACTIONS[review]![1]}:</strong> {text}
            </p>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}

function Card({
  f,
  place,
  earlier,
  closedSupport = false,
  today,
  onDone,
}: {
  f: Forwarding;
  place: "d" | "m";
  earlier: number;
  /** Pedido pedagógico encerrado (B2.5, VIS-04). */
  closedSupport?: boolean;
  /** Hoje do servidor, para o prazo vencido. */
  today: string;
  onDone: () => void;
}) {
  const status = forwardingStatus(f);
  const cur = forwardingCurrent(f);
  const sent = f.events[0];
  const received = lastEvent(f, "recebimento");
  const closing = lastEvent(f, "conclusao");
  const back = lastEvent(f, "devolucao");
  const measures = f.events.filter((e) => e.type === "providencia");
  const late = !!cur.due && cur.due < today && status !== "Concluído";
  const titleId = "lf-title-" + place + "-" + f.id;
  return (
    <section
      className={`ls-card lf-card ${place === "d" ? "d-only" : "m-only"}`}
      aria-labelledby={titleId}
      data-forwarding={f.id}
    >
      <div className="ls-card-head">
        <span className="ls-card-icon" aria-hidden>
          <Icon name="assignment_turned_in" size={20} />
        </span>
        <div>
          <h2 id={titleId}>Encaminhamento da Direção</h2>
          <p className="d-only">Providência solicitada pela Direção</p>
        </div>
        <span className="ls-time">Enviado em {stamp(sent.at)}</span>
      </div>
      {/* B2.5 · VIS-04: só com o pedido encerrado e o encaminhamento aberto.
          DB25-04: o texto acompanha a situação do encaminhamento. */}
      {closedSupport && isOpen(f) && (
        <div className="lf-closed-note" role="note">
          <Icon name="info" size={20} />
          {status === "Devolvido à Direção" ? (
            <p>
              <strong>
                Este pedido está encerrado, mas o encaminhamento foi devolvido à
                Direção.
              </strong>
              O próximo passo depende de uma decisão da Direção.
            </p>
          ) : (
            <p>
              <strong>
                Este pedido está encerrado, mas existe um encaminhamento
                institucional em acompanhamento.
              </strong>
              A providência poderá continuar sendo conduzida pela Coordenação
              sem reabrir o pedido pedagógico.
            </p>
          )}
        </div>
      )}
      <dl className="ls-facts lf-facts">
        <div>
          <dt>Situação</dt>
          <dd className={`lq-state tone-${forwardingTone(status)}`}>
            <span className="lq-dot" aria-hidden />
            {status}
          </dd>
        </div>
        <div>
          <dt>Responsável pela continuidade</dt>
          <dd>{cur.responsible || "Não informado"}</dd>
        </div>
        <div>
          <dt>Prazo</dt>
          <dd>
            {cur.due ? dateLabel(cur.due) : "Não informado"}
            {late ? " · vencido" : ""}
          </dd>
        </div>
      </dl>
      <div className="ls-subject">
        <small>Providência solicitada</small>
        <p className="preserve-lines">{cur.request}</p>
      </div>
      <p className="ls-muted">
        Decisão institucional · versão {cur.decisionVersion}. A fundamentação da
        Direção não aparece nesta tela.
      </p>
      {received && (
        <p className="ls-muted">
          Recebimento confirmado por {received.author} em {stamp(received.at)}.
        </p>
      )}
      {status === "Concluído" && closing && (
        <p className="ls-muted">
          Concluído por {closing.author} em {stamp(closing.at)}: {closing.text}
        </p>
      )}
      {status === "Devolvido à Direção" && back && (
        <p className="ls-muted">
          Devolvido à Direção por {back.author} em {stamp(back.at)}.
        </p>
      )}
      {status === "Devolvido à Direção" && back && (
        <p className="ls-muted preserve-lines">Motivo: {back.text}</p>
      )}
      {status === "Devolvido à Direção" && (
        <p className="ls-muted">Aguardando a Direção reenviar ou encerrar.</p>
      )}
      {status === "Em andamento" && measures.length > 0 && (
        <p className="ls-muted">
          {measures.length}{" "}
          {measures.length === 1
            ? "providência registrada"
            : "providências registradas"}
          ; última em {stamp(measures.at(-1)!.at)}.
        </p>
      )}
      <Acts key={f.events.length} f={f} onDone={onDone} />
      {earlier > 0 && (
        <p className="ls-muted">
          {earlier === 1
            ? "Há 1 encaminhamento anterior concluído neste pedido."
            : `Há ${earlier} encaminhamentos anteriores concluídos neste pedido.`}
        </p>
      )}
      <details className="lf-events">
        <summary>Histórico do encaminhamento ({f.events.length})</summary>
        <ol className="ls-history">
          {f.events.map((e, i) => (
            <li
              key={e.id}
              className={i === f.events.length - 1 ? "is-current" : ""}
            >
              <p className="ls-history-meta">
                <time dateTime={e.at}>{stamp(e.at)}</time>
                <span>{eventLabel(e)}</span>
              </p>
              <p className="ls-history-author">{e.author}</p>
              {e.text && <p className="preserve-lines">{e.text}</p>}
              {e.request && e.type !== "envio" && (
                <p className="preserve-lines">Providência: {e.request}</p>
              )}
            </li>
          ))}
        </ol>
      </details>
    </section>
  );
}

/** Cartão do encaminhamento mais recente do pedido, se houver. */
export function ForwardingCard({
  list,
  place,
  closedSupport,
  today,
  onDone,
}: {
  /** Encaminhamentos do pedido, em ordem (servidor). */
  list: Forwarding[];
  place: "d" | "m";
  closedSupport: boolean;
  today: string;
  onDone: () => void;
}) {
  const f = list.at(-1);
  if (!f) return null;
  return (
    <Card
      f={f}
      place={place}
      earlier={list.length - 1}
      closedSupport={closedSupport}
      today={today}
      onDone={onDone}
    />
  );
}
