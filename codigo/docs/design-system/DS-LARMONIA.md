# DS-LARMONIA · Sistema de Design Institucional do Portal

Versão 0.1 (23/11/2026). Representação técnica dos padrões **já aprovados** no Stitch e incorporados ao código. Não é um visual novo.

**Hierarquia:**

- As telas finais aprovadas no Stitch são a fonte de verdade visual.
- Este documento descreve o que está no código.
- Se houver conflito, vale a tela aprovada, e a diferença é registrada como divergência visual antes de qualquer ajuste.

O documento anterior `docs/DESIGN-SYSTEM.md` (Entrega 2, set/2026) continua como histórico. Onde ele diverge do código atual (por exemplo, ícones Lucide), vale este documento e o inventário.

## 1. Tokens oficiais

Camadas, na ordem de carregamento de `src/app/layout.tsx`:

| Camada      | Arquivo                        | Conteúdo                                                                                                                                                                                                          |
| ----------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Base        | `src/styles/tokens.css`        | 66 variáveis: paleta Stitch (Material 3), superfícies, texto, contorno, sucesso, espaçamentos, raios, sombras, fonte, movimento. Os nomes legados (`--ink`, `--action`, `--line`...) apontam para os papéis novos |
| Fundação DS | `src/styles/ds-foundation.css` | 27 variáveis: complementos da paleta (`--on-*-fixed`, `--surface-variant`), escala tipográfica (`--type-*`), raios e sombras `--ds-*`, medidas do shell (`--ds-sidebar`, `--ds-topbar`, `--ds-bottomnav`)         |

### Cor (papéis)

| Papel                  | Token                                                                                                               | Valor                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| Primária               | `--primary`                                                                                                         | #3B5C94                   |
| Texto sobre primária   | `--on-primary`                                                                                                      | #FFFFFF                   |
| Destaque (item ativo)  | `--secondary-container` / `--on-secondary-container`                                                                | #FFB556 / #734700         |
| Fundos de ícone e selo | `--primary-fixed`, `--secondary-fixed`, `--tertiary-fixed`                                                          | #D7E2FF, #FFDDB8, #FFE07D |
| Erro                   | `--error`, `--error-container`, `--on-error-container`                                                              | #BA1A1A, #FFDAD6, #93000A |
| Sucesso                | `--success`, `--success-container`                                                                                  | #1F6B50, #D5F0E2          |
| Superfícies            | `--surface-page`, `--surface-lowest`, `--surface-low`, `--surface-container`, `--surface-high`, `--surface-highest` | #FAF9FE a #E3E2E7         |
| Texto                  | `--on-surface`, `--on-surface-variant`                                                                              | #1A1B1F, #434750          |
| Contorno               | `--outline`, `--outline-variant`, `--line`                                                                          | #747781, #C4C6D1, #DFE0E8 |

Regra: `--outline` nunca é cor de texto; para texto secundário, use `--on-surface-variant` (ou `--outline-text`, quando o padrão aprovado já o usa).

### Tipografia

- Nunito Sans Variable, servida localmente (`@fontsource-variable/nunito-sans`).
- Escala `--type-h1` (com variante celular), `--type-h2`, `--type-h3`, `--type-body-lg`, `--type-body-md`, `--type-body-sm`, `--type-label-md`, `--tracking-label`.

### Espaço, raio, sombra e movimento

| Grupo     | Tokens                                                                                                                                                                    |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Espaço    | `--space-1` a `--space-7` (4, 8, 12, 16, 24, 32, 48 px)                                                                                                                   |
| Raio      | `--radius-sm` 12 px, `--radius-md` 16 px, `--radius-lg` 24 px, `--radius-full`; `--ds-radius-xs` 4 px, `--ds-radius-sm` 8 px, `--ds-radius` 12 px, `--ds-radius-lg` 16 px |
| Sombra    | `--depth-0` a `--depth-3`; `--ds-shadow-sm`, `--ds-shadow-bar`                                                                                                            |
| Movimento | `--duration-fast` 140 ms, `--duration-normal` 220 ms, `--ease`; desligado com `prefers-reduced-motion`                                                                    |

