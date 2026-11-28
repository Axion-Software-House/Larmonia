"use client";
/**
 * D-02 · acompanhamento dos encaminhamentos do pedido (B2.2; VIS-01).
 * Fica dentro do bloco "4. Encaminhamentos" já existente: situação, dados
 * vigentes, eventos (quem confirmou e quando, providências, conclusão ou
 * devolução) e, quando o encaminhamento foi devolvido, as ações da Direção
 * (reenviar ou encerrar com justificativa). Sem encaminhamento, nada aparece.
 */
import { useState } from "react";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { Button } from "@/components/atoms/button";
import { Icon } from "@/components/atoms/icon";
import { TextArea } from "@/components/molecules/field";
import { ConfirmDialog } from "@/components/organisms/confirm-dialog";
import { dateLabel } from "@/domain/selectors";
import { stamp, today } from "@/domain/records";
import {
  actOnForwarding,
  allowedActions,
  eventLabel,
  forwardingCurrent,
  forwardingStatus,
  forwardingsOf,
  type ForwardingAction,
} from "@/domain/forwarding";
import type { Forwarding } from "@/domain/models";
import { when } from "@/features/coordenacao/forwarding-card";

function DirectionActs({ f }: { f: Forwarding }) {
  const { update, notice } = usePortal();
  const { author, direction } = useActingAuthor();
  const [text, setText] = useState("");
  const [review, setReview] = useState<ForwardingAction | "">("");
  const [expected, setExpected] = useState(f.events.length);
  const allowed = allowedActions(f, direction ? "direcao" : "coordenacao");
  if (!allowed.length) return null;
  const ask = (a: ForwardingAction) => {
    setExpected(f.events.length);
    setReview(a);
  };
  return (
    <div className="dg-fw-acts">
      <TextArea
        label="Orientação do reenvio ou justificativa do encerramento"
        value={text}
        rows={3}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="dg-fw-buttons">
        {allowed.includes("reenvio") && (
          <Button variant="primary" onClick={() => ask("reenvio")}>
            <Icon name="send" size={18} />
            Reenviar à Coordenação
          </Button>
        )}
        {allowed.includes("encerramento") && (
          <Button onClick={() => ask("encerramento")}>
            <Icon name="task_alt" size={18} />
            Encerrar com justificativa
          </Button>
        )}
      </div>
      {review && (
        <ConfirmDialog
          title={
            review === "reenvio"
              ? "Reenviar encaminhamento"
              : "Encerrar encaminhamento"
          }
          onClose={() => setReview("")}
          onConfirm={() => {
            update((s) =>
              actOnForwarding(s, f.id, review, {
                at: stamp(),
                author,
                origin: "direcao",
                text,
                expectedEvents: expected,
              }),
            );
            setText("");
            notice(
              review === "reenvio"
                ? "Encaminhamento reenviado. A Coordenação confirma o recebimento de novo."
                : "Encaminhamento encerrado pela Direção.",
            );
          }}
        >
          <p>{text}</p>
        </ConfirmDialog>
      )}
    </div>
  );
}

function One({ f }: { f: Forwarding }) {
  const status = forwardingStatus(f);
  const cur = forwardingCurrent(f);
  const late = !!cur.due && cur.due < today && status !== "Concluído";
  return (
    <article className="dg-forwarding" data-forwarding={f.id}>
      <p className="dg-selected-chips">
        <span className="di-status di-tone--secondary">
          Encaminhamento à Coordenação · {status}
        </span>
      </p>
      <dl className="dg-facts">
        <div>
          <dt>Providência solicitada à Coordenação</dt>
          <dd className="preserve-lines">{cur.request}</dd>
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
        <div>
          <dt>Decisão institucional</dt>
          <dd>Versão {cur.decisionVersion}</dd>
        </div>
      </dl>
      <h4 className="dg-sub">Eventos do encaminhamento</h4>
      <ol className="dg-timeline">
        {f.events
          .slice()
          .reverse()
          .map((e) => (
            <li key={e.id} data-kind="forwarding">
              <p className="dg-tl-head">
                <strong>{eventLabel(e)}</strong>
                <span>{when(e.at)}</span>
              </p>
              <p className="dg-tl-author">{e.author}</p>
              {e.text && <p>{e.text}</p>}
            </li>
          ))}
      </ol>
      <DirectionActs key={f.events.length} f={f} />
    </article>
  );
}

export function DirectionForwardings({ supportId }: { supportId: string }) {
  const { state } = usePortal();
  const list = forwardingsOf(state, supportId);
  if (!list.length) return null;
  return (
    <>
      <h3 className="dg-sub">Encaminhamentos à Coordenação</h3>
      {list
        .slice()
        .reverse()
        .map((f) => (
          <One key={f.id} f={f} />
        ))}
    </>
  );
}
