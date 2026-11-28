# B2.7 · Resultados dos testes

Bateria integral sobre o **estado commitado** `71796a1` (cópia por `git archive`, build próprio). Referência funcional: `a3ac952` (B2.6.1). Dados fictícios.

## 1. Bateria integral

| Verificação | Resultado |
| --- | --- |
| `npx tsc --noEmit` | Aprovado |
| `npm test` | 145 de 145 testes de domínio (135 anteriores + 10 novos) e todas as verificações `verify_*` |
| `npm run test:legacy` | 4 de 4 grupos aprovados |
| `npm run build` | Aprovado |
| QA completo | 2.187 de 2.187 sem o `qa_p04_06`; `qa_p04_06` com 23 aprovações e a falha histórica conhecida. Total igual ao do B2.6.1 (2.210 aprovações) |
| Etapa A | `qa_a3` 11/11, `qa_a2` 45/45, `qa_a1` 25/25, `qa_a6` 41/41, `qa_a6_complemento` 7/7, `qa_a4` 38/38 |
| `qa_b2_1` (referência `95e2d34`) | 35/54, **as mesmas 19 diferenças previstas** (comparação linha a linha: idênticas) |
| B2.2 a B2.6.1 | `qa_b2_2` 63/63, `a11y_b2_2` 58/58, `qa_b2_3` 61/61, `a11y_b2_3` 103/103, `qa_dn03_singular` 96/96, `qa_b2_4` 69/69, `a11y_b2_4` 53/53, `qa_b2_5` 50/50, `a11y_b2_5` 51/51, `qa_b2_5_1` 50/50, `a11y_b2_5_1` 49/49, `qa_b2_6` 38/38, `a11y_b2_6` 59/59, `qa_b2_6_1` 64/64, `a11y_b2_6_1` 59/59 |
| **`qa_b2_7` / `a11y_b2_7` (novos)** | **66/66 / 37/37** |
| Cenários integrados P + C + D | 101/101 em `a3ac952` e em `71796a1`, 53 observações, idênticas (exceto identificador aleatório e carimbo de relógio) |
| axe (138 páginas, 1280 e 390 px) | Nenhuma violação |
| Regressão visual | Ver `B2_7_REGRESSAO_VISUAL.md` |

**Nenhum teste existente foi alterado.**

## 2. Testes acrescentados

### Domínio · `tests/singular-integration.test.ts` (10 testes)

Cenários 1 a 7, 10 a 22, 25, 28 a 33 e 35 a 38 no domínio: ativação com pedido vinculado por identificador; Direção com origem e competência próprias; versões antigas sem origem presumida; DN-03 (emissões e não emissões); finalidade e resposta vinculada; resposta, complemento e atualização sem alterar o plano; pedido encerrado sem encerrar o Singular e nova emissão em pedido novo, sem duplicação; encerramento do Singular sem emissão e sem encaminhamento; restritos fora do texto enviado; concorrência do histórico do pedido.

### Navegador · `qa_b2_7.py` (66 verificações) e `a11y_b2_7.py` (37)

| Cenários da autorização (seção 17) | Onde |
| --- | --- |
| 1 a 10, 19, 23, 33 · ativação pela Coordenação, vínculos, titular, especialista, finalidade sem pré-seleção, P-03 com os compartilháveis e sem restritos | `qa_b2_7.py` |
| 20 e negativo "resposta sem alteração do plano" | `qa_b2_7.py` |
| 16, 17 e negativo "atualização administrativa sem orientação" | `qa_b2_7.py` |
| 12, 6, 28, 18 · mudança de foco pela Direção, informativa | `qa_b2_7.py` |
| 13, 14, 15, 36, 37, 38 | `qa_b2_7.py` |
| 21, 22 e devolutivas identificadas na C-11 | `qa_b2_7.py` |
| 24, 25 · P-13, D-02, D-01 | `qa_b2_7.py` |
| 29, 31 e negativos de encerramento (pedido e Singular) | `qa_b2_7.py` |
| 30, 11 · encerramento e reabertura do Singular | `qa_b2_7.py` |
| 32 · DB26-01 no pedido vinculado ao Singular | `qa_b2_7.py` |
| 34 · P-19 privada (Luiza) | `qa_b2_7.py` |
| 33 · testes negativos de restritos em P-03, P-06, P-12, P-13, P-19 | `qa_b2_7.py` |
| 26, 27, 35 · troca de titular registrada na semente (Helena) | `qa_b2_7.py` |
| 39 · responsividade | `qa_b2_7.py` e `a11y_b2_7.py` |
| 40 · acessibilidade (axe em C-11, P-03, P-06, P-12, P-13, P-19, D-01, D-02, 1280 e 390 px) | `a11y_b2_7.py` |
| Negativo "nenhum encaminhamento institucional automático" | `qa_b2_7.py` e domínio |

Sementes: nenhuma alterada. Nova: `qa-state-b27.json` (estado final do `qa_b2_7.py`), usada pelo `a11y_b2_7.py`.
