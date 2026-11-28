# Correção 2 · Titularidade única e continuidade da Jornada (AUD-01, AUD-02, AUD-03 e AUD-18 relacionado)

Data: 07/11/2026. Base: commit `21789c1` (tag `correcao-aud23-2026-11-07`, Correção 1 aprovada). Marco P + C preservado: `966507d` (tag `stitch-c14-2026-11-05`).

Princípio: **titularidade atual ≠ autoria histórica.** A Jornada pertence ao percurso do aluno. A troca definitiva muda o responsável atual sem apagar a história, e a substituição permite uma atuação delimitada sem transferir a titularidade.

## 1. Problemas originais

| Achado | Problema |
| --- | --- |
| AUD-01 | Depois de uma troca definitiva, a P-02 e a C-04 tiravam a Jornada da carteira do professor anterior, mas a P-01, a P-11, a P-12 e a P-18 continuavam mostrando a ele pendências, aulas e orientações dessa Jornada. O mesmo acontecia com Jornadas de outros titulares: a professora da demonstração recebia todas. |
| AUD-02 | A P-19 (`plannable()`) tinha regra própria (`coordination.teachers`, cadastro, professora da demonstração). Uma troca registrada só na C-14 deixava o professor anterior planejar aulas da Jornada transferida. |
| AUD-03 | O cabeçalho da P-03 tinha o texto fixo "Prof(a) Marina Alves" em qualquer Jornada. |
| AUD-18 | Testes de navegador exigiam que a professora recebesse pendências e orientações de Jornadas de outros titulares (`qa_c11.py`, `qa_c08.py`, `qa_p10_12.py`, `qa_p13_15.py`). |

## 2. Causas

- `attention()` (`domain/selectors.ts`) é a fonte de pendências de uma Jornada e não decide de quem é cada item. A P-01, a P-11, a P-18 e os cartões de aula a chamavam com todas as pessoas e todas as ocorrências. A C-14 também a usa (`pendingFor`) e precisa continuar sem filtro por professor.
- A P-18 lia `schedule(state, occurrences)` inteiro, sem considerar quem conduz cada aula.
- A P-12 listava todos os pedidos com orientação.
- A P-19 repetia uma regra de titularidade própria.
- A P-03 tinha um nome fixo no código.

## 3. Regra única e funções compartilhadas

Não há segunda regra de titularidade. A regra de `domain/people.ts` foi generalizada para uma data, e as telas P passaram a usar funções puras de leitura em `domain/responsibility.ts`, que não gravam nada.

| Função | Arquivo | O que faz |
| --- | --- | --- |
| `teacherOn(state, jornada, data)` | `people.ts` | Titular da Jornada numa data (ver detalhe abaixo). |
| `currentTeacher(state, jornada)` | `people.ts` | `teacherOn(…, today)`. Resultado idêntico à regra anterior em todas as 24 sementes de QA e na base (verificado em 500 combinações de semente e Jornada). |
| `lessonMembersFor` / `teacherAgenda` | `responsibility.ts` | Quem conduz cada aula (ver detalhe abaixo). |
| `teacherAttention` | `responsibility.ts` | Mesma fonte `attention()`. O registro de aula vem da agenda do professor; os demais itens só quando a Jornada é dele hoje. |
| `supportVisibleTo` | `responsibility.ts` | P-12: pedidos da Jornada sob a titularidade do professor; os encerrados de que ele participou ficam como histórico. |
| `lessonTeachers`, `substitutionFor`, `ownsJourney` | `responsibility.ts` | Leituras auxiliares, usadas também nos testes. |

**Como `teacherOn` decide**, em ordem:

1. a última troca definitiva com início até a data;
2. antes da primeira troca já em vigor, o titular anterior a ela;
3. sem troca em vigor, o registro da Coordenação, depois o cadastro e por fim a professora da demonstração.

**Como `teacherAgenda` atribui cada aula:**

