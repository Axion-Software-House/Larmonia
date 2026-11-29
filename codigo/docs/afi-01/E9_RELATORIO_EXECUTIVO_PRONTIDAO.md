# AFI-01 · E9 · Relatório executivo de prontidão para transferência

Data: 23/11/2026. **Parecer: o pacote mestre ainda não pode ser fechado.** Há três pendências que bloqueiam o fechamento documental, todas de decisão da Direção (E8, itens 1 a 3). O restante pode seguir para a Axion sem novas decisões.

## 1. Quadro geral

| Situação                                        | Itens                                                                                                                                                                                                                                                                                                    |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Completo documentalmente (verde)**            | 18 telas da V1.0: P-01, P-04, P-05, P-10, P-11, P-12, P-14, P-15, P-18, P-19, C-01, C-04, C-06, C-08, C-10, C-14, D-01 e D-04. Também: contas individuais (GOV-01), escopo por núcleo (GOV-03), exportações (D-PD-15), configurações (PDV-06), identidade e MFA, auditoria, versionamento e idempotência |
| **Condicionado (amarelo)**                      | 25 telas, além de DV-12, DV-10, LT-1, D-PD-08, D-PD-09, contatos e Emusys, telas S e Conselho. Especificação suficiente; dependem de validação, de resposta externa ou de ajuste visual                                                                                                                  |
| **Incompleto ou contraditório (vermelho)**      | C-02, C-03 e D-02. Também: política de acesso na parte da GOV-02, Histórico de Ocorrências (acesso) e coordenador responsável em núcleo compartilhado                                                                                                                                                    |
| **Apenas protótipo**                            | Todas as telas P, C, D e S (navegador e sessão)                                                                                                                                                                                                                                                          |
| **Implementado operacionalmente**               | Nada da V1.0. Base técnica da F1.2 em validação                                                                                                                                                                                                                                                          |
| **Já testado**                                  | Regras de domínio (145 + 54); servidor da F1.2 (17); regressão visual de 13 telas (26/26)                                                                                                                                                                                                                |
| **Ainda a implementar**                         | Toda a V1.0 no servidor: F1.3 a F1.6 e Fases 2 a 5                                                                                                                                                                                                                                                       |
| **Impede fechar o pacote**                      | CF-01 e CF-02 (GOV-02 × S4); CF-04 (coordenador responsável); CF-07 (identificador D-PD-19)                                                                                                                                                                                                              |
| **Pode seguir para a Axion sem novas decisões** | Validação da F1.2; F1.3 (identidade, MFA, LF-01B); estrutura de núcleos; auditoria e versionamento; contratos das 42 operações; DS-LARMONIA; matriz negativa                                                                                                                                             |

## 2. Suficiência para a Axion

| Pergunta                                   | Respondida pelo pacote?                                  | Onde                                                                                                                                        |
| ------------------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| O que implementar                          | Sim                                                      | E3, E4; classificação da V1.0 (Etapa 3, E7)                                                                                                 |
| Como cada funcionalidade se comporta       | Sim, para as verdes e amarelas                           | Guia funcional da Governança v1.1; contratos das 42 operações; testes                                                                       |
| Quem pode usar                             | Sim, exceto CF-01, CF-02 e CF-04                         | E5, matriz de permissões                                                                                                                    |
| Quais dados                                | Sim                                                      | Modelo lógico (38 entidades) e propostas (E7)                                                                                               |
| Quais regras respeitar                     | Sim                                                      | Governança v1.1, decisões registradas, E1                                                                                                   |
| Comportamentos proibidos                   | Sim                                                      | Matriz negativa da Fase 0; limites de cada decisão                                                                                          |
| Qual tela aprovada usar                    | Sim para P, C e D; **não** para S-02, S-03 e S-05 a S-10 | E6                                                                                                                                          |
| Como testar e comprovar o aceite           | Sim                                                      | Testes existentes; critérios em E4 e nos contratos; H1 a H5                                                                                 |
| Decisões não concluídas                    | Sim                                                      | E2, E8                                                                                                                                      |
| O que depende do Emusys                    | Sim                                                      | E8 (19); D-PD-18; PDV-03                                                                                                                    |
| O que depende da Coordenação ou da Direção | Sim                                                      | E8                                                                                                                                          |
| O que a Axion decide sozinha               | Sim                                                      | Ferramentas, versões, migrações, ambiente, CI, desde que não mude funcionalidade, permissão, segurança obrigatória, visual, escopo ou custo |

## 3. Recomendação

1. A Direção decide os quatro pontos do E2, seção 3. A decisão 1 deve vir preferencialmente depois do parecer jurídico (D-PD-16).
2. Com essas decisões registradas, atualizam-se E1, E2, E4 e E5. Os itens vermelhos passam a verde ou amarelo.
3. A Direção, ouvida a Lari, declara o pacote definitivo. A estrutura proposta está no E10.

A Axion pode iniciar já a validação da F1.2 e o preparo da F1.3, que não dependem das pendências bloqueantes, desde que a Direção autorize a F1.3.
