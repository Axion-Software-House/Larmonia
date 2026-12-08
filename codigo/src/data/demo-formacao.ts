/**
 * Formação MIL em formato de turma (08/12/2026, pedido da Direção): materiais
 * (vídeos, textos e documentos), avisos da equipe formadora e a trilha por
 * tópicos, no estilo de sala de aula virtual.
 *
 * DADOS FICTÍCIOS DE DEMONSTRAÇÃO. Os títulos e textos abaixo só mostram como
 * o conteúdo aparece; o conteúdo oficial é publicado pela equipe formadora.
 * Texto de demonstração não cria regra pedagógica. Nenhum arquivo real: um
 * vídeo só toca quando tiver `src` (anexo institucional).
 */

export type MaterialKind = "video" | "text" | "file";

export type FormationMaterial = {
  id: string;
  kind: MaterialKind;
  title: string;
  /** "6 min", "4 páginas"... */
  meta: string;
  summary: string;
  /** Parágrafos do texto (kind "text"). */
  body?: string[];
  /** Arquivo anexado pela equipe formadora; sem ele, mostra o aviso de demonstração. */
  src?: string;
};

/** Etapas da trilha (as mesmas cinco da versão anterior da F-06). */
export type TopicStep = {
  title: string;
  /** Tela da etapa: estudo (F-05) ou atividade (F-07/F-09). */
  screen: "F-05" | "F-07" | "F-09";
  materials: string[];
  description: string;
};

export type FormationPost = {
  id: string;
  at: string;
  text: string;
  materials: string[];
  /** Atividade citada no aviso, se houver. */
  activity?: "F-07" | "F-09";
};

export type FormationClass = {
  tone: "blue" | "coral" | "yellow" | "green";
  icon: string;
  materials: FormationMaterial[];
  posts: FormationPost[];
};

const DEMO =
  "Texto de demonstração: o conteúdo oficial desta leitura é publicado pela equipe formadora.";

const guide = (offer: string): FormationMaterial => ({
  id: "guia",
  kind: "text",
  title: "Como percorrer esta formação",
  meta: "Leitura · 3 min",
  summary: "Onde ficam os materiais, a reflexão e a aplicação na aula.",
  body: [
    DEMO,
    `A turma de ${offer} reúne em um só lugar os avisos da equipe formadora, os materiais de estudo e as duas atividades da formação: a reflexão sobre a prática e a aplicação na aula.`,
    "No Mural ficam os avisos. Na Trilha, os materiais aparecem por tópico, na ordem sugerida. Assistir a um vídeo ou ler um texto não registra presença nem conclusão: a participação é registrada pela equipe formadora.",
    "A reflexão recebe devolutiva da equipe formadora. A aplicação é planejada antes da aula e completada depois, com o que aconteceu e o que manter ou ajustar.",
  ],
});

