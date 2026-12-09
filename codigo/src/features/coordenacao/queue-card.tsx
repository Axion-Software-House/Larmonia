"use client";
/**
 * VC-06 · Fila compartilhada na C-02 e na C-03 (CT-06, CT-07; D3, P-R4).
 *
 * Só acrescenta os controles às telas aprovadas: responsável identificado,
 * "Assumir", "Transferir" (escolha de conta), "Devolver à fila" e, para a
 * Direção, "Reatribuir", sempre com justificativa nos três últimos. As regras
 * ficam no domínio (`support-queue.ts`); a tela só as chama. A conferência
 * antes de abrir o diálogo usa a mesma função do domínio (sem regra
 * duplicada). A ausência de um botão não é proteção: o domínio recusa.
 */
import { useState } from "react";
import { personById } from "@/data/catalog";
import {
  COORDINATION_ACCOUNTS,
  DEMO_COORDINATION_ACCOUNT,
} from "@/data/coordination-accounts";
import { nucleusOfJourney } from "@/domain/encounter-flow";
import { closed } from "@/domain/support";
import { stamp } from "@/domain/records";
import {
  assumeSupport,
  eligibleAccounts,
  hasNucleus,
  queueStatus,
  queueStatusLabel,
  reassignSupport,
  returnToQueue,
  transferSupport,
  QUEUE_HELD,
  type QueueContext,
} from "@/domain/support-queue";
import type { PortalState, Support } from "@/domain/models";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { useDraft } from "@/infrastructure/use-draft";
import { Icon } from "@/components/atoms/icon";
import { ConfirmDialog } from "@/components/organisms/confirm-dialog";

/** Contas e núcleo da Jornada da demanda (demonstração; no servidor, F2). */
export const queueContext: QueueContext = {
  accounts: COORDINATION_ACCOUNTS,
  nucleusOf: (s) => nucleusOfJourney(personById(s.person)?.nucleus || ""),
};
/** Quem atua: a Direção (reatribui) ou a conta da Coordenação em uso. */
export function useQueueActor() {
  const { direction, author } = useActingAuthor();
  const account = direction
    ? undefined
    : COORDINATION_ACCOUNTS.find((a) => a.id === DEMO_COORDINATION_ACCOUNT);
  return { direction, author, account };
}
export const queueTone = (s: Support) =>
  queueStatus(s) === QUEUE_HELD
    ? "is-held"
    : s.pendingAssignment
      ? "is-pending"
      : "is-available";

/** Chip do responsável identificado (C-02 e C-03). */
export function QueueChip({ r }: { r: Support }) {
  return (
    <span className={`lq-chip cq-chip ${queueTone(r)}`}>
      <Icon name={r.holder ? "assignment_ind" : "inbox"} size={13} />
      {queueStatusLabel(r)}
    </span>
  );
}

