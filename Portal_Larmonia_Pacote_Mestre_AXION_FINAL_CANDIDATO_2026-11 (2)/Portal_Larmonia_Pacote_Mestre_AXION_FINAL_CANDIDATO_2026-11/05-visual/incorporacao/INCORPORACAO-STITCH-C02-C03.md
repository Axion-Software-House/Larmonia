# Incorporação das telas C finais do Stitch · Etapa 2: C-02 Central de Acompanhamento e C-03 Detalhe da Situação

**Data:** 03/11/2026. **Base:** `4a90484` (Etapa 1 com os ajustes da C-01). Este trabalho está num commit próprio; os anteriores foram preservados.

## 1. Referências

- **Visual:** `PACOTE_C1.zip`, telas `c_02_central_de_acompanhamento` e `c_03_detalhe_da_situa_o`, desktop e mobile, mais o `DESIGN.md`. Cópia dos pacotes em `referencias-stitch-c/` no pacote de entrega.
- **Funcional:** o Portal existente. Domínio em `src/domain/support.ts`: estados, ações, `actor()`, `decide()`, `publicLog()`, `novelty()` e `markCoordSeen()`.

## 2. O que mudou

| Arquivo | Mudança |
|---|---|
| `src/features/coordenacao/overview.tsx` | C-02 reescrita na composição do Stitch (`SupportQueue`). |
| `src/features/coordenacao/support-detail.tsx` | C-03 reescrita na composição do Stitch (`SupportDetail` e `DecisionForm`). |
| `src/styles/c02-c03.css` | Estilos novos, escopados em `.lq-*` (C-02) e `.ls-*` (C-03). As classes de tom só valem combinadas com esses prefixos. |
| `src/components/templates/screen-page.tsx` | C-02 e C-03 passam a ter título próprio (`customHeading`), como a C-01. |
| `src/app/layout.tsx` | Importa `c02-c03.css` depois de `c01.css`. |
| `tools/verify_native_routes.cjs` | O teste de escala conta as linhas da C-02 por `<article class="lq-row" data-support=`. A regra conferida não mudou: 10 pedidos por página. |

O domínio, os dados, o shell, a C-01, as telas P e as demais telas C não foram alterados.

## 3. C-02 · Central de Acompanhamento

- **Fonte:** `state.supports`. A C-03 lê o mesmo registro pelo parâmetro `s`. Nada é copiado.
- **Filas:** são as de `actor()`. "Ação da coordenação" aparece como "Com a Coordenação"; as outras são "Aguardando professor" e "Encerrados". Cada fila mostra a contagem real.
- **Panorama:** cada item aplica um filtro que já existe:
  - **Aguardando triagem:** pedidos com a Coordenação e sem prioridade da coordenação (mesma definição da C-01);
  - **Em acompanhamento:** estado "Em acompanhamento";
  - **Aguardando complemento:** estado "Precisa de complemento";
  - **Prazo vencido:** o critério do filtro "Vencidos" que a Central já tinha.
- **Busca e filtros:** a busca e os filtros anteriores foram mantidos (Assunto, Prioridade, Responsável, Prazo, Ordenar). "Situação" lista os estados reais presentes na fila. Não há busca global.
- **Rascunho:** filtros, busca e página ficam no rascunho `coordination-queue`, que já existia. Por isso continuam aplicados ao voltar da C-03.
- **Linha:** mostra:
  - tipo, prioridade da coordenação (ou a urgência sinalizada pelo professor) e novidade;
  - aluno e instrumento;
  - docente que fez o pedido;
  - assunto, situação, responsável e prazo;
  - o botão "Ver situação", que abre a C-03.
- **Paginação:**
  - **desktop:** 10 por página;
  - **mobile:** "Carregar mais pedidos" acumula na mesma lista, e os filtros ficam recolhidos no botão "Filtros".
- **Sem IDs na interface.** O protocolo é buscável, mas não aparece na tela.

