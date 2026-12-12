"use client";
/**
 * F-12 · Área do ministrante, reaberta em 11/12/2026 por decisão da Direção
 * (docs/DECISAO-FORMACAO-MIL-ANEXOS-MINISTRANTE.md). Sem referência visual
 * aprovada: composição no padrão leve da F-11 (mesmas classes), a validar
 * na conferência visual.
 *
 * O ministrante (profissional com conta, designado na F-11) vê só as ofertas
 * sob sua responsabilidade e os participantes delas; registra material,
 * presença (com justificativa), conclusão e devolutiva; lê a reflexão e a
 * aplicação dos participantes nessa oferta. Sem acesso às Jornadas dos
 * alunos nem a observações restritas da Coordenação. Regras no servidor
 * (src/server/servicos/formacao.ts).
 */
import { useState } from "react";
import { Icon } from "@/components/atoms/icon";
import { Dropdown } from "@/components/molecules/dropdown";
import { ScreenHero } from "@/features/institutional/screen-hero";
import { SectionHead } from "@/features/institutional/direction-light";
import {
  AnexosFormacao,
  AreaMinistranteProvider,
  FormacaoForm,
  useFormacao,
} from "@/features/institutional/formacao-servidor";
import { History, choice, field } from "@/features/institutional/shared";

export function MinisterArea() {
  return (
    <AreaMinistranteProvider>
      <Area />
    </AreaMinistranteProvider>
  );
}

