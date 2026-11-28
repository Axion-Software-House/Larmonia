# B2.8 · Análise da falha histórica do qa_p04_06

> **Versão reemitida** pela DB28-REG-01 (15/11/2026), organizada pelas dez perguntas da autorização integral do B2.8 (seção 13). A versão original está em `b2-8-auditoria-original/B2_8_ANALISE_QA_P04_06.md`. Acréscimos explícitos: dependência de regra aprovada (pergunta 8) e correção mínima (pergunta 9). Os fatos não mudaram.

**Estado analisado:** `71796a1` (tag `etapa-b2-b27-2026-11-15`).

**Regras observadas:** nada foi corrigido e o teste não foi alterado (seção 13).

**Como a análise foi feita:** um roteiro separado, `qa-navegador/auditoria-b2-8/analise_qa_p04_06.py`, repete os passos do teste até a verificação e registra o que o navegador mostra. As saídas estão em:

- `evidencias-b2-8/bateria/b2-8/analise_qa_p04_06.json`;
- `evidencias-b2-8/p04_kicker.png`.

## 1. O cenário que falha

Registro de aula de Helena (ocorrência `p-a1`) na P-04. O registro é concluído e o teste verifica o sobretítulo `.lp-rec-kicker`.

Resultado: 23 aprovações e 1 falha. A mensagem de falha é "P-04 shows correction mode: CORREÇÃO · VERSÃO 2".

## 2. A expectativa original

A expectativa está na linha 47 de `qa_p04_06.py`:

```python
ok("versão 2" in kick, "P-04 shows correction mode: "+kick)
```

O teste espera encontrar a expressão "versão 2", em minúsculas, no texto exibido (`innerText`).

## 3. O comportamento atual

| Medição | Valor |
| --- | --- |
| Texto do elemento no DOM (`textContent`) | "Correção · versão 2" |
| Texto exibido (`innerText`) | "CORREÇÃO · VERSÃO 2" |
| `text-transform` aplicado | `uppercase` |
| Versão gravada do registro | 1 (o sobretítulo anuncia que a próxima correção será a versão 2) |
| Painel "Versões deste registro" | presente |

## 4. A origem histórica da divergência

A divergência existe desde a linha de base do QA de navegador. Ela está registrada em dois documentos:

- `qa-navegador/LEIA.md`;
- `documentacao/consolidacao-p-c-d-2026-11-10/RESULTADOS_TESTES_CONSOLIDACAO_P_C_D_2026-11-10.md`.

Todas as baterias da Etapa A e do B2.1 ao B2.8 repetem o mesmo resultado. Nenhum commit da B2 tocou o sobretítulo ou o seu CSS.

A causa é a seguinte: o `innerText` devolve o texto já transformado pelo CSS, e a comparação do teste diferencia maiúsculas de minúsculas.

## 5. Existe impacto funcional?

Não. O modo de correção é ativado, o registro é gravado com versão própria e o painel de versões aparece.

## 6. Existe impacto visual?

Não. O sobretítulo em caixa alta segue o padrão visual de todos os sobretítulos do portal, conforme a composição aprovada.

## 7. Há risco para a experiência do professor?

Não. O professor vê "CORREÇÃO · VERSÃO 2" e os leitores de tela leem o texto do DOM.

Não houve teste manual com leitor de tela (`B2_8_ACESSIBILIDADE.md`, 4.2).

## 8. Depende de uma regra já aprovada?

**Sim, em parte.**

- O comportamento do portal decorre de regras visuais aprovadas: a caixa alta dos sobretítulos faz parte da composição Stitch incorporada em `e099e59`.
- O versionamento de registros de aula segue a regra de histórico preservado (Governança, seção 3).
- A divergência está só na forma de comparar do teste. Nenhuma regra aprovada exige que o texto seja exibido em minúsculas.

Corrigir o portal para atender ao teste contrariaria a composição aprovada.

## 9. Qual seria a correção mínima?

A correção mínima é alterar uma única linha do teste, sem tocar no portal:

```python
ok("versão 2" in kick.lower(), "P-04 shows correction mode: "+kick)
```

Essa mudança mantém a intenção do teste (confirmar o modo de correção) e apenas ignora a caixa da letra.

Ela exige autorização específica, porque altera um teste histórico (seção 19). **Não foi executada.**

Alternativa equivalente: ler `textContent` em vez de `innerText`.

Opção não recomendada: remover o `uppercase` do sobretítulo. Seria uma alteração visual contrária à composição aprovada.

## 10. Qual é a sua prioridade?

**P3, melhoria posterior** (B28-P04). A divergência não compromete regra, experiência essencial nem homologação funcional.

Recomendação à Direção: autorizar a correção mínima da pergunta 9 em bloco futuro e registrar no histórico do teste que a mudança ajusta apenas a comparação de caixa.

Até lá, a falha permanece documentada.