export const formationClasses: Record<string, FormationClass> = {
  mil01: {
    tone: "blue",
    icon: "school",
    materials: [
      {
        id: "boas-vindas",
        kind: "video",
        title: "Boas-vindas à Formação MIL 01",
        meta: "Vídeo · 6 min",
        summary: "Apresentação da turma, do percurso e das atividades.",
      },
      guide("Formação MIL 01"),
      {
        id: "fundamentos-video",
        kind: "video",
        title: "Observar, decidir e conduzir a aula",
        meta: "Vídeo · 18 min",
        summary: "Encontro gravado sobre os fundamentos da MIL na prática da aula.",
      },
      {
        id: "fundamentos-texto",
        kind: "text",
        title: "Leitura de apoio · Fundamentos da MIL",
        meta: "Leitura · 8 min",
        summary: "Texto base do tópico, para ler antes da reflexão.",
        body: [
          DEMO,
          "Objetivo do tópico: reconhecer os fundamentos da MIL e relacioná-los à observação, à decisão e à condução da aula.",
          "Durante a leitura, anote uma situação recente em que você precisou adaptar a proposta. Ela será o ponto de partida da reflexão sobre a prática.",
        ],
      },
      {
        id: "roteiro-observacao",
        kind: "file",
        title: "Roteiro de observação da aula",
        meta: "PDF · 2 páginas",
        summary: "Apoio para observar a aplicação e registrar o que aconteceu.",
      },
    ],
    posts: [
      {
        id: "p1",
        at: "2026-09-01",
        text: "Boas-vindas à turma! Os materiais do primeiro tópico já estão na Trilha. Comece pelo vídeo de boas-vindas e pela leitura sobre como percorrer a formação.",
        materials: ["boas-vindas", "guia"],
      },
      {
        id: "p2",
        at: "2026-09-08",
        text: "Publicamos o encontro gravado e a leitura de apoio sobre os fundamentos da MIL. Depois de estudar, registre sua reflexão sobre a prática.",
        materials: ["fundamentos-video", "fundamentos-texto"],
        activity: "F-07",
      },
      {
        id: "p3",
        at: "2026-09-12",
        text: "Para planejar a aplicação na aula, use o roteiro de observação. Ele ajuda a registrar o que aconteceu e o que manter ou ajustar.",
        materials: ["roteiro-observacao"],
        activity: "F-09",
      },
    ],
  },
  "lpm-escuta": {
    tone: "coral",
    icon: "hearing",
    materials: [
      {
        id: "boas-vindas",
        kind: "video",
        title: "Abertura do LPM · Mediação da escuta",
        meta: "Vídeo · 5 min",
        summary: "Como o laboratório funciona: planejar, experimentar e observar.",
      },
      guide("LPM · Mediação da escuta"),
      {
        id: "escuta-video",
        kind: "video",
        title: "A mediação da escuta em sala",
        meta: "Vídeo · 14 min",
        summary: "Encontro gravado do laboratório.",
      },
      {
        id: "escuta-texto",
        kind: "text",
        title: "Leitura de apoio · Mediação da escuta",
        meta: "Leitura · 6 min",
        summary: "Texto base para planejar a experimentação.",
        body: [
          DEMO,
          "Objetivo do laboratório: planejar, experimentar e observar respostas à mediação da escuta.",
          "Escolha uma aula da sua agenda para experimentar e registre o plano antes do encontro.",
        ],
      },
    ],
    posts: [
      {
        id: "p1",
        at: "2026-09-03",
        text: "O laboratório começou. Assista à abertura e escolha uma aula da sua agenda para experimentar a mediação da escuta.",
        materials: ["boas-vindas", "guia"],
      },
      {
        id: "p2",
        at: "2026-09-10",
        text: "Encontro gravado e leitura de apoio disponíveis. Registre o plano de aplicação antes da aula escolhida.",
        materials: ["escuta-video", "escuta-texto"],
        activity: "F-09",
      },
    ],
  },
  continuidade: {
    tone: "green",
    icon: "sync_alt",
    materials: [
      {
        id: "boas-vindas",
        kind: "video",
        title: "Protocolo de continuidade em 7 minutos",
        meta: "Vídeo · 7 min",
        summary: "Por que o percurso do aluno precisa ser preservado nas trocas de professor.",
      },
      guide("Protocolo de continuidade"),
      {
        id: "protocolo-texto",
        kind: "text",
        title: "Leitura de apoio · Continuidade do percurso",
        meta: "Leitura · 5 min",
        summary: "Texto base do protocolo.",
        body: [
          DEMO,
          "Objetivo do protocolo: preservar o percurso nas trocas de professor.",
          "Na reflexão, descreva uma troca recente e o que ajudou ou dificultou a continuidade.",
        ],
      },
      {
        id: "protocolo-pdf",
        kind: "file",
        title: "Protocolo de continuidade · versão para consulta",
        meta: "PDF · 3 páginas",
        summary: "Documento de consulta durante as trocas.",
      },
    ],
    posts: [
      {
        id: "p1",
        at: "2026-09-05",
        text: "Material do protocolo publicado: vídeo curto, leitura de apoio e o documento para consulta.",
        materials: ["boas-vindas", "protocolo-texto", "protocolo-pdf"],
      },
    ],
  },
};

const TONES: FormationClass["tone"][] = ["blue", "coral", "yellow", "green"];

/**
 * Turma de uma oferta. Ofertas criadas pela Coordenação (F-11) ainda não têm
 * materiais de demonstração: só o guia e as atividades.
 */
export function classFor(id: string, name: string, index: number): FormationClass {
  return (
    formationClasses[id] || {
      tone: TONES[index % TONES.length],
      icon: "auto_stories",
      materials: [guide(name)],
      posts: [],
    }
  );
}

/** Tópicos da trilha com os materiais de cada um. */
export function topicsFor(c: FormationClass): TopicStep[] {
  const ids = c.materials.map((m) => m.id);
  const welcome: string[] = ids.filter((i) => i === "boas-vindas" || i === "guia");
  const study = ids.filter((i) => !welcome.includes(i) && !i.includes("roteiro"));
  const support = ids.filter((i) => i.includes("roteiro"));
  return [
    {
      title: "Boas-vindas e percurso",
      screen: "F-05",
      materials: welcome,
      description: "Conheça a turma, o percurso e onde fica cada atividade.",
    },
    {
      title: "Fundamentos da MIL",
      screen: "F-05",
      materials: study,
      description: "Materiais de estudo do tópico. Estudar não registra presença nem conclusão.",
    },
    {
      title: "Reflexão sobre a prática",
      screen: "F-07",
      materials: [],
      description:
        "Escolha uma situação em que precisou adaptar a proposta. O que observou, como decidiu e o que mudou na resposta musical?",
    },
    {
      title: "Planejar aplicação",
      screen: "F-09",
      materials: support,
      description: "Planeje o que vai experimentar na aula e quando vai revisar.",
    },
    {
      title: "Compartilhar o que foi observado",
      screen: "F-09",
      materials: [],
      description: "Depois da aula, registre o que aconteceu e o que manter ou ajustar.",
    },
  ];
}
