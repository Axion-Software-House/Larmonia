# Fase 0 · E3 · Matriz de testes negativos (RQ-29 e RQ-30)

Data: 17/11/2026. Arquivo: `tests/fase0/negativos.test.cjs` (10 executáveis, 10 pendentes como `todo`), complementado por testes já existentes no marco `71796a1`.

**Limite desta matriz.** O protótipo não tem servidor, sessão autenticada nem política central de autorização. Um teste executável aqui demonstra que a **regra de domínio** recusa o caso no navegador. Isso **não** é autorização segura em produção: qualquer pessoa com acesso ao navegador pode alterar o estado da sessão. Por isso nenhuma linha está classificada como Conforme em segurança. A coluna "Servidor" é Pendente em todas.

| Dimensão           | Caso negativo                                                            | Situação no protótipo                                   | Evidência                                                  | Servidor                       |
| ------------------ | ------------------------------------------------------------------------ | ------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------ |
| Perfil             | Professor executa operação da Coordenação ou da Direção                  | Separação só por rota e interface                       | `todo` RQ-29 Perfil; verify_direction_access (rotas)       | Pendente                       |
| Perfil             | Direção e Coordenação sem segundo fator (D5)                             | Não existe autenticação                                 | `todo` RQ-29 MFA                                           | Pendente                       |
| Operação           | Coordenação decide relatório fora de "Em análise"; ajuste sem comentário | Recusado no domínio                                     | NEG Operação (decideReport)                                | Pendente                       |
| Operação           | Professor edita observação ou registro de aula de outro autor            | Recusado no domínio                                     | NEG Operação (MISA); ESC-01 em registros-professor         | Pendente                       |
| Objeto             | Homônimos confundidos pelo nome                                          | Identificador distinto; registros não se cruzam         | NEG Objeto; verify_identity                                | Pendente                       |
| Jornada            | Rota digitada para Jornada fora da carteira                              | **Divergência DV-11:** a P-09 renderiza e grava         | DIVERGÊNCIA DV-11; `todo` ESPERADO DV-11                   | Pendente                       |
| Titularidade       | Outro professor tratado como titular                                     | `ownsJourney` e `inActiveRoster` recusam                | NEG Titularidade; verify_titularity                        | Pendente                       |
| Titularidade       | Pedido de apoio aberto visto por outro professor                         | `supportVisibleTo` recusa; encerrado só para quem atuou | NEG Titularidade (pedido)                                  | Pendente                       |
| Período            | Antigo titular mantém a carteira após troca definitiva                   | Recusado                                                | NEG Titularidade + período                                 | Pendente                       |
| Período            | Observação com data futura                                               | Recusada                                                | NEG Período                                                | Pendente                       |
| Período            | Concessão extraordinária vencida                                         | Regra temporal da D-03 no navegador                     | `todo` RQ-29 Concessão; verify_direction_access            | Pendente (relógio do servidor) |
| Categoria          | Entrada interna C1 da Coordenação no histórico do professor              | `publicLog` exclui                                      | NEG Finalidade/categoria; testes de pertinência existentes | Pendente                       |
| Concessão          | Acesso sem concessão vigente                                             | Só leitura demonstrativa                                | `todo` RQ-29 Concessão                                     | Pendente                       |
| Designação         | Transferir Jornada ao próprio titular                                    | Recusado                                                | NEG Designação                                             | Pendente                       |
| Designação         | Autoatribuição de competência                                            | Não há cadastro de competências                         | `todo` RQ-29 Designação                                    | Pendente                       |
| Impedimento        | Registro com impedimento declarado                                       | Não modelado no protótipo                               | `todo` RQ-29 Impedimento                                   | Pendente                       |
| Finalidade         | Dado sensível (C3) lido sem finalidade registrada                        | Não modelado                                            | `todo` RQ-29 Finalidade C3                                 | Pendente                       |
| Inferência (RQ-30) | Contagens, listas e erros revelando registros fora do escopo             | Não verificável sem servidor                            | `todo` RQ-30 Inferência (2 casos)                          | Pendente                       |
| Autoria            | Autor e data vindos do formulário (DV-06, DV-07)                         | Autor fixo do protótipo; data de referência             | `todo` RQ-29 Autoria                                       | Pendente                       |

## Resultado

- Executáveis: 10, todos passando, sendo 9 de regra de domínio e 1 que evidencia divergência (DV-11).
- Pendentes: 10 casos, que dependem de servidor, identidade autenticada ou dados que o protótipo não possui. Entram como critério de aceite da Fase 1.
- **DV-11 (novo registro):** a ausência de autorização no servidor já era conhecida (RQ-29). O teste agora a torna verificável. A correção pertence à política central de autorização da Fase 1, não ao protótipo.
