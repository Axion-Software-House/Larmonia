"use client";
import { uid } from "@/domain/records";
import { Evidence } from "./evidence";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { usePortal } from "@/infrastructure/portal-provider";
import { Section, Empty } from "@/components/molecules/section";
import { Select } from "@/components/molecules/field";
import { PortalLink } from "@/components/atoms/portal-link";
import { obj, str } from "@/domain/records";
import { SavedForm, Links, History, data, field, choice } from "./shared";
export const baseOffers = [
  {
    id: "mil01",
    name: "Formação MIL 01 · O chão da nossa prática pedagógica",
    type: "Formação",
    goal: "Reconhecer os fundamentos da MIL e relacioná-los à observação, à decisão e à condução da aula.",
  },
  {
    id: "lpm-escuta",
    name: "LPM · Mediação da escuta",
    type: "LPM",
    goal: "Planejar, experimentar e observar respostas à mediação da escuta.",
  },
  {
    id: "continuidade",
    name: "Protocolo de continuidade",
    type: "Protocolo",
    goal: "Preservar o percurso nas trocas de professor.",
  },
];
export function Formation({ screen }: { screen: string }) {
  const { state } = usePortal();
  const q = useSearchParams();
  const [filter, setFilter] = useState("Todas");
  const [creating, setCreating] = useState(false);
  const [offerId, setOfferId] = useState("nova");
  const records = data(state);
  const offers = [
    ...baseOffers,
    ...Object.entries(records)
      .filter(([k]) => k.startsWith("offer:"))
      .map(([k, v]) => ({
        id: k.slice(6),
        name: str(obj(v).Título),
        type: str(obj(v).Tipo),
        goal: str(obj(v).Objetivo),
      })),
  ];
  const selected = q.get("f") || "mil01";
  const offer = offers.find((o) => o.id === selected);
  if (!offer) return <Empty>Oferta não encontrada. Volte ao catálogo.</Empty>;
  const id = offer.id;
  const version = (key: string) => obj(records[key]);
  const activity = version("reflection:" + id);
  const application = version("application:" + id);
  const presence = version("presence:" + id);
  const link = (screen: string, label: string) => (
    <PortalLink screen={screen} params={{ f: id }}>
      {label}
    </PortalLink>
  );
  const milestones = [
    ["Boas-vindas e percurso", "F-05"],
    ["Fundamentos da MIL", "F-05"],
    ["Reflexão sobre a prática", "F-07"],
    ["Planejar aplicação", "F-09"],
    ["Compartilhar o que foi observado", "F-09"],
  ];
  if (screen === "F-01")
    return (
      <>
        <Section title="Continuar minha formação">
          <h2>{offer.name}</h2>
          <p>
            {activity.version
              ? "Reflexão registrada. Consulte a devolutiva e a aplicação."
              : "Retome o estudo e registre sua reflexão."}
          </p>
          {link("F-06", "Continuar trilha")}
        </Section>
        <Section title="Próximos passos">
          <Links
            items={[
              ["F-07", "Reflexão e devolutiva"],
              ["F-09", "Aplicação na aula"],
              ["F-08", "Encaminhamento formativo"],
            ]}
          />
        </Section>
        <Links
          items={[
            ["F-02", "Perfil acadêmico"],
            ["F-03", "Histórico formativo"],
            ["F-04", "Catálogo de formações"],
          ]}
        />
      </>
    );
  if (screen === "F-02")
    return (
      <>
        <Section title="Marina Alves">
          <p>Professora · Violino · Formação Musical</p>
        </Section>
        <SavedForm
          recordKey="external:marina"
          title="Formação externa para validação"
          author="Prof(a) Marina Alves"
          fields={[
            field("Atividade e instituição", "text"),
            field("Carga horária", "number"),
            field("Relação com a prática pedagógica"),
            field("Referência do comprovante", "text"),
          ]}
          effect={(s, v) => {
            if (Number(v["Carga horária"]) <= 0)
              throw Error("Informe uma carga horária positiva.");
            return s;
          }}
        />
        <Evidence recordKey="external:marina" />
        {records["external-review:marina"] ? (
          <History record={records["external-review:marina"]} />
        ) : null}
        <p>
          O comprovante deve ser conferido pela Coordenação. Este registro não
          reconhece automaticamente a formação.
        </p>
      </>
    );
  if (screen === "F-03")
    return (
      <Section title="Participação, aprendizagem e aplicação">
        <Select
          label="Tipo"
          options={["Todas", "Formação", "LPM", "Protocolo"]}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        {offers
          .filter((o) => filter === "Todas" || o.type === filter)
          .map((o) => (
            <div className="topic formation-record" key={o.id}>
              <h3>{o.name}</h3>
              <dl>
                <dt>Participação</dt>
                <dd>
                  {str(obj(records["presence:" + o.id]).Marina) ||
                    "Não registrada"}
                </dd>
                <dt>Aprendizagem</dt>
                <dd>
                  {records["reflection:" + o.id]
                    ? "Reflexão registrada"
                    : "Não registrada"}
                </dd>
                <dt>Aplicação</dt>
                <dd>
                  {str(obj(records["application:" + o.id])["O que aconteceu"])
                    ? "Observação registrada"
                    : "A acompanhar"}
                </dd>
              </dl>
              <PortalLink screen="F-06" params={{ f: o.id }}>
                Ver percurso
              </PortalLink>
            </div>
          ))}
      </Section>
    );
  if (screen === "F-04")
    return (
      <>
        <Select
          label="Tipo de oferta"
          options={["Todas", "Formação", "LPM", "Protocolo"]}
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
        <div className="institutional-columns">
          {offers
            .filter((o) => filter === "Todas" || o.type === filter)
            .map((o) => (
              <Section key={o.id} title={o.name}>
                <small>{o.type}</small>
                <p>{o.goal}</p>
                <PortalLink screen="F-05" params={{ f: o.id }}>
                  Conhecer oferta
                </PortalLink>
              </Section>
            ))}
        </div>
      </>
    );
  if (screen === "F-05")
    return (
      <>
        <Section title={offer.name}>
          <p>{offer.goal}</p>
          <dl>
            <dt>Público</dt>
            <dd>
              {str(obj(records["offer:" + id]).Público) ||
                "Corpo docente da Larmonia"}
            </dd>
            <dt>Datas e carga horária</dt>
            <dd>
              {str(obj(records["offer:" + id])["Datas e carga horária"]) ||
                "Conforme edição institucional"}
            </dd>
            <dt>Critérios</dt>
            <dd>
              {str(obj(records["offer:" + id])["Critérios de conclusão"]) ||
                "Percurso, atividade e aplicação conforme edição"}
            </dd>
          </dl>
          {link("F-06", "Abrir trilha")}
        </Section>
        <SavedForm
          recordKey={"interest:" + id}
          title="Interesse na oferta"
          author="Prof(a) Marina Alves"
          fields={[
            choice("Interesse", [
              "Tenho interesse",
              "Preciso de informações",
              "Não participarei nesta edição",
            ]),
            field("Observação", "textarea", false),
          ]}
          initial={{ Interesse: "Tenho interesse" }}
        />
        <Section title="Materiais">
          <p>
            {str(obj(records["material:" + id]).Orientação) ||
              "Os materiais atuais permanecem no Classroom. Consulte a orientação da Coordenação."}
          </p>
          {link("F-07", "Abrir atividade")}
        </Section>
      </>
    );
  if (screen === "F-06")
    return (
      <>
        <Section title={offer.name} className="trail">
          {milestones.map(([label, target], i) => (
            <div className="list-row" key={label}>
              <div>
                <strong>
                  {i + 1}. {label}
                </strong>
                <small>
                  {i === 2
                    ? activity.version
                      ? "Reflexão registrada"
                      : "A realizar"
                    : i === 3
                      ? application.version
                        ? "Plano registrado"
                        : "A planejar"
                      : i === 4
                        ? application["O que aconteceu"]
                          ? "Observação registrada"
                          : "Após aplicação"
                        : "Consultar material"}
                </small>
              </div>
              {link(target, "Abrir etapa")}
            </div>
          ))}
        </Section>
        <p>
          As etapas de estudo não geram presença ou conclusão automática. Os
          materiais de referência continuam no Classroom.
        </p>
      </>
    );
  if (screen === "F-07")
    return (
      <>
        <Section title={offer.name}>
          <p>
            Escolha uma situação em que precisou adaptar a proposta. O que
            observou, como decidiu e o que mudou na resposta musical?
          </p>
        </Section>
        <SavedForm
          recordKey={"reflection:" + id}
          title="Minha reflexão"
          author="Prof(a) Marina Alves"
          fields={[
            field("Minha reflexão"),
            field("Referência da evidência", "text", false),
          ]}
        />
        <Evidence recordKey={"reflection:" + id} />
        <Section title="Devolutiva">
          <p>
            {str(obj(records["feedback:" + id]).Devolutiva) ||
              "Aguardando devolutiva da equipe formadora."}
          </p>
          {!!records["feedback:" + id] && (
            <History record={records["feedback:" + id]} />
          )}
        </Section>
        {link("F-09", "Planejar aplicação")}
      </>
    );
  if (screen === "F-08")
    return (
      <>
        <Section title="Encaminhamento formativo">
          <p>
            {str(obj(records["referral:" + id]).Necessidade) ||
              "Consulte com a Coordenação a necessidade de formação e a aplicação esperada."}
          </p>
          {!!records["referral:" + id] && (
            <History record={records["referral:" + id]} />
          )}
          <div className="inline-actions">
            {link("F-05", "Conhecer oferta")}
            {link("F-09", "Planejar aplicação")}
          </div>
        </Section>
      </>
    );
  if (screen === "F-09")
    return (
      <>
        <Section title={offer.name}>
          <p>O estudo encontra a aula e retorna como observação.</p>
        </Section>
        <SavedForm
          recordKey={"application:" + id}
          title="Plano e observação da aplicação"
          author="Prof(a) Marina Alves"
          fields={[
            field("O que vou experimentar"),
            field("Contexto de aplicação"),
            field("Quando revisar", "date"),
            field("O que aconteceu", "textarea", false),
            field("O que manter ou ajustar", "textarea", false),
            field("Referência da evidência", "text", false),
          ]}
        />
        <Evidence recordKey={"application:" + id} />
        <PortalLink screen="P-02">Consultar minhas jornadas</PortalLink>
      </>
    );
  if (screen === "F-10")
    return (
      <>
        <Section title="Síntese qualitativa · Marina Alves">
          <p>
            Participação, aprendizagem, aplicação, apropriação da MIL,
            cooperação e responsabilidade devem ser lidas com contexto, sem
            ranking docente.
          </p>
          <Links
            items={[
              ["F-03", "Histórico formativo"],
              ["F-07", "Reflexão e devolutiva"],
              ["F-09", "Aplicação na prática"],
            ]}
          />
        </Section>
        <SavedForm
          recordKey="development:marina"
          title="Leitura da Coordenação"
          fields={[
            field("Síntese a partir das evidências"),
            field("Próximos focos e apoio previsto"),
            field("Quando revisar", "date"),
          ]}
        />
      </>
    );
  if (screen === "F-11")
    return (
      <>
        <Section title="Formações externas para validar">
          <Evidence recordKey="external:marina" readOnly />
          {records["external:marina"] ? (
            <History record={records["external:marina"]} />
          ) : (
            <p>Nenhuma formação externa enviada.</p>
          )}
        </Section>
        {records["external:marina"] ? (
          <SavedForm
            recordKey="external-review:marina"
            title="Validação da formação externa"
            fields={[
              choice("Situação", [
                "Solicitar complemento",
                "Reconhecida",
                "Não reconhecida",
              ]),
              field("Justificativa"),
            ]}
            initial={{ Situação: "Solicitar complemento" }}
          />
        ) : null}
        <Section title="Ofertas e acompanhamento">
          <button
            className="button secondary"
            onClick={() => {
              if (!creating) setOfferId(uid());
              setCreating(!creating);
            }}
            aria-expanded={creating}
          >
            Preparar oferta
          </button>
          {offers.map((o) => (
            <div className="list-row" key={o.id}>
              <div>
                <strong>{o.name}</strong>
                <small>{o.type}</small>
              </div>
              <PortalLink screen="F-12" params={{ f: o.id }}>
                Acompanhar oferta
              </PortalLink>
            </div>
          ))}
        </Section>
        {creating && (
          <SavedForm
            recordKey={"offer:" + offerId}
            title="Nova oferta"
            fields={[
              field("Título", "text"),
              choice("Tipo", ["Formação", "LPM", "Protocolo"]),
              field("Objetivo"),
              field("Público", "text"),
              field("Datas e carga horária", "text"),
              field("Ministrante", "text"),
              field("Critérios de conclusão"),
              field("Aplicação esperada"),
            ]}
            initial={{ Tipo: "Formação" }}
          />
        )}
        <SavedForm
          recordKey={"referral:" + id}
          title={"Encaminhamento · " + offer.name}
          fields={[
            field("Necessidade"),
            choice("Caráter", ["Recomendado", "Combinado no acompanhamento"]),
            field("Aplicação esperada"),
            field("Responsável", "text"),
            field("Prazo", "date"),
          ]}
          initial={{ Caráter: "Recomendado" }}
        />
        <Links
          items={[
            ["F-10", "Síntese do desenvolvimento"],
            ["F-02", "Formação externa para conferir"],
            ["D-01", "Necessidades institucionais"],
          ]}
        />
      </>
    );
  return (
    <>
      <Section title={offer.name}>
        <p>
          Área demonstrativa do ministrante da oferta. Presença e devolutivas
          são registradas separadamente.
        </p>
        <Select
          label="Seção da oferta"
          value={filter === "Todas" ? "Participantes" : filter}
          onChange={(e) => setFilter(e.target.value)}
          options={["Participantes", "Materiais", "Devolutivas"]}
        />
      </Section>
      {filter === "Materiais" ? (
        <SavedForm
          recordKey={"material:" + id}
          title="Orientação e materiais da oferta"
          author="Ministrante"
          fields={[
            field("Título do material", "text"),
            field("Orientação"),
            field("Referência no Classroom", "text"),
          ]}
        />
      ) : filter === "Devolutivas" ? (
        <>
          <Evidence recordKey={"reflection:" + id} readOnly />
          <Section title="Reflexão recebida">
            <p>
              {str(activity["Minha reflexão"]) || "Nenhuma reflexão recebida."}
            </p>
            <p>
              {str(application["O que aconteceu"]) ||
                "Aplicação ainda sem observação registrada."}
            </p>
          </Section>
          <SavedForm
            recordKey={"feedback:" + id}
            title="Devolutiva para Marina"
            author="Ministrante"
            fields={[
              field("Devolutiva"),
              choice("Próximo passo", [
                "Complementar reflexão",
                "Planejar aplicação",
                "Acompanhar continuidade",
              ]),
            ]}
            initial={{ "Próximo passo": "Complementar reflexão" }}
          />
        </>
      ) : (
        <SavedForm
          recordKey={"presence:" + id}
          title="Presença nesta oferta"
          author="Ministrante"
          fields={[
            choice("Marina", [
              "Não registrada",
              "Presente",
              "Ausente",
              "Dispensada",
            ]),
            choice("Eduardo", [
              "Não registrada",
              "Presente",
              "Ausente",
              "Dispensado",
            ]),
            field("Justificativas", "textarea", false),
          ]}
          initial={{
            Marina: str(presence.Marina) || "Não registrada",
            Eduardo: "Não registrada",
          }}
        />
      )}
    </>
  );
}
