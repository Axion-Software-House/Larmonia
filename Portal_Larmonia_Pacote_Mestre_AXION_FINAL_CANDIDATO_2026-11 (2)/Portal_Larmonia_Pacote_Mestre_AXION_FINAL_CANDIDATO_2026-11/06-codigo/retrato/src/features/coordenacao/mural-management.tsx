"use client";
import { useState } from "react";
import { usePortal } from "@/infrastructure/portal-provider";
import { publications, validatePublication } from "@/domain/mural";
import { str, uid, author } from "@/domain/records";
import { people } from "@/data/catalog";
import { SavedForm } from "@/features/institutional/shared";
import { Collection } from "@/components/organisms/collection";
import { Section } from "@/components/molecules/section";
import { Button } from "@/components/atoms/button";

export function MuralManagement() {
  const { state } = usePortal();
  const [creating, setCreating] = useState("");
  const edit = (key: string, initial: Record<string, string> = {}) => (
    <SavedForm
      recordKey={key}
      title="Publicação institucional"
      initial={{
        status: "Rascunho",
        audience: "Todos os professores",
        priority: "Normal",
        order: "0",
        ...initial,
      }}
      fields={[
        {
          name: "category",
          label: "Categoria",
          type: "text",
          required: true,
          help: "Ex.: Formação MIL, Recital, Encontros Musicais ou Comunicado.",
        },
        { name: "title", label: "Título", type: "text", required: true },
        { name: "description", label: "Descrição breve", required: true },
        {
          name: "status",
          label: "Situação",
          options: ["Rascunho", "Publicado", "Programado", "Retirado"],
        },
        { name: "start", label: "Exibir a partir de · opcional", type: "date" },
        {
          name: "end",
          label: "Exibir até · opcional",
          type: "date",
          help: "Datas inclusivas, horário de Brasília. Sem fim: permanece até ser retirada.",
        },
        {
          name: "audience",
          label: "Público",
          options: [
            "Todos os professores",
            ...new Set([
              author,
              ...people.map((p) => p.teacher).filter((x): x is string => !!x),
            ]),
          ],
        },
        {
          name: "priority",
          label: "Prioridade",
          options: ["Normal", "Destaque"],
        },
        {
          name: "order",
          label: "Ordem dentro da prioridade",
          type: "number",
          required: true,
        },
        { name: "cta", label: "Texto da ação · opcional", type: "text" },
        {
          name: "destination",
          label: "Destino da ação · opcional",
          type: "text",
          help: "Rota /nova/ ou endereço HTTPS. Não publicar links para módulos ainda indisponíveis.",
        },
      ]}
      effect={(s, v) => {
        validatePublication(v);
        return s;
      }}
    />
  );
  return (
    <Section title="Gestão do Mural Larmonia">
      <p>
        Publicações institucionais, sem cartões permanentes. Destaques aparecem
        primeiro; a menor ordem vem antes. Retirar preserva o histórico.
      </p>
      <Button onClick={() => setCreating(creating ? "" : "mural:" + uid())}>
        {creating ? "Fechar criação" : "Nova publicação"}
      </Button>
      {creating && edit(creating)}
      <Collection
        id="mural-management"
        items={publications(state)}
        getId={(p) => p.key}
        search={(p) => str(p.title) + " " + str(p.category)}
        filters={[
          { key: "status", label: "Situação", value: (p) => str(p.status) },
        ]}
        renderRow={(p) => (
          <>
            <strong>{str(p.title)}</strong>
            <p>
              {str(p.category)} · {str(p.status)} · {str(p.audience)}
            </p>
          </>
        )}
        renderDetail={(p) =>
          edit(
            p.key,
            Object.fromEntries(
              Object.entries(p).filter(([, v]) => typeof v === "string"),
            ) as Record<string, string>,
          )
        }
        label="publicações"
      />
    </Section>
  );
}
