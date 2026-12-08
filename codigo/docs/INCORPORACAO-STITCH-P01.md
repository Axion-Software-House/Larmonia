# Incorporação das telas P finais do Stitch — P-01 (tela-piloto)

Data: 25/09/2026. Situação: **P-01 incorporada; aguardando revisão.** P-02 em diante **não foram alteradas** (apenas passaram a usar o shell comum — ver §4).

Regra aplicada: Portal Base = fonte de verdade funcional; tela final do Stitch = fonte de verdade visual.

## 1. Pacotes conferidos

| Pacote | Conteúdo encontrado |
|---|---|
| Base_Revisao_Telas_P19_C_2026-09-24 | Código Next.js/TS (commit de origem 6d137ee), docs, catálogo de 66 telas, testes |
| Parte 01 | P-01…P-06 (mobile + desktop), img_8028/8029 (recursos, não telas), DESIGN.md |
| Parte 02 | P-07, P-08, P-09 (`p_09_relat_rio_semestral`), P-10, P-11 (desktop + estados mobile `_1` e `_2` da mesma tela), P-12, DESIGN.md |
| Parte 03 | P-13, P-14, P-15, P-16, **P-18 (pasta `p09_agenda_do_professor`)**, P-19, DESIGN.md |

38 pastas de tela + 2 recursos. O DESIGN.md é idêntico nos três pacotes. Mapa oficial confirmado: P-17 sem tela própria; `p09_agenda…` = P-18.

## 2. Preservação e restauração

- Repositório git criado sobre a base recebida. Estado original: commit `Baseline…`, **tag `baseline-p19c-2026-09-24`**.
- Restaurar: `git checkout baseline-p19c-2026-09-24` (ou `git diff baseline-p19c-2026-09-24` para ver tudo o que mudou).
- Build, `npm test` e `test:legacy` da base foram executados **antes** de qualquer mudança: verdes.
- Nenhuma migration, nenhum dado inicial, nenhum domínio/regra alterados.

## 3. Método de validação visual

1. As `code.html` do Stitch foram compiladas **offline** (Tailwind 3 com a configuração embutida de cada tela + fontes locais), gerando referências renderizadas na mesma largura do portal. As capturas coincidem com os `screen.png` aprovados.
2. O portal foi exportado (`npm run build`) e capturado com Playwright/Chromium em 1440, 1280, 1200, 1024, 900, 768, 390 e 360 px.
3. Comparação lado a lado referência × portal; correções; nova captura (5 rodadas).
4. O Mural é dinâmico e fica **vazio** nos dados iniciais (seção oculta, regra vigente). Para comparar o Mural, as capturas usam uma sessão de teste com 4 publicações criadas no formato da C-06 — **somente na sessão do navegador de teste; nada foi acrescentado ao código ou aos dados iniciais**. Também há captura sem publicações.

## 4. Inventário P-01 atual × Stitch e o que foi reconstruído

