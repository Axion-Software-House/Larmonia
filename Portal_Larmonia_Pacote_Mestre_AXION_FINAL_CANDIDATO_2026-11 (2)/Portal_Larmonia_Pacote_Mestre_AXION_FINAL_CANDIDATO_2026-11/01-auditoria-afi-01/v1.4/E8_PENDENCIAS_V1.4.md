# AFI-01 · E8 · Pendências remanescentes (versão 1.4)

Versão 1.4 (23/11/2026). As versões anteriores estão preservadas. As categorias seguem a seção 6 do comando.

Uma dependência técnica não foi transformada em decisão da Direção. Nenhuma validação foi dada como concluída sem evidência.

## 1. Decisões institucionais já concluídas nesta rodada (não são pendências)

| Item                                                             | Fonte        |
| ---------------------------------------------------------------- | ------------ |
| CF-23: marco consolidado de evolução                             | E1 v1.4      |
| P-R2: núcleos confirmados, recusas e falta de resposta           | E1 v1.4      |
| GOV-02: orientação vigente; sem encaminhamento jurídico do CF-22 | E1 v1.4      |
| P-R5: registro do impedimento (já aprovado na PS-06)             | E1 v1.4 §2.2 |

As decisões anteriores (AFI-01 e CFF-01) continuam concluídas e **não voltam como pergunta**.

## 2. Lacunas funcionais efetivamente não resolvidas

| Nº   | Lacuna                                                                                                                                                                                                                                                                     | Responsável | Efeito                                                                          |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------- |
| L-01 | **Encerramento administrativo** da situação "Decisão pendente de encaminhamento institucional": quem registra e como. A documentação não traz regra específica. Regra aplicável enquanto isso: o encerramento não pode equivaler à aprovação do mérito por pessoa impedida | Direção     | A AXION não implementa o encerramento. A situação pendente pode existir sem ele |
| L-02 | **Condição de ativação do fluxo com menção a diretora:** manifestação inequívoca sobre o item da alternativa B e o alcance da RI-S4-01 e do princípio da S2 perante a diretora mencionada (revogar ou manter). **Não é reabertura do acesso**                              | Direção     | O fluxo é implementado com a GOV-02 e fica desativado até a manifestação        |
| L-03 | Ato PS-06 C1 (competências e limites das diretoras)                                                                                                                                                                                                                        | Direção     | Política de acesso da Direção (F1.4)                                            |
| L-04 | D-PD-03, D-PD-05, D-PD-06, D-PD-07 (decisões visuais da matriz das 24)                                                                                                                                                                                                     | Direção     | Telas afetadas                                                                  |
| L-05 | D-PD-10, D-PD-11, D-PD-23, D-PD-24                                                                                                                                                                                                                                         | Direção     | Conforme cada uma                                                               |
| L-06 | Aprovação do Pacote Mestre ENTREGA_CANDIDATA                                                                                                                                                                                                                               | Direção     | Transferência formal                                                            |

## 3. Validações da Coordenação Pedagógica

| Nº   | Validação                                                        |
| ---- | ---------------------------------------------------------------- |
| P-01 | D-PD-19 e Nível 3, incluindo o registro do especializado na P-04 |
| P-02 | MISA (3.4, DV-12) conforme a MIL                                 |
| P-03 | Nomes dos níveis da matriz (AUD-12, EF-08)                       |
| P-04 | Detalhes do Conselho Singular (Fase 3, com a Direção)            |
| P-05 | Pendências documentais da MIL (EF-06, EF-08, EF-09, EF-10)       |

## 4. Questões legais e de proteção de dados

| Nº       | Questão                                                                                                                                                                                                  |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| J-01     | Validação dos fluxos sensíveis **já prevista desde a AFI-01**: S4, HOI, impedimento, restrições de acesso. **Não inclui o CF-22 nem a P-R5**, por decisão da Direção. Condição de ativação desses fluxos |
| J-02     | D-PD-16: retenção, minimização, contatos de responsáveis, exportações                                                                                                                                    |
| Registro | A manifestação da Direção sobre o acesso não é parecer jurídico. O cumprimento de obrigações legais continua sendo responsabilidade da Larmonia                                                          |

## 5. Validações visuais

| Nº   | Validação                                                                                                                |
| ---- | ------------------------------------------------------------------------------------------------------------------------ |
| V-01 | Referências de S-02, S-03, S-05 a S-10; conferência de A01 a A03                                                         |
| V-02 | 19 controles novos (E6 v1.2 e E8 v1.3), mais a exibição do marco consolidado e da resposta de núcleo (recusa e pendente) |
| V-03 | Estados e mensagens da P-R7 na P-09 e na C-07                                                                            |

## 6. Dependências do Emusys

| Nº   | Dependência                                                                                                                   |
| ---- | ----------------------------------------------------------------------------------------------------------------------------- |
| X-01 | Titularidade e agenda; contatos e responsável legal; correspondência curso e núcleo. Só leitura; nenhuma capacidade presumida |

## 7. Responsabilidades técnicas da AXION

| Nº   | Responsabilidade                                                                                                    |
| ---- | ------------------------------------------------------------------------------------------------------------------- |
| T-01 | Validação da F1.2 (modelo de sete itens). **Não validada**                                                          |
| T-02 | Substituir dados de demonstração de origem incerta por dados sintéticos, mediante alteração autorizada pela Direção |
| T-03 | Ampliar a regressão visual às telas da V1.0                                                                         |
| T-04 | Segredos do CI (opcional)                                                                                           |
| T-05 | Implementar o CT v1.4 e os ajustes de modelo do E7A nas fases autorizadas                                           |
| T-06 | Segurança, identidade, MFA, persistência, concorrência, auditoria, migrações, infraestrutura e integração           |

## 8. Totais

| Categoria                     | Itens           |
| ----------------------------- | --------------- |
| Lacunas e decisões da Direção | 6 (L-01 a L-06) |
| Coordenação Pedagógica        | 5               |
| Legais e proteção de dados    | 2               |
| Visuais                       | 3               |
| Emusys                        | 1               |
| AXION                         | 6               |
| **Total**                     | **23**          |

Na v1.3 eram 25. Diferença:

- **Saíram 3:** CF-22 (tratado; encaminhamento jurídico dispensado pela Direção), CF-23 (resolvido) e P-R2-r (resolvido).
- **A P-R5 ficou reduzida** ao encerramento administrativo (L-01). A parte "quem registra" já estava aprovada na PS-06.
- **Entrou 1:** a condição de ativação L-02.
- **A validação visual** ganhou dois itens dentro do V-02, sem mudar o total.
