"use client";
/**
 * F2 · Direção ligada ao servidor (`/api/direcao/*`): leituras e os blocos da
 * D-02 que gravam (impedimento, ocorrências, atos do encaminhamento), com a
 * mesma composição aprovada dos blocos do protótipo (direction-controls.tsx e
 * direction-forwarding.tsx). Regras, competência, impedimento e a ativação
 * condicionada à validação jurídica (C-01) são do servidor: os fluxos
 * sensíveis respondem com a mensagem do servidor enquanto não forem ativados.
 */
import { useMemo, useRef, useState } from "react";
import { enviarApi, novaChave, useLeitura } from "@/infrastructure/api-portal";
import { usePortal } from "@/infrastructure/portal-provider";
import { RecordForm, type FormField } from "@/components/organisms/record-form";
import { ConfirmDialog } from "@/components/organisms/confirm-dialog";
import { Button } from "@/components/atoms/button";
import { Icon } from "@/components/atoms/icon";
import { TextArea } from "@/components/molecules/field";
import { dateLabel } from "@/domain/selectors";
import { str } from "@/domain/records";
import {
  allowedActions,
  eventLabel,
  forwardingCurrent,
  forwardingStatus,
  type ForwardingAction,
} from "@/domain/forwarding";
import type { Forwarding } from "@/domain/models";
import {
  CATEGORY_PLACEHOLDER,
  OCCURRENCE_CATEGORIES,
  OCCURRENCE_STATES,
  occurrenceError,
} from "@/domain/occurrences";
import { IMPEDED_LABEL, PENDING_INSTITUTIONAL } from "@/domain/impediments";
import {
  itemSituacaoComoSupport,
  type ItemSituacaoServidor,
  type SituacaoServidor,
} from "@/domain/direcao-servidor";
import { LegalActivationNotice } from "./direction-controls";
import { when } from "@/features/coordenacao/forwarding-card";

const NO_AUTHOR = "Autoria não informada";

// ---------------------------------------------------------------------------
// Leituras
// ---------------------------------------------------------------------------

/** D-02 · todos os pedidos, com decisão vigente e impedimentos. */
export function useSituacoesDirecao() {
  const l = useLeitura<ItemSituacaoServidor[]>("/api/direcao/situacoes/");
  const situacoes = useMemo(() => (l.dados ?? []).map(itemSituacaoComoSupport), [l.dados]);
  return { ...l, situacoes };
}

/** D-02 · situação completa; sem id, não consulta. */
export const useSituacaoDirecao = (pedidoId: string | undefined) =>
  useLeitura<SituacaoServidor>(pedidoId ? `/api/direcao/situacoes/${pedidoId}/` : null);

// ---------------------------------------------------------------------------
// CT-15 · impedimento
// ---------------------------------------------------------------------------

const PENDENTE = "pendente_encaminhamento";

/** Situação da decisão diante dos impedimentos (chips da D-02). */
export function ChipsImpedimento({
  impedidas,
  situacaoInstitucional,
  total,
}: {
  impedidas: number;
  situacaoInstitucional: string;
  /** Diretoras com conta (sem o número, só a contagem). */
  total?: number;
}) {
  if (situacaoInstitucional === PENDENTE)
    return <span className="di-status dc-tone--pending">{PENDING_INSTITUTIONAL}</span>;
  if (!impedidas) return null;
  return (
    <span className="di-status dc-tone--impeded">
      Impedimento registrado{total ? ` · ${impedidas} de ${total}` : ""}
    </span>
  );
}

/** O que a D-02 e a D-03 recebem do servidor sobre impedimento e decisão. */
export type AlvoDeImpedimento = Pick<
  SituacaoServidor,
  "podeDecidir" | "situacaoInstitucional" | "impedimentos" | "eu" | "motivoSemDecisao" | "diretoras" | "versaoSituacao"
>;

/** Aviso no lugar da decisão quando o servidor diz que a sessão não decide. */
export function DecisaoIndisponivel({ sit, action }: { sit: AlvoDeImpedimento; action: string }) {
  if (sit.podeDecidir) return null;
  const ambas = sit.situacaoInstitucional === PENDENTE;
  return (
    <div className="dc-unavailable" role="note" data-unavailable={action}>
      <Icon name="block" size={20} />
      <div>
        <strong>{action}: ação indisponível</strong>
        <p>
          {ambas
            ? "As duas diretoras estão impedidas nesta situação: " +
              PENDING_INSTITUTIONAL.toLowerCase() +
              ". O encerramento administrativo depende de encaminhamento institucional válido e documentado (CT-21, designação excepcional). O Portal não designa autoridade automaticamente."
            : sit.impedimentos.some((i) => i.profissionalId === sit.eu)
              ? IMPEDED_LABEL +
                ". A consulta continua integral, mas você não aprova nem encerra o mérito (CT-15; A-01, art. 6º, I). A outra diretora pode decidir, se não tiver impedimento próprio."
              : sit.motivoSemDecisao}
        </p>
      </div>
    </div>
  );
}