### Mapeamento do Stitch

| Stitch | Portal | Motivo |
|---|---|---|
| Relatório semestral, Núcleo Singular, Inconsistência, Experiência, Substituição na mesma lista | Só pedidos de apoio | A C-02 do Portal é a central dos pedidos. Misturar outros tipos exigiria uma regra nova de estados entre domínios. A C-01 já resume os outros tipos e leva às telas próprias. |
| "Próximos do prazo" | "Prazo vencido" | O domínio não tem a regra "próximo do prazo". "Vencido" já existia. |
| "Aguardando triagem", "Em análise", "Aguardando retorno" | Estados reais do pedido | Não existe estado "Em análise" no domínio. |
| Filtro "Tipo" | "Assunto" | Na central de pedidos, o tipo é sempre "Pedido de apoio". O assunto é o campo real. |
| "Ver histórico de situações concluídas (34)" | "Ver pedidos encerrados (n)" | Abre a fila Encerrados com a contagem real. |

## 4. C-03 · Detalhe da Situação

- **Barra superior:**
  - "Voltar para Central de Acompanhamento" (mobile: "Voltar para Central") leva à C-02;
  - o contexto mostra a fila atual: "Contexto ativo: Fila: … · Pedido de apoio".
- **Cabeçalho:**
  - tipo, prioridade, aluno e instrumento;
  - docente que fez o pedido;
  - "Aberto em" = data gravada do primeiro registro.
  - Caixas de Situação, Prioridade, Responsável e Prazo.
- **Blocos, nesta ordem (é também a ordem do mobile no Stitch):**
  1. **Pedido original:** data e hora gravadas; assunto (`kind`); relato do professor (`context`); prioridade percebida pelo professor.
  2. **Tentativas e mediações já realizadas pelo docente:** `strategies`, mais `related` quando existe.
  3. **Contexto da Jornada Musical:** Objetivo, Foco atual, Estratégias e Cuidados pedagógicos do Momento Atual. É a mesma fonte e o mesmo padrão da C-05. Tem links para a C-05 ("Consultar jornada completa") e para a C-11.
  4. **Histórico da situação:** o log completo, em ordem, com data, tipo, autor, texto e alterações. Entradas restritas levam a etiqueta "Justificativa institucional · restrita à Coordenação" ou, no formato antigo, "Registro institucional anterior · restrito à Coordenação".
  5. **Condução da situação:** a decisão.
- **Ações:** são as do domínio (`actions`), com os rótulos do Stitch:
  - Orientar professor;
  - Pedir complemento;
  - Manter em acompanhamento;
  - Encerrar pedido;
  - Cancelar pedido (discreto).
  - Pedido encerrado oferece só "Reabrir pedido". Nenhuma ação foi criada, e não existe aprovar, reprovar ou devolver.
- **Rodapé:** mostra o responsável, o prazo e a situação e a fila depois do registro, calculadas com a mesma regra de `decide()`.
- **Confirmação:** o diálogo "Conferir decisão" foi mantido. O registro continua passando por `decide()`, com a verificação de conflito (`expectedLogLength`).

| Stitch | Portal |
|---|---|
| Concluir caso | Encerrar pedido |
| Encaminhar | Manter em acompanhamento, com responsável e data de revisão |
| "Aguardando decisão da Coordenação" | Estado real do pedido |
| Protocolo `#2026-PA042` | Não exibido (o identificador é interno) |
| "Consultar Jornada Completa (P-03)" | "Consultar jornada completa" → C-05, a jornada no perfil Coordenação |
| "Diretriz metodológica acolhedora" / "Exemplo sugerido" | Não incluído: não há modelos de texto no domínio |

## 5. Orientação ao professor e justificativa institucional

São dois campos distintos e duas entradas distintas no log. Nenhum dos dois é fundido ao outro.

