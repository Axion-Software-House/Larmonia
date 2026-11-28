# Fase 1 · Controle de continuidade (atualização de 23/11/2026)

Atualiza `docs/fase1/f12/E7_CONTROLE_CONTINUIDADE_F12.md`, que fica preservado.

## 1. Situação dos marcos

| Marco                     | Situação                                                                                                                                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1.1                      | Concluída institucionalmente                                                                                                                                                                              |
| F1.2                      | **Entregue pelo Claude; tecnicamente pendente de validação da Axion.** A solução temporária de persistência (migrações aplicadas por `tools/migracoes.mjs` e driver `pg`) **não é tratada como validada** |
| F1.3                      | Não iniciada. Condições na seção 3                                                                                                                                                                        |
| F1.4 a F1.6 e Fases 2 a 5 | Não autorizadas                                                                                                                                                                                           |

## 2. Frentes que seguem sem depender da validação

Somente frentes institucionais, sem novas funcionalidades:

| Frente                           | Situação                                                                                         | Próximo passo                                                                                                                          |
| -------------------------------- | ------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| A · Coordenação por Núcleos      | Regras registradas (E1 e E2 da F1.2). Estrutura de dados entregue, pendente de validação técnica | Consolidar as regras de atribuição e permissões por núcleo. Validar com a Coordenação a correspondência entre Iniciação Musical e KIDS |
| B · Conselho Pedagógico Singular | Arquitetura proposta (E3 da F1.2), sem implementação                                             | Detalhar compartilhamento, participação, discussão e encaminhamentos na C-11. As seis decisões ficam para a Direção e a Coordenação    |
| C · DV-12 (MISA)                 | P-16 como único ponto de criação e edição, com navegação contextual a partir da P-08             | Validação pedagógica. Telas inalteradas até lá                                                                                         |
| D · Design System                | DS-LARMONIA, inventário e plano entregues; tokens e componentes do Stitch preservados            | Consolidação progressiva, sem reconstruir telas aprovadas                                                                              |

## 3. Condições para iniciar a F1.3

| Nº  | Condição                                            | Situação   |
| --- | --------------------------------------------------- | ---------- |
| 1   | Devolutiva técnica da Axion no modelo de sete itens | Aguardando |
| 2   | Confirmação da situação da F1.2                     | Aguardando |
| 3   | Identificação de impedimentos                       | Aguardando |
| 4   | Avaliação institucional da Lari                     | Aguardando |
| 5   | Autorização expressa da Direção                     | Aguardando |

A ausência de resposta não é aprovação.

## 4. Pendências encaminhadas à Axion

Dez itens em `02_PENDENCIAS_TECNICAS_ENCAMINHADAS.md`: Prisma, migrações, papéis de banco, PostgreSQL 17 e Docker, testes, acesso ao banco, dependências, GitHub, compilação e execução, e prontidão para a F1.3.

## 5. Pendências institucionais (inalteradas)

- PS-06 C1 e C2.
- DV-10: ratificada; implementação no fluxo de relatórios.
- DV-12: validação pedagógica.
- Dimensões MISA conforme a MIL.
- Seis decisões do Conselho (Fase 3).
- Resposta do Emusys.
- Referências Stitch das telas S e conferência de A01 a A03.

## 6. Proteção das informações

Nenhuma informação sensível é compartilhada com o Claude. O Claude trabalha só com dados fictícios e configurações demonstrativas. A Axion executa as configurações sensíveis no ambiente técnico dela.