### Ícones

Material Symbols Outlined, servido localmente, pelo átomo `Icon` (decorativo, com significado no texto). A biblioteca `lucide-react` ainda é usada em 17 arquivos de telas anteriores: ver o plano de consolidação.

## 2. Componentes

| Nível     | Componentes (arquivo)                                                                                                                                                                                                                                                                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Atoms     | `Badge`, `Button`, `Icon`, `initials`, `PortalLink`                                                                                                                                                                                                                                                                                                                |
| Molecules | `ds.tsx` (`Crumbs`, `Segmented`, `FilterChip`, `Avatar`, `ContextTag`), `field.tsx` (`Field`, `TextArea`, `Select`), `Identity`, `PageLoading`, `Pagination`, `PertinenceChoice`, `PurposeChoice`, `record-layout.tsx` (`RecordTop`, `RecordTitle`, `SoftChip`, `RecordIdentity`, `ContextPanel`), `ReplyTarget`, `section.tsx` (`Section`, `Disclosure`, `Empty`) |
| Organisms | `AgendaList`, `Collection`, `ConfirmDialog`, `JourneyHistoryTabs`, `JourneyHistory`, `Mural`, `RecordForm`, `SupportTimeline`, `TodayLessons`                                                                                                                                                                                                                      |
| Templates | `PortalShell`, `ScreenPage`                                                                                                                                                                                                                                                                                                                                        |

Para montar telas, use primeiro `ScreenPage`, `Section`, `Disclosure`, `Collection`, `RecordForm`, `ConfirmDialog`, `Badge`, `Empty` e `PageLoading`. Novo componente só quando nenhum destes atende, com a referência Stitch que o justifica.

## 3. Estados

- **Foco:** visível em todos os controles.
- **Área de toque:** mínimo de 44 px.
- **Estados de tela:**
  - vazio: `Empty`, com ícone;
  - carregamento: `PageLoading`, com esqueleto;
  - erro de validação: na própria tela;
  - conflito de versão: mensagem de "mudou".
- **Na Fase 1**, entram os estados dos erros de servidor:
  - E-VER (S-09);
  - E-DUP (S-10);
  - E-TMP (S-07, S-08);
  - E-PERM (S-03).

  Eles só são implementados depois que as referências Stitch dessas telas forem aprovadas (D4).

## 4. Composição

- Menu lateral claro, com o item ativo em pílula de destaque.
- Barra superior com a área e a pessoa.
- No celular, navegação inferior.
- Cabeçalho de tela com caminho, título, finalidade e código.
- Formulários em blocos.
- A cor nunca é a única informação.
- Sem ranking, nota ou indicador de desempenho docente.

## 5. Referências Stitch

`docs/INCORPORACAO-STITCH-*.md`: uma por tela ou bloco (P-01 a P-19, C-01 a C-14, D-01 a D-04), com a comparação em 390 px e 1280 px. A01 a A03 (acesso) dependem da conferência com as versões finais (D4).

## 6. Critérios de regressão visual

| Verificação     | Ferramenta                                            | Critério                                                                                                         |
| --------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Uso de tokens   | `node tools/verify_design_tokens.cjs` (em `npm test`) | Nenhum arquivo CSS ganha cor, sombra, raio ou tamanho de fonte literal; nenhuma variável usada sem definição     |
| Pixels          | `npm run test:visual` (`tools/regressao-visual.cjs`)  | 13 telas prioritárias, em 1280 e 390 px, até 0,1% de pixels diferentes por captura, com a mesma fixture fictícia |
| Acima do limite | Revisão humana                                        | Aprovação da Direção se a mudança for intencional                                                                |
