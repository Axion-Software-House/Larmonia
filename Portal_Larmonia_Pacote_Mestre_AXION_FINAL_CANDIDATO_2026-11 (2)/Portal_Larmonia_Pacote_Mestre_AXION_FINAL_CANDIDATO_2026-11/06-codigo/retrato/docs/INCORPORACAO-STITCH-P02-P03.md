# Incorporação das telas P finais do Stitch — P-02 e P-03

Data: 26/09/2026. Situação: **P-02 e P-03 incorporadas; aguardando revisão.** P-04 em diante não foram alteradas.

Regra: Portal = fonte de verdade funcional; tela final do Stitch = fonte de verdade visual. Método e fundação da P-01 reutilizados (ver `INCORPORACAO-STITCH-P01.md`).

## 1. Estado inicial e origem

- Base oficial: `Portal_Larmonia_P01_Stitch_2026-09-25.zip`, HEAD `f178ed4` (P-01), árvore limpa, sobre `2ce010f` (baseline, tag `baseline-p19c-2026-09-24`).
- Marcado com a tag `p01-stitch-2026-09-25` para restauração.
- Acrescido o commit do protótipo clicável (ferramenta à parte em `prototipo/`, sem mudança no portal), que já havia sido publicado e não estava no ZIP.
- Antes de mudar: typecheck, `npm test`, `test:legacy` e build verdes; capturas da P-01 guardadas para comparação.

## 2. Inventário curto (antes × Stitch)

| Tela | Antes | Stitch final |
|---|---|---|
| P-02 | Cabeçalho antigo com Voltar; 4 cartões numéricos; seção "Sua carteira" com 4 selects em grade; cartões pequenos com botão de largura total e lista de participantes solta | Caminho + data; título e pílulas de resumo; cartão de controles com alternância Hoje/Todos, busca e filtros em chips; cartões grandes (avatar 48, sala/horário em faixa, etiquetas, "Abrir jornada" + "Informar inconsistência" discreto); no celular, busca + botão "Filtros" e cartões com botão primário |
| P-03 | Cabeçalho antigo; identidade simples; 4 blocos de ação equivalentes; blocos recolhíveis empilhados; linha do tempo completa embutida | Barra "Voltar para Meus alunos" + caminho + "Informar inconsistência"; cartão de identidade com Jornada aberta; barra de ações com UM primário (Registrar aula) e secundários; grade 2/3 + 1/3: Última aula, Momento Atual, Histórico/Linha do tempo à esquerda; Mapa, Orientações, Apoio, Experiências à direita; mobile em coluna única |

## 3. Arquivos

Novos: `features/professor/roster.tsx` (P-02), `components/molecules/ds.tsx`, `components/organisms/journey-history-tabs.tsx`, `infrastructure/use-back.ts`, `styles/ds-components.css`, `styles/p02.css`, `styles/p03.css`, este documento.

Alterados: `features/professor/journey.tsx` (Journey reescrita na apresentação; `Guidance` ganhou `variant="card"`, o padrão da Coordenação não mudou), `features/professor/overview.tsx` (Students passou para `roster.tsx`; reexportado), `components/organisms/journey-history.tsx` (extração de `useJourneyRecords`, saída idêntica para P-13 e C-05), `templates/screen-page.tsx` (P-02/P-03 desenham o próprio cabeçalho), `app/layout.tsx` e `prototipo/entry.tsx` (novas folhas), `tools/verify_native_routes.cjs` (ver §9).

## 4. Componentes

Novos e reutilizáveis: `Crumbs`, `Segmented`, `FilterChip`, `Avatar`, `ContextTag` (`ds.tsx`); `useBack` (retorno contextual pela mesma trilha do shell); `JourneyHistoryTabs`; estilos `ds-page-head`, `ds-search`, `ds-filter-toggle`, `ds-back`, `ds-card`, paginação `ds-scope`.
Reutilizados: shell, sidebar, navegação inferior, tokens, tipografia, `Icon`, `lp-link`, `lp-dot`, `lp-sep`, `lessonAttention`, `Pagination`, `Empty`, `NextPlanSummary` (P-19), `Disclosure`, seletores de pendência/agenda/apoio.

