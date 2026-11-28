# Design System Larmonia — identidade Stitch (Entrega 2)

Esta versão substitui a direção visual de 14/09/2026 pela identidade **Larmonia Pedagogical System** criada no Google Stitch e aprovada pela Direção em 19/09/2026.
A mudança é de aparência e disposição. Rotas, estados, campos, regras e contratos da v30 foram preservados (ver `07-VALIDACAO.txt` do pacote).

## Onde está cada coisa

| Arquivo                                | Papel                                                                                                                                         |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/styles/tokens.css`                | Paleta Stitch (Material 3), raios, sombras, fonte. Os nomes antigos (`--action`, `--ink`, `--line`…) apontam para os papéis novos.            |
| `src/styles/portal.css`, `records.css` | Estrutura herdada da v30 (grades, disposição). Mantidos para não quebrar telas.                                                               |
| `src/styles/stitch.css`                | Camada visual comum a todas as telas: menu, barra superior, cartões, botões, campos, selos, listas, filas, diálogo, navegação móvel, estados. |
| `src/styles/screens.css`               | Composições específicas: Início, Meus alunos, Jornada, Registrar aula, Análise do pedido, Planejar aula, linha do tempo, estados.             |
| `src/styles/access.css`                | Telas de acesso (login, primeiro acesso, recuperar).                                                                                          |

Ordem de carregamento (`src/app/layout.tsx`): fonte → tokens → portal → records → stitch → screens → access.

## Fundamentos

| Fundamento    | Valor                                                                                                                     |
| ------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Fonte         | Nunito Sans (variável), servida pelo próprio portal via `@fontsource-variable/nunito-sans` — sem Google Fonts em produção |
| Primária      | `--primary #3B5C94` · texto sobre ela `#FFFFFF` (6,7:1)                                                                   |
| Ação/destaque | `--secondary-container #FFB556` com texto `#734700` (item ativo do menu)                                                  |
| Apoio         | `--primary-fixed #D7E2FF`, `--secondary-fixed #FFDDB8`, `--tertiary-fixed #FFE07D` (fundos de ícones e selos)             |
| Erro          | `--error #BA1A1A` · `--error-container #FFDAD6`                                                                           |
| Superfícies   | página `#FAF9FE`, cartão `#FFFFFF`, baixa `#F4F3F8`, borda `#DFE0E8`                                                      |
| Texto         | `#1A1B1F` principal · `#434750` secundário (nunca usar `--outline` para texto)                                            |
| Raios         | campos e botões 12 px · cartões 16 px · diálogos 24 px · pílulas 9999 px                                                  |
| Sombras       | nível 1 `0 2px 4px rgba(31,41,55,.05)` · nível 2 `0 8px 16px rgba(31,41,55,.08)`                                          |
| Grade         | 4 px; espaços 4/8/12/16/24/32/48                                                                                          |
| Ícones        | Lucide (traço), 20–22 px; dentro de `.icon-chip` (quadrado 44 px com fundo suave)                                         |
| Movimento     | 140–220 ms; desligado com `prefers-reduced-motion`                                                                        |

## Padrões de componente

