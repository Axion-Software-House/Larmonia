"use client";
import { useActingAuthor } from "@/infrastructure/use-acting-author";
import { SavedForm, field, choice } from "./shared";
import { DirectionHome } from "./direction-home";
import { DirectionSensitive } from "./direction-sensitive";
import { DirectionAccess } from "./direction-access";
import { DirectionAudit } from "./direction-audit";
export function Direction({ screen }: { screen: string }) {
  const { author } = useActingAuthor();
  // D-01: composição Stitch final, só leitura (docs/INCORPORACAO-STITCH-D01.md).
  if (screen === "D-01") return <DirectionHome />;
  // D-02: composição Stitch final sobre o mesmo domínio (docs/INCORPORACAO-STITCH-D02.md).
  if (screen === "D-02") return <DirectionSensitive />;
  // D-03: composição Stitch final sobre o mesmo domínio (docs/INCORPORACAO-STITCH-D03.md).
  if (screen === "D-03") return <DirectionAccess />;
  // D-04: composição Stitch final, só consulta (docs/INCORPORACAO-STITCH-D04.md).
  if (screen === "D-04") return <DirectionAudit />;
  return (
    <div className="td-ops">
      <p className="page-intro">
        Proposta de configuração institucional. A aplicação automática dessas
        regras depende da integração definitiva.
      </p>
      <SavedForm
        recordKey="settings"
        title="Regras e vigência"
        author={author}
        fields={[
          choice("Revisão da jornada", ["Mensal", "A cada 4 aulas"]),
          choice("Aprovador de relatório", [
            "Coordenação",
            "Coordenação com intervenção da Direção",
          ]),
          field("Entrega do relatório", "text"),
          field("Fuso institucional", "text"),
          field("Condições de acesso às experiências"),
          field("Notificações"),
          field("Orientação para urgência"),
          field("Vigência", "date"),
          field("Motivo da alteração"),
        ]}
        initial={{
          "Revisão da jornada": "Mensal",
          "Aprovador de relatório": "Coordenação",
          "Entrega do relatório": "Operação autorizada após aprovação",
          "Fuso institucional": "America/Fortaleza",
          "Condições de acesso às experiências":
            "Conforme plano e regra vigente da oferta",
          Notificações: "Aviso discreto com acesso ao conteúdo no portal",
          "Orientação para urgência":
            "Comunicar diretamente a Coordenação ou Direção em necessidade imediata.",
        }}
      />
    </div>
  );
}