| Aspecto | Antes (base) | Stitch final | Agora |
|---|---|---|---|
| Shell | Menu 256 px branco, item ativo laranja, logo recortada | Menu 288 px `surface-low`, marca "L" + "Portal Larmonia / DOCENTE", grupos Rotina/Acompanhamento/Formação/Conta, cartão de suporte no rodapé | Reconstruído conforme Stitch |
| Item ativo | Pílula laranja | `primary-container` (#5475AF), texto claro | Conforme Stitch |
| Barra superior | 72 px, pessoa em pílula | 64 px translúcida; "Portal Larmonia │ Professor"; sino; avatar + nome + papel + ícone | Conforme Stitch |
| Navegação móvel | Pílula azul no ícone ativo | 5 itens, ativo só por cor | Stitch + marcador curto e peso (acessibilidade) |
| Cabeçalho | Voltar, ícone, título, finalidade, código da tela | Caminho "Professor › Início", título 32 px + subtítulo; à direita data e 3 pílulas-resumo | Conforme Stitch |
| Resumo do dia | 3 cartões numéricos | Pílulas | Pílulas (continuam links para Agenda, Pendências, Orientações) |
| Grade | Próxima ação + indicadores; Aulas × Atenção lado a lado | 7/5: esquerda Próxima ação + Atenção + nota; direita Aulas de hoje; Mural abaixo em 4 colunas | Conforme Stitch |
| Próxima ação | Cartão azul, 2 botões | Cartão `primary`, etiquetas PRÓXIMA AÇÃO + PENDÊNCIA, nota musical, botões branco/translúcido | Conforme Stitch (mobile: gradiente, cronômetro, botões largura total) |
| Precisa da sua atenção | Blocos com faixa lateral | Cartões brancos: ícone em caixa, título + etiqueta, meta, ação "Resolver pendência →" (mobile: botão curto) | Conforme Stitch |
| Aulas de hoje | `AgendaList` compacta (bloco expansível com horário em caixa) | Cartões: horário com relógio, sala, título, meta, pílulas | Novo `TodayLessons`, **mantendo** o bloco expansível com participantes, alertas e Abrir jornada / Consultar substituição |
| Mural | Grade auto-ajustável, ícones Lucide | Cartões com ícone, etiqueta de categoria, título, texto (2 linhas), botão | Conforme Stitch (mobile: lista com rodapé de ação) |
| Tipografia | h1 clamp 26–32, pesos 700–800 | Nunito Sans; h1 32/40, h3 20/28, body 16/24, sm 14/20·500, label 12/16·600 +0,05em | Tokens `--type-*` |
| Raios / sombras | 12–16 px, sombra de nível | Tailwind do Stitch: 12 px (`rounded-xl`), 16 px no mobile, `shadow-sm/md` | Tokens `--ds-radius*`, `--ds-shadow-*` |
| Ícones | Lucide (traço) | Material Symbols Outlined | Material Symbols, servidos localmente (`@fontsource/material-symbols-outlined`) |
| Responsivo | 850 px | Duas composições distintas | ≤ 850 px composição mobile; > 850 px desktop; 2 colunas a partir de 1200 px |

## 5. Arquivos

Criados: `src/components/atoms/icon.tsx`, `src/components/organisms/today-lessons.tsx`, `src/styles/ds-foundation.css`, `src/styles/ds-shell.css`, `src/styles/p01.css`, este documento.

Alterados: `portal-shell.tsx` (markup do shell; lógica intacta), `features/professor/overview.tsx` (apenas `ProfessorHome`), `organisms/mural.tsx` (apenas `Mural`), `organisms/agenda-list.tsx` (extração de `lessonAttention`, sem mudar a saída), `templates/screen-page.tsx` (P-01 desenha o próprio cabeçalho), `app/layout.tsx` (folhas novas e fonte de ícones), `package.json`/lock (+ `@fontsource/material-symbols-outlined`).

Não alterados: domínio, dados, rotas, persistência, testes, telas P-02…P-19 e C/D/A/T/F/S.

## 6. Componentes

Novos/compartilháveis: `Icon`; shell `ds-*` (menu, gaveta, barra superior, navegação inferior); primitivas `lp-pill`, `lp-tag`, `lp-btn` (+ `on-primary`, `tonal`), `lp-link`, `lp-block-head`/`lp-round-icon`/`lp-count`; cartões `lp-attention-item`, `lp-lesson`, `lp-mural-card`; utilitários `d-only`/`m-only`.
Reutilizados: `PortalLink`, `Button`, `Empty`, seletores `attention`, `schedule`, `dayLabel`, `publications`/`activePublication`, lógica de alertas da Agenda.

## 7. Regras funcionais preservadas

- Mesmo cálculo de pendências, orientações novas, "Próxima ação" (1º item) e lista (demais, sem duplicar).
- Mesmos destinos: Resolver/Abrir → P-04/P-10/P-06/P-08/P-09/P-05/P-07/P-17; Ver jornada → P-03; Ver agenda → P-18; Ver todas → P-11; Orientações → P-12.
- Aulas: cancelada sem ação de registro; substituição → P-10; alertas contextualizados por ocorrência; participantes de dupla/turma com acesso individual.
- Mural dinâmico: público, período, prioridade, ordem; oculto sem publicações; CTA só com texto + destino.
- Sem dashboard de desempenho, ranking, meta ou percentual.
- Identificação "Priscilla · Direção (demonstração)" mantida literalmente (contrato testado).
- Foco no título ao trocar de tela, link "Ir para o conteúdo", Esc fecha o menu, `inert` no conteúdo com menu aberto, navegação inferior sai enquanto se digita em registros.

## 8. Diferenças remanescentes para o Stitch (registradas)

Conteúdo demonstrativo do Stitch **não** implementado (sem dado ou regra na base):
1. Próxima ação: "Prazo pedagógico regular", "Aula de Violino de…" e o parágrafo descritivo.
2. Atenção: complemento da meta ("Prática de postura…", "Família solicitou…"); etiqueta "Coordenação MIL" → usa "Orientação".
3. Aulas: "Sala 03 · Acústica", "Planejamento e materiais sincronizados", "Tema: …", "(Lucas & Beatriz)", "Reposição a ser combinada…"; "Cancelada com aviso" → "Cancelada".
4. Mural: subtítulo de data ("9 a 11 de outubro", "Desenvolvimento docente") e metadado à direita no mobile — a publicação não tem esse campo; "Ver todo o mural" — não existe página de mural para o professor.

Decisões visuais para sua confirmação:
5. **Marca**: segui o Stitch (quadrado "L" + "Portal Larmonia / DOCENTE"). A decisão de 19/09 dizia "a logo continua a oficial". Troca simples se preferir a logo.
6. Assinatura do rodapé: "Larmonia · Música para a vida" no lugar de "Larmonia Educacional" (nome demonstrativo).
7. Sino → S-02 Notificações (tela existente). O ícone de pessoa é decorativo; não criei ligação nova.
8. Voltar e selo "P-01 · …" não aparecem no cabeçalho (Stitch). O código da tela foi para a faixa "Versão de teste", agora no rodapé da página em todas as telas.
9. Item ativo do menu: o Stitch define o estilo (`data-active-classes`), mas o PNG não mostra item ativo; mantive o destaque (orientação de localização).
10. Navegação inferior: acrescentado marcador curto e peso 800 no item ativo (estado não depende só da cor).
11. Horário em azul quando a aula tem alerta (no Stitch o critério não é consistente entre desktop e mobile).
12. Cabeçalho "Precisa da sua atenção": no Stitch o título quebra em 2 linhas a 1280 px; aqui os links descem para a linha seguinte quando falta espaço.
13. Mobile ≤ 380 px: títulos da lista de atenção quebram linha em vez de reticências.
14. Duas colunas só a partir de 1200 px (entre 851 e 1199 px: coluna única). No Stitch, `lg` = 1024 px, o que espremia os cartões com o menu lateral.
15. Botões do cartão principal no mobile: 44 px (o secundário tem 40 px no Stitch).
16. "Tempo pedagógico respeitado": texto do Stitch incorporado como está (não existia na base) — confirmar a redação.

## 9. Testes executados

- `npm run typecheck`: ok.
- `npm test`: ok (8 testes de domínio + rotas P/C, catálogo de 66 telas, Direção, Suporte, Mural, Navegação). Uma falha surgiu durante o trabalho (rótulo da Direção dividido em duas linhas) e foi corrigida no código, não no teste.
- `npm run test:legacy`: ok (igual à base).
- `npm run build`: ok, 70 páginas estáticas.
- Lint: o projeto não tem ESLint configurado; `prettier --check` nos arquivos alterados: ok.
- Navegador (Playwright/Chromium): larguras 1440/1280/1200/1024/900/768/390/360 sem rolagem horizontal; gaveta do menu abre e fecha com Esc; bloco da aula expande; "Resolver agora" abre P-04 com aluno e ocorrência; ordem de Tab e destinos de todos os links conferidos; texto a 200 % sem rolagem horizontal na P-01.
- Regressão do shell: P-02, P-03, P-04, P-11, P-18, P-19, C-01, C-02, D-01, F-01, S-02 renderizam sem erro e sem rolagem horizontal em 1280 e 390 px. A 200 % de texto, P-02 e C-01 já rolavam horizontalmente na base; continuam (fora do escopo desta etapa).

## 10. Limitações reais

- Validação em Chromium headless; não houve teste em aparelho físico, Safari/iOS, teclado virtual real nem leitor de tela.
- Fonte de ícones: ~320 KB (woff2). Até carregar, o espaço do ícone fica reservado em branco.
- Classes antigas da P-01 em `portal.css`/`screens.css` ficaram sem uso; não removi para não arriscar outras telas.
- As demais telas usam o novo shell, mas o conteúdo delas ainda é o visual antigo até cada incorporação — o produto só ficará uniforme ao final.
- O protótipo continua sem backend, autenticação ou Emusys.

## Renovação da P-01 com a marca e o Mural em destaque (06/12/2026)

**Divergência visual registrada antes da mudança.** Pedido do responsável pelo projeto, em 06/12/2026, a partir de um pedido do cliente: deixar o Início do Professor menos carregado, aplicar as cores da logo oficial (as mesmas das telas de acesso) e dar ao professor um mural com o que está acontecendo na escola (recital, eventos, comunicados). O mural já é previsto na documentação (ESC-38, EN-30: a Coordenação ou a Direção publica e o professor lê na P-01). A composição aprovada no Stitch (§4) deixa de valer para a P-01 e fica preservada no histórico do git. As demais telas P mantêm o Stitch.

- **Faixa de boas-vindas** nas cores da logo, com data, saudação, finalidade da tela e o resumo do dia em três números (aulas hoje, pendências e orientações, que continuam sendo links para P-18, P-11 e P-12).
- **Mural Larmonia** na coluna principal: a primeira publicação (destaque primeiro, depois a ordem) vira um cartão grande; as demais ficam em cartões com cor por categoria (recital, evento, encontros, formação, comunicado). Vigência, público e ordem continuam em `domain/mural.ts`. Sem publicações, o mural mostra "Nenhuma novidade no mural por enquanto." em vez de sumir.
- **Precisa da sua atenção** abaixo do mural, em lista compacta. **Seu dia** na coluna lateral: próxima ação e aulas de hoje (`TodayLessons`, sem mudança).
- **Saíram:** o caminho "Professor › Início" (o menu já indica a tela), o ornamento e a nota "Tempo pedagógico respeitado".
- **Celular:** uma coluna, na ordem próxima ação, mural, aulas de hoje e atenção.
- **Movimento:** entrada encadeada sutil, aurora lenta e brilho da estrela; desligados com `prefers-reduced-motion`.
- **Dados de demonstração:** `src/data/demo-mural.ts` traz 5 publicações fictícias no formato da gestão do mural, para a versão de teste abrir com conteúdo. Com servidor, o mural vem de `GET /api/professor/mural/`.
- **Estilos:** `src/styles/th-home.css`, só com tokens. Em `tokens.css` entraram `--elevation-card` e `--elevation-raised` (apelidos de `--depth-1` e `--depth-2`). O motivo: a catraca de tokens conta como sombra literal qualquer `box-shadow` com dígito, inclusive o do nome `--depth-1`.

## Versão visual da P-01 e menu lateral com destaque (06/12/2026, segunda rodada)

O responsável pelo projeto não aprovou a composição anterior (faixa azul e destaque do mural em degradê) e pediu um início mais visual, com gráficos, no padrão das telas de acesso. Esta versão substitui a da seção anterior. Também foi pedido mais destaque no menu lateral, com opção de recolher para ficar só com os ícones.

**P-01:**
- Página clara com o brilho suave das cores da logo ao fundo, cartões brancos e cores da marca só como acento. Não há cartões azuis nem degradês nos cartões.
- Cabeçalho com data, saudação e uma frase-resumo ("Hoje você tem 4 aulas e 18 pendências").
- Quatro números do dia, todos links: aulas hoje (com o horário da primeira), pendências, orientações novas e alunos nas aulas de hoje.
- **Sua agenda de hoje** em linha do tempo (`organisms/day-timeline.tsx`). A situação de cada aula aparece por cor e por texto: prevista, com pendência ou cancelada. Cada aula abre a jornada.
- **Comece por aqui**: a próxima ação.
- **Pendências por tipo** em barras horizontais ordenadas. **Aulas da semana** em colunas de segunda a sábado, com o dia atual em destaque. **Precisa da sua atenção** em lista compacta. **Mural Larmonia** em cartões brancos com faixa e ícone na cor da categoria; a primeira publicação ocupa mais espaço.
- **Gráficos** (`organisms/charts.tsx`, `styles/ds-charts.css`):
  - feitos pela skill de visualização: uma série e uma cor por gráfico, barras de até 24 px, valor na ponta;
  - dica no hover (`title`) e uma tabela equivalente para leitores de tela;
  - mostram só agenda e tarefas, sem meta nem indicador de desempenho docente (regra da P-01 no catálogo);
  - as três cores da logo reprovam como paleta categórica no validador (amarelo com contraste 1,57:1; azul abaixo do piso de croma), por isso não aparecem juntas como séries de dados.
- Movimento de entrada encadeado, barras que crescem e pontos da linha do tempo; tudo desligado com `prefers-reduced-motion`. Estilos em `src/styles/tv-home.css`, só com tokens. O `th-home.css` da versão anterior foi removido.

**Menu lateral (todas as áreas):**
- Fundo no padrão do palco das telas de acesso: azul profundo da marca, brilho suave e o fio de três cores. Item ativo em pílula branca com ícone coral; avatar amarelo.
- Botão para recolher e expandir. No modo recolhido ficam só os ícones; os nomes continuam acessíveis e aparecem como dica. A escolha fica guardada no navegador (`larmonia-menu-compacto`). No celular continua a gaveta.
- No celular, o símbolo da logo também substitui o ícone de escola na barra superior.

## Ajustes de cor, data e botão do menu (06/12/2026, terceira rodada)

Pedido do responsável pelo projeto: a P-01 estava branca demais; o dia no topo estava errado; o nome do professor deveria ganhar um cartão de destaque; e o botão de recolher o menu estava colado à logo e desalinhado.

- **Cores da marca:**
  - números do dia em blocos de cor sólida: azul (branco a 5,1:1), coral escurecido (branco a 5,0:1), amarelo com texto marrom-escuro (6:1) e azul suave;
  - "Comece por aqui" em tom coral e "Aulas da semana" em tom amarelo;
  - aulas da linha do tempo em tom azul ou coral, conforme a situação;
  - mural com fundo no tom da categoria;
  - brilho da marca mais forte ao fundo;
  - nenhum degradê nos cartões.
- **Cartão de boas-vindas:** saudação com o nome em destaque, frase-resumo, atalhos para a agenda e as pendências, fio de três cores e o símbolo da logo em camadas com o mesmo movimento das telas de acesso.
- **Data:** o cabeçalho mostra a data real de hoje no fuso institucional (America/Fortaleza), lida do servidor (`GET /api/saude/`, `horaServidor`; `src/infrastructure/hora-servidor.ts`). O relógio do navegador não é usado (AUD-04/05, `tools/verify_temporal.cjs`), e sem servidor aparece o dia da demonstração. Os dados fictícios continuam na data de referência da demonstração (`DEMO_REFERENCE_DATE`, 14/09/2026); quando ela não é hoje, o cartão da agenda avisa "Agenda de demonstração · segunda-feira, 14 de setembro". Os textos da tela passaram a dizer "no dia" e "na sua agenda", em vez de "hoje", para não afirmar algo que a demonstração não garante.
- **Botão de recolher:** saiu da linha da logo e virou um círculo na borda direita do menu, centrado na altura do símbolo da logo, nos modos expandido e recolhido.

## P-02 · Meus alunos no novo padrão (06/12/2026)

A Direção aprovou o novo layout do Início, e o responsável pelo projeto pediu o mesmo padrão na P-02. A composição Stitch anterior (`p02_carteira_de_alunos`) deixa de valer para esta tela e fica no histórico do git. Dados, regras e destinos não mudaram:
- carteira pela titularidade atual (`inActiveRoster`);
- busca, filtros de formato e nivelamento, período Hoje/Todos, paginação e agrupamento por dia;
- acesso à jornada de cada participante de dupla ou turma, "Informar inconsistência" e vínculos encerrados por troca definitiva.

- Cartão de cabeçalho igual ao do Início, com a data do servidor (`useHojeServidor`, em `src/infrastructure/hora-servidor.ts`, agora compartilhado) e o símbolo da logo em camadas.
- Números da carteira em blocos coloridos: alunos e jornadas, pendências (link para a P-11), duplas e turmas.
- **Alunos por instrumento** (barras horizontais, `RankedBars`), na coluna lateral junto com os vínculos encerrados. É informativo: sem meta nem desempenho.
- Busca e filtros num cartão. Cartões de atendimento com faixa e tom da cor do formato (individual azul, dupla coral, turma amarela), situação, pendências e orientações em etiquetas, e botão principal de largura total no celular.
- Estilos em `src/styles/ts-students.css`, só com tokens. O `p02.css` da composição anterior foi removido.

### P-02 · segunda rodada (06/12/2026)

Pedido do responsável pelo projeto, após conferir a P-02:

- **Filtros:** os menus suspensos de formato e nivelamento viraram grupos de botões (`components/molecules/choice-chips.tsx`), com todas as opções à vista e a contagem por formato.
- **Cartões ou lista:** o professor escolhe a visualização, e a escolha fica no rascunho da tela (`layout`). A lista mostra horário, aluno ou grupo (com os participantes), situação, etiquetas, abrir jornada e informar inconsistência.
- **Situação da aula** com cor e texto padronizados em cartões, lista, legenda e gráfico:
  - **Próxima aula** em amarelo, com ponto pulsante;
  - **Agendada** em azul;
  - **Realizada** em verde;
  - **Cancelada** em cinza e riscada.
- **Regra da "próxima aula":** é a primeira aula agendada a partir do dia da agenda (data de referência do Portal). Não usa o relógio do navegador (AUD-04/05). Quando o servidor fornecer a hora operacional, a marcação passa a seguir o horário real.
- **Situação das aulas:** barra segmentada (`SegmentedBar`, em `organisms/charts.tsx`) com legenda e tabela para leitores de tela.
- **Cartões padronizados:** a mesma estrutura em todos (cabeçalho, situação e horário, etiquetas, participantes, ações no rodapé) e a mesma altura por linha. A faixa lateral segue a situação; o formato aparece no avatar e no texto.
- **Celular:**
  - cabeçalho compacto, sem o símbolo, com os atalhos lado a lado;
  - números menores;
  - busca e filtros na primeira linha, período e visualização na segunda;
  - botões de largura total;
  - sem rolagem lateral.

### P-02 · terceira rodada (06/12/2026)

- **Formato e Nivelamento** voltaram a ser menus suspensos, agora no visual do novo padrão (`components/molecules/dropdown.tsx`): botão com rótulo e valor, cor da marca quando há filtro, lista com contagem e ✓, teclado (setas, Enter, Esc, Home e End) e papéis ARIA de listbox. O componente de grupos de botões (`choice-chips`) da rodada anterior foi removido.
- **Ações dos cartões padronizadas:** "Abrir jornada" (também em duplas e turmas, com o mesmo destino de antes) e "Informar inconsistência" ficam lado a lado, como dois botões iguais que ocupam a largura toda, também no celular.

## P-18 · Agenda no novo padrão (06/12/2026)

Com a P-02 aprovada pela Direção, o responsável pelo projeto pediu a Agenda no mesmo padrão. A composição Stitch anterior ("p09_agenda") fica no histórico do git. Dados, regras e destinos não mudaram:
- dia escolhido em `state.professor.date` (domingo pula para segunda) e navegação por semana e por data;
- filtro de formato (Todas, Individual, Turmas e duplas);
- ação principal da aula: substituição na P-10, "Registrar aula" quando o registro está pendente, "Planejar" ou "Consultar planejamento" na P-19 da aula futura, e "Ver registro realizado";
- participantes, "Precisa da sua atenção", contexto da substituição e volta à mesma posição da lista;
- cancelamento continua sem gerar registro pendente.

- Cartão de cabeçalho com a data do servidor, o resumo da semana, o botão "Dia da agenda" e o filtro de formato num menu suspenso (`Dropdown`), com contagem do dia.
- **Semana como gráfico:** cada dia mostra o número de aulas e uma barra proporcional ao dia mais cheio. O dia escolhido fica em azul da marca com a barra amarela, e o dia da agenda leva uma etiqueta.
- Números do dia em blocos coloridos: aulas, pendências (link para a P-11), substituições e canceladas.
- **Cronograma do dia:** linha do tempo com a situação padronizada da P-02 (próxima, agendada, realizada, cancelada), com a mesma regra da "próxima aula", sem relógio do navegador. Uma aula com registro concluído conta como realizada.
- Ações da aula lado a lado e do mesmo tamanho: "Abrir jornada" ou "Jornada do grupo", mais a ação principal.
- **Situação do dia** em barra segmentada (`SegmentedBar`) e resumo de pendências e cancelamentos. A substituição aparece num cartão amarelo.
- **Celular:**
  - cabeçalho compacto;
  - semana em seis colunas curtas;
  - horário e ponto numa linha acima de cada aula, com o cartão na largura toda;
  - etiquetas quebram a linha;
  - sem rolagem lateral.
- Estilos em `src/styles/ta-agenda.css`, só com tokens. O bloco `.lp-ag-*` de `p16-p19.css` foi removido.

### P-18 · calendário próprio e ajustes (06/12/2026)

- **Calendário da marca** (`components/molecules/date-picker.tsx`) no lugar do seletor de data nativo da Agenda:
  - botão com a data por extenso; cartão com o mês e os dias de segunda a domingo;
  - dia escolhido em azul, dia da agenda com anel amarelo, ponto coral nos dias com aulas (respeitando o filtro de formato) e domingos indisponíveis;
  - atalho "Ir para o dia da agenda";
  - teclado: setas, PageUp e PageDown para o mês, Enter e Esc;
  - contas em texto AAAA-MM-DD e UTC ao meio-dia, sem relógio do navegador.
- **Botão "Dia da agenda" removido do cabeçalho:** só levava ao dia de referência e, já nele, não fazia nada visível. O atalho continua no calendário, e a etiqueta "Dia da agenda" continua na semana.
- **Correção:** ao abrir o menu de formato, o conteúdo do cartão de cabeçalho subia. O cartão cortava o que passava das bordas, e o foco na opção rolava o conteúdo dele. Agora o cabeçalho da Agenda não corta o menu, e o menu suspenso e o calendário focam sem rolar (`preventScroll`).

## P-11 · Pendências no novo padrão (06/12/2026)

Com a Agenda aprovada pela Direção, o responsável pelo projeto pediu as Pendências no mesmo padrão. A composição Stitch anterior fica no histórico do git. Dados, regras e destinos não mudaram:
- lista de `teacherAttention`, a mesma fonte do Início e dos fluxos de origem;
- não existe "marcar como resolvida": a pendência some quando o fluxo de origem é concluído;
- categorias pela tela de destino;
- busca, grupos com "Mostrar mais", paginação, orientações para leitura (que não são pendência) e rascunhos retomáveis, com a mesma chave de rascunho do filtro.

- Cartão de cabeçalho com a data do servidor, o total de pendências e os atalhos para os rascunhos e a agenda.
- Números em blocos coloridos: pendências, registros de aula, nivelamento e orientações novas.
- Busca e filtro de tipo num menu suspenso (`Dropdown`), com contagem.
- **Cartões padronizados por tipo** (coral para aula e relatório, azul para apoio, Momento Atual e orientação, amarelo para nivelamento e experiência): ícone, o que fazer, aluno, contexto da aula, e "Abrir jornada" com a ação principal lado a lado e do mesmo tamanho.
- Coluna lateral: **Pendências por tipo** (`RankedBars`), orientações para leitura com acesso direto e rascunhos em andamento.
- Celular: cabeçalho compacto, números menores, busca e filtro empilhados, ações lado a lado.
- Estilos em `src/styles/tp-pending.css`, só com tokens. As classes `.lp-pend-*` continuam em uso na S-02 (Notificações) e não foram removidas.

## P-12 · Orientações no novo padrão (06/12/2026)

Pedido do responsável pelo projeto, depois da P-11. Ajuste da P-11 na mesma rodada: o botão "Rascunhos" do cabeçalho saiu, porque não levava a lugar perceptível; o cartão "Rascunhos em andamento" continua na coluna lateral.

Na P-12, dados, regras e conteúdo não mudaram:
- orientações e pedidos de complemento visíveis pela titularidade (`supportVisibleTo`);
- situações (Aguardando resposta, Informativa, Respondida, Sem efeito, Atendido), próximo passo e prazo;
- formulário de retorno da P-06 com rascunho, pedido original, histórico, assinatura e nada de anotação interna;
- grade lista/detalhe de `p10-p12.css`: o detalhe fica ao lado no desktop e logo abaixo do item escolhido no celular.

- Cartão de cabeçalho com a data do servidor e o resumo de ativas e encerradas.
- Números por situação: com você, com a Coordenação, novas e encerradas.
- **Situação das orientações** em barra segmentada; busca e filtro de situação num menu suspenso (`Dropdown`), com contagem.
- Itens com a cor da situação (com você em coral, com a Coordenação em azul, encerrada em cinza) e borda azul no item aberto.
- Detalhe com o fio de três cores, orientação vigente em azul, complemento em amarelo e próximo passo em coral. O botão de resposta ocupa a largura toda, e "Abrir jornada" e "Abrir pedido de apoio" ficam lado a lado e do mesmo tamanho.
- Estilos em `src/styles/tg-guidance.css`, só com tokens e escopados em `.tg-guidance`, carregados depois de `p10-p12.css`.

## P-03 · Jornada do aluno no novo padrão (07/12/2026)

Pedido do responsável pelo projeto, depois de Pendências e Alunos em lista. A composição Stitch anterior (P-03, `INCORPORACAO-STITCH-P02-P03.md`) fica no histórico do git. Dados, regras e destinos não mudaram:
- "Registrar aula" continua abrindo a escolha da aula (P-04 ou P-10), e Planejar aula (P-19), Pedir apoio (P-06) e Indicar experiência (P-07) levam aos mesmos destinos;
- última aula, Acompanhamento Singular, Momento Atual, histórico, mapa ou evolução, orientações da coordenação, apoio, experiências e próxima aula continuam com o mesmo conteúdo e a mesma ordem no celular;
- a jornada de dupla ou turma continua com as aulas do grupo e o acesso à jornada individual de cada participante.

- **Cartão de cabeçalho** com a data do servidor, "Voltar" (ou "Meus alunos") e "Informar inconsistência" como botões lado a lado no topo, o nome com o avatar, a etiqueta "Jornada aberta · instrumento · núcleo", o professor e a idade, e as quatro ações. A barra de retorno solta e o caminho repetido saíram: o topo do portal já mostra "Professor › Jornada do aluno".
- **Números em blocos coloridos:** aulas registradas (leva ao histórico), pedidos de apoio (leva ao pedido na P-06), experiências indicadas (P-07) e próxima aula (P-19, com a situação do planejamento). Substituem as etiquetas de situação e o aviso de apoio do celular.
- **Cartões com faixa e tom da cor do tipo:** aula, mapa e histórico em azul; orientações e apoio em coral; Momento Atual, experiências e próxima aula em amarelo; Singular em verde. Caixas internas em branco e botão do mapa no padrão dos botões novos.
- Celular: cabeçalho compacto sem o símbolo, Voltar e Informar inconsistência lado a lado, números em duas colunas e o histórico como lista de itens soltos.
- Estilos em `src/styles/tj-journey.css`, só com tokens e escopados em `.tj-journey`, carregados depois de `p03.css`. A C-05 usa os mesmos cartões de orientação e não muda.

## P-04 · Registrar aula no novo padrão (07/12/2026)

Pedido do responsável pelo projeto, depois da P-03. A composição Stitch anterior (`INCORPORACAO-STITCH-P04-P06.md`) fica no histórico do git. Dados, regras e destinos não mudaram:
- os mesmos campos, seções numeradas, ajudas, obrigatoriedade, conferência antes de concluir, correção com motivo e nova versão;
- rascunho automático por aula;
- continuidade anterior, planejamento prévio só para consulta, apoio pedagógico e versões do registro;
- o retorno pela trilha real (Jornada, Pendências, Agenda…), agora pelo `useRecordBack`, extraído do `RecordTop` sem mudar a regra.

- **Cartão de cabeçalho** com a data do servidor, "Voltar" e a etiqueta "Rascunho preservado nesta sessão" no topo, o título, o aluno com avatar e a etiqueta de instrumento e núcleo, e o docente responsável.
- **Números em blocos coloridos:** data e horário da aula, modalidade (com o grupo e o número de participantes), aula anterior e versão do registro (novo ou correção).
- **Painéis e seções com faixa e tom:**
  - continuidade anterior em azul, planejamento em amarelo, apoio em coral e versões em cinza;
  - as seções do formulário em azul, coral, amarelo e verde, com o número da seção na cor da faixa;
  - opções marcadas em azul da marca;
  - barra de ações com os botões no padrão novo.
- Celular: cabeçalho compacto, números em duas colunas e painéis de contexto em acordeão, como antes.
- Estilos em `src/styles/tr-record.css`, só com tokens e escopados em `.tr-record`, carregados depois de `p04-p06.css`. As outras telas de registro (P-05, P-06, P-10 e demais) não mudam.

## P-15 · Perfil e suporte com layout próprio (07/12/2026)

Pedido do responsável pelo projeto: a tela estava "branca demais" e o botão "Encerrar sessão" repetia o "Sair" do menu do perfil. Dados e regras não mudaram:
- nome e perfil de acesso definidos pela instituição; foto opcional (JPG, PNG ou WebP até 2 MB);
- vínculos derivados da carteira real (modalidades, núcleos, jornadas e substituições autorizadas);
- as duas preferências de aviso existentes, com o mesmo rascunho;
- o mesmo canal de suporte técnico e a mesma abertura automática quando um chamado aguarda o professor.

- **Cabeçalho com a identidade:** data do servidor, título, foto (ou iniciais) com borda amarela, nome, etiqueta "Professor", aviso de que nome e perfil vêm da instituição e as ações da foto lado a lado. O antigo cartão "Minha conta" saiu.
- **Números em blocos coloridos:** modalidades, núcleos, jornadas na carteira e chamados técnicos (com quantos aguardam o professor).
- **Mosaico de cartões tingidos no tom da seção**, com o ícone em bloco de cor sólida e caixas internas brancas: Vínculos em coral, na largura total (gráfico de jornadas por núcleo ao lado das modalidades); Preferências em amarelo e Suporte em azul, lado a lado.
- **Sem o cartão "Sessão":** sair fica só no menu do perfil (shell). O aviso de rascunhos não enviados que existia nesse cartão saiu junto.
- Celular: identidade compacta, números em duas colunas, cartões empilhados e botões de largura total.
- Estilos em `src/styles/tpf-profile.css`, só com tokens e carregados depois de `p13-p15.css`, de onde saíram cerca de 300 linhas que ficaram sem uso.

## Correções gerais e peças compartilhadas (07/12/2026)

- **Modal:** os cartões dentro do modal (ex.: acompanhamento do Pedido de apoio) não encolhem mais na área com rolagem; antes ficavam cortados (`ds-modal.css`).
- **Placeholders:** todo campo de registro mostra texto de apoio. Padrão em `molecules/field.tsx` (`PLACEHOLDER`: "Digite aqui", "Escreva aqui com suas palavras…", "Selecione uma opção") e texto específico por campo via `FormField.placeholder`. Só orientam a escrita; não criam regra.
- **Peças do novo padrão:** `features/institutional/screen-hero.tsx` (cabeçalho com data do servidor e arte da logo), `molecules/kpis.tsx` (quatro números) e `molecules/tile.tsx` + `ds-tiles.css` (cartão tingido no tom da seção, botão principal na cor do cartão; carregado por último).
- **Fora desta rodada:** as telas de `/formacao/` (F-xx), que terão um design próprio.

## P-05, P-07, P-08, P-09, P-10, P-13, P-14, P-16, P-19 · telas de registro do professor no novo padrão (07/12/2026)
- Novo `src/features/professor/record-hero.tsx` (RecordHero): ScreenHero com Voltar (useRecordBack), identidade do aluno, etiquetas `tj-tag` e linha `tj-meta`. Substitui RecordTop/RecordTitle/RecordIdentity nas nove telas.
- Estilos em `src/styles/tpx-professor.css` (classe `.tpx-rec`): cartões/painéis/seções de formulário com faixa e tom (azul, coral, amarelo, verde), Kpis e cabeçalho compactos no celular.
- P-05: Kpis (versão vigente, aulas desde a revisão, versões anteriores, última revisão) e placeholders nos 5 campos de texto do Momento Atual.
- P-07: filtro de tipo agora é Dropdown. P-13: filtros de tipo e período em Dropdown, Kpis de contagem; o seletor de outra jornada continua `<select>` em `label.lp-tl-switch` (contrato de tools/verify_identity.cjs).
- P-10: alinhada à P-04 (`tr-record`), Kpis de data, modalidade, aula anterior e registro. P-19: "Trocar aula" em Dropdown. P-14, P-16, P-09, P-08: cabeçalho novo.

## C-01 a C-14 · Coordenação no novo padrão (07/12/2026)
- Cabeçalho `ScreenHero` (classe `cx-head`) em todas as telas, no lugar de `lr-hero`/`lc-hero`/`lq-hero`/`ls-header`. C-03 usa Voltar nas ferramentas e mantém etiquetas e fatos (situação, prioridade, responsável, prazo) no cabeçalho.
- Contagens de C-01, C-10, C-08, C-09 e C-11 viraram `Kpis` (3 ou 4 blocos; CSS `:has` ajusta a grade para 3). C-04, C-05, C-07 e C-08 usam a etiqueta `tj-tag` no cabeçalho.
- Filtros: `Pill` de `registry-ui.tsx` agora renderiza `Dropdown` (ponto único); C-02 também.
- Ações do cabeçalho em `tv-btn` (`cx-actions`), mesmo tamanho; largura total no celular.
- Placeholders em textareas e input de `queue-card.tsx` e `support-detail.tsx`.
- Estilos novos em `src/styles/tc-coordination.css`.

## D-01 a D-04 · Direção no novo padrão (07/12/2026)
Cabeçalho `ScreenHero` (data do servidor, h1, apoio, etiquetas e aviso de demonstração em tom amarelo). Cartões de panorama em azul, coral, amarelo e suave; painéis, atenção e detalhes com borda e fundo tingidos. Filtros de lista (Papel, Tipo, Situação do pedido) viram `Dropdown`. D-03: "Registrar concessão" com `tv-btn`. Dados e regras intactos. CSS em `td-direction-system.css`.

## D-05, A-01, T-01 a T-04 · Seções coloridas (07/12/2026)
Conteúdo envolto em `.td-ops`: aviso em amarelo, seções em azul, coral e amarelo, links no tom azul. Placeholders específicos via `field()` (shared.tsx). Cabeçalho segue o do shell (ver pendência).

## S-02 e S-03, S-05 a S-10 · Notificações e estados (07/12/2026)
S-02 com `ScreenHero` e "Marcar todos como lidos" no topo; cartões de aviso tingidos. Estados com cartão centralizado nos tons (azul, verde, amarelo, coral), botões `tv-btn` do mesmo tamanho (largura total no celular). S-06 com `ScreenHero`.

## S-11 · Suporte técnico (07/12/2026)
Mesmo estilo `.td-ops`; embutido na P-15 continua funcionando. Placeholders específicos nos campos.

Complemento da revisão final: os cartões `lr-card`/`lc-card` da Coordenação foram tingidos pelo significado (azul padrão, coral para decisão e apoio, amarelo para orientação e marcos, verde para concluído, suave para vazio) em `tc-coordination.css`; D-05, A-01, T-01 a T-04 e S-11 ganharam o `ScreenHero` com título e propósito do catálogo (`screens.tsx`, lista `customHeading` em `screen-page.tsx`).

## P-01 · Mural sem publicações (07/12/2026)

As cinco publicações do mural na versão de teste são fictícias (`src/data/demo-mural.ts`). No Portal com servidor, o mural vem de `GET /api/professor/mural/` e mostra só o que a Coordenação ou a Direção cadastrarem (Publicado ou Programado, na vigência, para todos ou para o professor). A ligação da P-01 a essa rota ainda está pendente.

- **Estado vazio no padrão novo:** em vez da caixa tracejada, um cartão tingido de azul com o ícone do mural em bloco sólido, "Nenhuma novidade no mural por enquanto", a frase "Quando a Coordenação ou a Direção publicarem recitais, eventos ou comunicados, eles aparecem aqui." e os três pontos nas cores da logo (no celular, sem os pontos e com o texto justificado).
- Estilos em `tv-home.css` (`.tv-mural-empty*`), só com tokens.

## P-04 · Registrar aula em etapas (07/12/2026)

Os cartões do registro ainda estavam no formato antigo. Novo layout, só de apresentação: campos, regras, validação, rascunho e conferência continuam os mesmos do `RecordForm`.

- **Barra de etapas** (`record-steps.tsx`): fixa no topo durante a rolagem, com as quatro etapas nas cores da logo (azul, coral, amarelo, verde). Cada etapa mostra "Falta preencher", "Preenchida" (número vira ✓ no tom da etapa) ou "Opcional", e o contador "N de M obrigatórias preenchidas". Tocar numa etapa leva até ela. A barra só lê o formulário; não grava nem bloqueia nada.
- **Cartões de etapa:** fundo branco com borda no tom, cabeçalho em faixa colorida com número em medalhão e etiqueta em pílula branca. Campos com borda no tom e foco na cor da etapa. "Esta aula já foi realizada?" e "Foco da aula" lado a lado no computador; quando só há um campo curto, ele ocupa a linha.
- **Participação:** um cartão por aluno (dois por linha no computador), com ponto colorido no nome; "Presente" fica verde, "Ausente" coral e "Não informada" neutra.
- **Contexto:** Continuidade anterior e Apoio pedagógico com cabeçalho em faixa colorida; no computador a coluna acompanha a rolagem. No celular (até 850 px) os dois painéis vão para depois da última etapa e dos botões, fechados, e só abrem quando o professor toca (pedido do responsável).
- Estilos em `trn-lesson.css` (escopo `.trn-lesson`, carregado depois de `tr-record.css`), só com tokens.

## P-04 · Registrar aula em passo a passo (07/12/2026)

A Direção achou a tela de registro pesada demais. A P-04 foi refeita como passo a passo, só na apresentação: campos, regras, validação, rascunho e conferência continuam os mesmos do `RecordForm`. Substitui a "barra de etapas" da seção anterior.

- **Cabeçalho leve:** sem os quatro blocos de números. Abaixo do nome do aluno, pílulas separadas: instrumento (coral, ícone de nota), "Núcleo" (azul, ícone de escola) e, na Iniciação Musical, "Etapa IM1/IM2/IM3" (amarelo). A documentação chama IM1–IM3 de etapas internas. Os dados da aula ficam numa linha só: data e horário, modalidade e participantes, novo registro ou correção (com a versão que fica no histórico) e o docente responsável. No celular, as pílulas aparecem sem os rótulos.
- **Uma etapa por vez** (`record-steps.tsx`):
  - Trilha clicável com as quatro etapas nas cores da logo, ligadas por uma linha. A etapa atual fica em destaque, as feitas mostram ✓ e as opcionais têm borda tracejada. Acima da trilha: "Etapa N de 4 · título".
  - Na barra de ações: "Voltar à jornada" (só na primeira etapa) ou "Etapa anterior", e "Próxima etapa". "Conferir e concluir registro" só aparece na última etapa.
  - "Próxima etapa" não avança se faltar campo obrigatório da etapa atual e mostra o aviso do navegador.
  - Se o professor tentar concluir com obrigatório vazio em outra etapa, a tela abre essa etapa na hora. O estado é lido com `validity.valid`, porque `checkValidity()` dispara `invalid`.
- **Contexto recolhido:** Continuidade anterior, Planejamento prévio, Apoio pedagógico e Versões ficam numa faixa "Para consultar, se precisar", fechados e com o resumo visível. No celular (até 850 px) a faixa vai para depois do formulário.
- Estilos em `trn-lesson.css` (`.trw-*`), só com tokens.

## Geral · Perfis sempre em círculo (07/12/2026)

Pedido do responsável: "tudo que for perfil seja uma bola e não um quadrado". Uma regra única em `ds-avatar.css`, carregado depois de `ds-tiles.css`, deixa redondos o `Avatar` do DS (`.ds-avatar-box`), o avatar do menu (`.ds-avatar`), `.avatar`, os avatares das listas e painéis (`.lr-avatar`, `.roster-avatar`, `.lp-tl-head-avatar`), a foto do perfil (`.tpf-photo`) e as iniciais nas listas (`.row-media` sem ícone). Os ícones das listas continuam quadrados arredondados. O `!important` é proposital: é uma regra de identidade para o Portal inteiro.

## P-03 · Jornada com linha do tempo de verdade (07/12/2026)

O responsável achou a jornada pesada e pediu uma linha do tempo "de verdade", com pontos e a atividade de cada ponto, colorida. Só apresentação: os registros são os de `useJourneyRecords` (os mesmos da P-13) e a próxima aula vem de `plannable`, como antes.

- **Linha do tempo** (`journey-timeline.tsx`, estilos `.tjt-*` em `tj-journey.css`):
  - Ocupa a coluna principal, com o rótulo "Linha do tempo e histórico" (texto exigido por `verify_native_routes.cjs`), o título "O caminho de {nome}" e a contagem de registros desde a primeira data.
  - Filtro por tipo (`Dropdown`), "Linha do tempo completa" (P-13) e legenda de cores.
  - Em largura suficiente (container ≥ 44rem), os pontos alternam dos dois lados de uma linha central em degradê azul → coral → amarelo. Os cartões têm uma setinha apontando para o ponto, e a data grande fica do lado oposto. No estreito, a linha vai para a esquerda.
  - Cores por tipo: aula azul, apoio coral, experiência amarelo, nivelamento e evolução verde, Momento Atual laranja, relatório neutro. A próxima aula é um ponto tracejado no topo, com "Planejar esta aula"/"Consultar planejamento".
  - A última aula registrada fica em destaque: ponto pulsando (sem animação com movimento reduzido), trabalho realizado, continuidade para o próximo encontro e "Consultar registro completo".
  - Cada ponto tem "Ver detalhes" com o conteúdo de antes. Mostra 6 por vez, com "Mostrar registros mais antigos".
- **Menos peso:** saíram o cartão "Última aula registrada" (agora é o destaque da linha), o cartão "Próxima aula" da lateral (agora é o ponto futuro) e o histórico em abas (`journey-history-tabs.tsx`, removido por não ter mais uso). O Acompanhamento Singular e o Momento Atual passaram para o topo da lateral.
- **Ações do cabeçalho em cartões:** abaixo do nome da docente, os quatro botões, que tinham tamanhos diferentes e deixavam o último sozinho na segunda linha, viraram quatro cartões iguais (`.tj-act`) nas cores da linha do tempo:
  - Registrar aula: principal, azul sólido; continua abrindo a escolha da aula, com seta que vira.
  - Planejar aula: verde. Pedir apoio à coordenação: coral. Indicar experiência musical: amarelo.
  - No computador ficam em formato vertical (ícone e seta em cima, texto embaixo) e em 4 colunas, ou 2 abaixo de 1100 px. No celular, 2×2 com ícone e rótulo curto. Destinos inalterados.
- **Marco consolidado de evolução na linha do tempo (CT-12/VT-13):** a decisão D3 da Direção ("LT-1 ampliada") preserva os tipos da P-13, e o CT-12 manda exibir o marco. Faltava esse ponto na linha resumida da P-03. Agora cada validação formal da Coordenação com mudança de nível vira um ponto "Marco consolidado":
  - Usa a mesma fonte e os mesmos textos da P-13 (`consolidatedMilestones`): instrumento, quantidade de conteúdos, versão validada, autoria, a lista "anterior → novo" de cada conteúdo (visível no cartão) e "Consultar mapa e versões" (P-08). Nunca mostra nível geral do aluno.
  - Ponto verde maior com anel amarelo, cartão em tom verde liso.
  - Os demais candidatos da LT-1 ampliada (início e encerramento, troca de professor, substituições relevantes, recital realizado, Encontros e Sessões, marcos pedagógicos) **não** entraram: a lista final depende da avaliação pedagógica da Coordenação, que não consta na v1.6.
  - Conferido simulando no navegador o cenário do teste `marco-consolidado.test.cjs` (estado restaurado depois).

## P-10 · Aula de substituição em passo a passo (07/12/2026)

Os cartões do registro estavam no formato antigo. A P-10 passou para o mesmo padrão aprovado na P-04, só na apresentação: campos, regras, validações, versões, autoria e privacidade do planejamento do titular não mudaram.

- **Cabeçalho:** sem os quatro blocos de números. Os dados da aula ficam numa linha (data e horário, modalidade, situação do registro, "Registro próprio, com a sua autoria"). As etiquetas de substituição e acesso temporário, a linha do titular/substituto/sala e a orientação de continuidade da Coordenação continuam.
- **Em destaque, acima das etapas:** "Continuidade registrada pelo titular", em faixa amarela, porque é o que o substituto mais precisa.
- **Contexto recolhido:** em "Para consultar, se precisar" ficam "Continuidade pedagógica" (foco do Momento Atual, última aula, o que foi trabalhado, estratégias que funcionam e o aviso de que o planejamento do titular é privado) e "Versões deste registro". No celular vão para depois do formulário.
- **Uma etapa por vez:** Frequência e participação → Aula realizada → Continuidade, só as presentes, na ordem do formulário. Usa os mesmos `useRecordWizard`/`RecordSteps`/`StepNav` da P-04. A trilha agora se ajusta ao número de etapas.
- Saiu a classe `tpx-rec` desta tela, que aplicava o estilo antigo dos cartões.
- **`StudentPills` (record-hero.tsx):** instrumento, núcleo e etapa interna em pílulas separadas. É usado pelo `RecordHero`, então vale para todas as telas de registro do professor que mostram o aluno, e também pela P-04.

## Toasts da Larmonia para campos obrigatórios (07/12/2026)

Pedido do responsável: qualquer aviso de cadastro obrigatório deve sair como o toast personalizado da Larmonia. Só apresentação: o que é obrigatório continua definido em cada formulário (`required`, `validate` do RecordForm, regras do domínio).

- **Novo tipo `warning` no `ToastStack`:** título "Falta preencher", ícone `edit_note`, laranja da marca com borda lateral. Os campos que faltam aparecem em pílulas, e tocar numa pílula leva ao campo. É anunciado de imediato (`role="alert"`).
- **No `PortalProvider`, valendo para o portal todo:**
  1. O evento `invalid` de qualquer formulário vira um único toast por tentativa, no lugar do balão do navegador. O primeiro campo recebe o foco, e os campos ficam destacados (`data-missing`) até serem preenchidos.
  2. Mensagens `role="alert"` das telas (por exemplo "Informe o código" ou "Preencha os campos obrigatórios") também viram toast, sem repetir a mesma mensagem em 2,5 s. O texto continua no formulário.
- **Passo a passo (P-04/P-10):** "Próxima etapa" avisa todos os campos que faltam na etapa. Ao salvar com campo vazio em outra etapa, abre a etapa do primeiro campo.
- **`Select`:** em campo obrigatório, a opção literal "Selecione" conta como não escolhida, para o aviso sair já na etapa. A regra do domínio ("Confirme a realização da aula") não muda.
- **Celular:** o aviso "Falta preencher" fica no topo, para não cobrir os botões da barra de ações.

## P-03 · Jornada da dupla/turma no padrão novo (07/12/2026)

Pedido do responsável: a jornada do grupo estava feia, sem linha do tempo e com pouca ajuda ao professor. A estrutura funcional continua a mesma (INCORPORACAO-STITCH-P02-P03): aulas do grupo com Planejar e Consultar/registrar, participantes com a Jornada individual, orientações e inconsistência. Componentes em `features/professor/group-journey.tsx`.

- **Cabeçalho:** pílulas (Dupla/Turma, núcleo, etapa) e fatos: participantes, próxima aula (e se já está planejada), aulas registradas e quantas aguardam registro, sala.
- **Linha do tempo do grupo:** usa a mesma `.tjt` da jornada individual. Os pontos são:
  - **Próximas aulas (tracejado):** Planejar ou Consultar planejamento.
  - **Aula registrada (azul):** foco, autoria e presença de cada participante em pílulas (verde presente, coral ausente).
    - A última aula registrada mostra o trabalho realizado e a continuidade.
    - As demais trazem "Ver trabalho e continuidade".
  - **Aguardando registro (laranja):** a data já passou e não há registro, com o botão "Registrar aula".
  - **Cancelada (cinza).**
  - A legenda mostra só as cores presentes.
- **Participantes (coluna lateral):** cartões coloridos com instrumento, presença nas aulas registradas do grupo ("Presente em X de Y"), presença na última aula e "Abrir jornada".
- **Fonte dos dados:** a versão vigente dos registros da P-04/P-10 e a agenda. Não mostra observações individuais do registro, nota, nível nem escore.

## P-06 · Novo pedido de apoio em modal (07/12/2026)

Pedido do responsável: "Novo pedido de apoio" abre um modal sobre a lista de pedidos, em vez de uma página à parte. O padrão é o mesmo do acompanhamento (`Modal`, `<dialog>` nativo).

- O endereço continua com `novo=1`, então links diretos e o voltar do navegador seguem funcionando.
- Fechar (X, Esc, clique fora ou "Cancelar") volta à lista. O rascunho continua guardado na sessão.
- Ao confirmar, o modal do pedido novo dá lugar ao modal de acompanhamento do pedido criado (`router.replace`, sem empilhar histórico).
- Formulário, etapas, campos, validação, conferência e texto institucional não mudaram. "Ver pedidos da jornada" virou "Cancelar", com o mesmo efeito.
- **Toasts acima de modais:** a pilha de toasts é um `popover` manual. Com um `<dialog>` modal aberto, ela vai por portal para dentro dele, porque fora do modal o navegador a deixaria inerte. Assim o "Falta preencher" aparece e pode ser clicado também dentro de modais.

## P-06 · Lateral sem link repetido (07/12/2026)

Pedido do responsável: deixar a tela mais limpa. Os cartões "Histórico de apoios" e "Momento Atual" tinham, cada um, um link para a mesma Linha do tempo (P-13). Saiu "Consultar registros de aula" do Momento Atual. A P-13 continua acessível por "Ver Linha do tempo da jornada", no Histórico de apoios.

## P-13 · Linha do tempo visual (07/12/2026)

Pedido do responsável: "uma linha do tempo boa mesmo e bonita", com o cartão de informações melhorado. Só apresentação: mesmos eventos (`useTimeline`), textos, detalhes, links, filtros (tipo e período), paginação, seletor de outra Jornada (`lp-tl-switch`) e retorno à posição. CSS em `tlh-history.css`.

- **Cabeçalho:** saíram os 4 blocos de números. Fica uma linha de fatos: eventos desde quando, tipos de registro e aulas em substituição.
- **Barra:** os mesmos dropdowns, mais uma legenda colorida com a contagem por tipo. As cores por tipo são as mesmas da P-03: aulas azul, Momento Atual laranja, apoios coral, experiências amarelo, nivelamento e evolução verde, relatórios cinza.
- **Linha:** central, nas cores da logo, de "Agora" até "Início da Jornada" (a data do primeiro evento). Os meses são marcos sobre a linha.
  - Os eventos alternam de lado, com bolinha e ícone do tipo; a data fica do lado oposto (dia grande, mês, dia da semana e horário).
  - O evento mais recente pulsa. O marco consolidado (CT-12) tem contorno amarelo e borda verde, com os conteúdos já abertos.
  - Em coluna estreita ou no celular, a linha vai para a esquerda.
- **Cartão:** três partes.
  - **Faixa do topo na cor do tipo:** etiqueta com ícone, "Mais recente" e a situação.
  - **Corpo branco:** título, resumo e o destaque em amarelo (por exemplo a continuidade).
  - **Abaixo:** "Ver detalhes" numa linha própria e o rodapé com a autoria (avatar, nome e papel) e os acessos como botões. No celular, os botões ocupam a largura toda.

## Conteúdo de "Ver detalhes" com a mesma linguagem do cartão (07/12/2026)

Pedido do responsável: melhorar também os conjuntos de informações dentro do cartão, com integridade conceitual. Só CSS (`tlh-history.css`). Vale para a P-13 (`.tlh-details-body`) e para os detalhes da P-03 individual e de grupo (`.tjt-more-body`, `.tjt-milestone`).

- Listas rótulo/valor (`lp-tl-dl`) e tópicos (`.topic`) viram blocos brancos lado a lado, com rótulo em caixa alta e filete na cor do tipo.
- Sub-seções (versões e correções, orientações preservadas, Momento Atual anterior) viram linhas recolhíveis com borda.
- O histórico do acompanhamento (`SupportTimeline`) vira uma mini linha do tempo: bolinha na cor do tipo, autoria, data em pílula e mensagem em balão.
- A citação do Momento Atual ganha bloco com filete. O marco consolidado mostra cada conteúdo com "antes → depois", e o nível novo fica em pílula verde.
- O contêiner dos detalhes perdeu a borda lateral, para não duplicar o filete dos blocos.

## P-08 · Mapa de nivelamento no padrão novo (07/12/2026)

Pedido do responsável: a tela estava "com a cara antiga". Só apresentação (`map-view.tsx` + `tmv-map.css`). Matriz, estados, revisão obrigatória dos cinco níveis nas duas dimensões, exceções "Não aplicável", rascunho e versões não mudaram. Continua sem nível geral, média, nota ou percentual.

- **Cabeçalho:** fatos ("Leitura por dimensão · sem nível geral", versão vigente, níveis revisados nesta leitura).
- **Leitura curricular atual:** dois cartões coloridos, um por dimensão (Musical azul, Técnico coral), com a contagem por estado. O cartão amarelo mostra o registro da leitura.
- **Barra:** rascunho, legenda dos 5 estados, Histórico de leituras e Revisar mapa completo.
- **Painel da dimensão:** cabeçalho tingido com ícone e progresso ("X de 5 níveis revisados", verde quando completo).
  - Os níveis viram trilha 1→5 com bolinhas: atual na cor da dimensão, revisado em verde com ✓.
  - O foco pedagógico fica em faixa amarela.
- **Conteúdos:** cada linha ganha a cor do estado escolhido (Não observado cinza, Em desenvolvimento laranja, Alcançado azul, Consolidado verde, Não aplicável tracejado). O seletor vira pílula na mesma cor, e a etiqueta de estado usa as mesmas cores.
- **"Revisei os conteúdos deste nível":** cartão que fica verde ao marcar.
- **Indicadores, evidências, observação final e histórico de leituras:** no padrão novo. A versão vigente é destacada.
- Saiu a classe `tpx-rec` desta tela.


## Momento Atual em modal (07/12/2026)

Pedido do responsável: o registro do Momento Atual abre em modal, e não mais como formulário aberto no meio da página.

- **P-05:** "Registrar/Revisar Momento Atual" abre o modal (`MomentReviewModal` em `record-views.tsx`). Ele traz os seis campos oficiais em três tópicos, a conferência e "Cancelar". Saiu o formulário embutido e o botão "Recolher revisão".
- **P-03:** o cartão Momento Atual ganha "Registrar/Revisar Momento Atual" (botão amarelo, na cor do cartão), que abre o mesmo modal sem sair da Jornada (`MomentReview` em `records.tsx`). Aparece só para o titular da jornada (`ownsJourney`), como as demais ações do titular. "Versões e registros" leva à P-05. Saiu o link "Consultar / revisar Momento Atual".
- **Regra única:** campos e gravação vêm de `momentReview()` em `records.tsx`, usada pelas duas telas. Versão esperada, nova versão a cada conclusão e anterior no histórico, como antes.
- **Conferência de todos os registros (`RecordForm`):** cada campo virou um bloco com rótulo pequeno e valor abaixo, na mesma linguagem dos detalhes da linha do tempo (`ds-modal.css`). Datas aparecem como dd/mm/aaaa.
