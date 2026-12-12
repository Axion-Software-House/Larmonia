"use client";
/**
 * F-11 · Gestão da formação MIL no padrão leve (10/12/2026), irmã das telas
 * C-07 à C-14. Página única para a Coordenação e para a Direção: a Direção
 * abre a mesma tela com `acting=direcao`, no próprio menu lateral, e a
 * autoria dos registros segue o modo (`SavedForm`). O conteúdo é o mesmo de
 * antes (formação externa para validar, catálogo de ofertas, encaminhamento
 * por oferta e ligações), sem regra nova. Estilos em `gf-formacao-gestao.css`.
 *
 * F2 (11/12/2026, V1.0 com autorização da Direção): lê e grava no servidor
 * (`GestaoFormacaoProvider`, `/api/formacao/*`). Encaminhamento, formação
 * externa e validação passam a ser por professor: a tela escolhe o
 * professor acompanhado (os do núcleo da Coordenação; todos, para a
 * Direção). O catálogo vem só do banco (as três ofertas de demonstração não
 * migram).
 */
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { enviarApi, novaChave } from "@/infrastructure/api-portal";
import { obj, str } from "@/domain/records";
import { Icon } from "@/components/atoms/icon";
import { Dropdown } from "@/components/molecules/dropdown";
import { RecordForm } from "@/components/organisms/record-form";
import { PortalLink } from "@/components/atoms/portal-link";
import { Modal } from "@/components/organisms/modal";
import { ScreenHero } from "@/features/institutional/screen-hero";
import {
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import { History, field, choice } from "./shared";
import { inscritosNa, ministranteDa } from "@/domain/formacao-servidor";
import { AnexosFormacao, FormacaoForm, GestaoFormacaoProvider, useFormacao } from "./formacao-servidor";

type Offer = { id: string; name: string; type: string; goal: string };

const TYPE_LOOK: Record<string, { tone: Tone; icon: string }> = {
  Formação: { tone: "blue", icon: "school" },
  LPM: { tone: "yellow", icon: "science" },
  Protocolo: { tone: "green", icon: "description" },
};
const typeLook = (t: string) =>
  TYPE_LOOK[t] || { tone: "neutral" as Tone, icon: "menu_book" };
const pl = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

const REFERRAL_FIELDS = [
  field("Necessidade"),
  choice("Caráter", ["Recomendado", "Combinado no acompanhamento"]),
  field("Aplicação esperada"),
  field("Responsável", "text"),
  field("Prazo", "date"),
];
const OFFER_FIELDS = [
  field("Título", "text"),
  choice("Tipo", ["Formação", "LPM", "Protocolo"]),
  field("Objetivo"),
  field("Público", "text"),
  field("Datas e carga horária", "text"),
  field("Ministrante", "text"),
  field("Critérios de conclusão"),
  field("Aplicação esperada"),
  // Guia F-05/F-11 (vagas) e F-07 (prazo da atividade): informativos.
  field("Vagas", "number", false),
  field("Prazo da atividade", "date", false),
];
const REVIEW_FIELDS = [
  choice("Situação", [
    "Solicitar complemento",
    "Reconhecida",
    "Não reconhecida",
  ]),
  field("Justificativa"),
];

/** Campos de texto da versão atual de um registro, na ordem gravada. */
const facts = (r: Record<string, unknown>) =>
  Object.entries(r).filter(
    ([k, v]) =>
      !["previous", "version", "at", "author"].includes(k) &&
      typeof v === "string" &&
      v,
  ) as [string, string][];

export function FormationManagement() {
  return (
    <GestaoFormacaoProvider>
      <Management />
    </GestaoFormacaoProvider>
  );
}

const NO_OFFER: Offer = { id: "", name: "Nenhuma oferta no catálogo", type: "", goal: "" };

function Management() {
  const q = useSearchParams();
  const { direction } = useActingAuthor();
  const { offers, records, professores, profissionais, ministrantes, inscritos, recarregar } = useFormacao();
  const selected = offers.find((o) => o.id === (q.get("f") || "")) || offers[0] || NO_OFFER;
  // Professor acompanhado: encaminhamento, formação externa e validação são por professor.
  const [prof, setProf] = useState(
    professores.find((p) => p.id === q.get("prof"))?.id || professores[0]?.id || "",
  );
  const profName = professores.find((p) => p.id === prof)?.nome || "";
  const external = prof ? records["external:" + prof] : undefined;
  const review = prof ? records["external-review:" + prof] : undefined;
  const referrals = Object.keys(records).filter((k) =>
    k.startsWith("referral:"),
  ).length;
  const externals = Object.keys(records).filter((k) => k.startsWith("external:")).length;
  const reviews = Object.keys(records).filter((k) => k.startsWith("external-review:")).length;
  // Nova oferta: um formulário novo a cada abertura do modal.
  const [newOffer, setNewOffer] = useState<number | null>(null);
  const [offerRound, setOfferRound] = useState(0);
  const [referring, setReferring] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<string | null>(null);
  const referralKey = "referral:" + selected.id + ":" + prof;
  // F-12 · ministrante da oferta selecionada (profissional com conta ativa).
  const ministrante = selected.id ? ministranteDa(ministrantes, selected.id) : undefined;
  const [indicado, setIndicado] = useState("");
  const [designando, setDesignando] = useState(false);
  const [erroMinistrante, setErroMinistrante] = useState("");
  const designar = async (profissionalId: string | null) => {
    setErroMinistrante("");
    setDesignando(true);
    try {
      await enviarApi("/api/formacao/ministrante/", { chaveOperacao: novaChave(), ofertaId: selected.id, profissionalId });
      setIndicado("");
      recarregar();
    } catch (e) {
      setErroMinistrante(e instanceof Error ? e.message : "Não foi possível registrar agora.");
    } finally {
      setDesignando(false);
    }
  };
  const referral = obj(records[referralKey]);
  const referralStamp = str(referral.version);
  const reviewStamp = str(obj(review).version);
  const kpis: {
    label: string;
    value: number;
    note: string;
    icon: string;
    tone: Tone;
  }[] = [
    {
      label: "Ofertas no catálogo",
      value: offers.length,
      note: "Formações, LPM e protocolos",
      icon: "menu_book",
      tone: "blue",
    },
    {
      label: "Encaminhamentos",
      value: referrals,
      note: "Registrados por oferta e professor",
      icon: "forward_to_inbox",
      tone: "yellow",
    },
    {
      label: "Formação externa",
      value: externals,
      note: externals ? "Enviadas para validar" : "Nenhuma enviada",
      icon: "upload_file",
      tone: "coral",
    },
    {
      label: "Validações",
      value: reviews,
      note: reviews ? "Registradas" : "Nenhuma registrada",
      icon: "verified",
      tone: "green",
    },
  ];
  const lk = typeLook(selected.type);
  return (
    <div className="lr-page lk-page ct-page ca-page cr-page gf-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Gestão da formação MIL"
        lead="Organize ofertas, trilhas e acompanhamento institucional da formação docente."
      >
        <p className="dv-hero-period">
          <Icon name="auto_stories" size={16} />
          <span>
            {pl(offers.length, "oferta", "ofertas")} ·{" "}
            {direction ? "acesso da Direção" : "Coordenação"}
          </span>
        </p>
        <div className="tv-welcome-actions dv-hero-actions">
          <button
            type="button"
            className="tv-btn tv-btn-primary"
            onClick={() => {
              setOfferRound((n) => n + 1);
              setNewOffer(offerRound + 1);
            }}
          >
            <Icon name="add_circle" size={18} />
            <span>Preparar oferta</span>
          </button>
        </div>
      </ScreenHero>

      <Modal
        open={!!newOffer}
        onClose={() => setNewOffer(null)}
        icon="add_circle"
        eyebrow="Gestão da formação MIL"
        title="Nova oferta"
        lead="A oferta entra no catálogo; o encaminhamento de cada professor é registrado depois, na própria oferta."
        closeLabel="Fechar nova oferta"
        className="gf-modal"
      >
        {newOffer && (
          <RecordForm
            key={newOffer}
            id={"institutional:offer:nova:" + newOffer}
            fields={OFFER_FIELDS}
            initial={{ Tipo: "Formação" }}
            onSubmit={async (v) => {
              await enviarApi("/api/formacao/ofertas/", { chaveOperacao: novaChave(), campos: v });
              recarregar();
            }}
            onSaved={() => setNewOffer(null)}
          />
        )}
      </Modal>

      <section
        className="dv-kpis ch-kpis ct-kpis gf-kpis"
        aria-label="Resumo da formação"
      >
        {kpis.map((k) => (
          <div key={k.label} className={`dv-kpi tone-${k.tone}`}>
            <span className="dv-kpi-icon" aria-hidden>
              <Icon name={k.icon} size={22} />
            </span>
            <span className="dv-kpi-value">{k.value}</span>
            <span className="dv-kpi-label">{k.label}</span>
            <span className="dv-kpi-note">{k.note}</span>
          </div>
        ))}
      </section>

      <div className="dv-hero-actions">
        <Dropdown
          label="Professor acompanhado"
          icon="person"
          value={prof}
          onChange={setProf}
          options={
            professores.length
              ? professores.map((p) => ({ value: p.id, label: p.nome }))
              : [{ value: "", label: "Nenhum professor acompanhado" }]
          }
        />
      </div>

      <p className="cr-note">
        <span className="cr-note-icon" aria-hidden>
          <Icon name="info" size={18} />
        </span>
        <span>
          <strong>Formação sem ranking:</strong> participação, aprendizagem e
          aplicação são lidas com contexto. Não há nota automática, ranking nem
          selo de bom professor.
        </span>
      </p>

      <section className="dv-section gf-section" aria-labelledby="gf-offers">
        <SectionHead
          id="gf-offers"
          icon="menu_book"
          tone="blue"
          title="Catálogo de ofertas"
          count={offers.length}
        />
        <div className="gf-offers">
          {offers.map((o) => {
            const t = typeLook(o.type);
            const on = o.id === selected.id;
            const has = !!records["referral:" + o.id + ":" + prof];
            return (
              <article
                key={o.id}
                className={`gf-offer tone-${t.tone} ${on ? "is-selected" : ""}`}
                data-offer={o.id}
              >
                <span className="gf-offer-icon" aria-hidden>
                  <Icon name={t.icon} size={22} />
                </span>
                <div className="gf-offer-main">
                  <p className="gf-kind">{o.type || "Tipo não informado"}</p>
                  <h3>{o.name}</h3>
                  {o.goal && <p className="gf-goal">{o.goal}</p>}
                  <p className={`gf-tag ${has ? "is-done" : ""}`}>
                    <Icon name={has ? "task_alt" : "schedule"} size={14} />
                    {has ? "Encaminhamento registrado" : "Sem encaminhamento"}
                  </p>
                  <p className="gf-tag">
                    <Icon name="event_seat" size={14} />
                    {inscritosNa(inscritos, o.id)} com interesse
                    {str(obj(records["offer:" + o.id]).Vagas)
                      ? " · " + str(obj(records["offer:" + o.id]).Vagas) + " vagas"
                      : ""}
                  </p>
                </div>
                <PortalLink
                  screen="F-11"
                  params={{ f: o.id }}
                  className="gf-open"
                  current={on}
                >
                  <span className="visually-hidden">Abrir {o.name}</span>
                  <Icon name={on ? "check" : "chevron_right"} size={20} />
                </PortalLink>
              </article>
            );
          })}
        </div>
      </section>

      <section className="dv-section gf-section" aria-labelledby="gf-minister">
        <SectionHead
          id="gf-minister"
          icon="co_present"
          tone="green"
          title="Ministrante da oferta selecionada"
        />
        <div className="gf-split">
          <article className="lr-card gf-card">
            <div className="cr-card-head">
              <span className="cr-card-icon" aria-hidden>
                <Icon name="badge" size={20} />
              </span>
              <h3>{selected.name}</h3>
            </div>
            {ministrante ? (
              <p className="gf-meta">
                {ministrante.nome} · desde {str(ministrante.inicio).slice(0, 10).split("-").reverse().join("/")}
              </p>
            ) : (
              <p className="gf-empty">Nenhum ministrante designado.</p>
            )}
            <p className="gf-meta">
              O ministrante registra presença, conclusão, devolutiva e material só desta oferta, na Área do
              ministrante, sem acesso às Jornadas dos alunos.
            </p>
          </article>
          <aside className="lr-card gf-card gf-action">
            <Dropdown
              label="Profissional com conta"
              icon="person_add"
              value={indicado || ministrante?.profissionalId || ""}
              onChange={setIndicado}
              options={[
                { value: "", label: "Escolha o ministrante" },
                ...profissionais.map((p) => ({ value: p.id, label: p.nome })),
              ]}
            />
            <button
              type="button"
              className="tv-btn tv-btn-primary gf-wide"
              disabled={!selected.id || !indicado || indicado === ministrante?.profissionalId || designando}
              onClick={() => designar(indicado)}
            >
              <Icon name="how_to_reg" size={18} />
              {ministrante ? "Trocar ministrante" : "Designar ministrante"}
            </button>
            {ministrante && (
              <button
                type="button"
                className="tv-btn tv-btn-ghost gf-wide"
                disabled={designando}
                onClick={() => designar(null)}
              >
                <Icon name="person_remove" size={18} />
                Encerrar designação
              </button>
            )}
            {erroMinistrante && <p className="gf-meta">{erroMinistrante}</p>}
          </aside>
        </div>
      </section>

      <section className="dv-section gf-section" aria-labelledby="gf-follow">
        <SectionHead
          id="gf-follow"
          icon="fact_check"
          tone="blue"
          title={"Presença e conclusão" + (profName ? " · " + profName : "")}
        />
        <article className="lr-card gf-card">
          <dl className="gf-facts">
            {(
              [
                ["Presença", "presence:"],
                ["Conclusão", "completion:"],
              ] as const
            ).map(([rotulo, prefixo]) => {
              const r = obj(records[prefixo + selected.id + ":" + prof]);
              return (
                <div key={rotulo}>
                  <dt>{rotulo}</dt>
                  <dd>
                    {str(r["Situação"])
                      ? [str(r["Situação"]), str(r.Justificativa || r["Critérios observados"]), str(r.author)]
                          .filter(Boolean)
                          .join(" · ")
                      : "Não registrada"}
                  </dd>
                </div>
              );
            })}
          </dl>
          <p className="gf-meta">
            Registradas na Área do ministrante (F-12). A devolutiva é do ministrante e não aparece aqui.
          </p>
        </article>
      </section>

      <section className="dv-section gf-section" aria-labelledby="gf-referral">
        <SectionHead
          id="gf-referral"
          icon="forward_to_inbox"
          tone="yellow"
          title={"Encaminhamento da oferta selecionada" + (profName ? " · " + profName : "")}
        />
        <div className="gf-split">
          <article className={`lr-card gf-card gf-focus tone-${lk.tone}`}>
            <div className="cr-card-head">
              <span className="cr-card-icon" aria-hidden>
                <Icon name={lk.icon} size={20} />
              </span>
              <h3>{selected.name}</h3>
            </div>
            {selected.goal && <p className="gf-goal">{selected.goal}</p>}
            {referralStamp ? (
              <>
                <dl className="gf-facts">
                  {facts(referral).map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="gf-meta">
                  Versão {referralStamp} · {str(referral.author)} ·{" "}
                  {str(referral.at)}
                </p>
                <History record={referral} />
              </>
            ) : (
              <p className="gf-empty">
                Nenhum encaminhamento registrado para esta oferta.
              </p>
            )}
          </article>
          <aside className="lr-card gf-card gf-action">
            <div className="cr-card-head">
              <span className="cr-card-icon" aria-hidden>
                <Icon name="edit_note" size={20} />
              </span>
              <h3>Registrar encaminhamento</h3>
            </div>
            <p className="gf-meta">
              Necessidade, caráter, aplicação esperada, responsável e prazo.
              Cada registro gera uma nova versão; as anteriores ficam no
              histórico.
            </p>
            <button
              type="button"
              className="tv-btn tv-btn-primary gf-wide"
              disabled={!selected.id || !prof}
              onClick={() => setReferring(referralKey + referralStamp)}
            >
              <Icon name="forward_to_inbox" size={18} />
              {referralStamp ? "Atualizar encaminhamento" : "Encaminhar"}
            </button>
          </aside>
        </div>
        <Modal
          open={referring === referralKey + referralStamp}
          onClose={() => setReferring(null)}
          icon="forward_to_inbox"
          eyebrow="Encaminhamento"
          title={selected.name}
          closeLabel="Fechar encaminhamento"
          className="gf-modal"
        >
          <FormacaoForm
            plain
            tipo="encaminhamento"
            ofertaId={selected.id}
            professorId={prof}
            recordKey={referralKey}
            title={"Encaminhamento · " + selected.name}
            fields={REFERRAL_FIELDS}
            initial={{ Caráter: "Recomendado" }}
            onSaved={() => setReferring(null)}
          />
        </Modal>
      </section>

      <section className="dv-section gf-section" aria-labelledby="gf-external">
        <SectionHead
          id="gf-external"
          icon="upload_file"
          tone="coral"
          title={"Formações externas para validar" + (profName ? " · " + profName : "")}
          count={external ? 1 : 0}
        />
        <div className="gf-split">
          <article className="lr-card gf-card">
            <div className="cr-card-head">
              <span className="cr-card-icon" aria-hidden>
                <Icon name="description" size={20} />
              </span>
              <h3>Comprovante enviado</h3>
            </div>
            {external && prof ? (
              <AnexosFormacao
                tipo="formacao_externa"
                ofertaId={null}
                professorId={prof}
                recordKey={"external:" + prof}
              />
            ) : null}
            {external ? (
              <History record={external} />
            ) : (
              <p className="gf-empty">Nenhuma formação externa enviada.</p>
            )}
          </article>
          <aside className="lr-card gf-card gf-action">
            <div className="cr-card-head">
              <span className="cr-card-icon" aria-hidden>
                <Icon name="verified" size={20} />
              </span>
              <h3>Validação</h3>
            </div>
            {review ? (
              <dl className="gf-facts">
                {facts(obj(review)).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="gf-meta">
                A validação fica disponível quando o professor envia a formação
                externa.
              </p>
            )}
            {external ? (
              <button
                type="button"
                className="tv-btn tv-btn-primary gf-wide"
                onClick={() => setReviewing(reviewStamp || "0")}
              >
                <Icon name="verified" size={18} />
                {review ? "Revisar validação" : "Validar formação externa"}
              </button>
            ) : null}
          </aside>
        </div>
        {external ? (
          <Modal
            open={reviewing === (reviewStamp || "0")}
            onClose={() => setReviewing(null)}
            icon="verified"
            eyebrow="Formação externa"
            title="Validação da formação externa"
            closeLabel="Fechar validação"
            className="gf-modal"
          >
            <FormacaoForm
              plain
              tipo="validacao_externa"
              professorId={prof}
              recordKey={"external-review:" + prof}
              title="Validação da formação externa"
              fields={REVIEW_FIELDS}
              initial={{ Situação: "Solicitar complemento" }}
              onSaved={() => setReviewing(null)}
            />
          </Modal>
        ) : null}
      </section>

      <section className="dv-section gf-section" aria-labelledby="gf-links">
        <SectionHead
          id="gf-links"
          icon="link"
          tone="green"
          title="Continuidade"
        />
        <div className="gf-links">
          {(
            [
              [
                "F-10",
                "Síntese do desenvolvimento",
                "Leitura qualitativa a partir das evidências",
                "insights",
              ],
              [
                "F-02",
                "Formação externa",
                "Como o professor envia o comprovante",
                "upload_file",
              ],
              [
                "F-12",
                "Área do ministrante",
                "Presença, devolutiva e material das ofertas ministradas",
                "co_present",
              ],
              [
                "D-01",
                "Necessidades institucionais",
                "Visão da Direção",
                "account_balance",
              ],
            ] as const
          ).map(([screen, title, note, icon]) => (
            <PortalLink
              key={screen}
              screen={screen}
              params={
                screen === "F-10" && prof
                  ? { prof }
                  : screen === "F-12"
                    ? { requester: direction ? "direcao" : "coordenacao" }
                    : undefined
              }
              className="gf-link"
            >
              <span className="gf-link-icon" aria-hidden>
                <Icon name={icon} size={20} />
              </span>
              <span className="gf-link-text">
                <strong>{title}</strong>
                <small>{note}</small>
              </span>
              <Icon name="north_east" size={18} />
            </PortalLink>
          ))}
        </div>
      </section>
    </div>
  );
}