const CAMPOS_IMPEDIMENTO = (diretoras: { id: string; nome: string }[]): FormField[] => [
  {
    name: "Diretora impedida",
    label: "Diretora impedida",
    options: diretoras.map((d) => d.nome),
    required: true,
  },
  {
    name: "Motivo",
    label: "Motivo do impedimento",
    type: "textarea",
    required: true,
    help: "Obrigatório. Fica restrito à Direção.",
  },
];

export function PainelImpedimento({
  sit,
  rota,
  id,
  n,
  numbered = "mobile",
  onDone,
}: {
  sit: AlvoDeImpedimento;
  /** Rota de gravação do impedimento (situação da D-02 ou concessão da D-03). */
  rota: string;
  /** Identificador do assunto (pedido ou concessão), para o formulário. */
  id: string;
  n?: number;
  /** D-02 numera só no mobile; a D-03 numera sempre. */
  numbered?: "mobile" | "always";
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const chave = useRef(novaChave());
  const eu = sit.diretoras.find((d) => d.id === sit.eu);
  return (
    <section className="dg-card dc-impediment" aria-label="Impedimento" data-subject={id}>
      <div className="dg-card-head">
        <span className="dg-card-icon" aria-hidden>
          <Icon name="person_off" size={20} />
        </span>
        <h2>
          {n ? <span className={numbered === "mobile" ? "m-only" : undefined}>{n}. </span> : null}
          Impedimento
        </h2>
        <ChipsImpedimento
          impedidas={sit.impedimentos.length}
          situacaoInstitucional={sit.situacaoInstitucional}
          total={sit.diretoras.length}
        />
      </div>
      <LegalActivationNotice>
        A diretora impedida mantém acesso integral: consulta, mas não aprova nem encerra o mérito.
      </LegalActivationNotice>
      {sit.diretoras.length ? (
        <dl className="dg-facts">
          {sit.diretoras.map((d) => (
            <div key={d.id}>
              <dt>{d.nome}</dt>
              <dd>
                {sit.impedimentos.some((i) => i.profissionalId === d.id)
                  ? "Impedida nesta situação"
                  : "Sem impedimento registrado"}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {sit.impedimentos.length ? (
        <ol className="dg-timeline">
          {sit.impedimentos.map((r) => (
            <li key={r.id} data-kind="direction">
              <p className="dg-tl-head">
                <strong>{r.nome}</strong>
                <span>{when(r.registradoEm)}</span>
              </p>
              <p className="dg-tl-author">{r.registradoPorNome || NO_AUTHOR}</p>
              <p className="dg-restricted-text">
                <Icon name="lock" size={14} />
                <span>Motivo (restrito à Direção): {r.motivo}</span>
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="dg-muted">Nenhum impedimento registrado nesta situação.</p>
      )}
      {open ? (
        <RecordForm
          key={"impedimento:" + id + ":" + sit.versaoSituacao}
          id={"institutional:impediment:" + id + ":" + sit.impedimentos.length}
          fields={CAMPOS_IMPEDIMENTO(sit.diretoras)}
          submit="Conferir impedimento"
          reviewTitle="Conferir impedimento"
          initial={{ "Diretora impedida": eu?.nome ?? "" }}
          onSubmit={async (v) => {
            const d = sit.diretoras.find((x) => x.nome === v["Diretora impedida"]);
            await enviarApi(rota, {
              chaveOperacao: chave.current,
              versaoEsperada: sit.versaoSituacao,
              profissionalId: d?.id ?? "",
              motivo: v.Motivo ?? "",
            });
            chave.current = novaChave();
            onDone();
          }}
          onSaved={() => setOpen(false)}
        />
      ) : (
        <button type="button" className="da-secondary" onClick={() => setOpen(true)}>
          <Icon name="person_off" size={18} />
          Registrar impedimento
        </button>
      )}
      <p className="dg-muted">
        O registro não tira o acesso de ninguém e não designa autoridade.
      </p>
    </section>
  );
}

// ---------------------------------------------------------------------------
// CT-14 · Histórico de Ocorrências Institucionais
// ---------------------------------------------------------------------------

interface VersaoOcorrencia {
  id: string;
  versao: number;
  data: string;
  categoria: string;
  descricao: string;
  providencias: string;
  responsavel: string;
  situacao: string;
  autorNome: string;
  registradoEm: string;
}
interface OcorrenciaServidor {
  id: string;
  pedidoId: string | null;
  versao: number;
  vigente: VersaoOcorrencia;
  anteriores: VersaoOcorrencia[];
}

const FORM_OCORRENCIA: FormField[] = [
  { name: "Data", label: "Data", type: "date", required: true },
  {
    name: "Categoria",
    label: "Categoria da ocorrência",
    options: [CATEGORY_PLACEHOLDER, ...OCCURRENCE_CATEGORIES],
    required: true,
    help: "Finalidade só organizacional: não é diagnóstico, conclusão jurídica nem atribuição de responsabilidade.",
  },
  { name: "Descrição objetiva", label: "Descrição objetiva", type: "textarea", required: true },
  { name: "Providências", label: "Providências", type: "textarea", required: true },
  { name: "Responsável", label: "Responsável", type: "text", required: true },
  {
    name: "Situação do acompanhamento",
    label: "Situação do acompanhamento",
    options: OCCURRENCE_STATES,
    required: true,
  },
];

function FormularioOcorrencia({
  pedidoId,
  ocorrencia,
  hoje,
  onDone,
}: {
  pedidoId: string;
  ocorrencia?: OcorrenciaServidor;
  hoje: string;
  onDone: () => void;
}) {
  const chave = useRef(novaChave());
  const v0 = ocorrencia?.vigente;
  return (
    <RecordForm
      key={"ocorrencia:" + (ocorrencia?.id || "nova") + ":" + (ocorrencia?.versao ?? 0)}
      id={"institutional:occurrence:" + (ocorrencia?.id || "nova:" + pedidoId) + ":" + (ocorrencia?.versao ?? "")}
      fields={FORM_OCORRENCIA}
      submit="Conferir ocorrência"
      reviewTitle={ocorrencia ? "Conferir nova versão da ocorrência" : "Conferir ocorrência"}
      initial={{
        Data: v0?.data ?? hoje,
        Categoria: v0?.categoria ?? CATEGORY_PLACEHOLDER,
        "Descrição objetiva": v0?.descricao ?? "",
        Providências: v0?.providencias ?? "",
        Responsável: v0?.responsavel ?? "",
        "Situação do acompanhamento": v0?.situacao ?? OCCURRENCE_STATES[0],
      }}
      validate={(v) => occurrenceError(v)}
      onSubmit={async (v) => {
        await enviarApi("/api/direcao/ocorrencias/", {
          ...(ocorrencia ? { ocorrenciaId: ocorrencia.id } : { pedidoId }),
          chaveOperacao: chave.current,
          versaoEsperada: ocorrencia?.versao ?? 0,
          data: v.Data,
          categoria: v.Categoria,
          descricao: v["Descrição objetiva"],
          providencias: v.Providências,
          responsavel: v.Responsável,
          situacao: v["Situação do acompanhamento"],
        });
        chave.current = novaChave();
      }}
      onSaved={onDone}
    />
  );
}

export function PainelOcorrencias({ pedidoId, hoje, n }: { pedidoId: string; hoje: string; n?: number }) {
  const lista = useLeitura<OcorrenciaServidor[]>("/api/direcao/ocorrencias/");
  // null: formulário fechado; "nova": nova ocorrência; id: nova versão.
  const [editing, setEditing] = useState<string | null>(null);
  const items = (lista.dados ?? []).filter((o) => o.pedidoId === pedidoId);
  const target = items.find((o) => o.id === editing);
  return (
    <section className="dg-card dc-occurrences" aria-label="Histórico de Ocorrências Institucionais">
      <div className="dg-card-head">
        <span className="dg-card-icon" aria-hidden>
          <Icon name="assignment" size={20} />
        </span>
        <h2>
          {n ? <span className="m-only">{n}. </span> : null}
          Histórico de Ocorrências Institucionais
        </h2>
        <span className="dg-pill">{items.length}</span>
      </div>
      <LegalActivationNotice />
      <p className="dg-muted">
        <Icon name="lock" size={14} />
        <span>
          Registro restrito às diretoras, com acesso integral e equivalente das duas, inclusive à identidade de
          quem comunicou. Não gera notificação, não aparece na linha do tempo da Jornada (P-13) nem em indicadores
          e não aceita anexos. A comunicação imediata de situação grave continua prioritária: o registro nunca é
          condição para agir.
        </span>
      </p>
      {lista.erro && lista.dados === undefined ? (
        <p className="dg-muted" role="note">
          {lista.erro}
        </p>
      ) : items.length ? (
        <ol className="dg-timeline">
          {items.map((o) => (
            <li key={o.id} data-kind="direction" data-occurrence={o.id}>
              <p className="dg-tl-head">
                <strong>{o.vigente.categoria}</strong>
                <span>{dateLabel(o.vigente.data)}</span>
              </p>
              <p className="dg-tl-author">
                {o.vigente.autorNome || NO_AUTHOR} · versão {o.versao} de {o.anteriores.length + 1}
              </p>
              <p>
                <span className="di-status di-tone--secondary">{o.vigente.situacao}</span> Responsável:{" "}
                {o.vigente.responsavel || "não informado"}
              </p>
              <p>{o.vigente.descricao}</p>
              <p>
                <strong>Providências:</strong> {o.vigente.providencias}
              </p>
              {editing !== o.id && (
                <button type="button" className="da-secondary" onClick={() => setEditing(o.id)}>
                  <Icon name="edit_note" size={18} />
                  Registrar nova versão
                </button>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="dg-muted">Nenhuma ocorrência institucional registrada nesta situação.</p>
      )}
      {editing !== null ? (
        <FormularioOcorrencia
          pedidoId={pedidoId}
          ocorrencia={target}
          hoje={hoje}
          onDone={() => {
            setEditing(null);
            lista.recarregar();
          }}
        />
      ) : (
        <button type="button" className="da-secondary" onClick={() => setEditing("nova")}>
          <Icon name="add_circle" size={18} />
          Registrar ocorrência
        </button>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// B2.2 · encaminhamentos à Coordenação (atos da Direção: reenviar, encerrar)
// ---------------------------------------------------------------------------

function AtosDaDirecao({ f, onDone }: { f: Forwarding; onDone: () => void }) {
  const { notice } = usePortal();
  const [text, setText] = useState("");
  const [review, setReview] = useState<ForwardingAction | "">("");
  const [expected, setExpected] = useState(f.events.length);
  const chave = useRef(novaChave());
  const allowed = allowedActions(f, "direcao");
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
          title={review === "reenvio" ? "Reenviar encaminhamento" : "Encerrar encaminhamento"}
          onClose={() => setReview("")}
          onConfirm={async () => {
            await enviarApi(`/api/coordenacao/encaminhamentos/${f.id}/ato/`, {
              chaveOperacao: chave.current,
              eventosEsperados: expected,
              acao: review,
              texto: text,
              atuacao: "direcao",
            });
            chave.current = novaChave();
            setText("");
            notice(
              review === "reenvio"
                ? "Encaminhamento reenviado. A Coordenação confirma o recebimento de novo."
                : "Encaminhamento encerrado pela Direção.",
            );
            onDone();
          }}
        >
          <p>{text}</p>
        </ConfirmDialog>
      )}
    </div>
  );
}

function Encaminhamento({ f, hoje, onDone }: { f: Forwarding; hoje: string; onDone: () => void }) {
  const status = forwardingStatus(f);
  const cur = forwardingCurrent(f);
  const late = !!cur.due && cur.due < hoje && status !== "Concluído";
  return (
    <article className="dg-forwarding" data-forwarding={f.id}>
      <p className="dg-selected-chips">
        <span className="di-status di-tone--secondary">Encaminhamento à Coordenação · {status}</span>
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
              <p className="dg-tl-author">{str(e.author)}</p>
              {e.text && <p>{e.text}</p>}
            </li>
          ))}
      </ol>
      <AtosDaDirecao key={f.events.length} f={f} onDone={onDone} />
    </article>
  );
}

export function EncaminhamentosDaDirecao({
  list,
  hoje,
  onDone,
}: {
  list: Forwarding[];
  hoje: string;
  onDone: () => void;
}) {
  if (!list.length) return null;
  return (
    <>
      <h3 className="dg-sub">Encaminhamentos à Coordenação</h3>
      {list
        .slice()
        .reverse()
        .map((f) => (
          <Encaminhamento key={f.id} f={f} hoje={hoje} onDone={onDone} />
        ))}
    </>
  );
}
