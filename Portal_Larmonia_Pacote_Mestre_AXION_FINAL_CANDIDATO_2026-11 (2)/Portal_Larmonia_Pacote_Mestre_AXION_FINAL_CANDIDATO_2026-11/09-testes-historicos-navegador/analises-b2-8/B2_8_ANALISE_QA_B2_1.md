# B2.8 · Análise do qa_b2_1 (referência 95e2d34)

> **Versão reemitida** pela DB28-REG-01 (15/11/2026), conforme a autorização integral do B2.8 (seção 14). A versão original está em `b2-8-auditoria-original/B2_8_ANALISE_QA_B2_1.md`. Acréscimos: colunas "Impacto" e "Divergência nova?" para cada uma das 19 diferenças. O teste histórico não foi modificado; 35/54 não é tratado como aprovação integral de equivalência.

O `qa_b2_1.py` compara os mesmos fluxos no estado `95e2d34` (anterior ao B2.1) e no estado atual, campo a campo no estado gravado e linha a linha no texto das telas. Desde o B2.3 o resultado esperado é **35/54, com 19 diferenças previstas**. As diferenças nunca foram transformadas em igualdade.

No B2.8 as 19 diferenças foram reauditadas por um roteiro separado, `qa-navegador/auditoria-b2-8/auditoria_qa_b2_1.py`, que roda os fluxos nas duas versões e lista cada campo e cada linha que mudou. Saída integral: `evidencias-b2-8/qa_b2_1_auditoria.json`. Nenhum teste foi alterado.

## 1. Resultado

| Item | B2.7 | B2.8 |
| --- | --- | --- |
| Aprovações | 35/54 | 35/54 (ver `B2_8_REGRESSAO_FUNCIONAL.md`) |
| Diferenças | 19 previstas | as mesmas 19; nenhuma nova |
| Erros de console | nenhum | nenhum |

## 2. Diferenças, uma a uma

Coluna "Campos e linhas": o que o roteiro de auditoria encontrou no estado atual. Coluna "Origem": a decisão aprovada que explica a diferença.

