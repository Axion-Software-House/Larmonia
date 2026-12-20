/**
 * Mural Larmonia · publicações de DEMONSTRAÇÃO (dados fictícios).
 *
 * Mesmo formato das publicações criadas pela Coordenação ou Direção na
 * gestão do mural (ESC-38, EN-30; `domain/mural.ts`). Servem só para a P-01
 * abrir com conteúdo na versão de teste: no Portal com servidor, o mural vem
 * de `GET /api/professor/mural/`. Texto de demonstração não cria regra.
 */
export const demoMural: Record<string, Record<string, string>> = {
  "mural:demo-recital": {
    category: "Recital",
    title: "Recital Larmonia 2026",
    description:
      "De 9 a 11 de outubro, no Sesc Cajuína. Acompanhe os alunos confirmados e a preparação das apresentações.",
    status: "Publicado",
    audience: "Todos os professores",
    priority: "Destaque",
    order: "0",
    cta: "Ver experiências",
    destination: "/professor/experiencias/",
  },
  "mural:demo-encontros": {
    category: "Encontros Musicais",
    title: "Encontros Musicais de setembro",
    description:
      "Informe sua disponibilidade para as próximas datas. A coordenação confirma a escala depois de receber as respostas.",
    status: "Publicado",
    audience: "Todos os professores",
    priority: "Normal",
    order: "1",
    cta: "Informar disponibilidade",
    destination: "/professor/experiencias/",
  },
  "mural:demo-evento": {
    category: "Evento",
    title: "Semana da Música na escola",
    description:
      "De 21 a 25 de setembro, apresentações abertas no hall nos intervalos. Uma boa chance para os alunos tocarem em público.",
    status: "Publicado",
    audience: "Todos os professores",
    priority: "Normal",
    order: "2",
    cta: "",
    destination: "",
  },
  "mural:demo-formacao": {
    category: "Formação MIL",
    title: "Encontro de formação docente",
    description: "Sábado, 26 de setembro, às 9h. Tema: escuta ativa e ritmos singulares.",
    status: "Publicado",
    audience: "Todos os professores",
    priority: "Normal",
    order: "3",
    cta: "Ver meu perfil",
    destination: "/professor/perfil/",
  },
  "mural:demo-comunicado": {
    category: "Comunicado",
    title: "Feriado de 12 de outubro",
    description: "Não haverá aulas na segunda-feira, 12 de outubro.",
    status: "Publicado",
    audience: "Todos os professores",
    priority: "Normal",
    order: "4",
    cta: "",
    destination: "",
  },
};
