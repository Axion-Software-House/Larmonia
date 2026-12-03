# AFI-01 · E7A · Modelo de dados e estados (versão 1.6)

Versão 1.6 (23/11/2026). **Complementa o E7A v1.4 e o v1.5**, que continuam valendo, salvo as retiradas abaixo. Nada foi implementado.

## 1. Retiradas

| Item                                                                 | Motivo                                                                                                                |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| EN-42\* Vínculo do professor especializado                           | D4 substituída (Nível 3 com troca pela C-14)                                                                          |
| Estado da discussão do Conselho "reabertura não prevista" (E7A v1.5) | Corrigido: estados implementados na V1.0 são "em discussão" e "encerrada"; a reabertura não foi aprovada nem proibida |

## 2. Ajustes de dados

| Entidade                                  | Ajuste                                                                                                                                                                                                                                     | Fonte             |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| EN-01 Pessoa; EN-34 Vínculo de integração | Identificador da pessoa no Emusys (único na escola, estável, não reutilizado; pode deixar de existir com a exclusão do cadastro). Nunca usado como id de matrícula, contrato ou Jornada. `lead_id` não é armazenado como id administrativo | EMU-01            |
| EN-05 Profissional; EN-34                 | Identificador do professor no Emusys                                                                                                                                                                                                       | EMU-01            |
| EN-03 Matrícula                           | Só o contrato vigente; contagem de contratos; encerramento: motivo (interrompida ou concluída), data efetiva só pelo webhook de finalização; data prevista da última aula guardada como **prevista**                                       | EMU-01            |
| EN-04 Responsável (referência)            | **Papel "responsável financeiro (contratante)"** vindo do Emusys. A condição de responsável legal **não** é inferida desse campo                                                                                                           | PDV-03 atualizada |
| EN-02 Jornada                             | Núcleo e etapa pelo mapeamento institucional disciplina → núcleo e etapa (configuração no servidor, PDV-06), nunca por idade ou nome informal. **Atualizada pelo adendo D-PD-25 de 03/12/2026** (`ADENDO_D-PD-25_CLASSIFICACAO_TRANSICAO_2026-12-03.md`): classificação inicial por matrícula (etapa IM explícita → KIDS; regular: 5–6 anos Base Musical, 7+ Formação Musical 7+), mapeamento disciplina → modalidade, transição só por decisão da Coordenação                                                                                              | D-PD-25; EMU-01   |
| Configuração institucional (EN-37)        | Tabela de mapeamento `disciplina_id` (e `tipo`) → núcleo e etapa, versionada, autorizada pela Direção. Pelo adendo D-PD-25 de 03/12/2026: `disciplina_id` (e `tipo`) → modalidade (IM1, IM2, IM3, regular, não contemplada)                                                                                                                                      | PDV-06; D-PD-25   |
| EN-08 Titularidade                        | Origem: "carga inicial conferida" ou "C-14". O professor da disciplina no Emusys é só indício                                                                                                                                              | PDV-02; EMU-01    |
| EN-10 Ocorrência de aula                  | Professor da aula (primeiro da lista); professores adicionais em turmas. Não altera a titularidade                                                                                                                                         | EMU-01            |
| EN-11 Registro de aula                    | Natureza "Atendimento Singular" e nível de suporte quando houver acompanhamento Singular ativo; autor é o titular                                                                                                                          | CT-09             |
| EN-21 Acompanhamento Singular             | Nível de suporte (1, 2, 3); no Nível 3, ligação com a troca registrada na C-14                                                                                                                                                             | SIN-F             |
| Eventos de integração (técnico)           | Evento recebido; chave de idempotência; situação (processado, duplicado, falha reprocessável); sem payload completo; sem credencial                                                                                                        | INT-01            |

## 3. Estados

| Objeto                     | Estados e transições                                                                                                                                                                              |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nível 3 do Singular        | Registro do nível na C-11 (ESC-35) → troca efetiva formalizada pela Coordenação na C-14 (ESC-36) → novo titular registra na P-04 → C-11 acompanha. O registro do nível não troca o titular por si |
| Matrícula (administrativo) | Ativa → inativa (interrompida ou concluída). A Jornada não é apagada                                                                                                                              |
| Evento de webhook          | Recebido → processado, descartado por duplicidade ou com falha reprocessável                                                                                                                      |
| Sincronização              | Em dia → em reconciliação → limitada (HTTP 429) → em dia                                                                                                                                          |
| Discussão do Conselho      | Em discussão → encerrada (CT-20). Reabertura: fora da V1.0, sem proibição institucional                                                                                                           |

## 4. Testes acrescentados

| Regra   | Teste                                                                                                                                                        |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Nível 3 | Registrar Nível 3 sem troca na C-14 não muda o titular nem as permissões; a troca na C-14 muda; histórico anterior preservado; novo titular registra na P-04 |
| PDV-03  | Responsável da matrícula aparece como financeiro; nenhum rótulo de responsável legal sem fonte validada                                                      |
| INT-01  | Sem rota de escrita; minimização; 429; duplicidade; fora de ordem; webhook não muda titularidade; credencial fora de logs e do navegador                     |
| D-PD-25 | Disciplina sem mapeamento não classifica a Jornada por idade nem por nome; fica para conferência. **Atualizada pelo adendo D-PD-25 de 03/12/2026** (`ADENDO_D-PD-25_CLASSIFICACAO_TRANSICAO_2026-12-03.md`): classificação inicial por matrícula (etapa IM explícita → KIDS; regular: 5–6 anos Base Musical, 7+ Formação Musical 7+), mapeamento disciplina → modalidade, transição só por decisão da Coordenação; vigência curricular com histórico (`vigencia_curricular`)                                                             |
