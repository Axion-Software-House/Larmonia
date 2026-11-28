---
name: Larmonia Pedagogical System
colors:
  surface: '#faf9fe'
  surface-dim: '#dad9df'
  surface-bright: '#faf9fe'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f4f3f8'
  surface-container: '#eeedf3'
  surface-container-high: '#e8e7ed'
  surface-container-highest: '#e3e2e7'
  on-surface: '#1a1b1f'
  on-surface-variant: '#434750'
  inverse-surface: '#2f3034'
  inverse-on-surface: '#f1f0f5'
  outline: '#747781'
  outline-variant: '#c4c6d1'
  surface-tint: '#3d5e97'
  primary: '#3b5c94'
  on-primary: '#ffffff'
  primary-container: '#5475af'
  on-primary-container: '#fefcff'
  inverse-primary: '#abc7ff'
  secondary: '#865300'
  on-secondary: '#ffffff'
  secondary-container: '#ffb556'
  on-secondary-container: '#734700'
  tertiary: '#725c00'
  on-tertiary: '#ffffff'
  tertiary-container: '#c7a93b'
  on-tertiary-container: '#4d3e00'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d7e2ff'
  primary-fixed-dim: '#abc7ff'
  on-primary-fixed: '#001b3f'
  on-primary-fixed-variant: '#23467d'
  secondary-fixed: '#ffddb8'
  secondary-fixed-dim: '#ffb961'
  on-secondary-fixed: '#2b1700'
  on-secondary-fixed-variant: '#663e00'
  tertiary-fixed: '#ffe07d'
  tertiary-fixed-dim: '#e4c454'
  on-tertiary-fixed: '#231b00'
  on-tertiary-fixed-variant: '#564500'
  background: '#faf9fe'
  on-background: '#1a1b1f'
  surface-variant: '#e3e2e7'
typography:
  h1:
    fontFamily: Nunito Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  h1-mobile:
    fontFamily: Nunito Sans
    fontSize: 26px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  h2:
    fontFamily: Nunito Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  h3:
    fontFamily: Nunito Sans
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Nunito Sans
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Nunito Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Nunito Sans
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-md:
    fontFamily: Nunito Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.05em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  base_unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  container_margin_mobile: 16px
  container_margin_desktop: 24px
  gutter: 16px
---

## Brand & Style

A identidade visual deste sistema de design é centrada no equilíbrio entre a autoridade institucional e o acolhimento humano. O objetivo é criar um ambiente digital que minimize a carga cognitiva, permitindo que educadores e alunos foquem no conteúdo pedagógico com clareza e continuidade.

O estilo é **Contemporâneo e Humano**, evitando tanto o excesso de formalidade corporativa quanto elementos excessivamente lúdicos ou infantis. A estética baseia-se em superfícies amplas, espaços generosos e uma paleta de cores que transmite cuidado e confiança. A experiência deve parecer fluida, como um suporte invisível mas robusto ao aprendizado.

## Colors

A paleta é composta por tons institucionais que evocam serenidade (Blue) e energia moderada (Orange, Yellow, Red). 

- **Primária (Blue):** Utilizada para identidade de marca e elementos de navegação estrutural.
- **Ação (Action):** Um tom de azul otimizado para acessibilidade WCAG, reservado estritamente para interações, botões principais e links.
- **Neutros:** O fundo utiliza um cinza muito claro (#F7F8FA) para reduzir o contraste agressivo do branco puro, enquanto o texto primário mantém alta legibilidade.
- **Funcional Soft:** O azul suave (#EEF2FA) serve como base para estados de hover, destaques de seleção e containers de baixa ênfase.

## Typography

Utilizamos a **Nunito Sans** por sua legibilidade excepcional em telas e seu caráter amigável, graças às terminações levemente arredondadas. 

- **Hierarquia:** Títulos em peso 700 para impacto imediato. Subtítulos e seções em peso 600 para guiar a leitura.
- **Leitura:** O corpo de texto base é de 16px para garantir conforto em dispositivos móveis (PWA). Para textos densos, utilize o peso 400; para textos informativos curtos que exigem maior legibilidade, utilize 500.
- **Acessibilidade:** Mantenha sempre o contraste entre o texto (#1F2937) e o fundo, evitando pesos muito finos em tamanhos menores que 14px.

## Layout & Spacing

O sistema utiliza uma **grade base de 4px** para garantir consistência matemática em todos os componentes e espaçamentos. 

- **PWA / Mobile First:** O layout é prioritariamente fluido. Em dispositivos móveis, as margens laterais seguras são de 16px. Em tablets e desktop, as margens expandem para 24px com um container máximo de 1200px para evitar linhas de texto excessivamente longas.
- **Ritmo Vertical:** Utilize múltiplos de 8px (sm, md, lg) para separar blocos de conteúdo e múltiplos de 4px para elementos internos de componentes (como ícone e texto em um botão).

## Elevation & Depth

A profundidade neste sistema de design é comunicada através de **sombras suaves (soft shadows)** e camadas tonais, evitando contrastes agressivos de elevação.

- **Nível 0 (Background):** Cor #F7F8FA. Superfície base da aplicação.
- **Nível 1 (Cards/Superfícies):** Cor #FFFFFF com uma borda sutil de 1px (#E1E5EB) e uma sombra de repouso: `0px 2px 4px rgba(31, 41, 55, 0.05)`.
- **Nível 2 (Interação/Hover):** Elevação levemente aumentada para indicar interatividade: `0px 8px 16px rgba(31, 41, 55, 0.08)`.
- **Nível 3 (Modais/Menus):** Sombras mais profundas e difusas para separar o componente do conteúdo principal, utilizando um desfoque maior (blur) e baixa opacidade.

## Shapes

As formas são generosamente arredondadas para reforçar o atributo de "acolhimento". 

- **Cartões e Containers Principais:** Raio de 16px. Esta curvatura maior suaviza o layout e cria uma estética moderna e amigável.
- **Elementos de Interação:** Botões e campos de entrada utilizam um raio de 12px, mantendo a consistência com os cartões, mas com uma escala proporcionalmente menor.
- **Elementos de Status (Chips):** Utilizam raio total (pill-shaped) para se diferenciarem visualmente de botões de ação.

## Components

### Botões (Actions)
- **Primário:** Fundo #49669F, texto #FFFFFF, raio de 12px. Peso da fonte 600.
- **Secundário:** Fundo #EEF2FA, texto #49669F.
- **Ghost:** Sem fundo, borda #E1E5EB, para ações de menor importância.

### Campos de Entrada (Inputs)
- Borda de 1px #E1E5EB, raio de 12px, fundo #FFFFFF. 
- O estado de foco deve usar uma borda de 2px #49669F ou um halo sutil.
- Labels sempre posicionadas acima do campo, nunca apenas como placeholder.

### Cartões (Cards)
- Raio de 16px, fundo #FFFFFF, sombra nível 1.
- Espaçamento interno (padding) preferencial de 24px (lg) para garantir o respiro visual necessário ao contexto pedagógico.

### Chips e Badges
- Utilizados para categorias de disciplinas ou status de atividades. 
- Cores de fundo suaves baseadas na paleta institucional (ex: Amarelo suave para "Em progresso", Azul suave para "Concluído").

### Listas
- Itens de lista separados por linhas sutis de 1px (#E1E5EB) ou agrupados em cartões individuais se contiverem metadados complexos.

### Feedback Visual
- Utilizar a cor #CE5556 (Brand Red) para estados de erro e #DF993C (Brand Orange) para avisos, garantindo que o tom não seja punitivo, mas informativo.