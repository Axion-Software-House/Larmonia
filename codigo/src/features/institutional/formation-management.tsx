"use client";
/**
 * F-11 · Gestão da formação MIL no padrão leve (10/12/2026), irmã das telas
 * C-07 à C-14. Página única para a Coordenação e para a Direção: a Direção
 * abre a mesma tela com `acting=direcao`, no próprio menu lateral, e a
 * autoria dos registros segue o modo (`SavedForm`). O conteúdo é o mesmo de
 * antes (formação externa para validar, catálogo de ofertas, encaminhamento
 * por oferta e ligações), sem regra nova: o módulo de Formação segue
 * pendente de deliberação (PDV-04). Estilos em `gf-formacao-gestao.css`.
 */
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { usePortal } from "@/infrastructure/portal-provider";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { obj, str, uid } from "@/domain/records";
import { Icon } from "@/components/atoms/icon";
import { PortalLink } from "@/components/atoms/portal-link";
import { Modal } from "@/components/organisms/modal";
import { ScreenHero } from "@/features/institutional/screen-hero";
import {
  SectionHead,
  type Tone,
} from "@/features/institutional/direction-light";
import { Evidence } from "./evidence";
import { History, SavedForm, data, field, choice } from "./shared";
import { baseOffers } from "./formation";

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
  const { state } = usePortal();
  const q = useSearchParams();
  const { direction } = useActingAuthor();
  const records = data(state);
  const offers: Offer[] = [
    ...baseOffers,
    ...Object.entries(records)
      .filter(([k]) => k.startsWith("offer:"))
      .map(([k, v]) => ({
        id: k.slice(6),
        name: str(obj(v).Título) || "Oferta sem título",
        type: str(obj(v).Tipo),
        goal: str(obj(v).Objetivo),
      })),
  ];
  const selected = offers.find((o) => o.id === (q.get("f") || "")) || offers[0];
  const external = records["external:marina"];
  const review = records["external-review:marina"];
  const referrals = Object.keys(records).filter((k) =>
    k.startsWith("referral:"),
  ).length;
  // Nova oferta: um identificador novo a cada abertura do modal.
  const [newOffer, setNewOffer] = useState<string | null>(null);
  const [referring, setReferring] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<string | null>(null);
  const referralKey = "referral:" + selected.id;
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
      note: "Registrados por oferta",
      icon: "forward_to_inbox",
      tone: "yellow",
    },
    {
      label: "Formação externa",
      value: external ? 1 : 0,
      note: external ? "Enviada para validar" : "Nenhuma enviada",
      icon: "upload_file",
      tone: "coral",
    },
    {
      label: "Validações",
      value: review ? 1 : 0,
      note: review
        ? str(obj(review).Situação) || "Registrada"
        : "Nenhuma registrada",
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
            onClick={() => setNewOffer(uid())}
          >
            <Icon name="add_circle" size={18} />
            <span>Preparar oferta</span>
          </button>
        </div>
      </ScreenHero>

      <Modal
        open={!!newOffer && !records["offer:" + newOffer]}
        onClose={() => setNewOffer(null)}
        icon="add_circle"
        eyebrow="Gestão da formação MIL"
        title="Nova oferta"
        lead="A oferta entra no catálogo; o encaminhamento de cada professor é registrado depois, na própria oferta."
        closeLabel="Fechar nova oferta"
        className="gf-modal"
      >
        {newOffer && (
          <SavedForm
            plain
            recordKey={"offer:" + newOffer}
            title="Nova oferta"
            fields={OFFER_FIELDS}
            initial={{ Tipo: "Formação" }}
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
            const has = !!records["referral:" + o.id];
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

      <section className="dv-section gf-section" aria-labelledby="gf-referral">
        <SectionHead
          id="gf-referral"
          icon="forward_to_inbox"
          tone="yellow"
          title="Encaminhamento da oferta selecionada"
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
          <SavedForm
            plain
            recordKey={referralKey}
            title={"Encaminhamento · " + selected.name}
            fields={REFERRAL_FIELDS}
            initial={{ Caráter: "Recomendado" }}
          />
        </Modal>
      </section>

      <section className="dv-section gf-section" aria-labelledby="gf-external">
        <SectionHead
          id="gf-external"
          icon="upload_file"
          tone="coral"
          title="Formações externas para validar"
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
            <Evidence recordKey="external:marina" readOnly />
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
            <SavedForm
              plain
              recordKey="external-review:marina"
              title="Validação da formação externa"
              fields={REVIEW_FIELDS}
              initial={{ Situação: "Solicitar complemento" }}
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
                "D-01",
                "Necessidades institucionais",
                "Visão da Direção",
                "account_balance",
              ],
            ] as const
          ).map(([screen, title, note, icon]) => (
            <PortalLink key={screen} screen={screen} className="gf-link">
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
