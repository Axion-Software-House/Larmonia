# Mapa de componentes compartilhados

**Regra de ouro para qualquer mudança em componente compartilhado:** rode a regressão pixel a pixel (390 e 1280) das telas congeladas e as verificações do `npm test`. Extensões devem ser **opt-in**, isto é, propriedades opcionais que não mudam a renderização padrão.

## Estrutura (shell)

| Componente | Arquivo | Telas | Função | Cuidados |
|---|---|---|---|---|
| `PortalShell` (AppShell) | `src/components/templates/portal-shell.tsx` | Todas, exceto S-01/S-04 | Sidebar desktop (`ds-sidebar`), barra superior, **bottom navigation mobile** (`ds-bottomnav` + menu), perfil ativo, foco no título ao navegar, painel "Versão de teste" | Afeta todas as telas. `customHeading` define quais telas trazem o próprio `h1` (P-01…P-19). O menu é filtrado por perfil (`domain/areas.ts`). |
| `PortalShell` · variante da Coordenação | `portal-shell.tsx` (`profile === "coordenacao"`, classe `ds-shell--coord`) + `src/styles/c01.css` | C-01 a C-14, F-10, F-11 | Menu lateral (Jornada Musical / Expansão da Jornada), barra superior e barra inferior Início · Central · Alunos · Mais do Stitch | Só o perfil Coordenação. A C-03 ativa "Central". O rodapé do menu mantém Gestão da formação (F-11) e Suporte técnico. Não altera o shell do Professor nem o dos demais perfis. |
| `ScreenPage` | `src/components/templates/screen-page.tsx` | Todas | Lê os parâmetros da URL, sincroniza pessoa/ocorrência e despacha a tela pelo ID. Redireciona a P-17 | Adicionar tela nova = um ramo novo. Não reordene ramos. |
| Tokens e base | `src/styles/tokens.css`, `ds-foundation.css`, `ds-shell.css`, `ds-components.css` | Todas | Cores, tipografia (`--type-*`), raios, sombras, `d-only`/`m-only` (breakpoint 850 px) | Mudar token muda tudo. Os CSS de tela são escopados (`.lp-*`). |

## Cabeçalhos e identidade

| Componente | Arquivo | Telas | Função | Cuidados |
|---|---|---|---|---|
| `RecordTop` | `components/molecules/record-layout.tsx` | P-04…P-10, P-13, P-14, P-16, P-19 | Crumbs + "Voltar" pela trilha real (`useBack`) | `fallbackScreen` é P-03 por padrão. Os rótulos de retorno estão em `backLabels`. |
| `RecordTitle` | idem | P-04…P-16, P-18 | `h1#page-title` + chip + texto de apoio + ações laterais | Um único `h1` por tela. |
| `RecordIdentity` | idem | P-04, P-05, P-06, P-07, P-08, P-09 | Cartão aluno/Jornada (student header) | — |
| `SoftChip` | idem | Várias | Etiquetas suaves (tone neutral/amber/blue) | — |
| `ContextPanel` | idem | P-04…P-07, P-09 | Painel lateral no desktop, acordeão no mobile | Fica recolhido abaixo de 850 px. |
| `Avatar`, `Crumbs`, `Segmented`, `FilterChip`, `ContextTag` | `components/molecules/ds.tsx` | P-02, P-03, P-12, P-14, P-16, P-19… | Blocos visuais do Design System | — |
| Cabeçalho da Jornada | `features/professor/journey.tsx` (`JourneyTop`) | P-03 | Header da Jornada (individual/grupo) | Congelado. |

## Cards, filtros, acordeões e tags

