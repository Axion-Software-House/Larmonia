"use client";
/**
 * P-07 · Experiências (composição Stitch) — visão do professor.
 * O professor INDICA; a Coordenação analisa e confirma. Nada aqui inscreve o
 * aluno, garante vaga ou confirma participação. Ofertas vêm apenas da base
 * (Recital da programação institucional e ofertas criadas pela Coordenação).
 * Regras de indicação e de apresentação: experiences.tsx (inalteradas).
 */
import { ScreenHero } from "@/features/institutional/screen-hero";
import { SideCard, TeacherHead } from "./teacher-head";
import { Modal } from "@/components/organisms/modal";
import { Dropdown } from "@/components/molecules/dropdown";
import { useRef, useState } from "react";
import { usePortal } from "@/infrastructure/portal-provider";
import { useDraft } from "@/infrastructure/use-draft";
import { enviarApi, novaChave, useLeitura } from "@/infrastructure/api-portal";
import { list, str, type RecordData } from "@/domain/records";
import type { Person } from "@/domain/models";
import { dateLabel } from "@/domain/selectors";
import {
  RecordForm,
  type FormField,
  type FormSection,
  type Values,
} from "@/components/organisms/record-form";
import { Empty } from "@/components/molecules/section";
import { PageLoading } from "@/components/molecules/page-loading";
import { Icon } from "@/components/atoms/icon";
import { indicationFields, indicationInitial, PresentationForm } from "./experiences";
import { usePessoaDaJornada } from "./servidor";

interface Available {
  key: string;
  type: string;
  title: string;
  when?: string;
  where?: string;
  details: [string, string][];
  state?: string;
  open: boolean;
  initial: Record<string, string>;
  draftKey: string;
  offerId?: string;
  /** Recital: edição do servidor. */
  edicaoId?: string;
}

const RECITAL = "Recital / apresentação";
const typeLabel = (t: string) =>
  t === RECITAL
    ? "Recital"
    : t === "Quero avaliar com a Coordenação"
      ? "Avaliar com a Coordenação"
      : t;

function decisionTone(state: string) {
  return state === "Favorável" ? "blue" : "amber";
}

/** Formulário de indicação (mesmos campos e regra; campos condicionais). */
function IndicationForm({
  person,
  item,
  onClose,
  onSubmit,
  docente,
}: {
  person: Person;
  item: Available;
  onClose: () => void;
  /** F2: POST /api/professor/indicacoes/ (ESC-14). */
  onSubmit: (v: Values) => Promise<void>;
  docente: string;
}) {
  const { notice } = usePortal();
  const fields: FormField[] = indicationFields.map((f) => {
    const base = {
      ...f,
      group: ["contribution", "evidence", "care"].includes(f.name)
        ? "leitura"
        : "experiencia",
    };
    if (f.name === "reading")
      return { ...base, when: (v) => v.type === RECITAL };
    if (f.name === "other")
      return {
        ...base,
        label: "Qual outra experiência?",
        placeholder: "Digite o nome da experiência",
        required: true,
        when: (v) => v.type === "Outra experiência",
      };
    if (f.name === "bandRole")
      return {
        ...base,
        label: "Função / instrumento e disponibilidade",
        placeholder: "Ex.: violão base, disponível às terças à tarde.",
        when: (v) => v.type === "Prática de Banda",
      };
    if (f.name === "edition")
      return {
        ...base,
        help: "Preenchido com a experiência escolhida; a Coordenação vincula a oferta.",
      };
    if (f.name === "contribution")
      return {
        ...base,
        label: "Por que esta experiência faz sentido agora?",
        placeholder: "Conte o que no momento do aluno motiva a indicação.",
        help: "O que ela pode favorecer na jornada, em linguagem observável.",
      };
    return base;
  });
  const sections: Record<string, FormSection> = {
    experiencia: {
      number: 1,
      title: "Experiência indicada",
      lead: (
        <p className="lp-exp-context">
          <Icon name="link" size={16} />
          <span>
            Vinculada a <strong>{person.name}</strong> · {person.instrument} ·{" "}
            {person.nucleus}
            {docente ? " · " + docente : ""}
          </span>
        </p>
      ),
    },
    leitura: {
      number: 2,
      title: "Leitura pedagógica da indicação",
      note: (
        <p className="lp-rec-note">
          <Icon name="info" size={18} />
          <span>
            A indicação é pedagógica; a confirmação da participação é
            organizacional e cabe à Coordenação.
          </span>
        </p>
      ),
    },
  };
  return (
    <div className="pz-modal-form" id="exp-form">
      <RecordForm
        key={item.draftKey}
        id={item.draftKey}
        fields={fields}
        initial={item.initial}
        onSubmit={onSubmit}
        onSaved={() => {
          notice("Indicação enviada para análise da Coordenação.");
          onClose();
        }}
        variant="stitch"
        sections={sections}
        draftLabel="Rascunho salvo"
        submitIcon="send"
        submit="Conferir e enviar à Coordenação"
        reviewTitle="Conferir indicação"
        actions={
          <button type="button" className="lp-form-secondary" onClick={onClose}>
            Fechar ficha
          </button>
        }
      />
    </div>
  );
}

