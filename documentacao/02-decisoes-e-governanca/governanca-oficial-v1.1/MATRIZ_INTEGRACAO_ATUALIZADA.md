# Matriz de integração dos processos · atualizada v1.1

Data: 11/11/2026. Para cada fluxo: **Funcionamento atual** (código `e099e59`, conferido na Auditoria Integrada P + C + D) e **Funcionamento aprovado** (governança v1.1). A matriz original de 10/11/2026 está em `documentacao/consolidacao-p-c-d-2026-11-10/`.

Convenções do protótipo:

- uma única sessão do navegador (`sessionStorage`, chave `larmonia-integrated-v1`);
- autoria demonstrativa: "Prof(a) Marina Alves", "Coordenação" e "Priscilla · Direção (demonstração)", esta última por `/direcao/` ou `acting=direcao`;
- data operacional fixa em 14/09/2026 (`referenceDate()`);
- titularidade pela regra única.

## A. Apoio pedagógico

| Etapa | Funcionamento atual | Funcionamento aprovado | Regra |
| --- | --- | --- | --- |
| Pedido | P-06 grava `supports[]` com log `request` e evento "Pedido de apoio registrado" | Igual, com autoria do servidor | DI-09 |
| Condução | C-02 e C-03 (Coordenação ou Direção pela navegação transversal): orientação, complemento, prazo, responsável, encerramento, reabertura; justificativa interna restrita | Igual, registrando natureza e competência; Direção identificada como "Orientação da Direção" | DI-01, DI-03 |
| Encaminhamento à Direção | Inexistente; a D-02 lê pedidos por prioridade e prazo | Coordenação avalia e encaminha (S1 a S5); Direção pode abrir diretamente; professor vê "Em acompanhamento institucional" ou comunicação neutra | DI-05 |
| Decisão institucional | D-02 grava `institutional["decision:<id>"]` versionado; fundamentação restrita; pode acrescentar orientação compartilhável ao log | Igual quanto à decisão; a orientação ao professor leva a origem "Orientação da Direção"; providências da Coordenação geram encaminhamento | DI-02, DI-03 |
| Retorno à Coordenação | Inexistente (PCD-02) | Encaminhamento com responsável, prazo, situação, confirmação de recebimento e providências | DI-02 |
| Retorno ao professor | P-12 mostra a orientação com origem "Coordenação" (PCD-01) | Origem correta; situação, responsável pelo próximo passo e destinatário da resposta coerentes | DI-03 |
| Pedido encerrado | D-02 aceita orientação em pedido encerrado (PCD-05) | Decisão histórica, reabertura ou novo encaminhamento; nunca resposta sem fluxo | DI-04 |
| Auditoria | D-04 mostra a decisão e o evento da P-06; o histórico interno da C-03 fica na C-03 | Trilha completa no servidor, com encaminhamentos e confirmações | DI-10 |

## B. Relatórios · P-09 → C-06/C-07 → D-01

| Funcionamento atual | Funcionamento aprovado | Regra |
| --- | --- | --- |
| Versões, devolução, aprovação e entrega separadas na C-07; D-01 conta aprovações como "concluídas" (PCD-11); "Professor autor" usa o titular quando falta autor (AUD-22) | Direção pode revisar e aprovar; autoria sem presunção; aprovação ≠ entrega | DI-01, DI-09 |

## C. Nivelamentos · P-08/P-16 → C-08 → D-01

| Funcionamento atual | Funcionamento aprovado | Regra |
| --- | --- | --- |
| Validação de exceções "Não aplicável"; MISA sem níveis instrumentais; "Docente autor" da Evolução usa o titular (AUD-22) | Direção pode validar; autoria correta | DI-01, DI-09 |

## D. Ciclos · C-06 → P-11 → D-01

| Funcionamento atual | Funcionamento aprovado | Regra |
| --- | --- | --- |
| Ciclo com tarefas por Jornada; IM fora do ciclo de mapa; P-11 mostra a tarefa sem o nome nem o prazo do ciclo; D-01 lista o ciclo | Igual, com natureza e competência dos atos | DI-01 |

## E. Experiências · P-07 → C-09/C-12 → C-13 → D-01

| Funcionamento atual | Funcionamento aprovado | Regra |
| --- | --- | --- |
| Indicação, decisão e confirmação separadas; edição gravada; evento de decisão com a autoria de quem decide; exportações CSV na C-12 | Direção atua pelas funções C; exportação conforme política (pendente) | DI-01, DI-10; pendência 4 |

## F. Núcleo Singular · C-11 → P-03/P-12 → D-01/D-02

| Funcionamento atual | Funcionamento aprovado | Regra |
| --- | --- | --- |
| Campos compartilhados ao professor; campos restritos só na C-11; Direção acessa e registra pela navegação transversal; D-01 com contagens; D-02 com o vínculo | Participação plena da Direção, com colaboração MIL preservada; leitura de C1 com registro técnico (backend) | Singular; DI-08 |

## G. Trocas e substituições · C-14 → P/C/D

| Funcionamento atual | Funcionamento aprovado | Regra |
| --- | --- | --- |
| Regra única de titularidade; substituição não transfere; troca definitiva a partir da data efetiva; Direção registra com sua autoria | Coordenação conduz as habituais; Direção pode realizá-las; sem autorização extraordinária | DI-06 |

## H. Acessos extraordinários · D-03 → C-14 → D-04

| Funcionamento atual | Funcionamento aprovado | Regra |
| --- | --- | --- |
| `access:<nome>`; C-14 consulta por nome, sem justificativa, mostrando a situação registrada (PCD-04); sem solicitação; sem aplicação técnica | Solicitação pela Coordenação ou pela Direção; decisão na D-03; concessão como objeto próprio; simultâneas; homônimos separados; aplicação no backend | DI-06, DI-07 |

## I. Navegação Direção ↔ Coordenação

| Funcionamento atual | Funcionamento aprovado | Regra |
| --- | --- | --- |
| "Acessar Coordenação" a partir de D-01 a D-04; as 14 telas C preservam `acting=direcao` em links e menu; "Voltar à Direção"; nenhuma alteração de vínculos | Acesso livre e permanente; identidade pela sessão autenticada | DI-01 |

## J. Auditoria institucional · D-04

| Funcionamento atual | Funcionamento aprovado | Regra |
| --- | --- | --- |
| Consulta demonstrativa de duas fontes (registros institucionais versionados e eventos pedagógicos); versões e alterações; restritos só no detalhe | Trilha protegida, completa, com data do servidor; vedada para rankings | DI-10 |
