# AFI-01 · E4C · Conferência final de incorporação e índice de especificação operacional (versão 1.4)

Data: 23/11/2026. Responde à seção 5 do comando: para cada regra, **onde a AXION encontra a especificação operacional**. Nenhuma regra aprovada foi retirada.

**Siglas dos documentos** (todos em `01-auditoria-afi-01`, salvo indicação):

| Sigla        | Documento                                            |
| ------------ | ---------------------------------------------------- |
| E1           | Registro de decisões, da versão indicada             |
| E2           | Compatibilidade                                      |
| CT           | Contratos v1.4                                       |
| CA           | Critérios de aceite v1.4                             |
| E5           | Permissões v1.4                                      |
| E7A          | Modelo de dados e estados v1.4                       |
| E4, E4A, E4B | Rastreabilidade                                      |
| GOV          | Governança Oficial v1.1 (`02-decisoes-e-governanca`) |
| r11          | Contratos das 42 operações e modelo lógico           |
| DMC          | Documento Mestre de Continuidade                     |

## 1. Decisões desta rodada: conferência nos 10 lugares

| Lugar                 | CF-23 (marco consolidado) | P-R2 (núcleos)                       | GOV-02 e CF-22                                              | P-R5 (impedimento)           |
| --------------------- | ------------------------- | ------------------------------------ | ----------------------------------------------------------- | ---------------------------- |
| 1 Registro            | E1 v1.4 §1                | E1 v1.4 §1                           | E1 v1.4 §1, §2.1                                            | E1 v1.4 §2.2                 |
| 2 Compatibilidade     | E2 v1.4 §2                | E2 v1.4 §4                           | E2 v1.4 §1                                                  | E2 v1.4 §3 (CF-24), §5       |
| 3 Requisito funcional | CT-12 (regra)             | CT-02 (regra)                        | E2 v1.4 §1.3                                                | CT-15                        |
| 4 Contrato            | CT-12                     | CT-02, CT-16                         | CT-14                                                       | CT-15                        |
| 5 Permissões          | E5 v1.4 (marco)           | E5 v1.4 (oferta, resposta de núcleo) | E5 v1.4 (C2, identidade, comunicação que menciona diretora) | E5 v1.4 (impedimento)        |
| 6 Modelo de dados     | E7A §1 (evento derivado)  | E7A §1 (EN-28)                       | E7A §1 (sem mudança de dado; regra de acesso)               | E7A §1 (EN-18, EN-20, EN-35) |
| 7 Estados             | E7A §2                    | E7A §2                               | E7A §2 (fluxo inativo até a condição)                       | E7A §2 (lacuna L-01)         |
| 8 Aceite              | CA (CT-12)                | CA (CT-02, CT-16)                    | CA (CT-14); E7A §3                                          | CA (CT-15); E7A §3           |
| 9 Rastreabilidade     | Este documento, §2        | Este documento, §2                   | Este documento, §2                                          | Este documento, §2           |
| 10 Continuidade       | DMC v3                    | DMC v3                               | DMC v3                                                      | DMC v3                       |

**Resultado:** as quatro manifestações estão nos 10 lugares. A única coisa não especificada é o **encerramento administrativo** da situação pendente (lacuna L-01), registrado como lacuna.

## 2. Índice das regras vigentes

