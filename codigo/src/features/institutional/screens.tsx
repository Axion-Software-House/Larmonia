"use client";
import { TechnicalSupport } from "./technical-support";
import { useState } from "react";
import { Direction } from "./direction";
import { Operations } from "./operations";
import { Formation } from "./formation";
import { Links, SavedForm, field, data } from "./shared";
import { Section } from "@/components/molecules/section";
import { Button } from "@/components/atoms/button";
import { usePortal } from "@/infrastructure/portal-provider";
import { areaEntries } from "@/domain/areas";
import { stamp, obj } from "@/domain/records";
export function ExtendedScreen({ screen }: { screen: string }) {
  if (screen === "S-11") return <TechnicalSupport />;
  if (screen.startsWith("D-")) return <Direction screen={screen} />;
  if (/^[AT]-/.test(screen)) return <Operations screen={screen} />;
  if (screen.startsWith("F-")) return <Formation screen={screen} />;
  return <SharedScreen screen={screen} />;
}
function SharedScreen({ screen }: { screen: string }) {
  const { state, update } = usePortal();
  const [resolved, setResolved] = useState(false);
  if (screen === "S-01")
    return (
      <Section title="Acesso à demonstração">
        <p>
          Escolha uma área para conferir as telas. O seletor não concede
          permissões reais e não utiliza senha.
        </p>
        <Links
          items={areaEntries
            .filter((a) => a.profile !== "compartilhado")
            .map((a) => [a.screen, a.name])}
        />
        <Links items={[["S-04", "Recuperar acesso"]]} />
      </Section>
    );
  if (screen === "S-02")
    return (
      <Section title="Avisos e próximos passos">
        <Links
          items={[
            ["P-12", "Orientações recebidas"],
            ["P-11", "Pendências para acompanhar"],
            ["P-15", "Atualizações e suporte de acesso"],
          ]}
        />
        <Button
          onClick={() =>
            update((s) => ({
              ...s,
              institutional: { ...data(s), notificationsRead: stamp() },
            }))
          }
        >
          Marcar avisos como lidos
        </Button>
        {data(state).notificationsRead ? (
          <p role="status">
            Avisos consultados. As pendências continuam abertas até a ação
            necessária.
          </p>
        ) : null}
      </Section>
    );
  if (screen === "S-03")
    return (
      <Section title="Conteúdo indisponível para este vínculo">
        <p>Volte à sua área ou solicite ajuda para conferir o acesso.</p>
        <Links
          items={[
            ["S-01", "Voltar ao acesso"],
            ["P-15", "Solicitar suporte"],
          ]}
        />
      </Section>
    );
  if (screen === "S-04")
    return (
      <>
        <p>Simulação de recuperação. Nenhuma mensagem será enviada.</p>
        <SavedForm
          recordKey="recovery-request"
          title="Solicitar orientação"
          author="Visitante da demonstração"
          fields={[field("E-mail da conta", "text")]}
          effect={(s, v) => {
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v["E-mail da conta"]))
              throw Error("Informe um e-mail válido.");
            return s;
          }}
        />
        <Links items={[["S-01", "Voltar ao acesso"]]} />
      </>
    );
  if (screen === "S-05")
    return (
      <Section title="Tudo em dia">
        <p>
          Exemplo de estado sem pendências. Novas ações aparecerão na área de
          acompanhamento.
        </p>
        <Links
          items={[
            ["P-02", "Abrir meus alunos"],
            ["P-11", "Conferir pendências atuais"],
          ]}
        />
      </Section>
    );
  if (screen === "S-06")
    return (
      <Section title="Carregamento">
        <p role="status">Exemplo de carregamento das jornadas.</p>
        <Links items={[["P-02", "Ver resultado carregado"]]} />
      </Section>
    );
  if (screen === "S-07" || screen === "S-08")
    return (
      <Section
        title={
          screen === "S-07"
            ? "Não foi possível carregar"
            : "Conexão interrompida"
        }
      >
        <p>
          Simulação para conferência do fluxo. Nenhum registro será enviado ao
          servidor.
        </p>
        {resolved ? (
          <p role="status">
            Simulação concluída. Você pode retomar o trabalho.
          </p>
        ) : (
          <Button onClick={() => setResolved(true)}>
            {screen === "S-07" ? "Simular nova tentativa" : "Simular reconexão"}
          </Button>
        )}
        <Links
          items={[
            ["P-11", "Consultar rascunhos"],
            ["P-05", "Retomar Momento Atual"],
          ]}
        />
      </Section>
    );
  if (screen === "S-09")
    return (
      <>
        <Section title="Conferir antes de continuar">
          <p>
            Exemplo de conflito: uma versão mais recente deve ser lida antes de
            reaplicar o rascunho.
          </p>
          <div className="institutional-columns">
            <div>
              <h3>Versão atual</h3>
              <p>
                {state.moments[state.person]?.values?.[0] ||
                  "Consulte o Momento Atual da jornada."}
              </p>
            </div>
            <div>
              <h3>Seu rascunho</h3>
              <p>
                Preservado na tela de origem. Reabra para comparar e revisar sua
                proposta.
              </p>
            </div>
          </div>
          <Links
            items={[
              ["P-05", "Abrir versão atual e revisar"],
              ["P-11", "Manter rascunho para depois"],
            ]}
          />
        </Section>
      </>
    );
  return (
    <Section title="Confirmação e próximo passo">
      <p>
        Exemplo de confirmação. Consulte os registros para acompanhar o
        resultado de cada ação.
      </p>
      <Links
        items={[
          ["P-12", "Ver orientações"],
          ["P-03", "Voltar à jornada"],
        ]}
      />
      {obj(state).schema !== 1 && <p>Dados da sessão indisponíveis.</p>}
    </Section>
  );
}
