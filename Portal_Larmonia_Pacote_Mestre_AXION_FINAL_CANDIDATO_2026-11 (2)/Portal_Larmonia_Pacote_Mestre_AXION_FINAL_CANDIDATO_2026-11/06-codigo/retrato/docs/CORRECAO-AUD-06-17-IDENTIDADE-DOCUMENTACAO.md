# Correção 4 · Identidade da pessoa e consolidação documental (AUD-06, AUD-17 e conferência final do AUD-18)

Data: 09/11/2026. Base: commit `bd8018f` (tag `correcao-temporal-2026-11-07`, Correção 3 aprovada).

Marcos preservados no histórico:

- `6f320be`: Correção 2;
- `21789c1`: Correção 1;
- `966507d`: consolidação P + C.

Princípio: **nome igual não comprova identidade.** Uma pessoa pode ter várias Jornadas, e duas pessoas diferentes podem ter o mesmo nome.

## 1. Diagnóstico do AUD-06

A P-13 (Linha do tempo) oferecia o seletor "Outra jornada desta pessoa" com as Jornadas de mesmo nome:

```ts
people.filter((x) => x.name === p.name && !x.other && x.id !== p.id)
```

Duas pessoas homônimas seriam apresentadas como a mesma pessoa. Duas Jornadas da mesma pessoa com grafia diferente não seriam relacionadas.

## 2. Causa

A P-13 tinha uma regra própria, anterior à regra de identidade adotada na C-04 e na C-05 (`personKey`) e reutilizada pela C-14 (`otherJourneys`).

## 3. Regra de identidade utilizada

A regra compartilhada já existente:

- **`personKey(p)`, em `src/domain/people.ts`:** devolve `p.personRef` quando existe; senão, `"jornada:" + p.id`. Esse fallback é exclusivo da própria Jornada, então não agrupa homônimos nem Jornadas sem identificador.
- **`otherJourneys(p, journeys = people)`, em `src/domain/transitions.ts`:** devolve as Jornadas com a mesma `personKey`, exceto a própria. Ganhou só o parâmetro opcional `journeys` (padrão: o catálogo), para os testes; o comportamento na C-14 não mudou.

Nenhum segundo sistema de identidade foi criado. Identidade não é inferida por nome, idade, professor, instrumento, modalidade, núcleo ou semelhança de registros. Nenhum identificador foi inventado.

## 4. Arquivos modificados

| Arquivo | Alteração |
| --- | --- |
| `src/features/professor/timeline-view.tsx` | O seletor usa `otherJourneys(p).filter((x) => !x.other)`. Jornadas de outra carteira (`other`) continuam fora, como antes. Saiu a importação de `people`, que ficou sem uso. |
| `src/domain/transitions.ts` | `otherJourneys` com o parâmetro opcional `journeys`. |
| `tools/verify_identity.cjs` (novo) e `package.json` | Teste de função e renderização da P-13, incluído em `npm test`. |
| `docs/PENDENCIAS_CONSOLIDADAS.md` (passa a ser versionado) | AUD-17: ver §11. |
| `docs/ACOMPANHAMENTO-AUDITORIA-P-C.md` | Situação dos achados. |
| `docs/CORRECAO-AUD-06-17-IDENTIDADE-DOCUMENTACAO.md` | Este documento. |

Não houve mudança de CSS, Design System, layout, titularidade, referência temporal, permissões, cadastro docente ou dados.

## 5. Comportamento anterior

O seletor da P-13 relacionava Jornadas pelo nome:

- homônimos com identificadores diferentes eram oferecidos como a mesma pessoa;
- Jornadas sem identificador e com o mesmo nome também;
- Jornadas com o mesmo `personRef` e grafia diferente não eram relacionadas.

## 6. Comportamento posterior

A P-13 relaciona só Jornadas com o mesmo identificador explícito:

- **Sem `personRef`:** nenhuma relação.
- **Navegação:** o seletor continua abrindo a P-13 da Jornada escolhida (`hrefFor("P-13", { j })`).
- **Base de demonstração:** o único par da mesma pessoa é Helena · Violino e Helena · Canto, e Canto é de outra carteira. A P-13 continua sem seletor em todas as Jornadas, como antes, e a regressão de pixels confirma que não houve diferença visual.

## 7. Cenários testados

Verificações de função e renderização da P-13 estão em `tools/verify_identity.cjs`, com 28 verificações. O QA de navegador está em `qa_identidade.py`, a 1280 e 390 px.

| Cenário | Resultado | Onde |
| --- | --- | --- |
| 1 · Mesma pessoa, duas modalidades | Relacionadas; o seletor oferece a outra e abre `?j=` dela; os históricos ficam independentes | Função e render. No navegador: C-05 por pessoa (Helena, 2 Jornadas) |
| 2 · Homônimos com identificadores distintos | Não relacionados | Função e render |
| 3 · Sem identificador | Nada agrupado; `personKey` = `jornada:<id>` | Função e render. No navegador: C-05 com uma Jornada só |
| 4 · Grafias diferentes, mesmo identificador | Relacionadas pelo identificador. A divergência de grafia é questão cadastral e não foi corrigida | Função e render |
| 5 · Mesma pessoa, professores diferentes | Titularidades independentes | Função. No navegador: C-05 com a semente c14 |
| 6 · Jornada transferida | O vínculo permanece; a troca em Violino não muda Canto; o histórico da transferência fica íntegro | Função, render e navegador (C-05 e C-14 com a semente c14) |
| 7 · Homônimos na mesma modalidade | Não relacionados; `journeyLabel` distingue as Jornadas | Função e render |
| 8 · Jornada de outra carteira | A identidade é reconhecida, mas a P-13 não a oferece e ela não entra na carteira ativa | Função, render e navegador |

