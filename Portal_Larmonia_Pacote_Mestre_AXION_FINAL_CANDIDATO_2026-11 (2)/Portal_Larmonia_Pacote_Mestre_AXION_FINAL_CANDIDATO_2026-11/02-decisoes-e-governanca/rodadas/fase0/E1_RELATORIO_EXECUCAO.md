# Fase 0 · E1 · Relatório de execução

Data: 17/11/2026. Autorização: "Transição do Plano Diretor para a Implementação · Fase 0 · Preparação técnica, testes e consolidação das regras". Execução limitada à Fase 0. A Fase 1 não foi iniciada.

## Etapa A · Ambiente

- Repositório reconstruído do pacote B2.8 no marco `71796a1`, em ambiente isolado de desenvolvimento. Node 22.23, TypeScript 5.9.3, Next.js 16.3.5, React 19.3.
- Branch `fase0-preparacao-testes` criada a partir de `71796a1`. O marco e as branches anteriores não foram alterados.
- Dados: somente a fixture fictícia do protótipo (`src/data/legacy-v18.json`) e nomes fictícios criados nos testes ("Prof(a) B Fictícia" e semelhantes). Sem credenciais, sem API Emusys, sem banco, sem servidor, sem envio externo.

## Etapa B · Linha de base

`npm test` no marco: 145 testes de domínio passando, todas as ferramentas `tools/verify_*.cjs` OK, `tsc` sem erros.

## Etapa C · Cobertura (Frentes 1 e 6)

- Harness de testes (`tests/fase0/harness.cjs`) que executa os `onSave` reais das telas com os mesmos substitutos já usados nas ferramentas de verificação do projeto. Nenhum código de tela foi extraído ou alterado para isso.
- 29 testes nos arquivos `registros-professor`, `experiencias` e `coordenacao-institucional`, cobrindo as 28 operações sem teste de domínio, além de ESC-61.
- Conferência dos contratos das 42 operações (F6), com rastreabilidade operação → tela → arquivo → requisito → teste.

## Etapa D · Segurança e concorrência (Frentes 2 e 3)

- Matriz negativa nas 11 dimensões: 10 testes executáveis e 10 pendentes de servidor (E3).
- Concorrência e idempotência: 10 testes executáveis e 4 pendentes (E4). ESC-36 com comportamento atual, esperado, testes de divergência e correção documentada.

## Etapa E · Consolidação (Frente 4)

Equivalência testada antes da troca; três regras unificadas; ESC-08 com diferença preservada (DV-12); ESC-51 corrigida conforme D1 (E5).

## Etapa F · Verificação final

| Verificação                                                         | Resultado                                                   |
| ------------------------------------------------------------------- | ----------------------------------------------------------- |
| `npm test` (145 do marco, ferramentas de verificação, `test:fase0`) | Exit 0                                                      |
| `npm run test:fase0`                                                | 54 passando, 0 falhando, 14 pendentes                       |
| `npx tsc --noEmit`                                                  | Sem erros                                                   |
| Cada commit de código verificado isoladamente                       | `tsc` e 145 testes passando em todos                        |
| Prettier nos arquivos alterados                                     | Conformes (exceto `access.tsx`, já fora do padrão no marco) |

## Etapa G · Entrega

Commits na branch (do mais antigo ao mais recente):

| Commit                                              | Conteúdo                                                      |
| --------------------------------------------------- | ------------------------------------------------------------- |
| `11e0030`                                           | Consolidação ESC-04, 05, 08, 15 e harness                     |
| `0fe89d8`                                           | ESC-51 e testes de consolidação                               |
| `a0ea7b4`                                           | Testes das 28 operações                                       |
| `218954c`                                           | Matriz negativa, concorrência e script `test:fase0`           |
| último commit da branch (ver `MANIFESTO` do pacote) | Documentação da Fase 0 e caso de idempotência ESC-18 e ESC-21 |

## Resultado por classificação (domínio, 42 operações)

Conforme 35; Divergência 6 (ESC-04, 08, 18, 26, 36, 61); Pendente 1 (ESC-15). Itens de servidor: Pendentes em todas. Detalhes em E2 e F6.

## Limites declarados

- Nenhuma operação foi declarada segura em produção. Os testes rodam no domínio do navegador.
- A Fase 0 não está homologada institucionalmente pela execução dos testes.
- Nada foi implementado de servidor, banco, autenticação, integração ou deploy.
