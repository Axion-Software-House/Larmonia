"use client";
/**
 * Cabeçalho, identificação e painéis de contexto das telas de registro
 * (P-04 Registrar aula, P-05 Momento Atual, P-06 Pedido de apoio).
 * Só apresentação: dados, regras e rotas continuam nas telas.
 */
import { useEffect, useState, type ReactNode } from "react";
import type { Person } from "@/domain/models";
import { hrefFor, type RouteParams } from "@/domain/navigation";
import { useRouter } from "next/navigation";
import { useBack } from "@/infrastructure/use-back";
import { Icon } from "@/components/atoms/icon";
import { Avatar, Crumbs } from "@/components/molecules/ds";

const backLabels: Record<string, [string, string]> = {
  "P-01": ["Voltar para o Início", "Voltar para o Início"],
  "P-02": ["Voltar para Meus alunos", "Voltar para Meus alunos"],
  "P-03": ["Voltar para a Jornada do Aluno", "Voltar para Jornada"],
  "P-05": ["Voltar para o Momento Atual", "Voltar"],
  "P-06": ["Voltar para os pedidos de apoio", "Voltar"],
  "P-11": ["Voltar para Pendências", "Voltar para Pendências"],
  "P-12": ["Voltar para Orientações", "Voltar para Orientações"],
  "P-13": ["Voltar para a Linha do tempo", "Voltar"],
  "P-18": ["Voltar para a Agenda", "Voltar para Agenda"],
  "P-19": ["Voltar para o Planejamento", "Voltar"],
};

/** Retorno pela trilha real (origem preservada), com os rótulos por origem. */
export function useRecordBack(journey: RouteParams, fallbackScreen = "P-03") {
  const { back, previousScreen, previousUrl } = useBack(
    fallbackScreen,
    fallbackScreen === "P-03" ? journey : undefined,
  );
  const router = useRouter();
  // Depois de enviar um pedido novo, voltar leva à lista (não ao formulário).
  const afterNew = !!previousUrl && /[?&]novo=1/.test(previousUrl);
  const [desktop, mobile] = backLabels[previousScreen || fallbackScreen] || [
    "Voltar",
    "Voltar",
  ];
  const go = () =>
    afterNew
      ? router.push(hrefFor(previousScreen || "P-06", { j: journey.j }))
      : back();
  return { go, desktop, mobile };
}

/** Barra superior: retorno pela trilha real (origem preservada) + caminho. */
export function RecordTop({
  crumbs,
  journey,
  status,
  reverse = false,
  fallbackScreen = "P-03",
}: {
  crumbs: ReactNode[];
  /** Tela de retorno quando não há trilha (padrão: Jornada). */
  fallbackScreen?: string;
  /** Retorno à esquerda e caminho à direita (composição da P-05). */
  reverse?: boolean;
  /** Parâmetros da Jornada, usados quando não há trilha de origem. */
  journey: RouteParams;
  /** Etiqueta curta à direita no celular (ex.: rascunho). */
  status?: ReactNode;
}) {
  const { go, desktop, mobile } = useRecordBack(journey, fallbackScreen);
  return (
    <div className={`lp-rec-top ${reverse ? "is-reverse" : ""}`}>
      <span className="d-only lp-rec-crumbs">
        <Crumbs separator="slash" items={crumbs} />
      </span>
      <button
        type="button"
        className="lp-rec-back"
        onClick={go}
      >
        <Icon name="arrow_back" size={18} />
        <span className="d-only">{desktop}</span>
        <span className="m-only">{mobile}</span>
      </button>
      {status && <span className="m-only lp-rec-top-status">{status}</span>}
    </div>
  );
}