/** C-02 · "Assumir" na linha da fila, com conferência. */
export function AssumeButton({ r }: { r: Support }) {
  const { update, notice } = usePortal();
  const { account } = useQueueActor();
  const [open, setOpen] = useState(false);
  const [expected, setExpected] = useState(r.log.length);
  if (
    !account ||
    r.holder ||
    closed(r) ||
    !hasNucleus(account, queueContext.nucleusOf(r))
  )
    return null;
  return (
    <>
      <button
        type="button"
        className="cq-assume"
        onClick={() => {
          setExpected(r.log.length);
          setOpen(true);
        }}
      >
        <Icon name="assignment_ind" size={16} />
        Assumir
      </button>
      {open && (
        <ConfirmDialog
          title="Assumir demanda"
          confirmLabel="Assumir demanda"
          confirmIcon="assignment_ind"
          backLabel="Cancelar"
          backIcon="close"
          onClose={() => setOpen(false)}
          onConfirm={() => {
            update((s) =>
              assumeSupport(
                s,
                r.id,
                {
                  account: account.id,
                  expectedLogLength: expected,
                  at: stamp(),
                },
                queueContext,
              ),
            );
            setOpen(false);
            notice("Demanda assumida. Você é o responsável atual.");
          }}
        >
          <AssumeSummary r={r} name={account.name} />
        </ConfirmDialog>
      )}
    </>
  );
}
const MONTHS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];
const dayMonth = (iso: string) => {
  const [, m, d] = iso.slice(0, 10).split("-").map(Number);
  return m && d ? `${d} ${MONTHS[m - 1]}` : iso;
};
const initials = (name: string) =>
  name
    .replace(/·.*$/, "")
    .split(/\s+/)
    .filter((w) => /^[A-ZÀ-Ú]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("") || "?";

/** Resumo da conferência de "Assumir" (C-02 e C-03): o pedido, quem
 *  responde agora e depois, e o registro no histórico. */
function AssumeSummary({ r, name }: { r: Support; name: string }) {
  const person = personById(r.person);
  const priority = r.coordPriority || "";
  const prioTone =
    priority === "Urgente"
      ? "is-urgent"
      : priority === "Alta"
        ? "is-high"
        : "is-regular";
  return (
    <div className="cq-sum">
      <div className="cq-sum-who">
        <span className="cq-sum-avatar" aria-hidden>
          {initials(person?.name || "Jornada")}
        </span>
        <div className="cq-sum-who-text">
          <strong>
            {person?.name || "Jornada"}
            {person?.instrument && <span> · {person.instrument}</span>}
          </strong>
          <span>{r.kind}</span>
        </div>
        <div className="cq-sum-tags">
          <span className={`cq-sum-tag ${prioTone}`}>
            <Icon name="flag" size={14} />
            {priority || "Prioridade a definir"}
          </span>
          {r.deadline && (
            <span className="cq-sum-tag">
              <Icon name="event" size={14} />
              Prazo {dayMonth(r.deadline)}
            </span>
          )}
        </div>
      </div>

      <div className="cq-sum-move">
        <div className="cq-sum-step">
          <small>Agora</small>
          <span className="cq-sum-holder">
            <span className="cq-sum-dot" aria-hidden>
              <Icon name="inbox" size={16} />
            </span>
            {r.holder?.name || "Disponível na fila"}
          </span>
        </div>
        <span className="cq-sum-arrow" aria-hidden>
          <Icon name="arrow_forward" size={20} />
        </span>
        <div className="cq-sum-step is-next">
          <small>Depois de confirmar</small>
          <span className="cq-sum-holder">
            <span className="cq-sum-dot" aria-hidden>
              {initials(name)}
            </span>
            {name}
            <em>você</em>
          </span>
        </div>
      </div>

      <p className="cq-sum-note">
        <Icon name="history" size={18} />
        Fica no histórico da demanda, com sua autoria e a data.
      </p>
    </div>
  );
}

type Mode = "transferir" | "devolver" | "reatribuir";
const MODE: Record<Mode, { label: string; icon: string; submit: string }> = {
  transferir: {
    label: "Transferir",
    icon: "swap_horiz",
    submit: "Conferir transferência",
  },
  devolver: {
    label: "Devolver à fila",
    icon: "undo",
    submit: "Conferir devolução",
  },
  reatribuir: {
    label: "Reatribuir",
    icon: "swap_horiz",
    submit: "Conferir reatribuição",
  },
};

/** C-03 · responsável pela demanda e controles da fila compartilhada. */
export function QueueCard({ r }: { r: Support }) {
  const { state, update, notice } = usePortal();
  const { direction, author, account } = useQueueActor();
  const draft = useDraft("queue-" + r.id, {
    mode: "" as Mode | "",
    to: "",
    justification: "",
  });
  const v = draft.value;
  const [review, setReview] = useState(false);
  const [expected, setExpected] = useState(r.log.length);
  const [error, setError] = useState("");
  const nucleus = queueContext.nucleusOf(r);
  const open = !closed(r);
  const mine = !!account && r.holder?.id === account.id;
  const canAssume =
    open && !!account && !r.holder && hasNucleus(account, nucleus);
  const modes: Mode[] = !open
    ? []
    : direction
      ? ["reatribuir"]
      : mine
        ? ["transferir", "devolver"]
        : [];
  const mode = v.mode && modes.includes(v.mode) ? v.mode : "";
  const destinations = eligibleAccounts(queueContext, r).filter(
    (a) => a.id !== r.holder?.id,
  );
  const at = () => stamp();
  const apply = (s: PortalState, n: number): PortalState =>
    mode === "transferir"
      ? transferSupport(
          s,
          r.id,
          {
            account: account?.id || "",
            to: v.to,
            justification: v.justification,
            expectedLogLength: n,
            at: at(),
          },
          queueContext,
        )
      : mode === "devolver"
        ? returnToQueue(
            s,
            r.id,
            {
              account: account?.id || "",
              justification: v.justification,
              expectedLogLength: n,
              at: at(),
            },
            queueContext,
          )
        : reassignSupport(
            s,
            r.id,
            {
              profile: direction ? "direcao" : "coordenacao",
              author,
              to: v.to,
              justification: v.justification,
              expectedLogLength: n,
              at: at(),
            },
            queueContext,
          );
  const assume = (s: PortalState, n: number) =>
    assumeSupport(
      s,
      r.id,
      { account: account?.id || "", expectedLogLength: n, at: at() },
      queueContext,
    );
  const destName = destinations.find((a) => a.id === v.to)?.name;
  return (
    <section className="ls-card cq-card" aria-labelledby="cq-title">
      <div className="ls-card-head">
        <span className="ls-card-icon" aria-hidden>
          <Icon name="assignment_ind" size={20} />
        </span>
        <div>
          <h2 id="cq-title">Responsável pela demanda</h2>
          <p>
            Fila compartilhada da Coordenação
            {nucleus ? " · núcleo " + nucleus : ""}
          </p>
        </div>
        <QueueChip r={r} />
      </div>
      <p className="cq-holder">
        {r.holder ? (
          <>
            Em condução por <strong>{r.holder.name}</strong>
          </>
        ) : (
          <strong>{queueStatusLabel(r)}</strong>
        )}
      </p>
      {open && r.holder && !mine && !direction && (
        <p className="ls-muted">
          Só o responsável atual transfere ou devolve esta demanda. A Direção
          reatribui.
        </p>
      )}
      {(canAssume || modes.length > 0) && (
        <div
          className="cq-actions"
          role="group"
          aria-label="Condução da demanda"
        >
          {canAssume && (
            <button
              type="button"
              className="cq-action is-primary"
              onClick={() => {
                setError("");
                setExpected(r.log.length);
                draft.save({ ...v, mode: "" });
                setReview(true);
              }}
            >
              <Icon name="assignment_ind" size={18} />
              Assumir
            </button>
          )}
          {modes.map((m) => (
            <button
              key={m}
              type="button"
              className="cq-action"
              aria-pressed={mode === m}
              onClick={() => {
                setError("");
                draft.save({ ...v, mode: mode === m ? "" : m });
              }}
            >
              <Icon name={MODE[m].icon} size={18} />
              {MODE[m].label}
            </button>
          ))}
        </div>
      )}
      {mode && (
        <form
          className="cq-form"
          onSubmit={(e) => {
            e.preventDefault();
            setError("");
            try {
              apply(state, r.log.length);
            } catch (x) {
              setError(x instanceof Error ? x.message : String(x));
              return;
            }
            setExpected(r.log.length);
            setReview(true);
          }}
        >
          {mode !== "devolver" && (
            <label className="ls-field">
              <span className="ls-field-label">Conta de destino</span>
              <select
                value={v.to}
                onChange={(e) => draft.save({ ...v, to: e.target.value })}
              >
                <option value="">Escolha a conta</option>
                {destinations.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <small>Contas com atribuição vigente no núcleo da demanda.</small>
            </label>
          )}
          <label className="ls-field">
            <span className="ls-field-label">Justificativa</span>
            <textarea
              required
              rows={3}
              placeholder="Ex.: explique o motivo do encaminhamento, em linguagem objetiva."
              value={v.justification}
              onChange={(e) =>
                draft.save({ ...v, justification: e.target.value })
              }
            />
            <small>
              Obrigatória. Fica no histórico da demanda, com autoria, data,
              responsável anterior e novo, para a Coordenação do núcleo e a
              Direção.
            </small>
          </label>
          <button type="submit" className="ls-submit" disabled={!draft.ready}>
            <Icon name="check_circle" size={20} />
            {MODE[mode].submit}
          </button>
        </form>
      )}
      {(error || draft.error) && (
        <p className="error" role="alert">
          {error || draft.error}
        </p>
      )}
      {review && (
        <ConfirmDialog
          title={
            mode
              ? mode === "transferir"
                ? "Transferir demanda"
                : mode === "devolver"
                  ? "Devolver à fila"
                  : "Reatribuir demanda"
              : "Assumir demanda"
          }
          onClose={() => setReview(false)}
          onConfirm={() => {
            update((s) => (mode ? apply(s, expected) : assume(s, expected)));
            draft.clear();
            setReview(false);
            notice(
              mode === "devolver"
                ? "Demanda devolvida à fila."
                : mode
                  ? "Responsável atualizado."
                  : "Demanda assumida. Você é o responsável atual.",
            );
          }}
        >
          {mode ? (
            <>
              <p>
                Responsável anterior:{" "}
                <strong>{r.holder?.name || queueStatus(r)}</strong>
              </p>
              <p>
                Novo responsável:{" "}
                <strong>
                  {mode === "devolver" ? "Disponível na fila" : destName}
                </strong>
              </p>
              <p className="preserve-lines">
                <strong>Justificativa:</strong> {v.justification.trim()}
              </p>
            </>
          ) : (
            <AssumeSummary r={r} name={account?.name || ""} />
          )}
        </ConfirmDialog>
      )}
    </section>
  );
}