| Componente / padrão | Arquivo | Telas | Função | Cuidados |
|---|---|---|---|---|
| `.lp-rec-card` | `styles/p04-p06.css` | P-04…P-19 | Card padrão | Base de todos os blocos P. |
| Chips de filtro `.lp-pend-filters` | `styles/p10-p12.css` | P-11, P-12, P-13, P-16 | Filtros em pílula, com rolagem horizontal própria no celular | Mantêm `aria-pressed`. |
| Acordeões `<details>` escopados | `lp-ctx`, `lp-tl-details`, `lp-evo-*`, `lp-inc-*`, `lp-ag-more`… | Várias | Progressive disclosure | O conteúdo vai para o SSR (os testes leem o HTML). Não trocar por renderização condicional sem conferir os testes. |
| `StateTag` | `features/professor/map-view.tsx` | P-08 | Estados por conteúdo (sem nível) | — |
| `.lp-state-tag`, `.lp-tl-tag`, `.lp-ag-tag`, `.lp-evo-dim` | CSS de bloco | P-07…P-18 | Tags de estado com ícone e texto | Nunca dependem só de cor. |
| `Badge`, `Button`, `Icon`, `PortalLink` | `components/atoms/*` | Todas | Átomos. `PortalLink` gera o href por ID de tela (`hrefFor`) | `Icon` usa Material Symbols (fonte local). |

## Formulários, versões e linhas do tempo

| Componente | Arquivo | Telas | Função | Cuidados |
|---|---|---|---|---|
| `RecordForm` | `components/organisms/record-form.tsx` | P-04, P-05, P-07, P-09, P-10, P-14, P-16, P-19, P-15 (suporte), telas C | Formulário com rascunho automático (`useDraft`), validação, conferência (`ConfirmDialog`) e `onSave` puro | Variante `stitch` é opt-in: seções, `display: "choices"` e `"checks"`, `when`, `preview`, `actions`. Os testes substituem o `RecordForm` e chamam `onSave` direto: não coloque regra só na UI. |
| `ConfirmDialog` | `components/organisms/confirm-dialog.tsx` | Formulários | "Conferir antes de salvar" | — |
| `SupportTimeline` | `components/organisms/support-timeline.tsx` | P-06, P-12, P-13 | Histórico do acompanhamento | As telas P recebem só `publicLog`. A C-03 tem histórico próprio (`ls-history`) com as mesmas etiquetas: entradas restritas levam a etiqueta "Justificativa institucional" (`decision-record`) ou "Registro institucional anterior" (formato antigo). |
| `useJourneyRecords` / `JourneyHistory` / `JourneyHistoryTabs` | `components/organisms/journey-history*.tsx` | P-03 (abas), C-05 (lista) | Registros da Jornada | P-13 tem derivação própria (`timeline-view.tsx`) com as mesmas fontes. Com `coordination`, a Evolução usa `Observation` (MISA); no modo Professor, a leitura é a congelada. |
| `LessonVersionTopics`, `RecordTopics` | `components/organisms/journey-history.tsx` | P-09, P-10, P-13 | Conteúdo de versões | — |
| Versões | `domain/records.ts` → `versions()`, `assertVersion()` | P-04, P-05, P-08, P-09, P-16, P-19 | Cadeia `previous` e conflito de versão | Não sobrescrever em silêncio. |

## MISA, Agenda e Planejamento

