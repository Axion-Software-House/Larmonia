# B2.6.1 · Decisões aprovadas pela Direção

Registro formal das decisões DB26-01 a DB26-04, aprovadas na autorização complementar da B2.6.1 (14/11/2026), com base no planejamento `Portal_Larmonia_B2_6_1_Planejamento_2026-11.zip` (SHA-256 `e26dc8bc157fdac333beb3fc0d4ef6c3b17123ff69c3c53c16a035a56af5add8`). O significado de cada decisão foi preservado na implementação.

| Decisão | Deliberação | Onde foi implementada |
| --- | --- | --- |
| DB26-01-a | Registro da pertinência na reabertura | Campo `pertinence: { ref, result }[]` na entrada "Reabrir pedido" (`decide`, support.ts) |
| DB26-01-b | Propostas visuais C-03 e P-12 aprovadas | `PertinenceChoice` na C-03; blocos de retomada e sem efeito na P-12 |
| DB26-01-c | Próximo ator conforme pendências mantidas | `decide`: com mantida, "Aguardando professor"; sem mantida, "Ação da coordenação"; situação "Reaberto" |
| DB26-01-d | Situação Sem efeito definitiva para a solicitação | `withdrawn`: qualquer registro "sem-efeito" vale para sempre; a solicitação deixa de ser candidata |
| DB26-01-e | Reaberturas históricas preservadas | Entradas sem `pertinence` continuam válidas; nada migrado nem corrigido |
| DB26-01-f | Avaliação obrigatória também no domínio | `checkPertinence` em `decide`; validação na interface e nativa do formulário |
| DB26-01-g | Ajustes pontuais dos testes afetados, com controle | `qa_b2_5.py`, `qa_b2_5_1.py`, `qa_b2_6.py` (ver `B2_6_1_RESULTADOS_TESTES.md`, seção 3) |
| DB26-02-a | Ratificada a alternativa A | Nenhuma mudança de comportamento; testes de documentação |
| DB26-02-b | Texto de ajuda na D-02 aprovado | Campo "Responsável pela continuidade" da D-02 |
| DB26-03-a | Campo opcional `returnKind` aprovado | `reply(..., returnKind)`; gravado só no modo "Atualização sobre o pedido" |
| DB26-03-b | Pergunta sobre orientação dispensada na atualização espontânea | P-06 e P-12 não mostram nem exigem "Como a orientação ajudou?" nesse modo |
| DB26-04-a | Alternativa A para o cartão da P-13 aprovada | Cabeçalho com data, autoria e natureza do mesmo último registro |

## Esclarecimento interpretativo da Governança Oficial v1.1 (DB26-02-a)

Registrado aqui, **sem editar o documento original** da Governança v1.1 e sem alterar nenhuma competência.

> Na matriz de competências da Governança Oficial v1.1, a linha "Encaminhamento institucional: confirmar recebimento, providências" atribui à Direção "SU; RE, EX se responsável". A Direção ratificou (DB26-02-a) a seguinte leitura: a Direção mantém sua competência institucional plena; o encaminhamento à Coordenação continua sendo o ato pelo qual a Direção solicita uma providência cuja confirmação e execução operacional cabem à Coordenação (DI-02, DEC-03); a atuação direta da Direção ocorre pelos fluxos institucionais próprios, inclusive pela C-03 (competência transversal, DI-03).

Texto de ajuda aprovado (DB26-02-b), exibido junto ao campo "Responsável pela continuidade" da D-02:

> Informe o responsável pelo acompanhamento desta providência na Coordenação. A atuação direta da Direção ocorre pelos fluxos institucionais próprios.

## Aprovações visuais

| Tela | Proposta aprovada | Implementação |
| --- | --- | --- |
| C-03 | `B2_6_1_PROPOSTA_VISUAL_REABERTURA.md`, seções 1 a 12 | Bloco "Solicitações anteriores sem resposta" depois do motivo e antes da comunicação; um grupo por solicitação; sem pré-seleção; resumo dinâmico; resumo na conferência; nada exibido sem pendências |
| P-12 | Mesma proposta, seção 13 | "Orientação retomada em [data]." ou "Pedido de complemento retomado em [data]." com a data original preservada; "Sem efeito após reabertura", tom neutro, sem ação de resposta |
| P-13 | `B2_6_1_DB26_04_PROPOSTA_VISUAL_P13.md`, alternativa A | Data, autoria e natureza do mesmo último registro; orientação identificada com a própria data e autoria |
| D-02 | Texto de ajuda (DB26-02-b) | Estilo existente de ajuda do formulário, sem componente novo |
