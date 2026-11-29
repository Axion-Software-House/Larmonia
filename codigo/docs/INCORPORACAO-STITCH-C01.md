# Incorporação das telas C finais do Stitch · Etapa 1: C-01, menu lateral e barra inferior da Coordenação

Data: 21/10/2026.

**Situação:** incorporada e aguardando revisão. Nenhuma outra tela C foi redesenhada, e nenhuma tela P mudou.

## 1. Base e referências

- **Base:** `Portal_Larmonia_Base_C_Final_PreStitch_2026-09-27` (HEAD inicial `e376345`, árvore limpa).
- **Referências:** pacote C1:
  - `c_01_vis_o_geral_da_coordena_o` (mobile);
  - `c_01_vis_o_geral_da_coordena_o_desktop`.
- **Comparação:** feita sobre as renderizações offline dos HTMLs do Stitch em 390 px e 1280 px, porque as capturas do ZIP estão reduzidas.

## 2. O que mudou

| Área | Antes | Agora (Stitch) |
|---|---|---|
| Menu lateral da Coordenação | "Coordenação / Acompanhamento / Experiências", ícones Lucide, contador na Central, "Gestão da formação" num grupo "Desenvolvimento" | Marca "Larmonia · música para a vida" com selo "Coordenação". Grupos **Jornada Musical** (Visão Geral, Central, Professores, Alunos, Ciclos, Relatórios, Nivelamentos, Experiências, Inconsistências) e **Expansão da Jornada** (Núcleo Singular, Recital, Encontros e Sessões, Trocas e Substituições). Ícones Material Symbols. O rodapé tem período letivo, Gestão da formação e Suporte técnico |
| Barra superior (Coordenação) | "Portal Larmonia \| Coordenação" e avatar com iniciais | Desktop: selo "Portal da Coordenação", ajuda (Suporte), notificações e identificação com ícone de pessoa. Mobile: "Larmonia · Coordenação Pedagógica", notificações e ícone de pessoa |
| Barra inferior (Coordenação) | Início · Pedidos · Alunos · Relatórios · Menu | **Início · Central · Alunos · Mais**. "Mais" abre o mesmo menu lateral |
| C-01 | Métricas e lista de pedidos | Saudação, período, princípio norteador, "Precisa da sua atenção", "Aguardando triagem", "Próximos prazos e marcos", "Ciclos pedagógicos em andamento", "Acessos rápidos" e rodapé |

### Regras de estado ativo

- **Menu lateral:** o item da tela atual fica ativo. A C-03 (detalhe de um pedido) ativa **Central**, de onde ela é aberta.
- **Barra inferior:**
  - C-01 ativa Início;
  - C-02 e C-03 ativam Central;
  - C-05 ativa Alunos;
  - as demais telas da Coordenação destacam **Mais**.

## 3. Fontes de dados da C-01 (nada foi inventado)

| Bloco | Fonte funcional | Destino |
|---|---|---|
| Precisa da sua atenção | Pedidos com a Coordenação (`actor`) que já têm prioridade definida | C-03 do pedido |
| | Relatórios "Em análise" | C-07 da jornada |
| | Singular ativo com data de revisão já alcançada | C-11 da jornada |
| | Inconsistências que não estão encerradas nem com o Atendimento | C-10 com o item aberto |
| Aguardando triagem | Pedidos com a Coordenação ainda **sem prioridade definida** | C-03 |
| | Indicações "Em análise" | C-12 (Recital) ou C-09 (demais) |
| Próximos prazos e marcos | Datas reais a partir de hoje: prazo de pedido aberto, revisão Singular, prazo de ciclo, fim de acesso temporário | Lista (até 4) |
| Ciclos em andamento · Relatório Semestral | Relatórios em "Em análise" (o estado que a C-07 revisa) e o prazo do ciclo "Relatório semestral" aberto, se houver | C-07 |
| Ciclos em andamento · Nivelamento Formativo MIL | Exceções "Não aplicável" dos mapas classificadas por `exceptionStatus`, a mesma função da C-08: "Aguardando validação" e "Revisão vencida"; prazo do ciclo "Revisão do mapa" aberto, se houver | C-08 |
| Ciclos em andamento · Recital Larmonia | Experiência institucional, não ciclo. Indicações ao Recital não canceladas; a edição vem do campo `edition` das indicações | C-12 |
| Contagens | Número de itens das listas acima | |

