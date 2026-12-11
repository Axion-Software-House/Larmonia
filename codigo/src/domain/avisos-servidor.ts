/**
 * S-02 · Avisos do Portal (EN-30; ESC-50; DPD20 D1): contratos puros entre o
 * servidor e o navegador. Sem React, Next ou acesso a banco.
 */

export type AreaAviso = "professor" | "coordenacao" | "direcao";

export interface AvisoServidor {
  id: string;
  kicker: string;
  nome: string;
  meta?: string;
  tela: string;
  parametros: Record<string, string | undefined>;
  pendente: boolean;
}

export interface RespostaAvisosServidor {
  itens: AvisoServidor[];
  leituras: Record<string, string>;
}

export interface Notice {
  id: string;
  kicker: string;
  name: string;
  meta?: string;
  icon: string;
  tone: "orange" | "blue" | "yellow";
  action: string;
  screen: string;
  params: Record<string, string | undefined>;
}

const iconeProfessor = (tela: string, pendente: boolean): readonly [string, Notice["tone"]] =>
  tela === "P-04" || tela === "P-10"
    ? ["edit_note", "orange"]
    : tela === "P-09"
      ? ["description", "orange"]
      : tela === "P-08"
        ? ["tune", "yellow"]
        : tela === "P-07"
          ? ["celebration", "yellow"]
          : pendente
            ? ["forum", "blue"]
            : ["lightbulb", "blue"];

/** Converte um aviso do servidor para o formato de exibição do sino e da S-02. */
export function avisoComoNotice(a: AvisoServidor): Notice {
  if (a.tela === "C-03") {
    return {
      id: a.id,
      kicker: a.kicker,
      name: a.nome,
      ...(a.meta ? { meta: a.meta } : {}),
      icon: "forum",
      tone: "blue",
      action: "Analisar",
      screen: a.tela,
      params: a.parametros,
    };
  }
  const [icon, tone] = iconeProfessor(a.tela, a.pendente);
  return {
    id: a.id,
    kicker: a.kicker,
    name: a.nome,
    ...(a.meta ? { meta: a.meta } : {}),
    icon,
    tone,
    action: a.pendente ? "Resolver" : "Abrir",
    screen: a.tela,
    params: a.parametros,
  };
}