/** Leituras do servidor da P-07 (F2). */
interface IndicacaoP07 {
  id: string;
  jornadaId: string;
  pessoaNome: string;
  tipo: string;
  outra: string | null;
  referencia: string | null;
  edicaoId: string | null;
  edicaoNome: string | null;
  leitura: string | null;
  contribuicao: string;
  evidencias: string;
  cuidados: string | null;
  funcaoBanda: string | null;
  data: string;
  participacao: string;
  devolutiva: string | null;
  ofertaId: string | null;
  ofertaTitulo: string | null;
  presenca: string | null;
  observacaoPresenca: string | null;
  situacao: string;
  historico: { acao: string; texto: string | null }[];
}
interface OfertaP07 {
  id: string;
  tipo: string;
  titulo: string;
  objetivo: string;
  publico: string;
  condicao: string;
  detalheCondicao: string;
  grupo: string;
  situacao: string;
  nucleosPublicados: string[];
  datas: { ofertaDataId: string; data: string; hora: string; resposta: string | null; situacao: string; versao: number }[];
}
interface EdicaoP07 {
  id: string;
  nome: string;
  periodo: string;
  local: string;
  situacao: string;
}
interface ApresentacaoP07 {
  id: string;
  edicaoId: string;
  edicaoNome: string;
  musica: string;
  autoria: string;
  arranjo: string | null;
  duracao: number;
  formacao: string;
  dataApresentacao: string | null;
  preparacao: string;
  acompanhamento: string | null;
  cuidados: string | null;
  participantes: { jornadaId: string; pessoaNome: string; funcao: string }[];
  versao: number;
}

/** Indicação do servidor no registro lido pela tela (mesmos campos de antes). */
const indicacaoComoRegistro = (i: IndicacaoP07): RecordData => ({
  id: i.id,
  person: i.jornadaId,
  type: i.tipo,
  edition: i.edicaoNome || i.referencia || "",
  edicaoId: i.edicaoId ?? "",
  offerId: i.ofertaId ?? "",
  offerTitle: i.ofertaTitulo ?? "",
  state: i.situacao,
  participation: i.participacao,
  reading: i.leitura ?? "",
  other: i.outra ?? "",
  contribution: i.contribuicao,
  evidence: i.evidencias,
  care: i.cuidados ?? "",
  attendance: i.presenca ?? "",
  attendanceNote: i.observacaoPresenca ?? "",
  response: i.devolutiva ?? "",
  date: i.data,
  history: i.historico.map((h) => ({ state: h.acao, participation: "", response: h.texto ?? "" })),
});

/** Apresentação do servidor no registro da preparação (mesmos campos de antes). */
const apresentacaoComoRegistro = (x: ApresentacaoP07): RecordData => ({
  id: x.id,
  edition: x.edicaoNome,
  edicaoId: x.edicaoId,
  song: x.musica,
  composer: x.autoria,
  arrangement: x.arranjo ?? "",
  duration: String(x.duracao),
  formation: x.formacao,
  eventDate: x.dataApresentacao ?? "",
  preparation: x.preparacao,
  accompaniment: x.acompanhamento ?? "",
  care: x.cuidados ?? "",
  members: x.participantes.map((m) => m.jornadaId),
  roles: Object.fromEntries(x.participantes.map((m) => [m.jornadaId, m.funcao])),
  version: x.versao,
});

/**
 * P-07 ligada ao servidor (F2, 09/12/2026): edições do Recital
 * (/api/professor/recital-edicoes/), ofertas publicadas para o núcleo da
 * Jornada (/api/professor/ofertas/), indicações do professor
 * (/api/professor/indicacoes/, sem justificativa interna) e apresentações
 * (/api/recital/apresentacoes/). Gravações no servidor: indicação (ESC-14),
 * disponibilidade por data de oferta (CT-03) e preparação da apresentação
 * (ESC-16). A Coordenação continua decidindo e confirmando.
 */
