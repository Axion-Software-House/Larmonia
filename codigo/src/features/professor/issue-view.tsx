"use client";
/**
 * P-14 · Informar Inconsistência — composição Stitch final.
 * O Professor INFORMA uma divergência administrativa (horário, modalidade,
 * professor vinculado, situação da matrícula, aluno que não aparece); não
 * corrige a origem. Mesmo registro e mesmo fluxo da base: encaminhamento à
 * equipe administrativa, conferência/correção na origem (Atendimento/Emusys),
 * devolutiva e encerramento pela Coordenação (C-10). Não é Pedido de Apoio
 * (P-06, necessidade pedagógica) nem suporte técnico (P-15).
 *
 * F2 (09/12/2026): GET /api/professor/inconsistencias/ (as que o professor
 * informou, com devolutiva e acompanhamento da C-10) e POST na mesma rota
 * (ESC-18), com chave de operação. A Jornada vem do servidor.
 */
import { useRef } from "react";
import { list, str } from "@/domain/records";
import { dateLabel } from "@/domain/selectors";
import { enviarApi, novaChave, useLeitura } from "@/infrastructure/api-portal";
import { usePessoaDaJornada } from "./servidor";
import { RecordForm } from "@/components/organisms/record-form";
import { RecordHero } from "./record-hero";
import { Avatar } from "@/components/molecules/ds";
import { PortalLink } from "@/components/atoms/portal-link";
import { Icon } from "@/components/atoms/icon";
import type { RecordData } from "@/domain/records";

/** Inconsistência informada (GET /api/professor/inconsistencias/). */
interface InconsistenciaServidor {
  id: string;
  jornadaId: string | null;
  pessoaNome: string | null;
  tipo: string;
  nomeInformado: string | null;
  dataRelacionada: string | null;
  descricao: string;
  situacao: string;
  registradaEm: string;
  devolutiva: string | null;
  destino: string;
  historico: { acao: string; texto: string; autorNome: string; registradaEm: string }[];
}
/** No formato lido pelo cartão (mesmos campos da versão anterior). */
const comoRegistro = (i: InconsistenciaServidor): RecordData => ({
  id: i.id,
  name: i.nomeInformado || i.pessoaNome || "",
  kind: i.tipo,
  date: i.registradaEm,
  description: i.descricao,
  response: i.devolutiva ?? "",
  destination: i.destino,
  state: i.situacao,
  history: i.historico.map((h) => ({ action: h.acao, author: h.autorNome, text: h.texto, at: h.registradaEm })),
});

const kinds = [
  "Horário",
  "Modalidade",
  "Professor vinculado",
  "Situação da matrícula",
  "Aluno não aparece",
];
const DESTINATION = "Equipe administrativa";
const stateTone = (s: string) =>
  /Encerrad/i.test(s)
    ? "neutral"
    : /Devolutiva|Sincroniza/i.test(s)
      ? "blue"
      : "amber";
const protocol = (id: string) => "Registro " + id.slice(0, 8).toUpperCase();

function IssueCard({ r, open = false }: { r: RecordData; open?: boolean }) {
  const history = list(r.history);
  const state = str(r.state);
  return (
    <article className="lp-inc-item">
      <div className="lp-inc-item-head">
        <span className={`lp-state-tag tone-${stateTone(state)}`}>{state}</span>
        <time>{dateLabel(str(r.date) || str(r.at))}</time>
      </div>
      <strong className="lp-inc-item-title">
        {str(r.name) || "Aluno"} ·{" "}
        {str(r.kind)}
      </strong>
      <span className="lp-inc-item-id">{protocol(str(r.id))}</span>
      <p className="lp-inc-item-text">{str(r.description || r.text)}</p>
      {str(r.response) && (
        <p className="lp-inc-item-response">
          <Icon name="task_alt" size={16} />
          <span>
            <strong>Devolutiva:</strong> {str(r.response)}
          </span>
        </p>
      )}
      <p className="lp-inc-item-route">
        <Icon name="swap_horiz" size={16} />
        <span>Encaminhado a: {str(r.destination) || DESTINATION}</span>
      </p>
      {history.length > 0 && (
        <details className="lp-inc-history" open={open}>
          <summary>
            <Icon name="history" size={16} />
            Ver acompanhamento ({history.length})
            <Icon name="expand_more" size={18} />
          </summary>
          <ol>
            {history.map((h, i) => (
              <li key={i}>
                <strong>
                  {str(h.action) || str(h.state) || "Atualização"}
                  {str(h.author) ? " · " + str(h.author) : ""}
                </strong>
                <p>{str(h.text)}</p>
                <small>{dateLabel(str(h.at))}</small>
              </li>
            ))}
          </ol>
        </details>
      )}
    </article>
  );
}