- **Texto compartilhado:** muda de rótulo conforme a ação:
  - "Orientação ao professor";
  - "Pedido de complemento ao professor";
  - "Síntese e motivo do encerramento";
  - "Informação ao professor sobre esta decisão".
  - Vai para o log público: `kind` `orientation` ou `decision`. O professor o vê na P-06 e na P-12.
- **Justificativa institucional da decisão (opcional):**
  - aparece com o aviso "Visibilidade: somente Coordenação autorizada";
  - vira uma entrada própria `kind: "decision-record"`, `internal: true`;
  - leva a mesma autoria, data e ação da decisão;
  - fica fora de `publicLog`, por isso não chega a nenhuma tela P.
  - Sem justificativa, nenhuma entrada restrita vazia é criada.
- **Autoria:** vem do autor atuante (`useActingAuthor`), como antes.

## 6. Referência temporal (investigação e decisão)

- **Antes desta etapa:**
  - a C-02 comparava o prazo com a **data real** (filtro "Vencidos", `new Date()`);
  - a C-03 gravava a decisão com a hora real (`new Date().toISOString()`) e mostrava as datas gravadas no fuso America/Fortaleza;
  - a C-01 e as telas P usam a **data de referência** fixa, 14/09/2026 (`today`).
- **Divergência:** existe entre a C-01 (referência) e a C-02 e a C-03 (data real). Ela já estava registrada como pendência na Etapa 1 (`INCORPORACAO-STITCH-C01.md`, seção 9).
- **Decisão desta etapa:** preservar a regra funcional existente. Nenhuma regra nova foi implementada:
  - **C-02:** "Vencido", "(Hoje)", "(Amanhã)" e o item "Prazo vencido" do Panorama usam a data real, a mesma do filtro "Vencidos" anterior;
  - **C-03:** usa a mesma regra para o prazo do cabeçalho;
  - **datas gravadas** ("Aberto em", horários do histórico e do pedido original) são exibidas como foram gravadas, no fuso de Fortaleza.
- **Dentro de cada tela:** todas as comparações de "hoje" usam a mesma data, a real. Não há mistura de datas de demonstração e reais.
- **Única exceção:** o rótulo "2º semestre · 2026" da C-02. É o período institucional e vem da mesma fonte do menu lateral (`today`). Não é usado em nenhuma comparação.
- **Nenhuma data gravada foi alterada.**
- **Pendência:**
  - Com a data real em 03/11/2026, um prazo entre 14/09 e hoje aparece "Vencido" na C-02 e na C-03, e não vencido na C-01.
  - Alinhar a C-01, a C-02, a C-03, a C-08, a P-08 e a P-11 a uma única referência é uma decisão do produto, fora deste escopo.

## 7. Validação

- **`npm run typecheck`:** sem erros.
- **`npm run build`:** concluído.
- **`npm test`:** 15 de 15 testes de unidade, ponte Next, rotas nativas e base C final (46 verificações, incluindo C-03 A–J).
- **`npm run test:legacy`:** todos PASS.
- **`qa_c02_c03.py` (novo, 52 de 52):**
  - filas e contagens;
  - paginação e página 2;
  - sem IDs;
  - prazo vencido e relativo;
  - os quatro itens do Panorama;
  - busca e filtro;
  - C-02 → C-03 abre o mesmo registro;
  - retorno preservando filtros;
  - Central ativa no menu;
  - os cinco blocos da C-03;
  - ações do domínio;
  - prioridade obrigatória;
  - a novidade some depois da leitura;
  - orientação e justificativa em entradas distintas, com mesma autoria e data;
  - estado e fila atualizados na C-02;
  - nenhuma duplicação;
  - justificativa ausente na P-06, na P-12 e na P-13;
  - orientação presente na P-12;
  - encerrar sem justificativa;
  - encerrado só com Reabrir;
  - em 390 px: sem rolagem horizontal, filtros recolhidos, carregar mais, ordem dos blocos, barra inferior e voltar.
