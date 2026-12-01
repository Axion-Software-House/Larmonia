# Progresso das telas da V1.0 (VIS_TAREFAS_AXION_V1.6)

Atualizado em 01/12/2026. Registro de continuidade: o que está pronto, onde está e o que falta. Fonte das tarefas: `documentacao/01-auditoria-afi-01/v1.6/VIS_TAREFAS_AXION_V1.6.md`.

## Como retomar

1. `cd codigo && docker compose up -d banco && npm run dev` (porta 4173, base `/nova`; login em `/nova/login/`).
2. Conferir `git log --oneline --graph develop` e as branches `feature/*` abertas.
3. Verificação antes de cada commit: `npx tsc --noEmit && npm test` (Fase 0 com 14 `todo` intocados).
4. Gitflow local: `feature/<nome>` a partir de `develop`; commits convencionais em inglês, sem atribuição de IA; `git merge --no-ff` em `develop` com a mensagem `merge: feature/<nome> into develop`. Nada foi enviado ao GitHub (sem push).

## Concluído e mesclado em `develop`

| Tarefa | Telas | Branch | Arquivos principais |
|---|---|---|---|
| Login como entrada, sem seletor de demonstração; card centralizado no celular; sem rolagem em telas baixas | S-01, S-04 | `feature/access-and-system-screens`, `feature/report-rectification` | `src/app/login/page.tsx`, `src/features/access/access.tsx`, `src/styles/access.css` |
| VT-01 a VT-09 · telas de sistema | S-02, S-03, S-05 a S-10 | `feature/access-and-system-screens` | `src/features/institutional/system-screens.tsx`, `src/styles/s-estados.css`, `docs/RECONSTRUCAO-TELAS-S.md` |
| VT-20 · retificação do relatório (CT-19, P-R7) | P-09, C-07 | `feature/report-rectification` | `src/domain/report-rectification.ts`, `report-view.tsx`, `reports-view.tsx`, `src/styles/rt-retificacao.css` |
| VT-15 · Nível 3 na P-04 (CT-09) | P-04, P-13 | `feature/lesson-singular-level` | `records.tsx`, `record-views.tsx`, `timeline-view.tsx` |
| VT-13 · marco consolidado (CT-12) | P-13 | `feature/consolidated-milestone` | `src/domain/milestones.ts`, `src/styles/tl-marco.css` |
| VT-10 + VC-03, VC-04, VC-05, D6 · Encontros (CT-02 a 05, 16, 17) | C-13, P-07, C-09 | `feature/encounters-availability` | `src/domain/encounter-flow.ts`, `encounters-view.tsx`, `offers.tsx`, `src/styles/c13-nucleos.css` |
| VT-12 · edições do Recital (CT-11) | C-12 | `feature/recital-editions` | `src/domain/recital-editions.ts`, `recital-view.tsx`, `src/styles/c12-edicoes.css` |

Decisões do responsável pelas telas registradas nesta rodada:
- ícones do login continuam `lucide-react`;
- autorização para alterar `tools/verify_native_routes.cjs` (fluxo de ofertas v1.6);
- teste da divergência DV-10 atualizado para o CT-19 (a parte da regra no servidor segue registrada como divergência).

## Em andamento (agentes paralelos, cada um na própria branch)

| Tarefa | Telas | Branch prevista |
|---|---|---|
| VT-11 + VT-18 · Conselho Pedagógico Singular e efeitos do Nível 3 (CT-20, CT-10) | C-11 | `feature/singular-council` |
| VT-14 + VC-08 · Jornada completa (D-PD-07) e titular único | C-05, P-03 | `feature/journey-full-view` |
| VT-19 + VC-13, VC-14, VC-15, VC-17 · Direção | D-01, D-02, D-03, D-04 | `feature/direction-controls` |
| VC-06 + VC-18 · fila de demandas e textos a quem comunica (CT-06, CT-07) | C-02, C-03, P-06 | `feature/support-queue-ownership` |
| VC-01 + VC-12 · justificativa interna × devolutiva e MISA só na P-16 (CT-01, CT-13) | C-09, P-07, P-08 | `feature/c09-internal-note-misa-link` |

VT-17 (P-13) e VT-18 (C-11): manter o que está aprovado; nenhuma composição nova.

## Pendências fora das telas

- Conferência visual e funcional pela Direção antes da homologação (VIS §3.7).
- Servidor, sessão e permissões reais: F1.3/F1.4/F2 (dependem de autorização da Direção).
- Supabase foi cogitado: muda a decisão F1.1 (PostgreSQL local + Better Auth) e exige autorização da Direção e análise jurídica (C-02).
- `npm run test:visual` exige Playwright, ausente do `package.json`.
