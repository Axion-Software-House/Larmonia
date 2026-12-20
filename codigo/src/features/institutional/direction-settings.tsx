"use client";
/**
 * D-05 · Configurações institucionais no padrão leve da Direção (09/12/2026).
 *
 * Mesmos campos, mesma chave ("settings") e o mesmo saveRecord de antes: só
 * a apresentação muda. Regras vigentes em mini-cartões, histórico com o que
 * mudou em cada versão e formulário em seções; a conferência mostra o que
 * muda em relação à versão vigente (catálogo D-05: "comparar alterações
 * antes de confirmar"). Valores padrão não são regras aprovadas.
 *
 * F2 (10/12/2026): versões lidas de `GET /api/direcao/configuracoes/` e nova
 * versão por `POST` (ESC-43), com a versão esperada; a apresentação não muda.
 */
import { useRef } from "react";
import { enviarApi, novaChave, useLeitura } from "@/infrastructure/api-portal";
import {
  configuracaoComoRegistro,
  configuracaoParaEnvio,
  type ConfiguracoesServidor,
} from "@/domain/direcao-servidor";
import { EsperaServidor } from "@/features/professor/servidor";
import {
  RecordForm,
  type FormField,
  type FormSection,
  type Values,
} from "@/components/organisms/record-form";
import { Icon } from "@/components/atoms/icon";
import { obj, str } from "@/domain/records";
import { dateLabel } from "@/domain/selectors";
import { ScreenHero } from "./screen-hero";
import { field, choice } from "./shared";
import { Fact, Kpi, SectionHead, SheetTitle } from "./direction-light";

const KEY = "settings";
const G_FOLLOW = "Acompanhamento e relatórios";
const G_EXP = "Experiências e avisos";
const G_TIME = "Referência e vigência";
const G_WHY = "Motivo da alteração";

const inGroup = (f: FormField, group: string): FormField => ({ ...f, group });
const FIELDS: FormField[] = [
  inGroup(choice("Revisão da jornada", ["Mensal", "A cada 4 aulas"]), G_FOLLOW),
  inGroup(
    choice("Aprovador de relatório", [
      "Coordenação",
      "Coordenação com intervenção da Direção",
    ]),
    G_FOLLOW,
  ),
  inGroup(field("Entrega do relatório", "text"), G_FOLLOW),
  inGroup(field("Fuso institucional", "text"), G_TIME),
  inGroup(field("Vigência", "date"), G_TIME),
  inGroup(field("Condições de acesso às experiências"), G_EXP),
  inGroup(field("Notificações"), G_EXP),
  inGroup(field("Orientação para urgência"), G_EXP),
  inGroup(field("Motivo da alteração"), G_WHY),
];
const SECTIONS: Record<string, FormSection> = {
  [G_FOLLOW]: { title: G_FOLLOW, number: 1 },
  [G_EXP]: { title: G_EXP, number: 3 },
  [G_TIME]: {
    title: G_TIME,
    number: 2,
    lead: "Regras versionadas não reescrevem decisões anteriores.",
  },
  [G_WHY]: { title: G_WHY, number: 4 },
};
/** Valores padrão do Portal (não são regras aprovadas). */
const DEMO: Values = {
  "Revisão da jornada": "Mensal",
  "Aprovador de relatório": "Coordenação",
  "Entrega do relatório": "Operação autorizada após aprovação",
  "Fuso institucional": "America/Fortaleza",
  "Condições de acesso às experiências":
    "Conforme plano e regra vigente da oferta",
  Notificações: "Aviso discreto com acesso ao conteúdo no portal",
  "Orientação para urgência":
    "Comunicar diretamente a Coordenação ou Direção em necessidade imediata.",
};
const META = ["previous", "version", "at", "author"];
const NAMES = FIELDS.map((f) => f.name);

const when = (at: string) => {
  if (!at) return "Data não informada";
  const d = new Date(at);
  if (Number.isNaN(d.getTime())) return at;
  return (
    d.toLocaleDateString("pt-BR", { timeZone: "America/Fortaleza" }) +
    " · " +
    d.toLocaleTimeString("pt-BR", {
      timeZone: "America/Fortaleza",
      hour: "2-digit",
      minute: "2-digit",
    })
  );
};
const show = (name: string, v: string) =>
  !v
    ? "Não informado"
    : name === "Vigência" && /^\d{4}-\d{2}-\d{2}$/.test(v)
      ? dateLabel(v)
      : v;
/** Campos que mudam de uma versão para a seguinte. */
const changed = (from: Record<string, unknown>, to: Record<string, unknown>) =>
  NAMES.filter(
    (n) => n !== "Motivo da alteração" && str(from[n]) !== str(to[n]),
  );

