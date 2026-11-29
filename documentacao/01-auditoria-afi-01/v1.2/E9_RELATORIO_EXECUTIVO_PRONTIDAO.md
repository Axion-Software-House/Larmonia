# AFI-01 · E9 · Relatório executivo de prontidão (versão 1.2)

Versão 1.2 (23/11/2026, Comando de Consolidação Final). As versões 1.0 e 1.1 estão preservadas.

## 1. Parecer

**O pacote descreve o funcionamento da V1.0 o suficiente para a AXION implementar sem reconstruir conversas, com dependências identificadas.** Não há lacuna vermelha: o Nível 3 do Singular, último vermelho da v1.1, foi decidido (3.1 e D4).

**Ressalvas:**

- **Oito pontos acessórios (P-R1 a P-R8)** não estão definidos. Seis são da Direção, um da Coordenação e um de texto visual. Nenhum impede especificar o comportamento principal da funcionalidade. Cada um bloqueia só o comportamento que descreve, e a AXION não deve implementá-lo antes da decisão.
- **Validações obrigatórias continuam pendentes:**
  - pedagógica: D-PD-19 e Nível 3, MISA, nomes dos níveis, MIL;
  - jurídica: fluxos sensíveis, condição para ativá-los;
  - visual: telas S e 15 controles novos;
  - externa: Emusys.
- **Nenhuma funcionalidade da V1.0 está implementada operacionalmente.** O Portal é protótipo no navegador. A F1.2 aguarda a validação da AXION. A F1.3 não está autorizada.

O pacote é **FINAL_CANDIDATO**: a aprovação é da Direção. O sistema não está homologado.

## 2. Critério de encerramento do comando (seção 14)

| Nº  | Condição                                   | Situação | Evidência                                                |
| --- | ------------------------------------------ | -------- | -------------------------------------------------------- |
| 1   | 12 decisões incorporadas                   | Cumprida | E4A: 12 de 12                                            |
| 2   | Requisitos funcionais afetados atualizados | Cumprida | CT (16 contratos); E1 v1.2, seção 3 (substituições)      |
| 3   | Permissões coerentes                       | Cumprida | E5 v1.2 (matriz consolidada); E2 v1.2, seção 4           |
| 4   | Divergências da CFF-01 classificadas       | Cumprida | CFF-01.6, seção 4 (14 de 14)                             |
| 5   | Matriz de rastreabilidade atualizada       | Cumprida | E4 v1.2; E4A                                             |
| 6   | Pendências atribuídas                      | Cumprida | E8 v1.2 (28 itens, 6 responsáveis)                       |
| 7   | Critérios de aceite identificados          | Cumprida | CT (pergunta 13 de cada contrato); E4A; E7 v1.2, seção 3 |
| 8   | Referências visuais inventariadas          | Cumprida | E6 v1.2                                                  |
| 9   | Estado técnico representado                | Cumprida | E7 v1.2, seção 1                                         |
| 10  | Pacote candidato gerado e verificado       | Cumprida | E10 v1.2; `MANIFESTO-SHA256.txt`; soma do arquivo final  |

## 3. Completude funcional (seção 8 do comando)

| Item                                             | Resultado                                                                                      |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Contratos com as 14 perguntas respondidas        | 16 de 16 (15 operações e 1 procedimento)                                                       |
| Contratos sem ponto aberto                       | 8 (CT-01, CT-04, CT-07, CT-08, CT-10, CT-13, CT-14, PROC-01)                                   |
| Contratos com resposta que remete a ponto aberto | 8 (CT-02 P-R2; CT-03 e CT-05 P-R3; CT-06 P-R4; CT-09 P-R8; CT-11 P-R1; CT-12 P-R6; CT-15 P-R5) |

Um contrato com ponto aberto **não é dado como completo** naquele comportamento. O restante do contrato está completo.

## 4. Contagens

| Item                                              | Quantidade                                                                                                 |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Decisões incorporadas                             | 12 (5 anteriores à CFF-01 e 7 da CFF-01)                                                                   |
| Comportamentos conferidos na CFF-01               | 123 nas telas amarelas, mais 5 da C-11                                                                     |
| Linhas com lacuna conferidas de novo              | 51 (mais 5 da C-11)                                                                                        |
| Linhas com lacuna fechadas, total ou parcialmente | 25 (9 só técnicas, 12 com dependência, 1 com ponto de confirmação, 3 com ponto aberto)                     |
| Linhas sem mudança ou só técnicas                 | 24 (18 sem mudança, 6 técnicas)                                                                            |
| Linhas ainda abertas                              | 2 (DV-10: P-R7)                                                                                            |
| Linhas completas complementadas                   | 21, nenhuma passou a ter lacuna                                                                            |
| Divergências classificadas                        | 14: 2 resolvidas documentalmente; 10 com regra definida e implementação pendente; 1 pedagógica; 1 jurídica |
| Regras da classe G incorporadas                   | 16 de 16                                                                                                   |

## 5. Telas

| Cor          | v1.1     | v1.2   |
| ------------ | -------- | ------ |
| Verde        | 18       | **17** |
| Amarelo      | 27       | **29** |
| Vermelho     | 1 (C-11) | **0**  |
| Fora da V1.0 | 19       | 19     |

Mudanças: **C-11** de vermelho para amarelo (3.1 e D4; validação pedagógica pendente). **P-04** de verde para amarelo (a D4 acrescentou o registro do especializado, sem tela indicada: P-R8). Nenhuma tela passou a verde só por decisão aprovada. Detalhes no E3 v1.2.

## 6. O que a AXION pode fazer sem nova decisão

- Validar a F1.2.
- F1.3, **quando a Direção autorizar**.
- Política de acesso (F1.4) com as regras da D3, D6 e D7 e do vínculo do especializado.
- Modelagem das entidades propostas (EN-39 a EN-42).
- Contratos CT-01, CT-04, CT-07, CT-08, CT-10, CT-13, CT-14 e PROC-01.
- Nos demais contratos, tudo, exceto o comportamento ligado ao ponto aberto.
- Fluxos sensíveis com a chave desligada até a validação jurídica.

## 7. O que a Direção precisa decidir ou providenciar

1. Pontos P-R1, P-R2, P-R3, P-R4, P-R5, P-R8.
2. Ato PS-06 C1.
3. Referências visuais (telas S e 15 controles novos).
4. Encaminhar as validações à Coordenação Pedagógica e à assessoria jurídica.
5. Aprovar ou não o Pacote Mestre FINAL_CANDIDATO.
