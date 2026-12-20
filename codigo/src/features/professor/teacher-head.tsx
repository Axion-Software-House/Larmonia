"use client";
/**
 * Cabeçalho do layout novo do professor (08/12/2026, "Pauta"). Substitui o
 * cartão grande com o símbolo da logo (ScreenHero/RecordHero) nas telas do
 * módulo do professor, exceto a Formação MIL. Sem cartão: título sobre o
 * fundo da página, ações à direita e uma barra branca com o aluno e os
 * fatos da tela. Só apresentação; o Voltar segue a trilha real.
 */
import type { ReactNode } from "react";
import { Icon } from "@/components/atoms/icon";
import { Avatar } from "@/components/molecules/ds";
import { useRecordBack } from "@/components/molecules/record-layout";
import { demoDate } from "@/data/catalog";
import type { Person } from "@/domain/models";
import type { RouteParams } from "@/domain/navigation";
import { dayLabel } from "@/domain/selectors";
import { useHojeServidor } from "@/infrastructure/hora-servidor";
import { StudentPills } from "./record-hero";

export type HeadFact = { icon: string; label: ReactNode; value: ReactNode };

export function TeacherHead({
  kicker,
  icon,
  tone = "blue",
  title,
  lead,
  journey,
  fallbackScreen,
  noBack = false,
  person,
  facts,
  actions,
  tools,
  children,
}: {
  /** Seção do portal acima do título (ex.: "Nivelamento MIL"). */
  kicker: string;
  /** Ícone Material Symbols da tela. */
  icon: string;
  /** Cor da tela: azul, coral, amarelo ou verde (cores da marca). */
  tone?: "blue" | "coral" | "yellow" | "green" | "orange";
  title: ReactNode;
  lead?: ReactNode;
  journey?: RouteParams;
  fallbackScreen?: string;
  /** Telas de entrada do menu não têm Voltar. */
  noBack?: boolean;
  person?: Person;
  /** Fatos curtos na barra do aluno (rótulo pequeno + valor). */
  facts?: HeadFact[];
  /** Ações principais, à direita do título. */
  actions?: ReactNode;
  /** Botões extras ao lado do Voltar. */
  tools?: ReactNode;
  children?: ReactNode;
}) {
  const hoje = useHojeServidor();
  return (
    <header className={`pz-head tone-${tone}`}>
      <div className="pz-head-top">
        {!noBack && <BackButton journey={journey || {}} fallbackScreen={fallbackScreen} />}
        {tools}
        <span className="pz-date">
          <Icon name="today" size={16} />
          {hoje === undefined ? " " : (hoje?.rotulo ?? dayLabel(demoDate))}
        </span>
      </div>
      <div className="pz-head-main">
        <span className="pz-head-icon" aria-hidden>
          <Icon name={icon} size={26} />
        </span>
        <div className="pz-head-text">
          <p className="pz-kicker">{kicker}</p>
          <h1 id="page-title" tabIndex={-1}>
            {title}
          </h1>
          {lead && <p className="pz-lead">{lead}</p>}
        </div>
        {actions && <div className="pz-head-actions">{actions}</div>}
      </div>
      {(person || facts?.length) && (
        <div className="pz-who">
          {person && (
            <div className="pz-who-person">
              <Avatar name={person.name} tone="strong" size="md" />
              <div className="pz-who-name">
                <strong>{person.name}</strong>
                <StudentPills person={person} />
              </div>
            </div>
          )}
          {!!facts?.length && (
            <dl className="pz-facts">
              {facts.map((f, i) => (
                <div className="pz-fact" key={i}>
                  <dt>
                    <Icon name={f.icon} size={16} />
                    {f.label}
                  </dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
      {children}
    </header>
  );
}

function BackButton({
  journey,
  fallbackScreen,
}: {
  journey: RouteParams;
  fallbackScreen?: string;
}) {
  const back = useRecordBack(journey, fallbackScreen);
  return (
    <button type="button" className="pz-back" onClick={back.go}>
      <Icon name="arrow_back" size={18} />
      <span className="d-only">{back.desktop}</span>
      <span className="m-only">{back.mobile}</span>
    </button>
  );
}

/** Cartão da coluna lateral (aside) do layout novo. */
export function SideCard({
  icon,
  title,
  meta,
  tone,
  children,
  id,
}: {
  icon: string;
  title: ReactNode;
  meta?: ReactNode;
  tone?: "blue" | "coral" | "yellow" | "green" | "orange";
  children: ReactNode;
  id?: string;
}) {
  return (
    <section className={`pz-side-card ${tone ? "tone-" + tone : ""}`} id={id}>
      <h2 className="pz-side-title">
        <span className="pz-side-icon" aria-hidden>
          <Icon name={icon} size={18} />
        </span>
        {title}
        {meta && <span className="pz-side-meta">{meta}</span>}
      </h2>
      {children}
    </section>
  );
}

/** Faixa do aluno (ou do grupo) com fatos curtos, usada dentro dos modais. */
export function LessonStrip({
  person,
  group,
  facts,
}: {
  person?: Person;
  group?: string;
  facts: { icon: string; text: ReactNode }[];
}) {
  return (
    <div className="pz-strip">
      {person ? (
        <div className="pz-who-person">
          <Avatar name={person.name} tone="strong" size="md" />
          <div className="pz-who-name">
            <strong>{person.name}</strong>
            <StudentPills person={person} />
          </div>
        </div>
      ) : (
        group && (
          <div className="pz-who-person">
            <Avatar icon="groups" tone="strong" size="md" />
            <div className="pz-who-name">
              <strong>{group}</strong>
            </div>
          </div>
        )
      )}
      <ul className="pz-strip-facts">
        {facts.map((f, i) => (
          <li key={i}>
            <Icon name={f.icon} size={16} />
            {f.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