| # | Verificação | Campos e linhas que mudaram | Origem | Classificação | Impacto | Divergência nova? |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | C-03 (Coordenação), estado | `expectsReply: true`, `replyTo: "coordenacao"` na orientação nova | B2.3, finalidade e destinatário (VIS-03) | Prevista | Nenhum negativo: campos novos da finalidade; nada removido | Não |
| 2 | C-03 (Direção atuando), estado | Os mesmos dois campos em duas orientações; origem Direção preservada | B2.3 | Prevista | Idem; origem Direção preservada | Não |
| 3 | D-02 pedido aberto, estado | Chave vazia "Providência solicitada à Coordenação" na decisão e na auditoria; `expectsReply`/`replyTo` | B2.2 (VIS-01) e B2.3 | Prevista | Nenhum: chave vazia sem efeito na tela; finalidade registrada | Não |
| 4 | D-02 pedido encerrado, estado | Idem; o pedido continua encerrado | B2.2 e B2.3 | Prevista | Idem; pedido continua encerrado | Não |
| 5 | C-08 cria pedido, estado | Situação "Em acompanhamento" para "Orientação disponível"; finalidade e destinatário; acumulados das linhas 1 a 4 | B2.3, harmonização da C-08 | Prevista | Situação passa a refletir a orientação emitida (comportamento aprovado) | Não |
| 6 | C-08 atualiza pedido, estado | Idem | B2.3 | Prevista | Idem | Não |
| 7 | C-08 (Direção atuando), estado | Idem, com origem Direção | B2.3 | Prevista | Idem, com origem Direção | Não |
| 8 | C-11 ajustar plano, estado | `origin` na versão do plano; texto da orientação composto pela DN-03; acumulados | B2.7 (origem) e DN-03 | Prevista | Rastreabilidade maior (origem); texto da orientação composto pela regra aprovada | Não |
| 9 | C-11 reabrir, estado | Idem (duas versões com `origin`) | B2.7 e DN-03 | Prevista | Idem | Não |
| 10 | C-11 ativar (Direção), estado | Idem (três versões com `origin`) | B2.7 e DN-03 | Prevista | Idem | Não |
| 11 | Situação dos pedidos preservada | Pedidos "Leitura pedagógica" em "Orientação disponível" | B2.3, harmonização da C-08 | Prevista | Situação coerente com a orientação disponível | Não |
| 12 | Tela C-02 | Contagem da fila 10 para 8 | B2.3, harmonização da C-08 | Prevista | Contagem da fila coerente com as situações | Não |
| 13 | Tela C-03 s4 | Linhas "Natureza: ..."; finalidade na orientação; escolha "Requer resposta" ou "Informativa" | B2.6 (natureza) e VIS-03 | Prevista | Mais informação de natureza e finalidade; página mais alta | Não |
| 14 | Tela C-03 s10 | "Orientação ao professor · Informativa"; natureza com "Direção · competência transversal"; campo "Motivo da reabertura" | VIS-03, B2.6 e B2.5 | Prevista | Idem, com motivo da reabertura | Não |
| 15 | Tela C-11 | "Retorno do professor ·" no retorno; nota "A Coordenação ou a Direção podem manter..."; nota da DN-03; "Origem: Coordenação"; linhas de natureza e "Competência não informada" | B2.7 e DN-03 | Prevista | Mais rastreabilidade no histórico do Singular | Não |
| 16 | Tela P-12 | Texto de abertura; "Informativa"; título "Orientação da Direção"; nota de pedido encerrado | VIS-03 | Prevista | Texto de abertura e situação da orientação mais explícitos | Não |
| 17 | Tela P-06 | "Orientação disponível"; "Mudanças no acompanhamento" e estratégias | B2.3 e DN-03 | Prevista | Situação e mudanças visíveis ao professor | Não |
| 18 | Tela P-13 | Ato "· Orientação pedagógica" no cabeçalho; finalidade e situação junto ao registro; "emitida em ... por ..." | VIS-03 (DV-05) e B2.6.1 (DB26-04) | Prevista | Data, autor e ato do último registro; ver V3 da P-13 | Não |
| 19 | Tela P-12 após retorno | Texto de abertura da P-12 (o fluxo de retorno em si não tem diferença de estado) | VIS-03 | Prevista | Texto de abertura atualizado | Não |

Trilha histórica completa por diferença: `etapa-b2/B2_3_AJUSTES_TESTES_EXISTENTES.md`, seção 5, e os relatórios de resultado do B2.4 ao B2.7, que registram as mesmas 19 diferenças a cada bloco.

## 3. Conclusões

1. Todas as 19 diferenças vêm de decisões aprovadas (VIS-01, VIS-03, DN-03, harmonização da C-08, B2.5, B2.6, B2.6.1 e B2.7). Nenhuma decorre de mudança não deliberada.
2. As verificações de equivalência dos gravadores (identificadores, origem, ordem, concorrência) continuam aprovadas.
3. O fluxo "retorno do professor pela P-12" não tem diferença de estado.
4. Os comportamentos novos têm suítes próprias aprovadas (`qa_b2_2` a `qa_b2_8`).

## 4. Recomendação

O `qa_b2_1` cumpriu sua função de comparar com o estado anterior ao B2.1, mas hoje mede a distância acumulada de sete blocos e não detecta regressões novas. Recomenda-se, com autorização específica, uma das alternativas:

- A. Manter como está, com o resultado esperado 35/54 documentado (situação atual).
- B. Congelar o `qa_b2_1` como registro histórico e passar a comparar a regressão integrada com `71796a1`, o que já é feito pela bateria (integração P, C e D e pixels).
- C. Atualizar a referência do `qa_b2_1` para `71796a1` (alteração de teste existente).

Recomendação: **B**, sem alterar o arquivo do teste nem remover verificações. Classificação no inventário: **P3** (B28-B21).

**Divergência nova:** nenhuma. A comparação linha a linha das 19 falhas do B2.8 com as do B2.7 resultou idêntica, e o roteiro de auditoria não encontrou campo ou linha sem decisão correspondente.
