# Fase 1 · E8 · Relatório executivo

Data: 23/11/2026. Ramo `fase1-fundacoes`. Não é homologação institucional. A Fase 2 não foi iniciada.

## 1. Resultado por frente

| Frente                    | Resultado                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A · F1.2                  | Portal com servidor e persistência mínima em PostgreSQL: núcleos, Jornadas, titularidade, atribuições, auditoria e idempotência. Camada de serviços com a operação ESC-36 sem a falha de concorrência DV-03. 17 testes de servidor. Telas sem nenhuma diferença visual. **Validação oficial do Prisma pendente na Axion** (motor bloqueado na rede do ambiente isolado; solução temporária autorizada) |
| B · Design System         | Inventário, referência DS-LARMONIA, plano de consolidação em 7 passos, `CLAUDE.md`, catraca de tokens em `npm test` e regressão visual reproduzível                                                                                                                                                                                                                                                    |
| C · Governança pedagógica | Diretrizes registradas; requisitos de autorização por núcleo; arquitetura proposta do Singular e do Conselho (sem implementação); DV-12 registrada como alternativa B ajustada, aguardando a Coordenação                                                                                                                                                                                               |

## 2. Testes

| Suíte                                                          | Resultado                          |
| -------------------------------------------------------------- | ---------------------------------- |
| Marco (`tests/*.test.ts`)                                      | 145 passando                       |
| Ferramentas de verificação, incluindo a nova catraca de tokens | OK                                 |
| Fase 0                                                         | 54 passando, 14 pendentes mantidos |
| Fase 1 · servidor (PostgreSQL 16.15, banco descartável)        | 17 passando                        |
| TypeScript                                                     | Sem erros                          |
| Compilação com servidor                                        | Concluída                          |
| Regressão visual (13 telas × 1280 e 390 px)                    | 26/26 sem nenhum pixel diferente   |

## 3. Verificações obrigatórias

| Nº  | Pergunta                                                     | Resposta                                                                                                                              |
| --- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Novas diretrizes registradas sem apagar decisões anteriores? | Sim. E1; documentos da F1.1 e da Fase 0 preservados, com a relação de cada diretriz indicada                                          |
| 2   | Três núcleos de formação representados?                      | Sim. Tabela de referência com KIDS, Base Musical e Formação Musical 7+; teste confirma                                                |
| 3   | Singular transversal?                                        | Sim. Não é núcleo (teste recusa); E3                                                                                                  |
| 4   | Direção com visão institucional?                             | Sim no requisito (E2), com os limites de categoria, impedimento e finalidade. Aplicação na F1.4                                       |
| 5   | Atribuições de um ou vários núcleos?                         | Sim. Testes com dois e com três núcleos, vigência e histórico                                                                         |
| 6   | Acessos definidos no servidor?                               | A estrutura e as consultas estão no servidor. A recusa efetiva depende da sessão (F1.3) e da política (F1.4): **condição registrada** |
| 7   | Conselho sem acesso indiscriminado?                          | Sim no desenho (recorte disponibilizado, regra de não contorno). Implementação na Fase 3                                              |
| 8   | DV-12 com um único ponto de registro?                        | Sim na diretriz (P-16). Telas inalteradas até a validação                                                                             |
| 9   | Design System derivado das telas aprovadas?                  | Sim. Documenta os tokens e componentes existentes; nenhuma tela mudou (26/26)                                                         |
| 10  | Escolhas técnicas respeitam a estrutura existente?           | Sim. Next.js mantido, suíte mantida, sem Vite                                                                                         |
| 11  | Testes anteriores funcionando?                               | Sim. 145 + 54, com 14 pendentes mantidos                                                                                              |
| 12  | Código original recuperável?                                 | Sim. `71796a1`, `592f6ad` e todos os commits preservados; bundle e patches no pacote                                                  |

## 4. Commits desta execução

| Commit                                          | Conteúdo                                                                      |
| ----------------------------------------------- | ----------------------------------------------------------------------------- |
| `4842cc7`                                       | Persistência mínima: schema Prisma, migrações, papéis e proteção do histórico |
| `051ebb5`                                       | Execução com servidor e camada de serviços                                    |
| `15a074b`                                       | Testes de servidor (17)                                                       |
| `8abc766`                                       | DS-LARMONIA: inventário, referência, `CLAUDE.md` e verificações               |
| Último commit do ramo (ver manifesto do pacote) | Documentos E1 a E8, evidências e a proposta de verificação automática         |

## 5. Dependências para seguir

1. **Axion:** validação Prisma e testes em PostgreSQL 17; publicação no GitHub; alertas do `npm audit`.
2. **Coordenação:**
   - DV-12;
   - correspondência entre Iniciação Musical e KIDS;
   - dimensões MISA conforme a MIL.
3. **Direção e Coordenação:** seis decisões do Conselho, só na Fase 3.
4. **Próximo marco: F1.3 (identidade e sessões).** Não iniciado nesta execução.
