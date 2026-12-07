"use client";
import { initials } from "@/components/atoms/initials";
import { Layers as LayersIcon } from "lucide-react";
import { TechnicalSupport } from "./technical-support";
import { Collection } from "@/components/organisms/collection";
import pedagogy from "@/data/pedagogy.json";
import { usePortal } from "@/infrastructure/portal-provider";
import { people, personById } from "@/data/catalog";
import { Section, Empty } from "@/components/molecules/section";
import { list, str, stamp } from "@/domain/records";
import { SavedForm, Links, field, choice } from "./shared";
export function Operations({ screen }: { screen: string }) {
  return (
    <div className="td-ops">
      <OperationsBody screen={screen} />
    </div>
  );
}
function OperationsBody({ screen }: { screen: string }) {
  const { state } = usePortal();
  if (screen === "A-01")
    return (
      <>
        <p className="page-intro">
          Confira a informação administrativa no Emusys e registre o retorno. A
          coordenação decide o encerramento.
        </p>
        {list(state.inconsistencies).map((i) => (
          <Section
            key={str(i.id)}
            title={
              (personById(str(i.person))?.name || "Aluno") + " · " + str(i.kind)
            }
          >
            <p>{str(i.text) || str(i.description)}</p>
            <SavedForm
              recordKey={"ops:" + str(i.id)}
              title="Retorno operacional"
              author="Atendimento"
              fields={[
                choice("Situação", [
                  "Em conferência no Emusys",
                  "Correção na origem concluída",
                  "Aguardando informação",
                ]),
                field("Retorno para a coordenação"),
              ]}
              initial={{ Situação: "Em conferência no Emusys" }}
              effect={(s, v) => ({
                ...s,
                inconsistencies: list(s.inconsistencies).map((x) =>
                  x.id === i.id
                    ? {
                        ...x,
                        operationalStatus: v.Situação,
                        operationalReturn: v["Retorno para a coordenação"],
                        operationalAt: stamp(),
                      }
                    : x,
                ),
              })}
            />
          </Section>
        ))}
        {!list(state.inconsistencies).length && (
          <Empty>Não há inconsistências administrativas para conferir.</Empty>
        )}
      </>
    );
  if (screen === "T-01")
    return (
      <>
        <p className="page-intro">
          Emusys → Portal. Integração administrativa de leitura; nenhuma conexão
          real está ativa nesta demonstração.
        </p>
        <Section title="Conferência da integração">
          <Links
            items={[
              ["T-02", "Matrículas e vínculos", "Identificadores e vigências"],
              ["T-04", "Ocorrências técnicas e retornos"],
              ["T-04", "Recuperação e funcionamento"],
            ]}
          />
        </Section>
        <Section title="Estado da integração">
          <p>Emusys não conectado. Última execução, registros processados, falhas e reprocessamentos ainda não estão disponíveis.</p>
          <p>Uma informação ausente não significa integração saudável. O programador deverá ligar estes indicadores ao serviço real.</p>
        </Section>
        <SavedForm
          recordKey="sync-plan"
          title="Preparar reprocessamento"
          author="Técnico"
          fields={[
            choice("Origem", ["Professores", "Matrículas", "Agenda"]),
            field("Lote ou referência", "text"),
            field("Ocorrência observada"),
            field("Plano de conferência"),
          ]}
          initial={{ Origem: "Matrículas" }}
        />
        <p>
          O plano não executa sincronização. Ausências em lotes parciais não
          encerram matrículas nem alteram o histórico pedagógico.
        </p>
      </>
    );
  if (screen === "T-02")
    return (
      <>
        <Section title="Matrículas e vínculos">
          <p>Identificadores locais da demonstração. A origem Emusys e a vigência ainda não estão conectadas.</p>
          <Collection id="technical-links" media={(p) => initials(p.name)} items={people} getId={p=>p.id} label="vínculos"
            searchLabel="Buscar pessoa ou referência" search={p=>`${p.name} ${p.id} ${p.instrument}`}
            filters={[{key:"instrument",label:"Instrumento",value:p=>p.instrument}]}
            renderRow={p=><div><strong>{p.name}</strong><p>{p.instrument} · {p.id}</p></div>}
            renderDetail={p=><dl><dt>Pessoa</dt><dd>{p.name}</dd><dt>Referência local</dt><dd>{p.id}</dd><dt>Instrumento</dt><dd>{p.instrument}</dd><dt>Identificador Emusys e vigência</dt><dd>Aguardando integração</dd></dl>}
          />
        </Section>
      </>
    );
  if (screen === "T-03")
    return (
      <>
        <Section title="Cobertura das matrizes do portal">
          <p>Conteúdo institucional de referência. A aprovação pedagógica cabe à Coordenação ou Direção.</p>
          <Collection id="technical-matrices" media={() => <LayersIcon size={20} />} items={Object.entries(pedagogy.matrices)} getId={r=>r[0]} label="matrizes"
            search={r=>r[0]} searchLabel="Buscar instrumento"
            renderRow={r=><div><strong>{r[0]}</strong><p>{r[1].length} níveis · Conteúdos Musicais e Técnicos</p></div>} />
          <p>Iniciação Musical: referências individuais por etapa, sem pontuação. Base Musical utiliza o mapa do instrumento.</p>
        </Section>
        <SavedForm
          recordKey="matrix-review"
          title="Conferência para publicação autorizada"
          author="Técnico"
          fields={[
            field("Matriz e versão", "text"),
            field("Referência homologada", "text"),
            field("Responsável pedagógico", "text"),
            field("Resultado da conferência"),
            choice("Situação", [
              "Em conferência",
              "Aguardando homologação",
              "Pronta para publicação autorizada",
            ]),
          ]}
          initial={{ Situação: "Em conferência" }}
        />
        <p>
          Este registro não substitui nem publica conteúdos curriculares. Foco
          pedagógico e indicadores orientam a leitura; não são dimensões
          adicionais.
        </p>
      </>
    );
  return (
    <>
      <TechnicalSupport technician />
      <Section title="Funcionamento da demonstração">
        <p>
          Registros locais nesta sessão. Autenticação própria, sincronização
          Emusys e cópias de segurança em servidor ainda não estão conectadas.
        </p>
        <p>
          A cópia integral da sessão não está disponível na interface: ela
          incluiria registros restritos. Cópias para teste são feitas por
          ferramenta técnica de QA, em ambiente isolado.
        </p>
      </Section>
      <SavedForm
        recordKey="recovery-plan"
        title="Plano de verificação de recuperação"
        author="Técnico"
        fields={[
          field("Cópia e data de referência", "text"),
          field("Responsável pela autorização", "text"),
          field("Ambiente isolado", "text"),
          field("Critérios de integridade"),
          field("Resultado observado", "textarea", false),
        ]}
      />
      <p>Nenhuma restauração é executada por esta tela.</p>
    </>
  );
}