- **Desktop e mobile** usam a mesma lista; só muda a composição.
- **Data de referência:** a data "hoje" é a data de referência do portal (`today` em `domain/records.ts`), a mesma usada pelas telas P.
- **Sem pendências:** quando não há registros, a tela mostra mensagens vazias, sem contagens nem exemplos do Stitch.

## 4. Diferenças em relação ao Stitch (decididas para não inventar dados)

1. **Saudação:** a tela mostra "Olá, Coordenação Pedagógica." no lugar de "Olá, Helena Rocha.", porque o portal ainda não tem o nome real da pessoa coordenadora (autenticação demonstrativa). A barra superior mostra "Coordenação · Coordenação Pedagógica".
2. **Busca:** a busca global ("Buscar alunos, professores, relatórios…") não foi incluída, porque não existe uma busca transversal funcional.
3. **Período letivo:**
   - "Ciclo vigente" virou **"Hoje"**, com a data e o semestre, porque "ciclo" é uma entidade da C-06.
   - O período "2º semestre · 2026" no rodapé do menu é um rótulo, sem o seletor do Stitch, porque não há troca de período funcional.
4. **Notificações:** o ponto de "não lida" no sino não foi incluído, porque não existe contagem de notificações não lidas.
5. **"Gestão da formação" (F-11):** esse destino não está na lista aprovada do menu, mas continua acessível pelo rodapé do menu, junto de Suporte técnico, para não remover um acesso funcional da Coordenação. **Decisão pendente:** manter aí, mover ou retirar.
6. **Itens do Stitch sem fonte funcional:**
   - os três cards temáticos (ver seção 7) não mostram "Ciclo contínuo · 2026.2", "Planejamento e ensaios" nem a data do Recital, que não têm fonte de dados;
   - os links "Guia de Diretrizes" e "Base Pedagógica MIL" do rodapé não foram incluídos;
   - a contagem "18 professores" não foi incluída.
7. **Tempos relativos:** "Há 2h" e "Ontem" viraram datas (dd/mm/aaaa), porque os registros guardam datas.
8. **Nomes dos itens do menu:** seguem a lista aprovada ("Central", "Ciclos", "Relatórios", "Nivelamentos"…), não os rótulos longos de algumas referências do Stitch.

## 5. Componentes compartilhados e proteção das telas P

- **`PortalShell`:** toda a mudança está condicionada a `profile === "coordenacao"`, com a classe raiz `ds-shell--coord`. Os outros perfis (Professor, Direção, Atendimento, Técnico, Formação, Compartilhado) renderizam exatamente como antes.
- **`src/styles/c01.css`:** é novo e totalmente escopado (`.ds-shell--coord …` e `.lc-*`). As classes de tom usadas na C-01 ficam sob `.lc-home`, para não colidir com `tone-neutral` das telas P.
- **`RouteParams`:** ganhou a assinatura `item-<lista>` (só tipo), para abrir um item de lista (ciclo, inconsistência, indicação) a partir da C-01.
- **`CoordinationHome`:** a versão antiga saiu de `overview.tsx`. A nova está em `home-view.tsx`.

## 6. Validação

- **Comparação visual** (390 e 1280 px) com as renderizações do Stitch: estrutura, hierarquia, tipografia, cores, cartões, espaçamentos e estados ativos equivalentes. As diferenças são as listadas na seção 4 e os dados reais no lugar dos exemplos.
- **Regressão pixel a pixel** contra `e376345`:
  - **todas as telas P** (28 rotas × 2 larguras) ficaram idênticas;
  - D-01, A-01, T-01, F-01 e S-01 ficaram idênticas;
  - C-02 a C-14 têm a **área de conteúdo idêntica**; só o menu, a barra superior e a barra inferior mudaram.
- **QA de navegador `qa_c01.py`: 34 de 34.** Cobre:
  - os 13 destinos do menu e o estado ativo de cada um;
  - a C-03 marcando Central;
  - F-11 preservado;
  - as fontes de dados e os links da C-01;
  - o estado vazio;
  - a Direção atuando na Coordenação;
  - a barra inferior: itens, estados ativos, "Mais", Esc, toque ≥ 44 px, área segura, conteúdo livre da barra e ausência de rolagem horizontal;
  - a barra do Professor intacta.
- **`npm test`, `test:legacy`, typecheck e build:** OK.
- **QA P e C anteriores:** sem regressão.

## 7. Ajuste dos três cards temáticos (27/10/2026)

**Commits:** a recuperação da Etapa 1 é `5ba3b0b`. O ajuste foi feito num commit próprio, sobre ele.

O que existia antes deste ajuste:

- um card por ciclo aberto na C-06;
- um card "Experiências e Recital";
- um card "Nenhum ciclo aberto" quando não havia ciclos.

Agora a faixa segue o Stitch, com três cards, cada um com a natureza do seu objeto:

| Card | Natureza | Fonte | Prazo | Ação |
|---|---|---|---|---|
| Relatório Semestral | Processo de relatório | Relatórios com estado "Em análise" | Do ciclo "Relatório semestral" aberto mais próximo; sem ciclo, nenhuma data | C-07 |
| Nivelamento Formativo MIL | Processo de nivelamento | Exceções "Não aplicável" com `exceptionStatus` "Aguardando validação" ou "Revisão vencida" (a mesma função e as mesmas situações da C-08). O card mostra o total e as duas parcelas | Do ciclo "Revisão do mapa" aberto mais próximo; sem ciclo, nenhuma data | C-08 |
| Recital Larmonia | Experiência institucional, não ciclo | Indicações "Recital / apresentação" que não estão canceladas (participação ou decisão "Cancelada"). Indicação, decisão, confirmação e realização não se misturam: o card só conta indicações | Nenhum | C-12 |

### Limitações registradas

- **Data do Recital (9 a 11 de outubro):** omitida. Ela só existe como texto fixo na P-07 e no mural; não foi duplicada nem centralizada.
- **"Ciclo contínuo · 2026.2" e "Planejamento e ensaios":** não existem no domínio e não foram criados.
- **Título do Recital:** usa a edição registrada nas indicações ("Recital Larmonia 2026") quando há uma única edição; sem indicações, mostra "Recital Larmonia".
- **Exceções vencidas:** a regra "Revisão vencida" é a da C-08, que compara com a data atual do navegador.
- **O que saiu da faixa:**
  - os ciclos "Revisão do Momento Atual" deixaram de ter card na C-01 (continuam na C-06 e no bloco de prazos);
  - as indicações de outras experiências continuam em "Aguardando triagem".
- **Com dados vazios:** a faixa mostra zeros, sem prazo e sem situação de ciclo.

### Validação do ajuste

- **QA `qa_c01.py`: 49 de 49.**
  - O teste do card de ciclo genérico (abria a C-06) saiu, porque esse card deixou de existir.
  - O teste de estado vazio passou a conferir que o card "Nenhum ciclo aberto" não aparece mais.
  - Entraram 16 verificações dos três cards: fontes, contagens, prazos, ações para C-07, C-08 e C-12, iguais em desktop e mobile, e zeros na base sem registros.
- **Regressão pixel a pixel contra `5ba3b0b`:**
  - todas as telas P, D-01, A-01, T-01, F-01, F-11, S-01 e C-02 a C-14 ficaram idênticas;
  - na C-01, só a faixa dos cards mudou.

## 8. Condição temporal dos prazos dos ciclos (27/10/2026)

**Commits:** o ponto de retorno é `c0d1984`. Este ajuste está num commit próprio.

- **Fonte:** os cards Relatório Semestral e Nivelamento Formativo MIL mostram o ciclo correspondente da C-06 com o estado gravado por ela ("Aberto" ou "Encerrado") e a data gravada nele. Ciclos encerrados não aparecem no card.
- **Prazo vencido:** é só a leitura da data, sem estado novo. Quando o ciclo continua aberto e o prazo é anterior à data atual, o card mostra:
  - desktop: "Prazo vencido em dd mmm · ciclo aberto", em vermelho, com ícone de evento vencido;
  - mobile: "· Prazo vencido: dd mmm".
- **Comparação usada:** é a mesma que a Central (C-02) já usa para "Prazo vencido" nos pedidos: o prazo comparado com a data atual do navegador.
- **O que não acontece:** nada é encerrado, nenhuma data é alterada e nenhum dado é gravado. O QA confere que os ciclos na sessão continuam com o mesmo estado e o mesmo prazo.
- **Prazo futuro:** o card mantém "Prazo do ciclo: dd mmm" (desktop) e "· Prazo: dd mmm" (mobile).

### Inconsistência registrada (fora do escopo deste ajuste)

O bloco "Próximos prazos e marcos" e a data exibida como "Hoje" na C-01 usam a data de referência do portal (`today` = 14/09/2026, a mesma das telas P). Por isso:

- um prazo de ciclo já vencido pela data real ainda pode aparecer nesse bloco como próximo;
- a "Revisão vencida" das exceções e o "Prazo vencido" da Central e destes cards seguem a data atual.

Unificar a referência de data é uma decisão à parte, porque afeta outros blocos e as telas P.

### Validação