export function TeacherExperiences({ personId }: { personId: string }) {
  const { notice } = usePortal();
  const pessoa = usePessoaDaJornada(personId || undefined);
  const edicoes = useLeitura<EdicaoP07[]>("/api/professor/recital-edicoes/");
  const ofertasLidas = useLeitura<OfertaP07[]>("/api/professor/ofertas/");
  const indicacoesLidas = useLeitura<IndicacaoP07[]>("/api/professor/indicacoes/");
  const apresentacoesLidas = useLeitura<ApresentacaoP07[]>("/api/recital/apresentacoes/");
  const chave = useRef(novaChave());
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<RecordData | null>(null);
  const view = useDraft("experience-view:" + personId, { type: "Todos" });
  const p = pessoa.person;
  if (!personId || pessoa.leitura.codigo === "E-PERM")
    return (
      <div className="lp-rec ds-scope">
        <ScreenHero title="Experiências Musicais" />
        <Empty>Jornada não encontrada.</Empty>
      </div>
    );
  if (!p || !indicacoesLidas.dados || !ofertasLidas.dados || !edicoes.dados)
    return (
      <div className="lp-rec ds-scope">
        <ScreenHero title="Experiências Musicais" />
        {indicacoesLidas.erro || ofertasLidas.erro || edicoes.erro ? (
          <Empty>{indicacoesLidas.erro || ofertasLidas.erro || edicoes.erro}</Empty>
        ) : (
          <PageLoading label="Abrindo as experiências…" />
        )}
      </div>
    );
  const first = p.name.split(" ")[0];
  // CT-02: o professor vê a oferta só depois de publicada para o núcleo da
  // Jornada (filtro do servidor pelos núcleos do professor; aqui, a Jornada).
  const ofertas = ofertasLidas.dados.filter(
    (o) => !pessoa.nucleoId || o.nucleosPublicados.includes(pessoa.nucleoId),
  );
  // CT-01: o servidor não envia a justificativa interna (C1).
  const todas = indicacoesLidas.dados;
  const indications = todas.filter((i) => i.jornadaId === p.id).map(indicacaoComoRegistro);
  const presentations = (apresentacoesLidas.dados ?? [])
    .filter((x) => x.participantes.some((m) => m.jornadaId === p.id))
    .map(apresentacaoComoRegistro);
  const reler = () => {
    chave.current = novaChave();
    indicacoesLidas.recarregar();
    apresentacoesLidas.recarregar();
    ofertasLidas.recarregar();
  };
  const available: Available[] = [
    ...edicoes.dados
      .filter((e) => e.situacao === "Em preparação")
      .map(
        (e): Available => ({
          key: "recital-" + e.id,
          type: RECITAL,
          title: e.nome,
          when: e.periodo,
          where: e.local,
          details: [["Datas de apresentação", "Definidas pela Coordenação"]],
          open: true,
          initial: { ...indicationInitial, edition: e.nome },
          draftKey: "experience:" + p.id + ":recital:" + e.id,
          edicaoId: e.id,
        }),
      ),
    ...ofertas.map(
      (o): Available => ({
        key: "offer-" + o.id,
        type: o.tipo,
        title: o.titulo,
        when: o.datas
          .map((d) => dateLabel(d.data) + (d.hora ? " · " + d.hora : ""))
          .join(" · "),
        where: o.grupo,
        details: [
          ["Objetivo", o.objetivo],
          ["Público e critérios", o.publico],
          ["Condição de participação", [o.condicao, o.detalheCondicao].filter(Boolean).join(" · ")],
          [
            "Vagas",
            todas.filter((i) => i.ofertaId === o.id && i.participacao === "Confirmada").length +
              " confirmadas pela Coordenação",
          ],
        ],
        state: o.situacao,
        open: o.situacao === "Aberta",
        initial: { type: o.tipo, edition: o.titulo },
        draftKey: "experience:" + p.id + ":" + o.id,
        offerId: o.id,
      }),
    ),
    {
      key: "other",
      type: "Outras",
      title: "Outra experiência musical",
      details: [
        [
          "Tipos",
          "Encontro Musical, Sessão Musical, Prática de Banda, outra experiência ou avaliação com a Coordenação",
        ],
        ["Oferta", "A Coordenação vincula a oferta quando houver"],
      ],
      open: true,
      initial: { type: "Encontro Musical", edition: "" },
      draftKey: "experience:" + p.id + ":outra",
    },
  ];
  const indicar = (item: Available) => async (v: Values) => {
    const recital = v.type === RECITAL;
    if (v.type === "Outra experiência" && !v.other?.trim()) throw Error("Descreva a outra experiência.");
    await enviarApi("/api/professor/indicacoes/", {
      jornadaId: p.id,
      chaveOperacao: chave.current,
      tipo: v.type,
      ...(recital ? { edicaoId: item.edicaoId } : { referencia: v.edition || undefined }),
      // Sem leitura escolhida, a indicação fica "Não avaliado" (sem presumir aptidão).
      leitura: recital && v.reading && v.reading !== "Não avaliado" ? v.reading : undefined,
      outra: v.other || undefined,
      contribuicao: v.contribution,
      evidencias: v.evidence,
      cuidados: v.care || undefined,
      funcaoBanda: v.bandRole || undefined,
    });
    reler();
  };
  const types = [
    "Todos",
    ...new Set(available.map((a) => (a.type === RECITAL ? "Recital" : a.type))),
  ];
  const filter = view.value.type;
  const shown = available.filter(
    (a) =>
      filter === "Todos" ||
      (a.type === RECITAL ? "Recital" : a.type) === filter,
  );
  const current = available.find((a) => a.key === selected);
  const existing = (a: Available) =>
    indications.find(
      (i) =>
        i.participation !== "Cancelada" &&
        (a.offerId
          ? i.offerId === a.offerId ||
            (i.type === a.type && i.edition === a.initial.edition)
          : a.type === RECITAL && i.type === RECITAL && (!a.edicaoId || i.edicaoId === a.edicaoId)),
    );
  const offerTitle = (i: RecordData) => str(i.offerTitle) || str(i.edition) || "Não vinculada";
  const confirmed = indications.filter((i) => i.participation === "Confirmada").length;
  return (
    <div className="pz pz-xp ds-scope">
      <TeacherHead
        kicker="Experiências musicais"
        icon="celebration"
        tone="yellow"
        title="Experiências Musicais"
        lead="Oportunidades de palco, prática compartilhada e vivência musical. O professor indica; a Coordenação analisa e confirma a participação."
        journey={{ j: p.id }}
        person={p}
        facts={[
          { icon: "event_available", label: "Disponíveis", value: available.filter((a) => a.open).length + " para indicar" },
          { icon: "history_edu", label: "Indicações", value: indications.length === 1 ? "1 registrada" : indications.length + " registradas" },
          { icon: "verified", label: "Confirmadas", value: confirmed === 1 ? "1 pela Coordenação" : confirmed + " pela Coordenação" },
        ]}
      />
      <div className="pz-grid">
        <div className="pz-main" id="exp-available">
          <div className="pz-bar">
            <h2 className="pz-bar-title">
              Abertas para indicação
              <span className="pz-count">{shown.length}</span>
            </h2>
            <Dropdown
              label="Tipo"
              icon="category"
              options={types.map((t) => ({
                value: t,
                label: t === "Todos" ? "Todos os tipos" : t,
              }))}
              value={filter}
              allValue="Todos"
              onChange={(t) => view.save({ type: t })}
            />
          </div>
          <ul className="pz-tickets">
            {shown.map((a) => {
              const ind = existing(a);
              const tone = a.key === "recital" ? "coral" : a.key === "other" ? "blue" : "yellow";
              return (
                <li key={a.key} className={`pz-ticket tone-${tone}`}>
                  <div className="pz-ticket-stub">
                    <Icon
                      name={a.key === "recital" ? "theater_comedy" : a.key === "other" ? "add_circle" : "music_note"}
                      size={26}
                    />
                    <span className="pz-ticket-type">
                      {a.type === "Outras" ? "Outras experiências" : typeLabel(a.type)}
                    </span>
                    {a.when && <span className="pz-ticket-when">{a.when}</span>}
                  </div>
                  <div className="pz-ticket-body">
                    <div className="pz-ticket-head">
                      <h3>{a.title}</h3>
                      {a.state && (
                        <span className={`pz-pill ${a.state === "Aberta" ? "is-on" : ""}`}>{a.state}</span>
                      )}
                    </div>
                    {a.where && (
                      <p className="pz-ticket-where">
                        <Icon name="location_on" size={16} />
                        {a.where}
                      </p>
                    )}
                    <dl className="pz-ticket-details">
                      {a.details
                        .filter(([, v]) => v)
                        .map(([k, v]) => (
                          <div key={k}>
                            <dt>{k}</dt>
                            <dd>{v}</dd>
                          </div>
                        ))}
                    </dl>
                    <div className="pz-ticket-foot">
                      {ind ? (
                        <a className="pz-done" href="#exp-indications">
                          <Icon name="check_circle" size={18} />
                          Indicação registrada · {str(ind.state) || "Em análise"}
                        </a>
                      ) : (
                        <span className="pz-muted">
                          {a.open ? "A Coordenação analisa cada indicação" : "Oferta sem novas indicações"}
                        </span>
                      )}
                      {a.open && !ind && (
                        <button
                          type="button"
                          className="pz-btn is-tone"
                          aria-haspopup="dialog"
                          onClick={() => setSelected(a.key)}
                        >
                          <Icon name="person_add" size={20} />
                          {a.key === "other"
                            ? "Indicar outra experiência"
                            : `Indicar ${first} para ${a.key === "recital" ? "o Recital" : "esta experiência"}`}
                        </button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="pz-note">
            <Icon name="info" size={16} />
            Indicar não inscreve o aluno nem garante vaga. A participação só é
            confirmada pela Coordenação.
          </p>
        </div>

        <aside className="pz-aside" aria-label="Indicações e programação">
          <SideCard
            icon="history_edu"
            title="Indicações da jornada"
            tone="yellow"
            id="exp-indications"
            meta={indications.length === 1 ? "1 registrada" : indications.length + " registradas"}
          >
            {indications.length ? (
              <ol className="pz-items">
                {indications.map((i) => (
                  <li key={str(i.id)} className="pz-item">
                    <div className="pz-item-head">
                      <strong>{typeLabel(str(i.type))}</strong>
                      <span className={`pz-pill tone-${decisionTone(str(i.state)) === "blue" ? "blue" : "yellow"} is-on`}>
                        {str(i.state) || "Em análise"}
                      </span>
                    </div>
                    <p className="pz-muted">
                      {offerTitle(i)}
                      {str(i.date) ? " · enviada em " + str(i.date).split("-").reverse().join("/") : ""}
                    </p>
                    <p className="pz-item-line">
                      Participação: <strong>{str(i.participation)}</strong>
                    </p>
                    <details className="pz-more">
                      <summary>
                        Indicação e devolutiva
                        <Icon name="expand_more" size={18} className="pz-chev" />
                      </summary>
                      <dl className="pz-more-body">
                        {i.type === RECITAL && str(i.reading) && (
                          <div><dt>Leitura para a edição</dt><dd>{str(i.reading)}</dd></div>
                        )}
                        {str(i.other) && <div><dt>Experiência</dt><dd>{str(i.other)}</dd></div>}
                        <div><dt>Por que agora</dt><dd>{str(i.contribution)}</dd></div>
                        <div><dt>Evidências</dt><dd>{str(i.evidence)}</dd></div>
                        {str(i.care) && <div><dt>Cuidados e apoios</dt><dd>{str(i.care)}</dd></div>}
                        <div><dt>Oferta</dt><dd>{offerTitle(i)}</dd></div>
                        {(str(i.attendance) || str(i.attendanceNote)) && (
                          <div>
                            <dt>Participação registrada</dt>
                            <dd>{str(i.attendance)} · {str(i.attendanceNote)}</dd>
                          </div>
                        )}
                        <div><dt>Devolutiva da Coordenação</dt><dd>{str(i.response) || "Aguardando análise"}</dd></div>
                        {list(i.history).length > 0 && (
                          <div>
                            <dt>Histórico de decisões</dt>
                            {list(i.history).map((h, n) => (
                              <dd key={n}>
                                {str(h.state)} · {str(h.participation)} · {str(h.response)}
                              </dd>
                            ))}
                          </div>
                        )}
                      </dl>
                    </details>
                    {i.participation === "Confirmada" && i.type === RECITAL && (
                      <button
                        type="button"
                        className="pz-btn pz-wide"
                        aria-haspopup="dialog"
                        onClick={() =>
                          setEditing(
                            presentations.find((x) => x.edicaoId === i.edicaoId) || {
                              edition: str(i.edition),
                              edicaoId: str(i.edicaoId),
                            },
                          )
                        }
                      >
                        <Icon name="mic" size={18} />
                        Preparar apresentação
                      </button>
                    )}
                  </li>
                ))}
              </ol>
            ) : (
              <p className="pz-muted">
                Nenhuma indicação nesta jornada. Escolha uma experiência para indicar.
              </p>
            )}
            {presentations.length > 0 && (
              <div className="pz-items">
                <p className="pz-side-sub">Apresentações</p>
                {presentations.map((x) => (
                  <div className="pz-item" key={str(x.id)}>
                    <strong>{str(x.song)}</strong>
                    <p className="pz-muted">
                      {str(x.edition) || "Edição não registrada"} · {str(x.formation)} ·{" "}
                      {str(x.duration)}s · {str(x.eventDate)} · {str(x.preparation)}
                    </p>
                    <button
                      type="button"
                      className="pz-link"
                      aria-haspopup="dialog"
                      onClick={() => setEditing(x)}
                    >
                      Editar apresentação
                    </button>
                  </div>
                ))}
              </div>
            )}
          </SideCard>

          <SideCard icon="event" title="Programação institucional" tone="blue">
            <p className="pz-muted">Ofertas com data · sua disponibilidade para a escala</p>
            <ol className="pz-items">
              {ofertas.flatMap((o) =>
                o.datas.map((d) => (
                  <li className="pz-item" key={d.ofertaDataId}>
                    <strong>{o.titulo}</strong>
                    <p className="pz-muted">
                      {dateLabel(d.data)} · {d.hora} · {d.situacao}
                    </p>
                    <div className="pz-toggle" role="group" aria-label={"Disponibilidade · " + o.titulo}>
                      {(["Posso participar", "Não posso"] as const).map((a, n) => (
                        <button
                          type="button"
                          key={a}
                          aria-pressed={d.resposta === a}
                          onClick={async () => {
                            try {
                              // CT-03: resposta por professor; após a confirmação, vira sinalização (servidor).
                              await enviarApi(`/api/professor/ofertas/datas/${d.ofertaDataId}/disponibilidade/`, {
                                chaveOperacao: novaChave(),
                                versaoEsperada: d.versao,
                                resposta: a,
                              });
                              ofertasLidas.recarregar();
                              notice("Disponibilidade registrada.");
                            } catch (e) {
                              notice(e instanceof Error ? e.message : "Não foi possível registrar.", "error");
                            }
                          }}
                        >
                          <Icon name={n ? "event_busy" : "event_available"} size={18} />
                          {a}
                        </button>
                      ))}
                    </div>
                  </li>
                )),
              )}
            </ol>
            {!ofertas.some((o) => o.datas.length) && (
              <p className="pz-muted">Nenhuma oferta com data publicada para este núcleo.</p>
            )}
            <p className="pz-note">
              <Icon name="info" size={16} />
              A Coordenação confirma a escala após receber as respostas.
            </p>
          </SideCard>
        </aside>
      </div>

      {current && (
        <Modal
          eyebrow={`Ficha de indicação · ${p.name}`}
          title={current.key === "other" ? "Indicar outra experiência" : `Indicar ${first} · ${current.title}`}
          closeLabel="Fechar a ficha de indicação"
          icon="person_add"
          tone={current.key === "recital" ? "coral" : "blue"}
          lead="A indicação é pedagógica; a Coordenação analisa e confirma a participação."
          onClose={() => setSelected(null)}
        >
          <IndicationForm
            person={p}
            item={current}
            onClose={() => setSelected(null)}
            onSubmit={indicar(current)}
            docente={pessoa.titular}
          />
        </Modal>
      )}
      {editing && (
        <Modal
          eyebrow={`Recital · ${p.name}`}
          title="Preparar apresentação"
          closeLabel="Fechar a preparação da apresentação"
          icon="mic"
          tone="coral"
          onClose={() => setEditing(null)}
        >
          <div className="pz-modal-form">
            <PresentationForm
              key={str(editing.id) || "new:" + str(editing.edition)}
              personId={p.id}
              old={editing}
              onDone={() => setEditing(null)}
              confirmados={todas
                .filter((i) => i.tipo === RECITAL && i.participacao === "Confirmada" && i.edicaoId === str(editing.edicaoId))
                .map((i) => ({ id: i.jornadaId, name: i.pessoaNome }))}
              onSubmit={async (corpo) => {
                await enviarApi("/api/recital/apresentacoes/", { ...corpo, chaveOperacao: chave.current });
                reler();
              }}
            />
          </div>
        </Modal>
      )}
    </div>
  );
}