- havendo substituição em vigor que cubra a aula, ela fica com o substituto;
- se a aula vem marcada como substituição na própria agenda de demonstração, fica com a professora da demonstração;
- nos demais casos, fica com o titular de cada participante na data da aula;
- uma aula já registrada continua também de quem a registrou;
- em dupla ou turma, ficam só os participantes do professor, o mesmo critério da P-02.

### Natureza de cada pendência

Cada tipo foi examinado pela origem; não há regra única de transferência.

| Item | Natureza | Fica com |
| --- | --- | --- |
| Registro de aula pendente | Da aula: responsabilidade de quem a conduziu | Quem conduziu a aula na data dela: o titular naquela data, ou o substituto |
| Responder ou complementar orientação de apoio (P-06) | Da Jornada: continuidade do acompanhamento | Titular atual |
| Nova orientação (apoio, Singular) e nova orientação pedagógica | Da Jornada | Titular atual |
| Ajustar relatório (P-09) | Da Jornada: relatório único da Jornada | Titular atual |
| Mapa: avaliação ou exceção (P-08) | Da Jornada | Titular atual |
| Revisar Momento Atual (P-05) | Da Jornada | Titular atual |
| Repertório do Recital (P-07) | Da Jornada | Titular atual |
| Tarefas de ciclo (C-06) | Da Jornada (`pid`) | Titular atual |

Assim:

- **Sem duplicação:** nada é duplicado; cada item aparece para um único responsável.
- **Pendência anterior à troca:** não é encerrada por causa da troca. Se for da Jornada, passa ao titular atual. Se for do registro de uma aula dada antes da troca, continua com quem a deu.
- **Conclusão:** cada pendência continua sendo concluída pelo fluxo de origem. Não existe botão genérico de resolução.

## 4. Arquivos alterados

| Arquivo | Alteração |
| --- | --- |
| `src/domain/people.ts` | `teacherOn` e `currentTeacher` como titular na data de referência. |
| `src/domain/responsibility.ts` (novo) | Funções da seção 3. |
| `src/features/professor/overview.tsx` (P-01) | Pendências, aulas de hoje e contagens pelo professor. |
| `src/features/professor/pending-view.tsx` (P-11) | `teacherAttention`. |
| `src/features/professor/agenda-view.tsx` (P-18) | `teacherAgenda`. |
| `src/components/organisms/agenda-list.tsx` | `lessonAttention` (cartões de aula de P-01, P-02 e P-18) só com o que é do professor. |
| `src/features/professor/orientations-view.tsx` (P-12) | `supportVisibleTo`. |
| `src/features/professor/planning.tsx` (P-19) | `plannable()` usa `teacherOn` na data da aula (AUD-02). |
| `src/features/professor/journey.tsx` (P-03) | Cabeçalho com `currentTeacher`; sem nome, "Professor não informado nesta base" (mesmo texto da Coordenação). O aviso de pedido de apoio só diz "Há um retorno da coordenação para você" e "Aguarda seu retorno" ao titular atual; para os demais, "Aguardando o professor titular" e "Aguarda o professor titular". |
| `src/features/professor/roster.tsx` (P-02) | Contagem de pendências pela mesma `teacherAttention`, para coincidir com a P-11. A carteira já usava a regra única e não mudou. |
| `src/features/professor/timeline-view.tsx` (P-13) | Efeito indireto inevitável: o atalho "Abrir orientação na P-12" só aparece quando a orientação está na P-12 do professor. O evento continua consultável e o atalho para a P-06 permanece. O agrupamento por nome (AUD-06) não foi alterado. |
| `tools/verify_titularity.cjs` (novo) e `package.json` | Teste das funções puras, incluído em `npm test`. |
| `docs/CORRECAO-AUD-01-02-03-TITULARIDADE.md`, `docs/ACOMPANHAMENTO-AUDITORIA-P-C.md` | Documentação. |