| Regra                                           | Decisão registrada em              | Especificação operacional                 | Permissões    | Dados e estados             | Aceite                  |
| ----------------------------------------------- | ---------------------------------- | ----------------------------------------- | ------------- | --------------------------- | ----------------------- |
| GOV-01 (contas individuais, MFA)                | E1 v1.1                            | GOV; r11; F1.1                            | E5            | r11 (EN-06, EN-07)          | E4 v1.2                 |
| GOV-02 (acesso integral das diretoras)          | E1 v1.1, v1.3, v1.4                | E2 v1.4 §1                                | E5 v1.4       | Sem dado novo               | CA (CT-14); E7A §3      |
| GOV-03 (núcleos)                                | E1 v1.1                            | E5; PROC-01                               | E5            | E7A (EN-07, EN-39\*)        | E4 v1.2                 |
| GOV-04 (Conselho Singular)                      | E1 v1.1                            | Fase 3; E5                                | E5            | Fase 3                      | Fase 3                  |
| GOV-05 (situação grave)                         | E1 v1.1                            | E4 v1.2; CT-14                            | E5            | EN-35                       | E4 v1.2                 |
| GOV-06 (assinatura da Direção)                  | E1 v1.1                            | CT (regras de exibição)                   | E5            | EN-17, EN-20                | E4 v1.2                 |
| Alternativa B (CF-01/02)                        | E1 v1.1                            | E2 v1.4 §1 (itens executáveis e condição) | E5 v1.4       | EN-33, EN-35                | CA (CT-14)              |
| PS-06 (impedimento)                             | `rodadas/b3r3`                     | CT-15; E2 v1.4 §3                         | E5 v1.4       | E7A                         | CA (CT-15)              |
| 3.5 (impedimento simultâneo)                    | E1 v1.2                            | CT-15                                     | E5 v1.4       | E7A §2                      | CA (CT-15)              |
| HOI e 3.3 (categorias)                          | E1 v1.1, v1.2                      | CT-14                                     | E5            | E7A (EN-35)                 | CA (CT-14)              |
| CF-04, D3, P-R4 (demandas)                      | E1 v1.1, v1.2, v1.3                | CT-06, CT-07, CT-18                       | E5            | E7A (EN-16, EN-17)          | CA                      |
| D7 (atribuição de núcleos)                      | E1 v1.2                            | PROC-01                                   | E5            | E7A (EN-07)                 | CA (PROC-01)            |
| CF-07, D-PD-25 (classificação)                  | E1 v1.1                            | CT (regras de exibição)                   | E5            | E7A (EN-02, EN-39\*)        | E4 v1.2                 |
| CF-08 (nomes das diretoras)                     | E1 v1.1                            | E7 v1.2 §5                                | Não se aplica | Não se aplica               | E4 v1.2                 |
| CF-10, D-PD-04 (termos)                         | E1 v1.1                            | CT (regras de exibição)                   | Não se aplica | Não se aplica               | E4 v1.2                 |
| D1, D-PD-08 (C-09)                              | E1 v1.2                            | CT-01                                     | E5            | E7A (EN-25)                 | CA (CT-01)              |
| D-PD-26 (condições)                             | E1 v1.2                            | CT-02                                     | E5            | E7A (EN-28)                 | CA (CT-02)              |
| D2, P-R3 (Encontros)                            | E1 v1.2, v1.3                      | CT-03, CT-04, CT-05, CT-17                | E5            | E7A (EN-40\*)               | CA                      |
| D6, P-R2 (entre núcleos)                        | E1 v1.2, v1.3, v1.4                | CT-02, CT-16                              | E5 v1.4       | E7A (EN-28)                 | CA                      |
| D5, P-R1, D-PD-09 (Recital)                     | E1 v1.1, v1.2, v1.3                | CT-11                                     | E5            | E7A (EN-41\*)               | CA (CT-11)              |
| D-PD-19 (3.1), D4, P-R8 (Singular)              | E1 v1.2, v1.3                      | CT-08, CT-09, CT-10                       | E5            | E7A (EN-11, EN-21, EN-42\*) | CA                      |
| LT-1, 3.2, P-R6, CF-23 (linha do tempo e marco) | E1 v1.1 a v1.4                     | CT-12                                     | E5 v1.4       | E7A (evento derivado)       | CA (CT-12)              |
| DV-12, 3.4 (MISA)                               | E1 v1.1, v1.2                      | CT-13                                     | E5            | E7A (EN-14)                 | CA (CT-13)              |
| DV-10, P-R7 (retificação de relatório)          | `fase1/encerramento-f1.1`; E1 v1.3 | CT-19; E2 v1.3 §3                         | E5            | E7A (EN-15)                 | CA (CT-19)              |
| D-PD-15 (exportação)                            | E1 v1.1                            | E4 v1.2                                   | E5            | EN-32                       | E4 v1.2                 |
| D-PD-16 (proteção de dados, diretriz)           | E1 v1.1                            | E4 v1.2; matriz negativa (Fase 0)         | E5            | Todas                       | Matriz negativa         |
| D-PD-18, PDV-03 (Emusys, contatos)              | E1 v1.1                            | E4 v1.2                                   | E5            | EN-03, EN-04, EN-34         | E4 v1.2                 |
| PDV-06 (configurações)                          | E1 v1.1                            | E4 v1.2                                   | E5            | EN-37                       | E4 v1.2                 |
| 42 operações anteriores                         | Rodadas                            | r11; `rodadas/fase0/F6`                   | E5            | r11                         | Matriz negativa; Fase 0 |

**Leitura:** quando a mesma regra aparece em mais de uma versão, vale a mais recente, sem prejuízo das partes não modificadas (Documento Mestre, seção 2).
