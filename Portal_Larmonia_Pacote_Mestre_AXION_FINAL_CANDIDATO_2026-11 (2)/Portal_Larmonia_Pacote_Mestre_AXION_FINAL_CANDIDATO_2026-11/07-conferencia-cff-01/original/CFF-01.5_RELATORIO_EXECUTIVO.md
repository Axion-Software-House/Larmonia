# CFF-01.5 · Relatório executivo de fechamento funcional

Data: 23/11/2026. Todas as contagens vêm das linhas da CFF-01.1 (123 linhas das 27 telas amarelas, mais 5 linhas da C-11 examinadas por dependência). Uma linha pode ter mais de uma classe.

## Respostas

| Nº  | Pergunta                                                       | Resposta                                                                                                                                                                                                                                                                                                                                                               |
| --- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | As 27 telas foram examinadas?                                  | **Sim.** As 27 telas amarelas do E3 v1.1 têm linhas próprias na matriz: 8 do professor, 9 da Coordenação e da Direção, 10 compartilhadas. A C-11 (vermelha) foi examinada só na relação com as amarelas                                                                                                                                                                |
| 2   | Comportamentos conferidos                                      | **123**                                                                                                                                                                                                                                                                                                                                                                |
| 3   | Com regra completa                                             | **72**. Destes, 64 dependem só de execução técnica da AXION. Os outros 8 dependem também de: validação jurídica para ativar (5), referência visual (2) e fornecedor (1)                                                                                                                                                                                                |
| 4   | Com lacuna                                                     | **51**                                                                                                                                                                                                                                                                                                                                                                 |
| 5   | Exigem decisão da Direção (A)                                  | **13 linhas**, que formam **7 decisões novas** (CFF-01.2, D1 a D7). Somam-se 2 atos já previstos: D-PD-07 e o ato PS-06 C1                                                                                                                                                                                                                                             |
| 6   | Exigem validação pedagógica (B)                                | **5 linhas**, mais 2 na relação com a C-11                                                                                                                                                                                                                                                                                                                             |
| 7   | Exigem validação jurídica (C)                                  | **3 linhas com lacuna**; ao todo, **8 linhas** dependem de validação jurídica para ativar                                                                                                                                                                                                                                                                              |
| 8   | Exclusivamente técnicas (só F)                                 | **7 linhas com lacuna**; F aparece em 99 linhas como execução                                                                                                                                                                                                                                                                                                          |
| 9   | Dependem de fornecedor (E)                                     | **1 linha com lacuna** (contatos dos responsáveis); 2 linhas no total                                                                                                                                                                                                                                                                                                  |
| 10  | Dependem de referência visual (D)                              | **24 linhas com lacuna** (16 das telas S); 26 no total                                                                                                                                                                                                                                                                                                                 |
| 11  | Há funcionalidade aprovada fora do Pacote Mestre?              | **Sim:** as cinco decisões do comando CFF-01 (3.1 a 3.5) e regras aprovadas, mas não incorporadas (classe G, 16 linhas). Exemplos: CF-04 no contrato ESC-23; "assumir" previsto no Guia original; categorias do Histórico de Ocorrências; impedimento simultâneo; mudança do Mural para a P-07                                                                         |
| 12  | Há regra contraditória?                                        | **Sim, duas de identificação:** D-PD-08 (a matriz oficial trata do campo da C-09; a decisão recente, das condições de participação) e o caso já corrigido da D-PD-19. **Duas entre regra e protótipo, com impacto funcional:** disponibilidade sem destinatário na Coordenação (DIV-04) e responsável em texto livre (DIV-03). Outras divergências estão na CFF-01.4   |
| 13  | O que falta para a AXION implementar sem reconstruir decisões? | (1) As 7 decisões da CFF-01.2. (2) Incorporar as 16 regras da classe G ao pacote no comando consolidado. (3) Validações pedagógicas B1 a B4 antes de implementar Singular, MISA e nivelamento. (4) Validação jurídica antes de ativar os fluxos sensíveis. (5) Referências visuais das telas S e dos controles novos. Com isso, a AXION tem regra para todas as linhas |

## Parecer

A conferência encontrou:

- **sete decisões novas e localizadas**;
- **dezesseis regras aprovadas que precisam entrar na documentação**.

**Nenhuma funcionalidade aprovada foi perdida.** Os riscos de simplificação indevida estão identificados:

- disponibilidade sem destinatário;
- responsável em texto livre;
- campo único da C-09.

O Pacote Mestre não foi alterado. A atualização fica para o comando consolidado, depois da análise institucional da CFF-01.

## Entregáveis

| Documento | Conteúdo                                                        |
| --------- | --------------------------------------------------------------- |
| CFF-01.1  | Matriz com 128 linhas (123 das telas amarelas, 5 da C-11)       |
| CFF-01.2  | 7 decisões, cada uma com alternativas e recomendação            |
| CFF-01.3  | Validações pedagógicas, jurídicas, técnicas, externas e visuais |
| CFF-01.4  | 14 divergências e a verificação do Mural do Professor           |
| CFF-01.5  | Este relatório                                                  |