- **`qa_base_c_final.py`:** 35 de 35. Os seletores da C-03 foram atualizados para a nova composição: ação por opção, botão de conferência, histórico sempre visível e o novo texto do link de volta.
- **`qa_c01.py` 66/66, `qa_base_c.py` 19/19, `qa_p07_09.py` 33/33, `qa_p10_12.py` 31/31, `qa_p13_15.py` 53/53, `qa_p16_19.py` 57/57.**
- **`qa_p04_06.py`:** 23 de 24. A falha ("modo de correção da P-04") já existia na base e está registrada no `LEIA.md`.
- **Regressão pixel a pixel contra `4a90484`:** 49 rotas em 390 e 1280 px, 98 capturas. São 94 idênticas; só C-02 e C-03 (4 capturas) diferem, como esperado. As telas P, a C-01, as demais C, D, S, A, T e F ficaram iguais.

## 8. Refinamento visual (03/11/2026)

**Base:** `2c991c5`, preservado. O refinamento está num commit próprio e é só de apresentação. Não mudaram regras, estados, ações, permissões, campos obrigatórios, registros, autoria, datas nem histórico. A C-01, as telas P e as demais telas C não foram tocadas.

### C-02

- **Desktop:**
  - linhas mais densas, com menos espaço interno;
  - etiquetas menores, na mesma linha;
  - colunas de Situação, Responsável e Prazo alinhadas em larguras fixas;
  - situação e prazo sem quebra de linha;
  - valores em 13 px, como no Stitch.
- **Mobile:**
  - etiquetas arredondadas, sem caixa alta;
  - indicadores do Panorama com fundo de tom;
  - card compacto: prazo e responsável embaixo, à esquerda;
  - botão "Ver situação" compacto, à direita, com área de toque de 40 px.
  - Aluno, docente, instrumento, situação, prioridade, responsável, prazo e próxima ação continuam no card.

### C-03

- **Desktop:** só o cabeçalho centralizado na vertical e caixas de dados mais baixas.
- **Mobile:**
  - **cabeçalho compacto:** instrumento junto ao docente; Responsável, Prazo e Prioridade num bloco único;
  - **Pedido original:**
    - assunto em destaque;
    - relato em bloco cinza, resumido em 5 linhas quando passa de 220 caracteres;
    - botão "Ler relato completo", que abre o texto inteiro;
  - **Tentativas:** lista simples com ícone, sem cards nem numeração repetida;
  - **Contexto da Jornada:** Objetivo, Foco atual, Estratégias e Cuidados num único bloco, com os links no fim;
  - **Histórico:**
    - linha do tempo compacta;
    - acima de 3 registros, mostra os 3 mais recentes, e "Ver histórico completo (n anteriores)" abre todos na mesma ordem;
    - autoria e data continuam em cada registro;
  - **Condução:**
    - as quatro ações principais lado a lado, com ícone e rótulo curto (Orientar, Complemento, Acompanhar, Encerrar);
    - o nome acessível de cada opção continua sendo o rótulo completo;
    - Cancelar pedido aparece discreto;
    - só aparecem as ações permitidas pelo estado;
  - **Formulário:**
    - orientação, justificativa (com o aviso de restrição ao lado do rótulo), responsável, prioridade, prazo e confirmação foram mantidos;
    - campos com altura menor.
- **Desktop × mobile:** o desktop mostra sempre o relato e o histórico completos. Os dois usam o mesmo registro.

### Validação do refinamento

- **`npm run typecheck`:** sem erros.
- **`npm run build`:** concluído.
- **`npm test`:** 15 de 15 (base C final 46).
- **`npm run test:legacy`:** todos PASS.
- **`qa_c02_c03.py`:** 59 de 59. São 7 verificações novas:
  - histórico recente e completo no mobile;
  - nome acessível das opções;
  - relato resumido e completo;
  - rótulo curto seleciona a ação completa;
  - relato e histórico completos no desktop.
