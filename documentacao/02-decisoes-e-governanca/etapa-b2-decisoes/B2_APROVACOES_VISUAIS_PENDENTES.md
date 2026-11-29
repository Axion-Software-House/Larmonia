# Etapa B2 · Aprovações visuais pendentes

Data: 12/11/2026. Origem: `ETAPA_B1_DECISOES_PENDENTES_DIRECAO.md`, parte 2.

**Nenhuma aprovação visual foi dada.** O B2.1 não alterou nenhuma tela: a regressão visual contra `95e2d34` deu zero diferenças (`B2_1_REGRESSAO_VISUAL.md`).

## Quadro de acompanhamento

| ID | Telas afetadas | Referência Stitch | Alteração necessária | Impacto visual | Bloco | Estado |
| --- | --- | --- | --- | --- | --- | --- |
| VIS-01 | D-02 | O Stitch da D-02 prevê "Próximos Encaminhamentos" (itens com responsável, data e situação) e os campos "Próxima Ação Deliberada", "Responsável Designado", "Prazo de Conclusão" | Campo "Providência solicitada à Coordenação" no formulário de decisão; situação e eventos do encaminhamento no bloco "4. Encaminhamentos" já existente | Baixo: um campo no formulário existente; conteúdo novo dentro de bloco existente | B2.2 | **Pendente** |
| VIS-02 | C-03, C-01, C-02 | C-03: cartões `ls-card` da coluna principal (Pedido original, Tentativas, Contexto, Histórico). Sem equivalente exato para o encaminhamento. C-01 e C-02: padrões existentes de item e de marca | C-03: cartão "Encaminhamento da Direção" com situação, providência, responsável, prazo e ações. C-01: item na lista "Precisa da sua atenção". C-02: marca no cartão do pedido | Médio na C-03 (cartão novo). Baixo na C-01 e na C-02 | B2.2 | **Pendente** · proposta abaixo |
| VIS-03 | C-03, D-02, C-08, C-11, P-12, P-06, P-13 | C-03: "Destinatário", "Visibilidade" e "Status após envio" no Stitch. P-12: etiquetas e bloco "Próximo passo" | Escolha "Requer resposta" ou "Informativa" ao orientar; situação da orientação; escolha da orientação no retorno quando houver mais de uma pendente | Médio: textos e um controle de escolha em componentes existentes | B2.3, B2.4 | **Pendente** |
| VIS-04 | C-03 | Formulário de condução existente | Campo "Motivo da reabertura" na ação "Reabrir pedido"; aviso de encaminhamento aberto em pedido encerrado | Baixo | B2.5 | **Pendente** |

## VIS-02 · Proposta visual localizada para análise

**Natureza:**

- especificação e comparação visual, para decisão da Direção;
- **não foi incorporada ao Portal;**
- a C-03 do código não foi modificada.

As imagens de comparação foram geradas abrindo a C-03 do próprio B2.1 num navegador de teste e inserindo o cartão proposto **só na página aberta**, sem gravar nada e sem alterar arquivos. O cartão usa as classes já aprovadas da C-03 (`ls-card`, `ls-card-head`, `ls-card-icon`, `ls-subject`, `ls-facts`, `lq-state`, `button`).

| Arquivo (pasta `vis-02/`) | Conteúdo |
| --- | --- |
| `VIS-02_C-03_atual_1280.png` e `VIS-02_C-03_atual_390.png` | C-03 aprovada, como está |
| `VIS-02_C-03_proposta_1280.png` e `VIS-02_C-03_proposta_390.png` | Mesma tela com o cartão proposto, identificado como proposta não implementada |

### Posição

| Opção | Descrição | Avaliação |
| --- | --- | --- |
| **1 (proposta na B1)** | Na coluna principal, logo após o cartão "Histórico da situação" | Não altera a ordem dos cartões aprovados nem a coluna de condução. O encaminhamento fica junto do histórico, que ele complementa |
| 2 | Na coluna principal, antes do "Pedido original" | Mais visível, mas muda a primeira leitura da tela aprovada no Stitch |

As imagens mostram a opção 1.

### Conteúdo do cartão

| Elemento | Conteúdo | Origem do dado |
| --- | --- | --- |
| Cabeçalho | Ícone, título "Encaminhamento da Direção", subtítulo "Providência solicitada pela Direção", data do envio | Encaminhamento |
| Situação | Enviado, Recebido, Em andamento, Concluído ou Devolvido à Direção, no mesmo indicador de situação da C-03 (`lq-state`) | Calculada pelos eventos (DI-02) |
| Fatos | Providência solicitada; responsável pela continuidade; prazo; versão da decisão institucional | Encaminhamento e decisão da D-02 |
| Aviso | "Abrir esta tela não confirma o recebimento." | DI-02 |
| Restrição | A fundamentação da Direção **não** aparece | DI-08, C2 |
| Ações (Enviado) | "Confirmar recebimento" | DEC-03 pendente |
| Ações (Recebido ou Em andamento) | "Registrar providência", "Concluir", "Devolver à Direção" | DI-02 |
| Histórico do cartão | Quem confirmou e quando; providências; conclusão ou devolução | Eventos |

### C-01 e C-02 (sem imagem; padrão existente)

| Tela | Proposta |
| --- | --- |
| C-01 | Item na lista "Precisa da sua atenção", no mesmo componente dos itens de pedido, relatório e Singular. Etiqueta "Encaminhamento da Direção", situação, prazo e ação "Ver encaminhamento" (abre a C-03) |
| C-02 | Marca no cartão do pedido, no mesmo padrão de "Novo pedido" e "Novo retorno": "Encaminhamento da Direção" |

### Riscos de conflito com o desenho aprovado

| Risco | Mitigação |
| --- | --- |
| Cartão novo na C-03 aumenta a altura da página | Só aparece quando há encaminhamento; nenhum cartão existente muda |
| Confundir "Encaminhar" (ação da condução, que mantém o pedido em acompanhamento) com o encaminhamento da Direção | Título explícito "Encaminhamento da Direção"; nenhuma mudança na ação "Encaminhar" |
| Excesso de botões no celular | No celular, as ações ficam empilhadas no próprio cartão, como nos demais cartões da C-03 |

## Como registrar a aprovação

Para cada VIS, a Direção indica: aprovada, aprovada com ajuste (descrever) ou não aprovada. Sem aprovação, o bloco correspondente não começa.