## 5. P-02 — o que mudou

- Cabeçalho Stitch (caminho, data, título, finalidade do catálogo) e pílulas com os **mesmos indicadores reais**: alunos e jornadas, duplas, turmas, pendências (link P-11).
- Controles: Hoje/Todos (mesmo filtro "Período", com contagens), busca, chips Formato e Nivelamento (mesmos filtros), "Limpar filtros" quando há filtro. Celular: busca + "Filtros (n)" abrindo os chips.
- Cartões por atendimento: avatar, nome, instrumento · formato, situação real da ocorrência, faixa dia/horário/sala, etiquetas derivadas dos alertas da Agenda (Pendência · n, Nova orientação, Aula de substituição, Cancelada).
- Dupla: participantes com "Abrir jornada" individual; turma: nomes como links para cada Jornada; botão "Ver alunos e jornadas da dupla/turma (n)" abre a mesma Jornada do grupo de antes.
- "Informar inconsistência" discreto em cada cartão (P-14 com aluno e ocorrência), abaixo de "Abrir jornada" em peso e cor.
- Mantidos: agrupamento por dia, paginação de 20, rascunho dos filtros na sessão, contagem "n alunos em m atendimentos", estado vazio.

## 6. P-03 — o que mudou

- Barra de retorno com a trilha real: "Voltar para Meus alunos" quando a origem é a P-02, "Voltar" nos demais casos; caminho; "Informar inconsistência" discreto.
- Identificação: avatar, nome, instrumento · núcleo, professor, idade, "Jornada aberta".
- Ações: **Registrar aula** é o único primário (abre a mesma lista de ocorrências); Planejar aula, Pedir apoio e Indicar experiência são secundários. Pílulas de estado só com dados reais (pedidos de apoio em acompanhamento, experiências indicadas).
- Última aula registrada: trabalho realizado, continuidade, autoria e data; links para o histórico e para o registro completo (P-04/P-10). Sem reproduzir o registro inteiro.
- Momento Atual: os mesmos três tópicos e seis campos, versão e autoria; aberto no computador, recolhível no celular; link para P-05.
- Histórico de aulas / Linha do tempo: mesmos registros da P-13, com detalhes sob demanda e link para a Linha do tempo completa.
- Painel: Mapa de nivelamento (P-08) ou Evolução da criança (P-16) com o estado real (última leitura / pendente); Orientações da coordenação com "Marcar como consultada", versões e referência institucional (âncora `orientacoes-pedagogicas` mantida para a P-17); Apoio pedagógico (pedidos abertos, sem SLA nem protocolo); Experiências indicadas (situação como registrada, sem supor confirmação); Próxima aula (P-19).
- Acompanhamento Singular (quando ativo) na coluna principal, com o mesmo conteúdo e histórico.
- Jornada de dupla/turma: mesma estrutura funcional (aulas do grupo com Planejar e Consultar/registrar, participantes com Jornada individual, orientações, inconsistência) na linguagem visual nova.

## 7. Regras preservadas

Pessoa ≠ Jornada (cada entrada abre a Jornada selecionada; nada é unificado por nome); sem nível geral, média, percentual, score ou ranking; turma/dupla não vira Jornada individual; indicação ≠ participação; apoio sem SLA; planejamento opcional ligado à ocorrência; sem Notas Pedagógicas; filtros, paginação, rascunhos, alertas, cancelamento e substituição como antes; P-17 abre a Jornada com a orientação expandida.

## 8. Diferenças remanescentes (explícitas)

