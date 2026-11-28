# Fase 0 · E5 · Consolidação das quatro regras duplicadas (DV-04)

Data: 17/11/2026. Commits `11e0030` (ESC-04, 05, 08, 15) e `0fe89d8` (ESC-51). Regra única em `src/domain/shared-rules.ts`. Testes: `tests/fase0/consolidacao.test.cjs`.

Procedimento seguido em cada regra: identificar, comparar, conferir, testar, consolidar, verificar.

1. **Identificar** os caminhos de interface que gravam a mesma regra.
2. **Comparar** o código das cópias, linha a linha.
3. **Conferir** se as diferenças são institucionais legítimas ou acidentais.
4. **Testar** a equivalência antes da troca: cada caminho de interface contra a função única, com as mesmas entradas e campos voláteis (`id`, `at`, `edited`) normalizados. Resultado salvo em `evidencias/consolidacao_antes_da_troca.txt`: 4 equivalências passando; ESC-51 falhando, como esperado, porque ainda gravava o e-mail.
5. **Consolidar**: trocar as cópias pela chamada à função única.
6. **Verificar** a mesma suíte depois da troca (`evidencias/consolidacao_depois_da_troca.txt`: 5 de 5), mais `npm test` (145), `tsc` e os testes da Fase 0.

| Regra                          | Caminhos                                                                           | Diferenças encontradas                                                                                  | Decisão                                                                                                                                                       | Função única                                           |
| ------------------------------ | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| ESC-04 envio do relatório      | P-09, em dois pontos de `records.tsx` (formulário principal e ramo da Coordenação) | Nenhuma                                                                                                 | Unificada                                                                                                                                                     | `submitReport`                                         |
| ESC-05 decisão sobre relatório | C-07 (`reports-view.tsx`) e ramo da Coordenação em `ReportRecord` (`records.tsx`)  | Nenhuma                                                                                                 | Unificada                                                                                                                                                     | `decideReport`                                         |
| ESC-08 observação MISA         | P-16 (`evolution-view.tsx`) e P-08 para Jornadas IM (`learning.tsx`)               | P-16 grava dimensões MISA e próximo convite; P-08 não grava, e ao editar as versões perdem esses campos | **Não unificada à força.** A função aceita `dimensions` opcional e preserva os dois formatos exatamente. Diferença registrada como **DV-12** para deliberação | `saveMisaObservation`                                  |
| ESC-15 disponibilidade         | Mural da P-01 (`mural.tsx`) e P-07 (`experience-view.tsx`)                         | Nenhuma                                                                                                 | Unificada                                                                                                                                                     | `setAvailability`                                      |
| ESC-51 recuperação de acesso   | S-04 (`access.tsx`, caminho ativo)                                                 | O envio gravava o e-mail como registro institucional `recovery-request`                                 | **Corrigida conforme D1**: o envio não grava nada; a confirmação continua genérica. Sem autenticação real, sem envio de mensagem                              | Fluxo único fica para o serviço de identidade (Fase 1) |

## Observações

- **Código inalcançável encontrado (não removido):** o ramo da Coordenação em `ReportRecord` (`records.tsx`) não é usado por nenhuma rota (a P-09 renderiza `ReportRecord` sem `coordination`). O ramo S-04 em `screens.tsx`, que também grava o e-mail, não é alcançado porque as rotas S-01 e S-04 usam `LoginScreen` e `RecoveryScreen`. Recomendação para a Fase 1: remover os dois ramos. Mantidos nesta fase para não ampliar a mudança além do autorizado.
- **Comportamento preservado:** a única mudança de comportamento é a da ESC-51, determinada pela D1. As demais são troca de código duplicado por chamada única com resultado idêntico, comprovado por teste antes e depois.
- **Telas:** nenhuma alteração visual. Os componentes mantêm marcação, textos e estilos.
- **Formatação:** `records.tsx` e `reports-view.tsx` passaram pelo Prettier após a troca. `access.tsx` já estava fora do padrão Prettier no marco `71796a1` e não foi reformatado.