- **Menu lateral claro** (256 px): logo oficial recortada e pintada de azul por máscara CSS (`.brand-mark`); item ativo em pílula laranja; ícone distinto por tela (`portal-shell.tsx`, `screenIcons`).
- **Barra superior**: "Portal Larmonia" + área; pessoa em pílula. No celular: título + avatar; navegação inferior com pílula azul no item ativo.
- **Cabeçalho da tela**: Voltar, caminho, ícone da tela em `.icon-chip` (`extraIcons`/`screenIcons` em `portal-shell.tsx`), título, finalidade da tela (vem do catálogo) e código. No celular, Voltar e código na mesma linha.
- **Listas (`Collection`)**: grade de cartões com avatar ou ícone (`media`) e faixa lateral de situação (`tone`: blue, amber, red, green, neutral); ação na base do cartão.
- **Seções** (`Section`): cartão 16 px; ícone automático por título (`sectionIcons` em `section.tsx`).
- **Blocos recolhíveis** (`Disclosure`): aceitam `icon` e `tone` (`orange|yellow|green|red|neutral`).
- **Indicadores**: cartões com número grande; em Início e Meus alunos, com ícone em `.icon-chip`.
- **Listas e filtros**: filtros numa barra `surface-low`; no celular em duas colunas com a busca na linha inteira.
- **Formulários**: blocos (`fieldset`) em cartões com rótulo em caixa alta; dentro de uma seção não viram cartão dentro de cartão. A barra "Conferir" fica fixa na base só em formulários longos (2+ blocos); no celular, compacta e o menu inferior sai enquanto se digita.
- **Selos**: pílulas `.badge.blue|amber|neutral|red`.
- **Estados**: vazio com ícone (`Empty`), carregamento com esqueleto (`PageLoading`), erro de abertura em cartão.

## Regras que continuam valendo

- Cor nunca é a única informação: selos e contadores têm texto.
- Área mínima de toque 44 px.
- Foco visível em todos os controles.
- Textos com contraste AA (verificado com axe nas 66 telas, computador e celular).
- Não criar ranking, nota ou indicador de desempenho docente em nenhum componente novo.

## Como fazer uma tela nova no padrão

1. Use `Section`, `Disclosure`, `Collection`, `RecordForm`, `Badge`, `Empty` — o visual vem pronto.
2. Se a seção tiver título novo e precisar de ícone, acrescente em `sectionIcons`.
3. Composição específica vai em `screens.css`, em bloco com o código da tela no comentário.
4. Não use cores literais: só variáveis de `tokens.css`.

## Incorporação das telas finais do Stitch (a partir de 25/09/2026)

A P-01 é a tela-piloto (ver `docs/INCORPORACAO-STITCH-P01.md`). Novas camadas, carregadas por último em `layout.tsx`:

| Arquivo                        | Papel                                                                                                                                                              |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/styles/ds-foundation.css` | Tipografia (`--type-*`), raios e sombras do Stitch, ícone, `d-only`/`m-only` (≤ 850 px = composição mobile), pílulas, etiquetas, botões, links, cabeçalho de bloco |
| `src/styles/ds-shell.css`      | Shell Stitch: menu 288 px, barra superior 64 px, navegação inferior, gaveta                                                                                        |
| `src/styles/p01.css`           | Composição da P-01 (desktop e mobile)                                                                                                                              |

Ícones das telas incorporadas: Material Symbols Outlined via `<Icon name="…" />` (fonte local). Novas telas incorporadas devem reutilizar essas primitivas e ganhar seu próprio `pNN.css`.

P-02 e P-03 (26/09/2026): `p02.css`, `p03.css` e moléculas em `src/components/molecules/ds.tsx` (`Crumbs`, `Segmented`, `FilterChip`, `Avatar`, `ContextTag`). Retorno contextual em `useBack`. Ver `docs/INCORPORACAO-STITCH-P02-P03.md`.

### Telas de registro (P-04, P-05, P-06)

- `RecordTop`: caminho + retorno pela trilha real; o rótulo diz a origem ("Voltar para a Jornada do Aluno", "Voltar para Pendências"…).
- `RecordTitle` (h1 único, etiqueta `SoftChip`, texto de apoio), `RecordIdentity` (aluno, jornada, dados da aula).
- `ContextPanel`: painel de contexto aberto no computador e acordeão no celular.
- `RecordForm variant="stitch"`: seções numeradas (`sections`), escolhas curtas visíveis (`display: "choices"`), blocos por participante (`subgroup`), barra de ações fixa no computador e botões de largura total no celular. Opt-in: sem `variant`, o formulário é o mesmo de antes.
- Estilos em `styles/p04-p06.css` (`.lp-rec`, `.lp-form`, `.lp-ctx`, `.lp-sup-*`).