Não implementado por não ter fonte real na base:
1. P-02: filtros Dia, Instrumento e Pendências; faixa "Jornada de Teclado · Dimensões em acompanhamento"; status "Ativo/Compartilhado/Regular" (usa a situação real da ocorrência); "Ciclo 2024.2"; texto temático da turma; fotos dos alunos (iniciais).
2. P-02: pílulas "alunos ativos" e "jornadas" separadas — a base não tem identificador de pessoa que ligue jornadas; mantido o indicador real "alunos e jornadas".
3. P-03: seletor "Jornada ativa" com outras jornadas da mesma pessoa — mesmo motivo; a Jornada aberta é mostrada sem seletor. Também omitidos Matrícula, Núcleo Central/Polo, selo "Ativa".
4. P-03: dimensões do mapa com estados ("Em desenvolvimento", "Consolidada"): seria uma classificação agregada que a base não produz; o cartão mostra a última leitura e leva à P-08.
5. P-03: "Responder" na orientação da coordenação — as orientações do núcleo não têm resposta; resposta a pedidos continua na P-06/P-12 (cartão Apoio).
6. P-03: filtros "Com registros individuais / Substituições" no histórico e "Carregar aulas anteriores" (usa paginação).

Diferenças visuais escolhidas:
7. Dupla recebe botão de grupo (o Stitch só mostra participantes) para não perder o registro coletivo.
8. P-03: "Planejar aula" como ação secundária (P-19); Singular e Próxima aula acrescentados à composição.
9. Duas colunas a partir de 1200 px, como na P-01.
10. Em 360 px, nomes longos quebram linha no cartão da P-02 em vez de reticências.
11. No celular o painel de filtros fecha ao voltar à P-02 (os filtros continuam aplicados e contados no botão).

## 9. Testes

- `npm run typecheck`, `npm run build` (70 páginas): ok.
- `npm test`: ok. Ajuste em `tools/verify_native_routes.cjs`: a contagem de 20 cartões por página procurava `class="roster-entry"`; o cartão novo usa `data-roster-entry`. A regra testada (20 por página) é a mesma.
- `npm run test:legacy`: ok (4/4).
- Lint: sem ESLint no projeto; `prettier --check` nos arquivos alterados ok.
- Navegador: P-02 busca+filtro → P-03 → Registrar aula (lista) → Voltar (filtro e resultado preservados); dupla → Jornada do grupo → Jornada individual; P-17 → P-03 com orientação aberta; desktop e celular.
- Larguras 360–1440 em P-02 e P-03 sem rolagem horizontal.
- Regressão P-01 (390 e 1280): capturas pixel a pixel idênticas às anteriores.
- P-13, C-05, P-18, P-19, P-04, C-01: renderizam sem erro e sem rolagem horizontal.

## 10. Refinamento de densidade da P-03 (26/09/2026, 2ª rodada)

Pedido: manter a P-03 como hub, sem redesign e sem remover funcionalidade.

- **Acompanhamento Singular:** síntese com estado (Ativo), responsável, próxima revisão e foco. "Ver acompanhamento" expande nível/especialista, orientações para a aula, conversa com a coordenação (P-06) e histórico. Tudo continua na página, recolhido por padrão.
- **Orientações da coordenação:** mostra a orientação mais recente (autor, data, título, texto em até 3 linhas) e "Marcar como consultada" quando é novidade. "Ver orientação completa e histórico" abre todas as orientações, versões e a referência institucional. "Abrir Orientações" leva à P-12. O link antigo da P-17 continua abrindo esse bloco expandido (`#orientacoes-pedagogicas`).
- **Próxima aula (P-19):** cartão compacto de uma linha com data, horário, formato, estado do plano e "Planejar esta aula"/"Consultar planejamento", com os mesmos parâmetros de antes. O `NextPlanSummary` da P-19 não foi alterado; a P-03 usa as mesmas funções `plannable`/`planFor`.
- Nenhuma rota, dado ou vínculo removido. P-01 e P-02 idênticas pixel a pixel em 390 e 1280. P-04 em diante não alteradas.
- Testes: typecheck, `npm test`, `test:legacy`, build e Prettier ok. Conferido no navegador: Singular fechado por padrão e completo ao abrir; P-17 abre as orientações; links P-06, P-12 e P-19 corretos.

## 11. Aprovação

26/09/2026 — P-01, P-02 e P-03 incorporadas e aprovadas pela Direção (commit `f95dba1`). Próximo bloco começa a partir desta base.