As telas C não foram alteradas: C-04, C-05 e C-14 já usavam `currentTeacher`, cujo resultado é o mesmo de antes. Também não mudaram CSS, Design System, nomenclaturas, modelos de dados, rotas e permissões.

## 5. Comportamento antes e depois

| Situação | Antes | Depois |
| --- | --- | --- |
| Troca definitiva em vigor (Helena · Violino para outro professor) | P-01, P-11, P-12 e P-18 do ex-titular com pendências, orientações e aulas de Helena; P-03 com "Prof(a) Marina Alves" | Ex-titular sem pendências da Jornada, sem orientações ativas e sem aulas posteriores à troca. Mantém o registro pendente da aula que deu antes da troca e o vínculo encerrado na P-02. P-03 mostra o novo titular. |
| Troca só no histórico da C-14 | P-19 permitia planejar (AUD-02) | P-19: "Não há aulas futuras na agenda para planejar." |
| Troca programada | P-18 com aulas posteriores à data | Até a data, tudo com o titular atual. A aula posterior à data já aparece sem Helena. |
| Substituição de outro professor numa aula da titular | A aula aparecia na agenda da titular como "Aula de substituição" | A aula fica com o substituto; a titular mantém a Jornada e as pendências dela. |
| A professora substitui outro titular | Recebia também as pendências da Jornada | Recebe só a aula autorizada (P-18 e P-10), sem a Jornada nem a P-19. |
| Jornada de outro titular | P-11 e P-01 listavam pendências de todas as Jornadas | Só as Jornadas da professora. |
| Dupla com titulares diferentes | Dupla inteira | Só os participantes da professora, sem duplicar ninguém. |

## 6. Cenários testados

Os cenários usam dados fictícios. Os testes de função estão em `tools/verify_titularity.cjs`, com 75 verificações dos 8 cenários; o QA de navegador está em `qa-navegador/qa_titularidade.py`, a 1280 e 390 px.

| Cenário | Função | Navegador |
| --- | --- | --- |
| 1 · Sem troca | Sim | Sim |
| 2 · Troca definitiva efetiva (com `coordination.teachers`) | Sim | Sim |
| 2b · Novo titular recebe a Jornada (Luiza, de André para a professora) | Sim | Sim |
| 3 · Troca programada | Sim | Sim |
| 4 · Troca só no histórico de transições | Sim | Sim |
| 5 · Substituição temporária (de outro professor e pela professora) | Sim | Sim |
| 6 · Trocas sucessivas | Sim | Sim |
| 7 · Mesma pessoa, duas modalidades | Sim | Parcial (C-05 por pessoa) |
| 8 · Homônimos | Sim | Não: a base não tem homônimos, e as pessoas vêm do código |
| Jornada de outro titular | Sim | Sim |

**Agenda (P-18):** foram verificadas aulas antes da troca, no dia da troca, depois da troca, dentro e depois de uma substituição, aula cancelada e aula já realizada e registrada.

## 7. Impacto em P e C

- **P-01, P-11, P-12, P-18 e P-19:** mostram só o que é do professor.
- **P-03:** mostra o titular correto.
- **P-02:** a contagem de pendências agora coincide com a P-11.
- **P-13:** o atalho para a P-12 aparece só quando a orientação está nela.
- **C-04, C-05 e C-14:** sem mudança; o QA de C passa sem alteração.

Regressão de pixels contra o build `21789c1`:

| Estado | Resultado |
| --- | --- |
| Base da demonstração (sem mudança funcional) | 98 de 98 capturas idênticas |
| Semente `qa-state-c14.json` | Diferem só P-01, P-02 (1280 px, contagem), P-03 (nome), P-11, P-12, P-13 (atalho) e P-18; todas as telas C e as demais P ficaram idênticas |

## 8. Preservação do histórico

