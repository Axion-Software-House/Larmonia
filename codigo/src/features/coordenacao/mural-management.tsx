"use client";
import { useState } from "react";
import { validatePublication } from "@/domain/mural";
import { enviarApi, novaChave } from "@/infrastructure/api-portal";
import type { PublicacaoMuralServidor } from "@/domain/coordenacao-servidor";
import {
  useAtuacao,
  useMuralCoordenacao,
  useProfessoresCoordenacao,
} from "./servidor";
import { RecordForm } from "@/components/organisms/record-form";
import { Icon } from "@/components/atoms/icon";
import { Dropdown } from "@/components/molecules/dropdown";
import { AdjustFilters } from "@/components/molecules/adjust-filters";

/**
 * Formulário da publicação institucional (ESC-38 · ligado ao servidor).
 */
export function MuralEditor({
  recordKey,
  publicacao,
  onSalvo,
}: {
  recordKey: string;
  publicacao?: PublicacaoMuralServidor;
  onSalvo?: () => void;
}) {
  const { atuacao } = useAtuacao();
  const profs = useProfessoresCoordenacao();
  const docentes = profs.dados?.todosDocentes ?? [];
  const formId = recordKey.startsWith("institutional:")
    ? recordKey
    : `institutional:${recordKey}`;
  const isNew = recordKey.startsWith("mural:nova");
  const publicacaoId = !isNew && publicacao ? publicacao.id : undefined;

  return (
    <RecordForm
      key={`${formId}:${publicacao?.versao ?? 0}`}
      id={formId}
      submit="Conferir publicação"
      initial={{
        category: publicacao?.categoria ?? "",
        title: publicacao?.titulo ?? "",
        description: publicacao?.descricao ?? "",
        status: publicacao?.situacao ?? "Rascunho",
        start: publicacao?.inicio ?? "",
        end: publicacao?.fim ?? "",
        audience: publicacao?.publicoNome || "Todos os professores",
        priority: publicacao?.prioridade ?? "Normal",
        order: String(publicacao?.ordem ?? 0),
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
              ...(publicacao?.publicoNome ? [publicacao.publicoNome] : []),
              ...docentes.map((d) => d.nome),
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
      ]}
      onSubmit={async (v) => {
        validatePublication({
          ...v,
          cta: "",
          destination: "",
        });
        const docenteEscolhido =
          v.audience && v.audience !== "Todos os professores"
            ? docentes.find((d) => d.nome === v.audience)?.id ??
              publicacao?.publicoProfissionalId ??
              v.audience
            : undefined;
        await enviarApi("/api/coordenacao/mural/", {
          ...(publicacaoId ? { publicacaoId } : {}),
          chaveOperacao: novaChave(),
          versaoEsperada: publicacao?.versao ?? 0,
          categoria: v.category,
          titulo: v.title,
          descricao: v.description,
          situacao: v.status,
          inicio: v.start || undefined,
          fim: v.end || undefined,
          ...(docenteEscolhido ? { publicoProfissionalId: docenteEscolhido } : {}),
          prioridade: v.priority,
          ordem: Number(v.order || 0),
          ...(atuacao ? { atuacao } : {}),
        });
        onSalvo?.();
      }}
    />
  );
}

const CATEGORY_LOOK: Record<string, { tone: string; icon: string }> = {
  Recital: { tone: "coral", icon: "mic" },
  "Encontros Musicais": { tone: "blue", icon: "groups" },
  Evento: { tone: "yellow", icon: "celebration" },
  "Formação MIL": { tone: "green", icon: "school" },
  Comunicado: { tone: "blue", icon: "campaign" },
};
const STATUS_TONE: Record<string, string> = {
  Publicado: "green",
  Programado: "yellow",
  Rascunho: "blue",
  Retirado: "coral",
};
const shortDate = (d: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(d) ? d.slice(8) + "/" + d.slice(5, 7) : d;

/**
 * Publicações do mural em cartões. Criar e editar abrem no mesmo modal da
 * C-06 (`onEdit`); a lista não repete o formulário.
 */
export function MuralManagement({
  onEdit,
  publicacoes,
}: {
  onEdit: (key: string) => void;
  publicacoes?: PublicacaoMuralServidor[];
}) {
  const muralLeitura = useMuralCoordenacao();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("Todas");
  const lista = publicacoes ?? muralLeitura.dados ?? [];
  const all = [...lista].sort(
    (a, b) =>
      Number(b.prioridade === "Destaque") - Number(a.prioridade === "Destaque") ||
      a.ordem - b.ordem,
  );
  const shown = all.filter(
    (p) =>
      (status === "Todas" || p.situacao === status) &&
      (p.titulo + " " + p.categoria)
        .toLocaleLowerCase("pt-BR")
        .includes(query.trim().toLocaleLowerCase("pt-BR")),
  );
  const statuses = [...new Set(all.map((p) => p.situacao).filter(Boolean))];
  return (
    <div className="ck-mural">
      <div className="ck-mural-tools ct-adjust-host">
        <label className="lq-search lr-search">
          <Icon name="search" size={20} />
          <input
            type="search"
            aria-label="Buscar publicação"
            placeholder="Buscar publicação..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <AdjustFilters id="ck-mural-adjust">
          <Dropdown
            label="Situação"
            value={status}
            options={["Todas", ...statuses].map((o) => ({
              value: o,
              label: o,
              count: all.filter((p) => o === "Todas" || p.situacao === o).length,
            }))}
            onChange={setStatus}
          />
        </AdjustFilters>
      </div>
      <p className="ck-mural-note">
        Destaques aparecem primeiro; a menor ordem vem antes. Retirar preserva o
        registro.
      </p>
      {shown.length ? (
        <div className="ck-mural-grid">
          {shown.map((p) => {
            const look = CATEGORY_LOOK[p.categoria] || {
              tone: "blue",
              icon: "campaign",
            };
            const start = p.inicio ?? "";
            const end = p.fim ?? "";
            return (
              <article key={p.id} className={`ck-pub tone-${look.tone}`}>
                <div className="ck-pub-top">
                  <span className="ck-kind-icon" aria-hidden>
                    <Icon name={look.icon} size={20} />
                  </span>
                  <span className="ck-pub-cat">{p.categoria}</span>
                  <span
                    className={`ck-pub-status tone-${STATUS_TONE[p.situacao] || "blue"}`}
                  >
                    {p.situacao}
                  </span>
                </div>
                <h4>
                  {p.prioridade === "Destaque" && (
                    <Icon name="star" size={18} aria-label="Destaque" />
                  )}
                  {p.titulo}
                </h4>
                <p className="ck-pub-desc">{p.descricao}</p>
                <div className="ck-pub-foot">
                  <span className="ck-pub-meta">
                    <Icon name="groups" size={16} />
                    {p.publicoNome || "Todos os professores"}
                  </span>
                  <span className="ck-pub-meta">
                    <Icon name="event" size={16} />
                    {start || end
                      ? (start ? shortDate(start) : "Já") +
                        " até " +
                        (end ? shortDate(end) : "ser retirada")
                      : "Até ser retirada"}
                  </span>
                  <button
                    type="button"
                    className="ck-pub-edit"
                    onClick={() => onEdit(p.id)}
                  >
                    <Icon name="edit" size={18} />
                    Editar
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="lr-empty ca-empty">
          <Icon name="campaign" size={20} />
          <span>
            <strong>Nenhuma publicação encontrada</strong>
            Altere a busca ou a situação.
          </span>
        </p>
      )}
    </div>
  );
}