- **`qa_c01.py` 66/66, `qa_base_c.py` 19/19, `qa_base_c_final.py` 35/35, `qa_p07_09.py` 33/33, `qa_p10_12.py` 31/31, `qa_p13_15.py` 53/53, `qa_p16_19.py` 57/57.**
- **`qa_p04_06.py`:** 23 de 24 (falha conhecida da base).
- **Regressão pixel a pixel contra `2c991c5`:** 98 capturas em 390 e 1280 px. São 95 idênticas. Diferem só a C-02 mobile, a C-03 mobile e a C-03 desktop.
- A C-02 desktop ficou idêntica na regressão porque o estado padrão não tem pedidos na fila "Com a Coordenação". A comparação com o Stitch usa uma sessão com os dados demonstrativos do Stitch.

## 9. Ajuste visual final do mobile (03/11/2026)

**Base:** `06b1a05`, preservado. O ajuste está num commit próprio e é só de apresentação no mobile. A C-02 desktop e a C-03 desktop ficaram idênticas, pixel a pixel, inclusive com os dados demonstrativos do Stitch.

### C-02 mobile

- O botão "Ver situação" ficou compacto:
  - 32 px de altura visual, alinhado à direita, embaixo do card;
  - área de toque de 44 px, por uma extensão invisível que não aumenta o botão.
- Prazo e responsável ficam embaixo, à esquerda.
- O espaçamento entre as etiquetas e as linhas do card foi ajustado.
- As etiquetas arredondadas e o Panorama com fundo de tom foram mantidos.
- Nenhuma informação foi retirada.

### C-03 mobile

- **Contexto da Jornada:** inicia mostrando o Objetivo. O botão "Ver foco atual, estratégias e cuidados" abre o restante. Os links para a jornada e o Singular continuam visíveis.
- **Histórico:**
  - inicia recolhido, com um resumo: quantidade de registros, data e tipo do último;
  - o botão "Ver histórico completo" abre todos os registros, na ordem e com autoria e data;
  - o recorte anterior "3 recentes" foi substituído por esse recolhimento.
- **Sempre visíveis:**
  - identificação;
  - situação;
  - pedido original (com "Ler relato completo");
  - tentativas;
  - ações de condução;
  - orientação ao professor;
  - justificativa com o aviso de restrição;
  - responsável, prioridade e prazo;
  - confirmação.
- **Campos obrigatórios:** nenhum foi recolhido.
- **Acessibilidade:** os botões de recolher usam `aria-expanded` e `aria-controls`.
- **Desktop:** tudo continua sempre aberto.

### Validação

- **`npm run typecheck`:** sem erros.
- **`npm run build`:** concluído.
- **`npm test`:** 15 de 15 (base C final 46).
- **`npm run test:legacy`:** todos PASS.
- **`qa_c02_c03.py`:** 64 de 64. As verificações novas cobrem:
  - histórico recolhido com resumo e completo ao abrir;
  - contexto iniciando com o Objetivo e completo ao abrir;
  - elementos essenciais e campos obrigatórios visíveis;
  - botão compacto à direita, com área de toque de 44 px.
- **`qa_c01.py` 66/66, `qa_base_c.py` 19/19, `qa_base_c_final.py` 35/35, `qa_p07_09.py` 33/33, `qa_p10_12.py` 31/31, `qa_p13_15.py` 53/53, `qa_p16_19.py` 57/57.**
- **`qa_p04_06.py`:** 23 de 24 (falha conhecida da base).
- **Regressão pixel a pixel contra `06b1a05`:** 98 capturas. São 97 idênticas; difere só a C-03 em 390 px.
- **Com os dados demonstrativos do Stitch:** C-02 1280 e C-03 1280 idênticas; C-02 390 e C-03 390 alteradas, como esperado.
