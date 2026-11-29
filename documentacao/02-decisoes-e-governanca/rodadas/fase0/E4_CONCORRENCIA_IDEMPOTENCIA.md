# Fase 0 · E4 · Concorrência e idempotência

Data: 17/11/2026. Arquivo: `tests/fase0/concorrencia.test.cjs` (10 executáveis e 4 pendentes como `todo`). Nenhum mecanismo de concorrência dependente de banco ou servidor foi implementado.

## 1. Mecanismos existentes conferidos

| Mecanismo         | Onde                                                         | Comportamento conferido                                                                                                          | Teste                                                                 |
| ----------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `assertVersion`   | `src/domain/records.ts` (JSON da versão lida contra a atual) | Recusa quando o registro mudou ou foi criado por outra sessão; aceita registro novo sem versão anterior                          | assertVersion (2 testes); ESC-27, ESC-30 e ESC-01 nos demais arquivos |
| `assertLogLength` | `src/domain/support.ts`                                      | Recusa retorno ou decisão quando o histórico do pedido mudou (`STALE_LOG`)                                                       | assertLogLength; 4 arquivos de teste existentes                       |
| `expectedEvents`  | `src/domain/forwarding.ts`                                   | Recusa ato sobre encaminhamento com contagem desatualizada (`STALE_FORWARDING`); a mesma decisão reaplicada não gera evento novo | expectedEvents                                                        |

Limite: os três funcionam sobre o estado de uma sessão de navegador. Não protegem duas pessoas em dispositivos diferentes, porque não há estado compartilhado. Na Fase 1 a conferência precisa ocorrer no servidor, na mesma transação da gravação.

## 2. ESC-36 · Troca e substituição de professor (DV-03)

**1. Comportamento atual (registrado por teste).** O formulário `transition:<jornada>` da C-14 não guarda versão nem quantidade de transições lidas. `saveTransition` (`src/features/coordenacao/transitions-view.tsx`) recalcula o titular e os conflitos sobre o estado do momento da gravação. Cenário testado:

1. Coordenador A abre a C-14 da Jornada fictícia `helena-v` e vê a professora titular.
2. Coordenador B, em outra tela, registra troca definitiva para "Prof(a) B Fictícia" a partir de 10/09.
3. A grava, com a tela antiga, troca definitiva para "Prof(a) A Fictícia" a partir de 11/09.
4. Resultado atual: a gravação de A é aceita; o "professor anterior" registrado é B, que A nunca viu; a titularidade passa a A sem aviso.

Segundo cenário: a mesma tela antiga grava uma substituição pontual sobre o novo titular. Também aceita.

**2. Comportamento esperado.** A gravação da C-14 confere a versão da Jornada lida na tela (titular vigente e transições existentes). Se mudou, recusa com **E-VER** e a tela S-09 orienta a reabrir. Conferência e gravação ocorrem na mesma transação. Repetição com a mesma chave de operação devolve o resultado anterior (**E-DUP**). Fonte: contrato da ESC-36 (Etapa 3, E2) e RQ-15.

**3. Testes que evidenciam a divergência.** `DIVERGÊNCIA DV-03 · ESC-36` (2 testes, passando ao confirmar o comportamento atual) e dois `todo` com o comportamento esperado. Quando a camada de serviços for implementada, os dois testes de divergência devem ser invertidos (passar a esperar a recusa) e os `todo` viram testes reais.

**4. Correção documentada para a futura camada de serviços.**

- Comando `registrarTransicao(jornadaId, dados, versaoEsperada, chaveOperacao)`.
- `versaoEsperada`: número de versão da Jornada (EN-08), incrementado a cada transição registrada. A tela envia a versão que exibiu.
- No servidor, em uma transação: carregar a Jornada com bloqueio da linha; comparar a versão; aplicar as validações atuais (professor informado e diferente do titular; vigência com aulas previstas; sem substituição sobreposta; troca definitiva não anterior a outra já registrada); encerrar o período anterior; criar o novo período; registrar pendências e auditoria `titularidade.esc-36`; incrementar a versão.
- Resposta E-VER com a situação atual, para a tela mostrar o que mudou.
- Nada disso foi implementado nesta fase, conforme a autorização.

Validações atuais preservadas e testadas: sem professor, mesmo titular, vigência inválida, substituição sobreposta (a repetição da mesma substituição é recusada).

## 3. Idempotência

| Operação               | Comportamento atual                                                      | Classificação                                         | Teste                          |
| ---------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------- | ------------------------------ |
| ESC-10 pedido de apoio | Recusa pedido aberto do mesmo assunto, sem diferença de caixa ou espaços | Proteção natural presente; chave de operação pendente | Idempotência · pedido de apoio |
| ESC-14 indicação       | Recusa indicação duplicada                                               | Proteção natural presente                             | experiencias.test.cjs          |
| ESC-31 oferta          | Recusa oferta com mesmo título e data                                    | Proteção natural presente                             | experiencias.test.cjs          |
| ESC-36 substituição    | Recusa substituição sobreposta                                           | Proteção natural presente                             | ESC-36 validações              |
| ESC-39 encaminhamento  | Mesma decisão reaplicada não gera evento                                 | Idempotente                                           | expectedEvents                 |
| ESC-26 ciclo           | Abertura repetida cria dois ciclos                                       | **Divergência DV-08**                                 | DIVERGÊNCIA DV-08              |
| ESC-18 inconsistência  | Reenvio cria segundo registro                                            | Pendente (E-DUP)                                      | Idempotência · ESC-18 e ESC-21 |
| ESC-21 chamado técnico | Reenvio cria segundo chamado                                             | Pendente (E-DUP)                                      | Idempotência · ESC-18 e ESC-21 |

Correção para a Fase 1: toda operação de criação recebe uma chave de operação gerada pela tela no momento em que o formulário é aberto; o servidor guarda a chave com o resultado e devolve o resultado anterior ao receber a mesma chave (E-DUP).

## 4. Outras observações de concorrência

- **ESC-15 disponibilidade:** última gravação prevalece; o contrato prevê versão "a incluir". Pendente.
- **ESC-17 realização do Recital (DV-13, menor):** confere realização anterior, sem `assertVersion`. Pendente para a camada de serviços.