| Componente | Arquivo | Telas | Função | Cuidados |
|---|---|---|---|---|
| `EvolutionView` (dimensões MISA, `Triad`, `DimTags`, `misa`) | `features/professor/evolution-view.tsx` | P-16 | Leitura por dimensões MISA, referências da etapa (secundárias), registro e histórico | Não usar estruturas de nível da P-08. |
| `Evolution` (antiga) | `features/professor/learning.tsx` | Embutida na P-08/C-08 de IM | Versão congelada | Grava no mesmo registro. |
| `CoordinationHome` (C-01) | `features/coordenacao/home-view.tsx` | C-01 | Visão Geral: atenção, triagem, prazos, três cards temáticos (Relatório, Nivelamento, Recital) e acessos, a partir dos dados reais | Escopo `.lc-*`. Nada é inventado: sem registros, mostra estados vazios. |
| `SupportQueue` (C-02) | `features/coordenacao/overview.tsx` | C-02 | Central de Acompanhamento: filas de `actor()`, Panorama com filtros existentes, busca, filtros, paginação (desktop) e carregar mais (mobile) | Escopo `.lq-*` em `src/styles/c02-c03.css`. Só pedidos de apoio. Rascunho `coordination-queue` preserva filtros ao voltar da C-03. |
| `SupportDetail` + `DecisionForm` (C-03) | `features/coordenacao/support-detail.tsx` | C-03 | Detalhe da Situação: pedido original, tentativas, contexto da Jornada (Momento Atual), histórico e condução via `decide()` | Escopo `.ls-*`. Orientação e justificativa institucional em campos e entradas distintos. Sem IDs na interface. |
| `TeachersView` (C-04) | `features/coordenacao/teachers-view.tsx` | C-04 | Professores: lista por nome, filtros por modalidade e núcleo, painel com vínculos, acompanhamentos, orientações, carteira, transições e desenvolvimento docente | Escopo `.lr-*` em `src/styles/c04-c05.css`. Sem ranking: ordem só por nome. |
| `StudentsView` (C-05, lista) | `features/coordenacao/students-view.tsx` | C-05 sem `?j=` | Alunos: pessoas agrupadas só por `personRef`, filtros por núcleo, modalidade e professor, cartão por Jornada com Momento Atual da própria Jornada | A Jornada completa continua em `management.tsx` (`?j=`). Leituras em `domain/people.ts`. |
| `CyclesView` (C-06) | `features/coordenacao/cycles-view.tsx` | C-06 | Ciclos: lista, abertura (`cycle-create`), quadro de tarefas, Jornadas vinculadas, prazo e encerramento (`CycleActions`), revisão de tarefa (`TaskReviewForm`), histórico | Leituras em `domain/cycles.ts`. Escopo `.lk-*` em `src/styles/c06-c07.css`. |
| `ReportsView` (C-07) | `features/coordenacao/reports-view.tsx` | C-07 | Fila de revisão, cinco blocos, devolução por bloco, decisão (`report-decision`), histórico de versões, entrega (`ReportDelivery`) | Não edita o texto do professor. Entrega só após aprovação. |
| `LevelingsView` (C-08) | `features/coordenacao/levelings-view.tsx` | C-08 | Visões Instrumental e MISA, fila, duas dimensões, exceções (`ExceptionForm`), validação (`TaskReviewForm` com `leveling`), orientação (`reading-support:`), histórico | Leituras em `domain/levelings.ts`. Escopo `.ln-*` em `src/styles/c08.css`. Não altera o mapa do professor. |
| `ExperiencesView` (C-09) | `features/coordenacao/experiences-view.tsx` | C-09 | Fila de indicações, contexto da P-07 e do Momento Atual, disponibilidade (C-13), decisão (`ExperienceDecisionForm` variante `c09`), família e participação, histórico | Leituras em `domain/experiences.ts`. Escopo `.lx-*` em `src/styles/c09.css`. Recital só consulta (decisão na C-12). |
| `ExperienceDecisionForm` | `features/professor/experiences.tsx` | C-09, C-12, C-13 | Decisão sobre a indicação (`experience-decision:`) | Extraído do `ExperienceList` sem mudar a marcação da C-12/C-13. |
| `InconsistenciesView` (C-10) | `features/coordenacao/inconsistencies-view.tsx` | C-10 | Fila, relato da P-14, origem do dado, comparação somente leitura, percurso, retorno do Atendimento, ação (`issue-response:`), histórico | Leituras em `domain/inconsistencies.ts`. Escopo `.li-*` em `src/styles/c10.css`. Não edita dados administrativos. |
| `SingularView` (C-11) | `features/coordenacao/singular-view.tsx` | C-11 | Fila, registros restritos, plano compartilhado, aplicação (retornos da P-06), continuidade, decisão (`singular:`), histórico | Leituras em `domain/singular.ts`. Escopo `.lg-*` em `src/styles/c11.css`. Campos restritos não são lidos por nenhuma tela P. |
| `RecitalView` (C-12) | `features/coordenacao/recital-view.tsx` | C-12 | Edição, filtros, abas pelas cinco leituras, fila, seis camadas, repertório e formação, acompanhamento necessário, decisão (`experience-decision:` com `recital`), realização (`performance:`, `PerformanceForm` exportado de `features/professor/experiences.tsx`), histórico, exportações | Leituras em `domain/recital.ts` (edição registrada, leitura, apresentações por Jornada, realização). Escopo `.lt-*` em `src/styles/c12.css`. |
| `EncountersView` (C-13) | `features/coordenacao/encounters-view.tsx` | C-13 | Cartões de Encontros e Sessões, abas, fila de ofertas, detalhe (objetivo, condições, vagas, participantes, composição, presença, realização, histórico), indicações sem oferta, nova oferta | Leituras em `domain/encounters.ts`; formulários `OfferCreateForm`, `OfferManageForm`, `AttendanceForm` em `offers.tsx`. Decisão e confirmação na C-09. Escopo `.le-*` em `src/styles/c13.css`. |
| `TransitionsView` (C-14) | `features/coordenacao/transitions-view.tsx` | C-14 | Contagens, filtros, fila de transições, detalhe em sete seções, seleção da Jornada, registro (`transition:<jornada>`) com resumo | Leituras em `domain/transitions.ts`; titularidade em `domain/people.ts`. Escopo `.lw-*` em `src/styles/c14.css`. |
| `MisaReading` / `MisaJourneySummary` | `features/coordenacao/misa-reading.tsx` | C-08 (IM1/IM2/IM3) / C-05 (IM) | Consulta da Coordenação sobre o mesmo registro da P-16 (dimensões, referência, resposta, mediação, próximo convite, versões) | Só leitura. Importa `misa` da P-16; não altere a P-16 para caber aqui. |
| `Observation`, `dimsOf`, `recent` | `features/coordenacao/misa-observation.tsx` | C-05 e C-08 | Observação MISA única para as duas telas C | Mudar aqui muda C-05 e C-08 juntas (é o objetivo). |
| `RecitalLayers` / `RecitalTransition` | `features/professor/experiences.tsx` | C-12 | Seis camadas do Recital (leitura, decisão, família, confirmação, preparação, realização) e histórico com transições | Só com `recital`. C-09 e C-13 não usam, mas o `onSave` comum grava `history[].transition`. |
| `AgendaView` | `features/professor/agenda-view.tsx` | P-18 | Semana segunda a sábado, cartões de aula, contexto da substituição | Pendências só via `lessonAttention`. |
| `AgendaList`, `lessonAttention` | `components/organisms/agenda-list.tsx` | P-01 (`TodayLessons`), P-02, P-18 | Lista compacta e itens de atenção por ocorrência | A `AgendaList` é usada na P-01, que está congelada. |
| `PlanView` | `features/professor/plan-view.tsx` | P-19 | Plano opcional e privado | — |
| `plannable`, `planFor`, `plans`, `PlanTopics`, `NextPlanSummary` | `features/professor/planning.tsx` | P-19, P-04 (consulta do plano), P-18 | Regras do planejamento | `planFor` só devolve o plano do próprio autor. |

## Infraestrutura

| Módulo | Arquivo | Função |
|---|---|---|
| `PortalProvider` / `usePortal` | `infrastructure/portal-provider.tsx`, `session-repository.ts` | Estado em `sessionStorage` (`larmonia-integrated-v1`) |
| `useDraft` | `infrastructure/use-draft.ts` | Rascunhos (`larmonia-next-draft:<chave>`) |
| `useBack` | `infrastructure/use-back.ts` | Trilha de navegação (`larmonia-next-trail`) |
| Domínio | `domain/selectors.ts` (`attention`, `schedule`), `support.ts`, `records.ts`, `models.ts`, `navigation.ts`, `guidance.ts`, `closure.ts` | Regras. As telas só apresentam. |
| Dados | `data/legacy-v18.json`, `catalog.ts`, `demo-modalities.ts`, `pedagogy.json` (matrizes e IM), `screen-catalog.json` | Demonstrativos |
