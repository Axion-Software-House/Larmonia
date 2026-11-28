# AFI-01 · E8 · Classificação final das pendências (versão 1.6)

Versão 1.6 (23/11/2026). Substitui a relação do E8 v1.5. Usa as classes do comando. Nenhuma tarefa técnica foi apresentada como decisão institucional. Nenhuma validação foi encerrada sem evidência. Nenhum recurso futuro do Emusys foi tratado como disponível.

## A · Decisões funcionais já concluídas

Todas as regras da V1.0 estão decididas e especificadas: AFI-01 v1.0 a v1.6, CFF-01, RFD-01, A-01, A-02, SIN-F, MISA-C, CT20-R, VIS-AX. **Nenhuma decisão funcional pendente.**

## B · Validações institucionais ou pedagógicas ainda necessárias

| Nº   | Validação                                                         | Evidência da exigência                                   | Situação                                                                                                                 |
| ---- | ----------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| B-01 | Homologação formal pela Coordenação da aderência do Nível 3 à MIL | 3.1 (E1 v1.2): "A Coordenação Pedagógica deverá validar" | A definição final coincide com a MIL 10.3 (E2 v1.6). Falta só a manifestação formal da Coordenação, **sem nova escolha** |
| B-02 | Homologação formal pela Coordenação dos campos MISA               | 3.4 (E1 v1.2): "A Coordenação deverá validar"            | **Decisão confirmada pela Direção** (MISA-C). Falta só a manifestação formal da Coordenação, **sem nova escolha**        |

## C · Obrigações jurídicas e de proteção de dados

| Nº   | Obrigação                                                                                                                                                                                                                                        | Momento                                |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------- |
| C-01 | Adequação dos fluxos sensíveis (S4, Histórico de Ocorrências, impedimento, restrições de acesso), sem reabrir o acesso das diretoras                                                                                                             | Antes da ativação                      |
| C-02 | D-PD-16: retenção, minimização, contatos de responsáveis, exportações                                                                                                                                                                            | Antes da homologação                   |
| C-03 | Integração Emusys: credencial com acesso total (risco residual), minimização no conector, registro de chamadas do fornecedor sem expurgo e com mascaramento não confirmado, contrato (tratamento, hospedagem, segurança, incidentes, exportação) | Antes do uso operacional da integração |

## D · Tarefas visuais atribuídas à AXION

VT-01 a VT-20 (`VIS_TAREFAS_AXION_V1.6.md`):

- 8 telas compartilhadas;
- recuperação ou reconstrução identificada de A01 a A03;
- 5 composições novas (C-13, C-11, C-12, P-13, C-05);
- ajuste da P-04 no Nível 3;
- controles com componentes existentes;
- D-PD-03, 05, 06 e 07 pelas regras vigentes.

Todas com o critério de aceite visual da seção 3 do mesmo documento.

## E · Dependências do Emusys e de fornecedores

| Nº   | Dependência                                                                                  | Situação                                                                            |
| ---- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| E-01 | Autenticação ou assinatura dos webhooks                                                      | Conferir a documentação oficial; não presumir                                       |
| E-02 | Mascaramento da credencial e de dados pessoais no registro de chamadas; política de retenção | Perguntar ao fornecedor antes do uso operacional                                    |
| E-03 | Tratamento de dados, hospedagem, segurança, incidentes, exportação ao fim do contrato        | Encaminhar ao suporte                                                               |
| E-04 | Instrumento da disciplina e curso e módulo em `GET /matriculas`                              | **Futuro, indisponível.** O Portal funciona sem eles, pelo mapeamento institucional |
| E-05 | Correção da documentação sobre `Authorization: Bearer`                                       | Anunciada pelo fornecedor; usar `token`                                             |

## F · Implementação técnica atribuída à AXION

| Nº   | Atividade                                                                                                        |
| ---- | ---------------------------------------------------------------------------------------------------------------- |
| F-01 | Validar a F1.2. **Não validada**                                                                                 |
| F-02 | Substituir dados demonstrativos de origem incerta por sintéticos, **mediante alteração autorizada pela Direção** |
| F-03 | Ampliar a regressão visual às telas da V1.0                                                                      |
| F-04 | Segredos do CI (opcional)                                                                                        |
| F-05 | Implementar o CT v1.6 e os modelos E7A v1.4, v1.5 e v1.6, nas fases autorizadas                                  |
| F-06 | Conector Emusys (INT-01) e testes de contrato e integração por simulação                                         |
| F-07 | Segurança operacional, identidade, MFA, persistência, concorrência, auditoria, migrações, infraestrutura         |

## G · Atos formais da Larmonia

| Nº   | Ato                                                                                                                                      |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| G-01 | Assinar o Ato A-01/2026 (versão final v2, reservada)                                                                                     |
| G-02 | Preencher o anexo reservado A-01.1, quando houver designação                                                                             |
| G-03 | Autorizar a configuração inicial do mapeamento disciplina → núcleo e etapa e a carga inicial de titularidade (procedimentos controlados) |
| G-04 | Encaminhar ao Emusys as perguntas E-02 e E-03                                                                                            |
| G-05 | Aprovar o Pacote Mestre e autorizar a transferência e a F1.3                                                                             |

## Totais

| Classe                   | Itens      |
| ------------------------ | ---------- |
| A · Decisões pendentes   | 0          |
| B · Validações formais   | 2          |
| C · Jurídicas e de dados | 3          |
| D · Visuais (AXION)      | 20 tarefas |
| E · Fornecedores         | 5          |
| F · Técnicas (AXION)     | 7          |
| G · Atos da Larmonia     | 5          |
