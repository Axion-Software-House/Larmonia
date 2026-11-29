# AFI-01 · E7A · Modelo de dados e estados (versão 1.5)

Versão 1.5 (23/11/2026). **Complementa o E7A v1.4, que continua valendo.** Esta versão acrescenta só os ajustes do A-01 e da A-02. Nada foi implementado.

## 1. Ajustes de dados acrescentados

| Entidade                                 | Ajuste                                                                                                                                                                                                                                                                                                    | Decisão                     |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- |
| EN-23 Designação formal                  | Instrumento de designação excepcional: referência ao ato; pessoa designada (referência a usuário, sem dado nominal obrigatório no modelo técnico além da conta); competências autorizadas; situações de acionamento; limites; vigência; suplente e ordem; autoria e fundamento; versões com justificativa | A-01, arts. 7º a 10 e 13    |
| EN-18, EN-20, EN-35 (situação)           | Impedimentos com motivo, autoria, data e quem registrou ou declarou; situação "Decisão pendente de encaminhamento institucional"; acionamento (instrumento, autor, fundamento, data); desfecho (encaminhamento, fundamento, autor, data)                                                                  | A-01, arts. 5º, 6º, 10 e 11 |
| Concessão por objeto (política F1.4)     | Permissões técnicas da pessoa designada limitadas às competências do instrumento, à situação e à vigência                                                                                                                                                                                                 | A-01, arts. 7º, 9º e 10     |
| EN-21 Acompanhamento Singular (Conselho) | Discussão do Conselho: caso, recorte disponibilizado, responsável, participantes, contribuições versionadas, síntese, encaminhamentos, estado                                                                                                                                                             | GOV-04; A-02                |

## 2. Estados acrescentados

| Objeto                                   | Estados                                                                             | Transições e quem as faz                                                                                                                                                                          |
| ---------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Situação com as duas diretoras impedidas | Pendente de encaminhamento institucional → acionada → encerrada administrativamente | Acionar: integrante da Direção ou pessoa designada, só com instrumento válido (CT-21). Encerrar: mesmo grupo, só com encaminhamento válido. Sem instrumento ou designado apto: permanece pendente |
| Instrumento de designação                | Vigente; encerrado                                                                  | Integrante da Direção apta (CT-21); revisão versionada, nunca retroativa                                                                                                                          |
| Discussão do Conselho                    | Em discussão → encerrada                                                            | Abrir: coordenador responsável pela Jornada. Encerrar: coordenador responsável pela discussão, com síntese (CT-20). Reabertura não prevista                                                       |

## 3. Testes acrescentados

| Decisão | Teste de servidor                                                                                                                                                                                                                                                                           |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A-01    | Acionamento sem instrumento válido recusado; pessoa designada sem acesso fora da situação e da vigência; designada impedida: suplente ou recusa; desfecho sem encaminhamento recusado; nenhuma designação automática; registro administrativo feito por diretora impedida não muda o mérito |
| A-02    | Só o responsável encerra; síntese obrigatória; contribuição depois do encerramento recusada; acompanhamento, Jornada e titularidade inalterados                                                                                                                                             |
