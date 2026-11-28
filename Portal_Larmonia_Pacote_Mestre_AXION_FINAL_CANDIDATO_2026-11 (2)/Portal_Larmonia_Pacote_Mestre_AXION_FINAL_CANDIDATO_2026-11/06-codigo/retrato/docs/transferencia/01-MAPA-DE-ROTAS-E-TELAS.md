# Mapa de rotas e telas — perfil Professor

- **Rotas:** vêm de `src/domain/navigation.ts` (`screenRoutes`, `hrefFor`). O `basePath` é `/nova`, então P-01 fica em `/nova/professor/inicio/`.
- **Páginas:** cada rota é uma página em `src/app/professor/<rota>/page.tsx` que só faz `<ScreenPage screen="P-xx" />`.
- **Despacho:** `src/components/templates/screen-page.tsx` envolve tudo no `PortalShell` e escolhe a tela.
- **Parâmetros comuns:**
  - `j` = Jornada (id da pessoa/modalidade)
  - `o` = ocorrência (aula)
  - `g` = grupo (dupla/turma)
  - `s` = pedido de apoio
  - `novo=1` = pedido novo
- **Retorno:** a trilha de origem (`useBack`) define o "Voltar"; sem trilha, volta à Jornada.

| ID | Nome | Perfil | Rota | Entrada principal | Saídas / destinos principais | Código (tela → componentes) | CSS |
|---|---|---|---|---|---|---|---|
| P-01 | Início | Professor | `/professor/inicio/` | Login (S-01), menu | Aulas do dia (P-03/P-04/P-10), pendências (fluxo de origem), P-11, P-12, P-18, Mural | `features/professor/overview.tsx` → `ProfessorHome`, `organisms/today-lessons.tsx`, `organisms/mural.tsx` | `p01.css`, `ds-*.css` |
| P-02 | Meus Alunos | Professor | `/professor/alunos/` | Menu, P-01 | P-03 (Jornada), P-14, P-18 | `features/professor/roster.tsx` → `Students`, `RosterCard` | `p02.css` |
| P-03 | Jornada do Aluno | Professor | `/professor/jornada/?j=&g=&o=` | P-02, P-01, Agenda, cartões | P-04, P-05, P-06, P-07, P-08 ou P-16 (IM), P-09, P-13, P-14, P-19; bloco P-17 (orientações) | `features/professor/journey.tsx` → `Journey`, `Guidance`, `organisms/journey-history-tabs.tsx` | `p03.css` |
| P-04 | Registrar Aula | Professor | `/professor/registro/?j=&o=&g=` | P-03, P-18, P-11, P-01 | P-03, P-06 (pedir apoio), versões | `features/professor/records.tsx` → `LessonRecord` → `record-views.tsx` → `LessonRecordView` + `RecordForm` (stitch) | `p04-p06.css` |
| P-05 | Momento Atual | Professor | `/professor/momento/?j=` | P-03, P-11, P-19 | P-03; versões | `records.tsx` → `MomentRecord` → `record-views.tsx` → `MomentRecordView` | `p04-p06.css` |
| P-06 | Pedido de Apoio | Professor | `/professor/apoio/?j=&s=&novo=` | P-03, P-04, P-12, P-11 | P-03, P-12; acompanhamento do mesmo pedido | `features/professor/support.tsx` → `TeacherSupport`, `TeacherReply`, `NewRequest` | `p04-p06.css` |
| P-07 | Experiências | Professor | `/professor/experiencias/?j=` | P-03, P-11 | P-03; ofertas da Coordenação | `features/professor/experience-view.tsx` → `TeacherExperiences` (regras em `experiences.tsx`) | `p07-p09.css` |
| P-08 | Mapa de Nivelamento | Professor | `/professor/nivelamento/?j=` | P-03, P-11 | P-03; versões. Para IM1/2/3, mostra a Evolução antiga embutida (congelada) | `features/professor/learning.tsx` → `LearningMap` → `map-view.tsx` → `MapView` | `p07-p09.css` |
| P-09 | Relatório Semestral | Professor | `/professor/relatorio/?j=` | P-03, P-11 | P-03; devolução por bloco | `records.tsx` → `ReportRecord` → `report-view.tsx` → `ReportView` | `p07-p09.css` |
| P-10 | Substituição | Professor (substituto) | `/professor/substituicao/?j=&o=` | P-18 (ocorrência), P-01, P-11 | P-18 ("Voltar para a Agenda"), P-03 | `records.tsx` → `LessonRecord substitution` → `substitution-view.tsx` → `SubstitutionView` | `p10-p12.css` |
| P-11 | Pendências | Professor | `/professor/pendencias/` | Menu, P-01, P-18, P-15 (rascunhos) | Fluxo de origem de cada pendência; retomar rascunho | `features/professor/pending-view.tsx` → `PendingView`, `DraftRows` | `p10-p12.css` |
| P-12 | Orientações | Professor | `/professor/orientacoes/?s=` | Menu, P-01, P-11, P-13 | P-06 (mesmo caso), P-03; resposta pelo fluxo da P-06 | `features/professor/orientations-view.tsx` → `OrientationsView` | `p10-p12.css` |
| P-13 | Linha do Tempo do Aluno | Professor | `/professor/historico/?j=` | P-03 | P-04/P-10, P-05, P-06/P-12, P-07, P-08, P-09, P-16 (voltando com filtro e posição) | `features/professor/timeline-view.tsx` → `TimelineView` | `p13-p15.css` |
| P-14 | Informar Inconsistência | Professor | `/professor/inconsistencia/?j=` | P-03, P-02, P-15 | P-03; acompanhamento (C-10 / A-01) | `features/professor/issue-view.tsx` → `IssueView` | `p13-p15.css` |
| P-15 | Perfil e Suporte | Professor | `/professor/perfil/` | Menu | P-02, P-11 (rascunhos), S-01 (encerrar sessão); chamados técnicos | `features/professor/profile-view.tsx` → `ProfileView` + `institutional/technical-support.tsx` | `p13-p15.css` |
| P-16 | Evolução da Criança / MISA | Professor | `/professor/evolucao/?j=` | P-03 (jornada IM1/IM2/IM3) | P-03 | `features/professor/evolution-view.tsx` → `EvolutionView` | `p16-p19.css` |
| P-17 | *(sem tela)* | — | `/professor/orientacao-pedagogica/`: só redireciona | Links antigos | P-03 `?secao=orientacoes#orientacoes-pedagogicas` | `screen-page.tsx` (`legacyGuidance`) + `hrefFor("P-17")` | — |
| P-18 | Agenda | Professor | `/professor/agenda/` | Menu, P-01 | P-03, P-04, P-10, P-19, P-11 (voltando com dia e posição) | `features/professor/agenda-view.tsx` → `AgendaView` (pendências via `lessonAttention`) | `p16-p19.css` |
| P-19 | Planejar Aula | Professor | `/professor/planejamento/?j=&o=&g=` | P-18, P-03 (próxima aula) | P-05 (consulta), P-03, P-04/P-10 (registrar depois), P-18 | `features/professor/plan-view.tsx` → `PlanView` (regras em `planning.tsx`: `plannable`, `planFor`, `plans`) | `p16-p19.css` |

## Outras áreas

As áreas abaixo estão fora do escopo aprovado e ainda não foram revisadas com o Stitch:

- **C-01 a C-14 (Coordenação):** `features/coordenacao/*`, despachadas por `Management` e `CoordinationHome`.
- **D, S, A, T e F:** `features/institutional/*` e `features/access/access.tsx` (S-01 login, S-04 recuperação).
- **Catálogo das 66 telas:** `src/data/screen-catalog.json`.
- **Perfis e menu:** `src/domain/areas.ts` e `components/templates/portal-shell.tsx`.