- As funções novas só leem.
- `verify_titularity.cjs` confere que o estado não muda depois das leituras.
- `qa_titularidade.py` confere que aulas, pedidos, Momento Atual, mapas, indicações, inconsistências, transições, titularidade gravada, relatórios, planos e Singular continuam iguais depois de percorrer as telas.
- A autoria das aulas, dos pedidos, dos relatórios e dos planos não muda.
- O vínculo encerrado e o histórico de titulares (`teacherHistory`, C-14) continuam disponíveis.

## 9. Ajustes do AUD-18

Os testes não foram alterados só para passar. A regra foi corrigida primeiro. Cada teste afetado manteve a verificação original no cenário em que ela é válida (professora titular) e ganhou a verificação da regra correta. Nenhuma verificação foi removida.

| Teste | Antes | Motivo | Agora | Verificações |
| --- | --- | --- | --- | --- |
| `qa_c11.py` | A professora (ex-titular de Helena desde 01/09) recebia em P-12, P-11 e P-01 a orientação do Singular de Helena. A substituta recebia a orientação nova de Ana (titular: Larissa). | Contrário à titularidade da C-14 | Como ex-titular, nada de Helena em P-12, P-11 e P-01, e a P-03 com o titular atual. Depois, uma nova troca definitiva de volta à professora (só na sessão de teste, com o histórico preservado): Helena aparece em P-12, P-11 e P-01 sem informação restrita, e a P-12 mostra o plano compartilhado. Para Ana, a orientação não aparece para outra professora e aparece quando ela é a titular. | 77 → 86 |
| `qa_c08.py` | A professora recebia a devolução do mapa de Bruno (titular: Clara Antunes) | Idem | Não recebe como não titular; recebe como titular. | 103 → 104 |
| `qa_p10_12.py` | A substituta de Helena recebia "Ajustar relatório" e a orientação da Jornada | Substituição não transfere a Jornada | A substituta não recebe relatório nem orientação. Depois, como titular, o fluxo original de P-11 e P-12 segue igual. | 31 → 33 |
| `qa_p13_15.py` | O atalho da P-13 para a P-12 abria o caso da Jornada de outra titular | A P-12 só lista as orientações das Jornadas da professora | Como substituta, o evento fica sem atalho para a P-12 (e mantém o atalho da P-06). Depois, como titular, o atalho abre o mesmo caso e a volta preserva a posição. | 53 → 54 |

Os diffs completos estão em `evidencias-correcao-2/resultados/diff-*.txt` do pacote.

## 10. Limitações restantes

- **Uma professora na área P:** a área P só mostra a professora da demonstração (`author`). O que o novo titular recebe foi comprovado por função para qualquer professor e, no navegador, pelo cenário em que a professora recebe a Jornada (Luiza).
- **AUD-07:** as telas P ainda abrem Jornadas de outro titular pelo endereço. A P-03 agora identifica o titular correto e não pede o retorno ao ex-titular, mas não bloqueia o acesso: os botões "Registrar aula", "Planejar aula" e "Pedir apoio" continuam visíveis. A P-19 responde que não há aulas a planejar.
- **AUD-04, AUD-05 e AUD-06:** abertos. A data de referência continua `today` (14/09/2026). A P-18 ainda grava o dia escolhido. A P-13 ainda agrupa por nome.
- **P-04:** registrar uma dupla mostra todos os participantes da ocorrência, mesmo que a agenda mostre só os da professora (fora do escopo).
- **P-13:** o estado "Próximo passo com você" de um pedido continua calculado sem olhar a titularidade (fora do escopo; só o atalho foi ajustado).
- **Leitura diária da titularidade:** para Jornadas sem troca em vigor, `coordination.teachers` vale para todas as datas. Não guarda histórico próprio; quem guarda o histórico são as transições da C-14.

## 11. Segurança

Esta correção organiza o que cada professor vê. Ela não protege dados: não há autenticação nem autorização no servidor, a sessão continua em texto puro no navegador, e o acesso a Jornadas de outro titular pelo endereço continua possível (AUD-07, AUD-15). A Correção 1 foi preservada: `tests/aud23-export.test.ts` e `qa_aud23.py` passam.