export function DirectionSettings() {
  const leitura = useLeitura<ConfiguracoesServidor>("/api/direcao/configuracoes/");
  const formRef = useRef<HTMLElement>(null);
  const chave = useRef(novaChave());
  const espera = EsperaServidor({
    leituras: [leitura],
    title: "Configurações institucionais",
    label: "Carregando as configurações",
    profile: "direcao",
  });
  if (espera) return espera;
  const config = leitura.dados!;
  const current = configuracaoComoRegistro(config);
  const record = obj(current);
  const saved = current !== undefined;
  const rules: Record<string, unknown> = saved ? record : DEMO;
  const versions: Record<string, unknown>[] = [];
  for (let r = record; Object.keys(r).length; r = obj(r.previous))
    versions.push(r);
  const v = (n: string) => str(rules[n]);

  return (
    <div className="dg-page ds-page dv">
      <ScreenHero
        className="di-screen-hero dv-hero"
        title="Configurações institucionais"
        lead="Definir regras de acompanhamento e visibilidade."
      >
        <p className="dv-hero-period">
          <Icon name="tune" size={16} />
          <span>Direção · Regras versionadas</span>
        </p>
        <div className="tv-welcome-actions dv-hero-actions">
          <button
            type="button"
            className="tv-btn tv-btn-primary"
            onClick={() => {
              formRef.current?.scrollIntoView({ behavior: "smooth" });
              formRef.current?.focus({ preventScroll: true });
            }}
          >
            <Icon name="edit_note" size={18} />
            Alterar regras
          </button>
        </div>
        <p className="dv-hero-note">
          <Icon name="info" size={16} />
          <span>
            Proposta de configuração institucional. A aplicação automática
            dessas regras depende da integração definitiva.
          </span>
        </p>
      </ScreenHero>

      <section className="dv-kpis" aria-label="Panorama das regras">
        <h2 className="visually-hidden">Panorama das regras</h2>
        <Kpi
          icon="layers"
          tone="blue"
          value={saved ? str(record.version) : "—"}
          label="Versão vigente"
          note={saved ? "Versão vigente no Portal" : "Valores padrão · ainda não personalizados"}
        />
        <Kpi
          icon="history"
          tone="green"
          value={versions.length}
          label={
            versions.length === 1
              ? "Alteração registrada"
              : "Alterações registradas"
          }
          note="As anteriores são preservadas"
        />
        <Kpi
          icon="event_repeat"
          tone="yellow"
          value={v("Revisão da jornada") || "—"}
          label="Revisão da jornada"
          note="Periodicidade de acompanhamento"
        />
        <Kpi
          icon="verified"
          tone="coral"
          value={
            v("Aprovador de relatório") === "Coordenação"
              ? "Coordenação"
              : v("Aprovador de relatório")
                ? "Coord. + Direção"
                : "—"
          }
          label="Aprovador de relatório"
          note={v("Aprovador de relatório") || "Não informado"}
        />
      </section>

      <div className="ds-grid">
        <section
          className="dv-board au-board tone-blue"
          aria-labelledby="ds-rules-title"
        >
          <div className="dv-board-head au-head">
            <div className="au-head-row">
              <SectionHead
                id="ds-rules-title"
                icon="rule"
                tone="blue"
                title="Regras vigentes"
                count={NAMES.length - 1}
                countLabel="regras"
              />
            </div>
          </div>
          <article className="au-sheet ds-sheet" data-kc="blue">
            {!saved && (
              <p className="au-note ds-demo" role="note">
                <Icon name="science" size={14} />
                <span>
                  Valores padrão do Portal, ainda não personalizados: não são novas regras aprovadas.
                  Nenhuma versão foi registrada no Portal.
                </span>
              </p>
            )}
            <section className="au-block" aria-label={G_FOLLOW}>
              <SheetTitle icon="fact_check" tone="blue">
                {G_FOLLOW}
              </SheetTitle>
              <dl className="au-facts">
                <Fact
                  icon="event_repeat"
                  tone="blue"
                  label="Revisão da jornada"
                >
                  {show("Revisão da jornada", v("Revisão da jornada"))}
                </Fact>
                <Fact
                  icon="verified"
                  tone="green"
                  label="Aprovador de relatório"
                >
                  {show("Aprovador de relatório", v("Aprovador de relatório"))}
                </Fact>
                <Fact icon="send" tone="orange" label="Entrega do relatório">
                  {show("Entrega do relatório", v("Entrega do relatório"))}
                </Fact>
                <Fact icon="schedule" tone="olive" label="Fuso institucional">
                  {show("Fuso institucional", v("Fuso institucional"))}
                </Fact>
                <Fact icon="event" tone="yellow" label="Vigência">
                  {show("Vigência", v("Vigência"))}
                </Fact>
                <Fact icon="person" tone="coral" label="Registrado por">
                  {saved
                    ? `${str(record.author)} · ${when(str(record.at))}`
                    : "Sem registro no Portal"}
                </Fact>
              </dl>
            </section>
            <section className="au-block" aria-label={G_EXP}>
              <SheetTitle icon="campaign" tone="green">
                {G_EXP}
              </SheetTitle>
              <div className="au-doc">
                <dl className="au-doc-long">
                  {[
                    "Condições de acesso às experiências",
                    "Notificações",
                    "Orientação para urgência",
                  ].map((n) => (
                    <div key={n}>
                      <dt>{n}</dt>
                      <dd>{show(n, v(n))}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </section>
          </article>
        </section>

        <section
          className="dv-board au-board tone-yellow ds-history"
          aria-labelledby="ds-history-title"
        >
          <div className="dv-board-head au-head">
            <div className="au-head-row">
              <SectionHead
                id="ds-history-title"
                icon="history"
                tone="yellow"
                title="Histórico de versões"
                count={versions.length}
                countLabel={versions.length === 1 ? "versão" : "versões"}
              />
            </div>
          </div>
          <div className="ds-history-body">
            {versions.length ? (
              <ol className="au-versions">
                {versions.map((r, i) => {
                  // A primeira versão compara com os valores padrão.
                  const diff = changed(r.previous ? obj(r.previous) : DEMO, r);
                  return (
                    <li key={i} aria-current={i === 0 || undefined}>
                      <span className="au-v-dot" aria-hidden />
                      <span className="au-v-main">
                        <strong>
                          Versão {str(r.version)}
                          {i === 0 ? " · vigente" : ""}
                        </strong>
                        <span>
                          {str(r.author)} · {when(str(r.at))}
                        </span>
                        {str(r["Motivo da alteração"]) && (
                          <span className="ds-why">
                            {str(r["Motivo da alteração"])}
                          </span>
                        )}
                        {diff.length > 0 && (
                          <span className="ds-diff">
                            Mudou:
                            {diff.map((n) => (
                              <span className="au-tl-kind" key={n}>
                                {n}
                              </span>
                            ))}
                          </span>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <div className="dg-empty au-empty" role="status">
                <Icon name="history_toggle_off" size={28} />
                <strong>Nenhuma versão registrada</strong>
                <p>
                  Ao registrar uma alteração, cada versão aparece aqui com o que
                  mudou.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>

      <section
        className="dv-form ds-form pz-form"
        aria-label="Alterar regras"
        ref={formRef}
        tabIndex={-1}
      >
        <div className="dv-form-head">
          <span className="dv-form-icon" aria-hidden>
            <Icon name="tune" size={24} />
          </span>
          <div className="dv-form-title">
            <h2>Alterar regras</h2>
            <p>
              Cada alteração cria uma nova versão e preserva as anteriores. Na
              conferência aparece o que muda em relação à versão vigente.
            </p>
          </div>
          <span className="dv-chip" data-tone="yellow">
            Nova versão {Number(record.version || 0) + 1}
          </span>
        </div>
        <RecordForm
          variant="stitch"
          sections={SECTIONS}
          key={KEY + str(record.version)}
          id={"institutional:" + KEY + ":" + str(record.version)}
          fields={FIELDS}
          submit="Registrar alteração"
          submitIcon="published_with_changes"
          reviewTitle="Conferir alteração das regras"
          initial={
            {
              ...DEMO,
              ...Object.fromEntries(
                Object.entries(record).filter(
                  ([k, val]) => typeof val === "string" && !META.includes(k),
                ),
              ),
            } as Values
          }
          reviewExtra={(next) => {
            const diff = changed(rules, next);
            return (
              <div className="topic ds-compare">
                <h3>O que muda em relação à versão vigente</h3>
                {diff.length ? (
                  <ul>
                    {diff.map((n) => (
                      <li key={n}>
                        <strong>{n}:</strong> {show(n, str(rules[n]))} →{" "}
                        {show(n, str(next[n]))}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p>Nenhuma regra muda; só o motivo fica registrado.</p>
                )}
              </div>
            );
          }}
          onSubmit={async (vals) => {
            await enviarApi("/api/direcao/configuracoes/", {
              chaveOperacao: chave.current,
              versaoEsperada: config.versao,
              ...configuracaoParaEnvio(vals),
            });
            chave.current = novaChave();
          }}
          onSaved={leitura.recarregar}
        />
      </section>
    </div>
  );
}