const pl = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function Area() {
  const { offers, participantes, records } = useFormacao();
  const [oferta, setOferta] = useState(offers[0]?.id || "");
  const selected = offers.find((o) => o.id === oferta) || offers[0];
  const lista = participantes.filter((p) => p.ofertaId === selected?.id);
  const [participante, setParticipante] = useState("");
  const prof = lista.find((p) => p.id === participante)?.id || lista[0]?.id || "";
  const k = (prefixo: string) => `${prefixo}:${selected?.id}:${prof}`;
  return (
    <div className="lr-page lk-page ct-page ca-page cr-page gf-page dv ch">
      <ScreenHero
        className="dv-hero ch-hero"
        title="Área do ministrante"
        lead="Conduza as ofertas sob sua responsabilidade: material, presença, conclusão e devolutivas."
      >
        <p className="dv-hero-period">
          <Icon name="co_present" size={16} />
          <span>{pl(offers.length, "oferta ministrada", "ofertas ministradas")}</span>
        </p>
      </ScreenHero>

      {!selected ? (
        <p className="cr-note">
          <span className="cr-note-icon" aria-hidden>
            <Icon name="info" size={18} />
          </span>
          <span>
            Nenhuma oferta sob sua responsabilidade. A Coordenação ou a Direção designa o ministrante na Gestão da
            formação MIL.
          </span>
        </p>
      ) : (
        <>
          <div className="dv-hero-actions">
            <Dropdown
              label="Oferta"
              icon="menu_book"
              value={selected.id}
              onChange={(v) => {
                setOferta(v);
                setParticipante("");
              }}
              options={offers.map((o) => ({ value: o.id, label: o.name }))}
            />
          </div>

          <p className="cr-note">
            <span className="cr-note-icon" aria-hidden>
              <Icon name="info" size={18} />
            </span>
            <span>
              <strong>Presença não é aprendizagem:</strong> inscrição, presença e conclusão são registros
              diferentes. A conclusão segue os critérios da oferta. Sem nota, ranking nem selo de bom professor.
            </span>
          </p>

          <section className="dv-section gf-section" aria-labelledby="mi-material">
            <SectionHead id="mi-material" icon="folder_open" tone="blue" title="Material da oferta" />
            <article className="lr-card gf-card">
              <FormacaoForm
                tipo="material"
                ofertaId={selected.id}
                recordKey={"material:" + selected.id}
                title="Orientação sobre os materiais"
                fields={[
                  field("Título do material", "text", false),
                  field("Orientação"),
                  field("Referência no Classroom", "text", false),
                ]}
              />
              <AnexosFormacao
                tipo="material"
                ofertaId={selected.id}
                recordKey={"material:" + selected.id}
                podeEnviar
              />
            </article>
          </section>

          <section className="dv-section gf-section" aria-labelledby="mi-people">
            <SectionHead
              id="mi-people"
              icon="groups"
              tone="yellow"
              title="Participantes"
              count={lista.length}
            />
            {!lista.length ? (
              <p className="gf-empty">
                Nenhum participante ainda: entram os professores com interesse registrado ou encaminhados para esta
                oferta.
              </p>
            ) : (
              <>
                <div className="dv-hero-actions">
                  <Dropdown
                    label="Participante"
                    icon="person"
                    value={prof}
                    onChange={setParticipante}
                    options={lista.map((p) => ({ value: p.id, label: p.nome }))}
                  />
                </div>
                <div className="gf-split">
                  <article className="lr-card gf-card">
                    <div className="cr-card-head">
                      <span className="cr-card-icon" aria-hidden>
                        <Icon name="edit_note" size={20} />
                      </span>
                      <h3>Reflexão e aplicação</h3>
                    </div>
                    <Registro
                      titulo="Reflexão"
                      record={records[k("reflection")]}
                      campos={["Minha reflexão", "Referência da evidência"]}
                      vazio="Reflexão ainda não registrada."
                    />
                    <AnexosFormacao
                      tipo="reflexao"
                      ofertaId={selected.id}
                      professorId={prof}
                      recordKey={k("reflection")}
                    />
                    <Registro
                      titulo="Aplicação"
                      record={records[k("application")]}
                      campos={[
                        "O que vou experimentar",
                        "Contexto de aplicação",
                        "Quando revisar",
                        "O que aconteceu",
                        "O que manter ou ajustar",
                        "Referência da evidência",
                        "Situação da aplicação",
                      ]}
                      vazio="Aplicação ainda não registrada."
                    />
                    <AnexosFormacao
                      tipo="aplicacao"
                      ofertaId={selected.id}
                      professorId={prof}
                      recordKey={k("application")}
                    />
                  </article>
                  <aside className="lr-card gf-card gf-action">
                    <FormacaoForm
                      tipo="presenca"
                      ofertaId={selected.id}
                      professorId={prof}
                      recordKey={k("presence")}
                      title="Presença"
                      fields={[
                        choice("Situação", ["Presente", "Ausente", "Dispensado"]),
                        field("Justificativa", "textarea", false),
                      ]}
                      initial={{ Situação: "Presente" }}
                    />
                    <FormacaoForm
                      tipo="conclusao"
                      ofertaId={selected.id}
                      professorId={prof}
                      recordKey={k("completion")}
                      title="Conclusão"
                      fields={[choice("Situação", ["Concluída", "Não concluída"]), field("Critérios observados")]}
                      initial={{ Situação: "Não concluída" }}
                    />
                    <FormacaoForm
                      tipo="devolutiva"
                      ofertaId={selected.id}
                      professorId={prof}
                      recordKey={k("feedback")}
                      title="Devolutiva"
                      fields={[field("Devolutiva"), field("Próximo passo", "textarea", false)]}
                    />
                  </aside>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}

/** Versão vigente de um registro do participante (só leitura), com o histórico. */
function Registro({
  titulo,
  record,
  campos,
  vazio,
}: {
  titulo: string;
  record: Record<string, unknown> | undefined;
  campos: string[];
  vazio: string;
}) {
  if (!record) return <p className="gf-empty">{vazio}</p>;
  const linhas = campos.filter((c) => typeof record[c] === "string" && record[c]);
  return (
    <>
      <dl className="gf-facts">
        <div>
          <dt>{titulo}</dt>
          <dd>
            Versão {String(record.version)} · {String(record.author || "")}
          </dd>
        </div>
        {linhas.map((c) => (
          <div key={c}>
            <dt>{c}</dt>
            <dd>{String(record[c])}</dd>
          </div>
        ))}
      </dl>
      <History record={record} />
    </>
  );
}