/** Título da tela (h1 único) com etiqueta e texto de apoio. */
export function RecordTitle({
  title,
  icon,
  chip,
  lead,
  side,
  className = "",
}: {
  title: string;
  icon?: string;
  chip?: ReactNode;
  lead?: ReactNode;
  side?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`lp-rec-title ${className}`}>
      <div className="lp-rec-title-main">
        <div className="lp-rec-title-row">
          {icon && (
            <span className="lp-rec-title-icon" aria-hidden>
              <Icon name={icon} size={24} />
            </span>
          )}
          <h1 id="page-title" tabIndex={-1}>
            {title}
          </h1>
          {chip}
        </div>
        {lead && <p className="lp-rec-lead">{lead}</p>}
      </div>
      {side && <div className="lp-rec-title-side">{side}</div>}
    </div>
  );
}

/** Etiqueta suave (rascunho, síntese vigente, versão). */
export function SoftChip({
  children,
  tone = "neutral",
  dot = false,
}: {
  children: ReactNode;
  tone?: "neutral" | "amber" | "blue";
  dot?: boolean;
}) {
  return (
    <span className={`lp-rec-chip tone-${tone}`}>
      {dot && <span className="lp-rec-chip-dot" aria-hidden />}
      {children}
    </span>
  );
}

/** Cartão de identificação do aluno e da jornada. */
export function RecordIdentity({
  person,
  subtitle,
  note,
  info = [],
  side,
  label = "Aluno e jornada",
}: {
  person: Person;
  subtitle?: ReactNode;
  /** Linha discreta sob o nome (ex.: professor responsável). */
  note?: ReactNode;
  info?: { label: string; icon: string; value: ReactNode }[];
  side?: ReactNode;
  label?: string;
}) {
  return (
    <section className="lp-rec-card lp-rec-identity" aria-label={label}>
      <div className="lp-rec-identity-main">
        <Avatar name={person.name} tone="blue" size="lg" />
        <div className="lp-rec-identity-text">
          <strong className="lp-rec-name">{person.name}</strong>
          <span className="lp-rec-sub">
            {subtitle || `${person.instrument} · ${person.nucleus}`}
          </span>
          {note && <span className="lp-rec-idnote">{note}</span>}
        </div>
      </div>
      {info.length > 0 && (
        <dl className="lp-rec-info">
          {info.map((i) => (
            <div key={i.label}>
              <dt>{i.label}</dt>
              <dd>
                <Icon name={i.icon} size={16} />
                <span>{i.value}</span>
              </dd>
            </div>
          ))}
        </dl>
      )}
      {side}
    </section>
  );
}

/**
 * Painel de contexto: aberto no computador (coluna lateral) e recolhido no
 * celular (acordeão), como nas telas finais. Conteúdo sempre acessível.
 */
export function ContextPanel({
  icon,
  title,
  meta,
  tag,
  tone = "",
  className = "",
  collapsed = false,
  children,
}: {
  icon: string;
  title: string;
  meta?: ReactNode;
  tag?: ReactNode;
  tone?: "" | "amber";
  className?: string;
  /** Começa recolhido também no computador e pode ser aberto/fechado. */
  collapsed?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(!collapsed);
  useEffect(() => {
    try {
      if (window.matchMedia("(max-width: 850px)").matches) setOpen(false);
    } catch {}
  }, []);
  return (
    <details
      className={`lp-rec-card lp-ctx ${tone ? "tone-" + tone : ""} ${collapsed ? "is-collapsible" : ""} ${className}`}
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary
        onClick={(e) => {
          // No computador o painel fica sempre aberto (coluna de contexto).
          try {
            if (
              !collapsed &&
              window.matchMedia("(min-width: 851px)").matches &&
              (e.currentTarget.parentElement as HTMLDetailsElement).open
            )
              e.preventDefault();
          } catch {}
        }}
      >
        <span className="lp-ctx-icon" aria-hidden>
          <Icon name={icon} size={20} />
        </span>
        <span className="lp-ctx-title">
          <strong>{title}</strong>
          {meta && <small>{meta}</small>}
        </span>
        {tag}
        <Icon name="expand_more" size={20} className="lp-ctx-caret" />
      </summary>
      <div className="lp-ctx-body">{children}</div>
    </details>
  );
}