O `verify_identity.cjs` também foi executado contra o código anterior (`bd8018f`). A P-13 falhou nos cenários 2, 3, 4 e 7, o que mostra que o teste detecta o problema (`evidencias-correcao-4/logs/verify_identity-codigo-anterior.txt`).

**Limitação de reprodução:** a base de demonstração não tem homônimos nem um par da mesma pessoa dentro da carteira. Esses cenários não foram montados no navegador, porque as pessoas vêm do código e isso exigiria alterar os dados. Foram cobertos com a P-13 renderizada em React, com Jornadas fictícias acrescentadas ao catálogo só na memória do teste.

## 8. Preservação das Jornadas

Cada Jornada continua com o próprio histórico, Momento Atual, registros e titularidade. O vínculo de identidade só determina o que o seletor da P-13 e a C-05 por pessoa apresentam. Nenhuma Jornada é reativada ou incluída na carteira por compartilhar a pessoa.

## 9. Preservação da titularidade (Correção 2)

`currentTeacher`, `teacherOn` e `responsibility.ts` não foram alterados.

- **QA:** `qa_titularidade.py` e `tools/verify_titularity.cjs` passam.
- **Cenários 5 e 6:** confirmam que a identidade não combina carteiras nem transfere responsabilidades.

A referência temporal (Correção 3) também não foi alterada: `qa_temporal.py` e `tools/verify_temporal.cjs` passam.

## 10. Preservação do histórico

- **Leitura:** a P-13 só lê dados. `verify_identity.cjs` confere que renderizá-la não altera o estado.
- **Navegador:** o QA não gravou nada.
- **Autoria e versões:** nenhuma autoria, data ou versão foi alterada.

## 11. Atualização das pendências (AUD-17)

`PENDENCIAS_CONSOLIDADAS.md`, que vinha só no pacote consolidado, passou a ser versionado em `docs/`.

- **Texto original:** mantido.
- **Notas:** os itens com mudança de situação receberam uma nota datada com origem, correção, commit, data, evidência e limitações.
- **Quadro-resumo:** na seção 7 do próprio documento.

| Item | Situação registrada |
| --- | --- |
| 1.1 Referência de data | Resolvida na Correção 3 (`bd8018f`) |
| 1.2 Momento Atual | Resolvida em `97b9b19` (03/11/2026); documentação estava desatualizada |
| 1.3 Professor na Jornada completa | Resolvida em `97b9b19`; P-03 corrigida na Correção 2 |
| 2.1 Sem servidor | Aberta (AUD-15); a exportação integral foi retirada na Correção 1 |
| 3.2 P-13 pela regra antiga | P-13 corrigida nesta etapa; identificador administrativo continua aberto |
| 5.3 `qa_p04_06` | Aberta, fora do escopo |
| 5.4 QA dependente da data | Resolvida para a C-02 (Correção 3); AUD-16 aberto |
| 5.8 Documento citado e ausente | Aberta (AUD-19) |

Em `ACOMPANHAMENTO-AUDITORIA-P-C.md`:

- **AUD-04 e AUD-05:** passam a "Aprovado" (Correção 3).
- **AUD-06 e AUD-17:** passam a "Corrigido no protótipo, aguardando aprovação".
- **AUD-18:** recebe o registro da conferência final.

Os relatórios da auditoria não foram reescritos.

## 12. Conferência final do AUD-18

Foram conferidos os quatro testes revistos na Correção 2:

- `qa_c11.py` (86 verificações);
- `qa_c08.py` (105, incluindo as duas da Correção 3 sobre a data);
- `qa_p10_12.py` (33);
- `qa_p13_15.py` (54).

Resultado da conferência:

- Continuam aprovados no QA completo desta etapa.
- Representam as regras atuais: titular recebe; ex-titular e substituto não recebem as pendências da Jornada; P-13 sem atalho para a P-12 quando a orientação não está lá. Os ajustes de data da Correção 3 também estão refletidos.
- As revisões das Correções 2 e 3 (`qa_c02_c03`, `qa_c06_c07`, `qa_c09`, `qa_c13`) mantêm as verificações originais nos cenários em que elas valem.
- Não foi encontrada nova expectativa incorreta.
- Nenhum teste foi reescrito nesta etapa.

## 13. Limitações restantes

- **`personRef`:** só existe onde a demonstração o declarou (Helena). As demais Jornadas ficam cada uma como uma pessoa própria até o Emusys fornecer o identificador.
- **Grafia diferente:** é tratada como questão cadastral, sem correção automática.
- **Professor:** continua identificado pelo nome (AUD-20).
- **Seletor da P-13:** mantém a exclusão das Jornadas de outra carteira. A visibilidade por titularidade e o acesso por URL pertencem ao AUD-07.

## 14. Dependências do Emusys e do backend

Dependem de integração e de servidor:

- identificador administrativo da pessoa e da Jornada;
- conciliação cadastral;
- cadastro docente;
- autenticação e autorização (AUD-07, AUD-15);
- armazenamento seguro.

Esta correção não declara resolvida a identificação administrativa: ela usa os identificadores explícitos disponíveis no protótipo.