export function IssueView({ personId }: { personId: string }) {
  const j = usePessoaDaJornada(personId || undefined);
  const p = j.person;
  const lista = useLeitura<{ inconsistencias: InconsistenciaServidor[] }>("/api/professor/inconsistencias/");
  const chave = useRef(novaChave());
  const mine = (lista.dados?.inconsistencias ?? []).map(comoRegistro);
  const [last, ...older] = mine;
  const journey = p ? { j: p.id } : {};
  const nameOf = (v: Record<string, string>) =>
    v.kind === "Aluno não aparece" || !p ? v.name : p.name;
  return (
    <div className="lp-rec lp-rec-inc tpx-rec ds-scope">
      <RecordHero
        title="Informar inconsistência"
        lead="Sinalize dados de cadastro, horário ou vínculo divergentes. A equipe administrativa confere e corrige na origem; você acompanha o retorno aqui."
        journey={journey}
        fallbackScreen={p ? "P-03" : "P-02"}
        person={p}
        tags={
          <span className="tj-tag">
            <Icon name="report" size={16} />
            {mine.length === 0
              ? "Nenhuma sinalização sua"
              : mine.length === 1
                ? "1 sinalização sua"
                : mine.length + " sinalizações suas"}
          </span>
        }
      />
      <div className="lp-rec-grid lp-inc-grid">
        <div className="lp-rec-main">
          <section
            className="lp-rec-card lp-inc-context"
            aria-label="Contexto do aluno"
          >
            <p className="lp-inc-eyebrow">
              Contexto do aluno
              {p && <span> · identificado pela Jornada</span>}
            </p>
            {p ? (
              <div className="lp-inc-person">
                <Avatar name={p.name} tone="blue" size="lg" />
                <div>
                  <strong>{p.name}</strong>
                  <span>
                    {p.instrument} · {p.nucleus}
                  </span>
                  {j.titular && <small>Professor responsável: {j.titular}</small>}
                </div>
              </div>
            ) : (
              <p className="lp-rec-muted">
                Nenhuma Jornada selecionada: informe o nome do aluno no
                formulário.
              </p>
            )}
            <p className="lp-inc-hint">
              <Icon name="info" size={16} />
              <span>
                O aluno não aparece na sua lista? Escolha{" "}
                <strong>“Aluno não aparece”</strong> em tipo de inconsistência e
                informe o nome.
              </span>
            </p>
          </section>
          <section
            className="lp-rec-card lp-inc-form"
            aria-label="Informar inconsistência"
          >
            <RecordForm
              id={"issue:" + personId}
              variant="stitch"
              submit="Enviar inconsistência"
              submitIcon="send"
              reviewTitle="Conferir antes de enviar"
              draftLabel="Rascunho preservado ao sair desta tela"
              fields={[
                {
                  name: "kind",
                  label: "Tipo de inconsistência",
                  options: kinds,
                  help: "Escolha o que está diferente do combinado com a escola.",
                },
                {
                  name: "name",
                  label: "Nome do aluno",
                  placeholder: "Digite o nome como aparece no cadastro",
                  type: "text",
                  required: true,
                  when: (v) => v.kind === "Aluno não aparece" || !p,
                },
                {
                  name: "relatedDate",
                  label: "Data relacionada · opcional",
                  type: "date",
                  help: "Preencha se a divergência estiver ligada a um dia ou aula.",
                },
                {
                  name: "description",
                  label: "Descreva brevemente a inconsistência",
                  placeholder: "Ex.: o horário da aula no Portal é diferente do combinado com a secretaria.",
                  required: true,
                  help: "Informe com objetividade o que aparece no Portal e o que foi combinado, para facilitar a conferência.",
                },
              ]}
              initial={{ kind: "Horário", name: "" }}
              preview={(v) => (
                <div className="lp-inc-review">
                  <p className="lp-inc-eyebrow">Revisão do encaminhamento</p>
                  <dl>
                    <div>
                      <dt>Aluno</dt>
                      <dd>
                        {nameOf(v) || "A informar"}
                        {p && v.kind !== "Aluno não aparece"
                          ? ` (${p.instrument})`
                          : ""}
                      </dd>
                    </div>
                    <div>
                      <dt>Assunto</dt>
                      <dd>{v.kind}</dd>
                    </div>
                    <div>
                      <dt>Destino</dt>
                      <dd>{DESTINATION}</dd>
                    </div>
                  </dl>
                </div>
              )}
              actions={
                <PortalLink
                  screen={p ? "P-03" : "P-02"}
                  params={journey}
                  className="lp-rec-soft-button is-plain"
                >
                  Cancelar
                </PortalLink>
              }
              onSubmit={async (v) => {
                const semJornada = v.kind === "Aluno não aparece" || !p;
                await enviarApi("/api/professor/inconsistencias/", {
                  chaveOperacao: chave.current,
                  tipo: v.kind,
                  jornadaId: semJornada ? null : personId,
                  nomeInformado: semJornada ? nameOf(v) : null,
                  dataRelacionada: v.relatedDate || null,
                  descricao: v.description,
                });
                chave.current = novaChave();
                lista.recarregar();
              }}
            />
            <p className="lp-inc-foot">
              A sinalização segue para conferência e correção na origem
              administrativa. O Professor não altera cadastros, matrícula ou
              agenda diretamente. Necessidade pedagógica é Pedido de Apoio.
            </p>
          </section>
        </div>
        <aside
          className="lp-rec-side lp-inc-side"
          aria-label="Minhas inconsistências"
        >
          <section className="lp-rec-card lp-inc-panel">
            <div className="lp-inc-panel-head">
              <h2>{last ? "Última sinalização" : "Minhas inconsistências"}</h2>
              {last && (
                <span className="lp-rec-muted">
                  {mine.length === 1
                    ? "1 sinalização"
                    : mine.length + " sinalizações"}
                </span>
              )}
            </div>
            {last ? (
              <IssueCard r={last} />
            ) : (
              <p className="lp-rec-muted">
                Nenhuma inconsistência informada por você.
              </p>
            )}
          </section>
          {older.length > 0 && (
            <details className="lp-rec-card lp-inc-panel lp-inc-older">
              <summary>
                <h2>Minhas inconsistências anteriores ({older.length})</h2>
                <Icon name="expand_more" size={20} />
              </summary>
              <div className="lp-inc-list">
                {older.map((r) => (
                  <IssueCard key={str(r.id)} r={r} />
                ))}
              </div>
            </details>
          )}
        </aside>
      </div>
    </div>
  );
}