- `qa_c01.py`: 55 de 55. São 6 verificações novas:
  - prazo vencido no desktop e no mobile;
  - estado vindo da C-06;
  - dados não alterados;
  - prazo futuro sem aviso, nas duas larguras;
  - ciclo encerrado fora do card, nas duas larguras.
- Regressão pixel a pixel contra `c0d1984`: todas as telas P, os demais perfis, C-01 sem dados e C-02 a C-14 ficaram idênticos. Com os dados de teste, a C-01 só muda na linha de prazo dos cards.

## 9. Referência temporal única da C-01 (03/11/2026)

**Commits:** os pontos de retorno anteriores são `5ba3b0b`, `c0d1984` e `d81c682`. Este ajuste está num commit próprio.

### Investigação

- **Convenção do Portal:** as telas P usam uma data de referência fixa de demonstração, 14/09/2026, para tudo o que é "hoje":
  - `today` em `domain/records.ts`;
  - `demoDate` em `data/catalog.ts`, com o mesmo valor;
  - quem usa: Início, Meus Alunos, Agenda, Jornada, Planejar Aula e as datas dos novos registros.
- **Data real do navegador:** aparece só em carimbos de hora (`stamp`) e em algumas comparações isoladas. Exemplos: "Prazo vencido" da Central (C-02), validações de datas em formulários e `exceptionStatus` (usada pela P-08, P-11 e C-08).
- **Fuso institucional:** America/Fortaleza, usado na exibição de horários.
- **Pontos temporais da C-01 antes deste ajuste:**
  - cabeçalho, "Hoje" e período: data de referência;
  - "Próximos prazos e marcos": data de referência;
  - revisão do Singular em "Precisa da sua atenção": data de referência;
  - **prazo dos ciclos nos cards: data do navegador**;
  - **"Revisão vencida" das exceções no card de Nivelamento: data do navegador**, via `exceptionStatus`.

### Decisão aplicada

A C-01 passa a usar **somente a data de referência do portal** (`today`), seguindo a convenção das telas P:

- **Prazo dos ciclos:**
  - antes do prazo: "Prazo do ciclo: dd mmm";
  - no dia: "Prazo do ciclo: hoje, dd mmm";
  - depois do prazo, com o ciclo aberto: "Prazo vencido em dd mmm · ciclo aberto".
  - No mobile, as formas equivalentes são "· Prazo:", "· Prazo hoje:" e "· Prazo vencido:".
  - Ciclo encerrado não aparece no card.
- **"Próximos prazos e marcos":** lista o prazo de um ciclo enquanto ele não venceu, inclusive no próprio dia. Prazo vencido sai da lista e aparece como vencido no card, sem contradição entre os blocos.
- **Exceções do Nivelamento:** são classificadas com a mesma função da C-08, `exceptionStatus`, passando a data de referência.
  - A função ganhou um parâmetro **opcional** `referenceDate`.
  - Sem ele, o comportamento é o anterior (data atual), por isso P-08, P-11 e C-08 continuam exatamente iguais.
- **Nenhum ponto da C-01** chama `new Date()` ou `Date.now()` para decidir "hoje". Há teste de código para isso.
- **Nada foi alterado nos dados:** datas registradas, estados, aberturas, encerramentos e histórico continuam como estavam.

### Pendência registrada

A Central (C-02), a C-08, a P-08 e a P-11 continuam comparando com a data real do navegador, como antes, porque estão fora do escopo. Por isso, com as datas de hoje:

- uma revisão de exceção entre 14/09 e a data real pode aparecer vencida na C-08 e não vencida na C-01;
- o mesmo vale para um prazo de pedido na Central.

Alinhar essas telas à mesma referência deve ser decidido na incorporação de cada uma.

### Validação

- **`npm test`:** 15 de 15 testes de unidade. Dois são novos:
  - `exceptionStatus` com e sem a data de referência;
  - a C-01 sem data do navegador.
- **`qa_c01.py`:** 66 de 66. Cobre os cenários antes, no dia e depois do prazo, nas duas larguras, cada um com:
  - cabeçalho em 14/09;
  - estado dos dois cards;
  - coerência com "Próximos prazos";
  - mesmo estado no desktop e no mobile.
  - Também cobre o ciclo encerrado nas duas larguras e a exceção vencida só pela data real, que não entra na contagem.
- **Regressão pixel a pixel contra `d81c682`:** todas as telas P, os demais perfis, C-01 sem dados e C-02 a C-14 ficaram idênticos.
- **QA de navegador de P-08 e P-11:** sem alteração.
