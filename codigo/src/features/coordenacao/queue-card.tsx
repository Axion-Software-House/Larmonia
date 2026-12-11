"use client";
/**
 * VC-06 · Fila compartilhada na C-02 e na C-03 (CT-06, CT-07; D3, P-R4).
 *
 * Só acrescenta os controles às telas aprovadas: responsável identificado,
 * "Assumir", "Transferir" (escolha de conta), "Devolver à fila" e, para a
 * Direção, "Reatribuir", sempre com justificativa nos três últimos.
 *
 * F2: os atos vão ao servidor (`/api/coordenacao/apoio/{id}/…`), que aplica
 * as regras do domínio (`support-queue.ts`) com o histórico esperado. Quem
 * pode assumir, quem é o responsável e as contas de destino vêm do servidor;
 * a ausência de um botão não é proteção: o servidor recusa.
 */
import { useRef, useState } from "react";
import { closed } from "@/domain/support";
import {
  queueStatus,
  queueStatusLabel,
  QUEUE_HELD,
} from "@/domain/support-queue";
import type { Support } from "@/domain/models";
import type { SupportDaFila, SupportDoPedido } from "@/domain/coordenacao-servidor";
import { enviarApi, novaChave } from "@/infrastructure/api-portal";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { Icon } from "@/components/atoms/icon";
import { ConfirmDialog } from "@/components/organisms/confirm-dialog";
import { useAtuacao } from "@/features/coordenacao/servidor";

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

const rota = (id: string, ato: string) => `/api/coordenacao/apoio/${id}/${ato}/`;

/** C-02 · "Assumir" na linha da fila, com conferência. */
export function AssumeButton({ r, onDone }: { r: SupportDaFila; onDone: () => void }) {
  const { notice } = usePortal();
  const [open, setOpen] = useState(false);
  const chave = useRef(novaChave());
  if (!r.podeAssumir || r.holder || closed(r)) return null;
  return (
    <>
      <button type="button" className="cq-assume" onClick={() => setOpen(true)}>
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
          onConfirm={async () => {
            await enviarApi(rota(r.id, "assumir"), {
              chaveOperacao: chave.current,
              historicoEsperado: r.historicoEsperado,
            });
            chave.current = novaChave();
            notice("Demanda assumida. Você é o responsável atual.");
            onDone();
          }}
        >
          <AssumeSummary r={r} />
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
 *  responde agora e depois, e o registro no histórico. F2: a pessoa vem do
 *  servidor (`pessoaNome`) e quem assume é a conta da sessão. */
function AssumeSummary({ r }: { r: Support & { pessoaNome: string } }) {
  const name = useAtuacao().nome || "Sua conta";
  const pessoa = r.pessoaNome || "Jornada";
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
          {initials(pessoa)}
        </span>
        <div className="cq-sum-who-text">
          <strong>{pessoa}</strong>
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
const SEM_DESTINO = "Escolha a conta de destino.";
const SEM_JUSTIFICATIVA = "Registre a justificativa.";

/** C-03 · responsável pela demanda e controles da fila compartilhada. */
export function QueueCard({ r, onDone }: { r: SupportDoPedido; onDone: () => void }) {
  const { notice } = usePortal();
  const { direcao } = useAtuacao();
  const draft = useDraft("queue-" + r.id, {
    mode: "" as Mode | "",
    to: "",
    justification: "",
  });
  const v = draft.value;
  const [review, setReview] = useState(false);
  const [error, setError] = useState("");
  const chave = useRef(novaChave());
  const open = !closed(r);
  const mine = r.souResponsavel;
  const canAssume = open && r.podeAssumir && !r.holder;
  const modes: Mode[] = !open
    ? []
    : direcao
      ? r.podeReatribuir
        ? ["reatribuir"]
        : []
      : mine
        ? ["transferir", "devolver"]
        : [];
  const mode = v.mode && modes.includes(v.mode) ? v.mode : "";
  const destinations = r.destinosTransferencia;
  const destName = destinations.find((a) => a.id === v.to)?.nome;
  const enviar = async () => {
    const base = { chaveOperacao: chave.current, historicoEsperado: r.historicoEsperado };
    if (!mode) await enviarApi(rota(r.id, "assumir"), base);
    else if (mode === "devolver")
      await enviarApi(rota(r.id, "devolver"), { ...base, justificativa: v.justification });
    else
      await enviarApi(rota(r.id, mode === "transferir" ? "transferir" : "reatribuir"), {
        ...base,
        destinoId: v.to,
        justificativa: v.justification,
      });
    chave.current = novaChave();
  };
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
            {r.nucleoNome ? " · núcleo " + r.nucleoNome : ""}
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
      {open && r.holder && !mine && !direcao && (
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
            // Só o preenchimento: as regras (núcleo, responsável atual,
            // destino apto) são conferidas pelo servidor no envio.
            if (mode !== "devolver" && !v.to) {
              setError(SEM_DESTINO);
              return;
            }
            if (!v.justification.trim()) {
              setError(SEM_JUSTIFICATIVA);
              return;
            }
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
                    {a.nome}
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
          onConfirm={async () => {
            await enviar();
            draft.clear();
            notice(
              mode === "devolver"
                ? "Demanda devolvida à fila."
                : mode
                  ? "Responsável atualizado."
                  : "Demanda assumida. Você é o responsável atual.",
            );
            onDone();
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
            <AssumeSummary r={r} />
          )}
        </ConfirmDialog>
      )}
    </section>
  );
}
