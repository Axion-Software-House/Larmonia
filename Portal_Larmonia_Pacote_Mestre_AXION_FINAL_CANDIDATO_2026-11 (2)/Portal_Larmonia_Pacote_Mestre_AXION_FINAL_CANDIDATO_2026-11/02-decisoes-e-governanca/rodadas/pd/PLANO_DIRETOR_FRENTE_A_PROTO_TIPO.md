# Plano Diretor · Frente A · Consolidação do protótipo

Data: 16/11/2026. Planejamento apenas: nenhuma tela foi redesenhada e nenhum código foi alterado.

**Objetivo.** Resolver ou planejar as pendências de experiência, apresentação institucional, nomenclatura, rastreabilidade e testes. Assim, o protótipo chega à plataforma operacional como **especificação estável e aprovada**.

**Por que a Frente A importa para a Frente B.** O protótipo é a fonte funcional, e seus testes servem de especificação para o backend (`REQUISITOS_BACKEND_ATUALIZADOS.md`, seção 7). Cada ajuste de texto ou de regra feito depois da implementação operacional custa duas vezes: no protótipo e na plataforma.

## 1. Classificação dos pontos

**Categorias** (seção 6 da autorização):

- **C1:** correção necessária antes da futura homologação;
- **C2:** melhoria posterior;
- **C3:** exige nova decisão institucional;
- **C4:** depende do backend.

| Ponto | Pendência | Prioridade | Categorias | Natureza do trabalho | Decisão que precede |
| --- | --- | --- | --- | --- | --- |
| P-13: clareza da última movimentação | B28-P13 (V3) | P2 | C1, C3 | Texto do cabeçalho do cartão | Escolher a alternativa (recomendada B: "Última movimentação:") |
| P-03: nomenclaturas do Singular | B28-P03 | P3 | C2, C3 | Texto de dois rótulos | Aprovar "Histórico do acompanhamento" e "Intensidade do suporte e professor do Núcleo Singular"; decidir o termo "especialista" |
| C-11: legibilidade das versões | B28-C11 | P3 | C2, C3 | Apresentação (recolher versões anteriores), sem reduzir rastreabilidade | Alternativa B recomendada |
| C-05: divergência estrutural herdada | B28-A14 (V4) | P3 | C2, C3 | Incorporação visual da Jornada completa ao Stitch | Aprovar a incorporação e a composição de referência (não há tela Stitch da Jornada completa; a C-05 Stitch é lista e detalhe) |
| D-04: rastreabilidade institucional | B28-D04 | P3 | C2, C3; consolidação final em C4 | Nota de limites agora; ligação para a C-11 depois | Alternativa A agora e B depois |
| Correção histórica do `qa_p04_06` | B28-P04 | P3 | C2, C3 | Uma linha do teste (comparação sem caixa) | Autorizar alteração de teste histórico |
| Referências temporais fixas | B28-NOM (AUD-21) | P2 | C1, C3 | Edição do Recital fixa em 2026 | Regra para a edição corrente do Recital |
| Nomenclaturas abertas | B28-NOM (AUD-10) | P2 | C1, C3 | Campo único nas experiências | Decisão sobre o campo |
| Nomenclaturas já decididas | B28-NOM (AUD-11, AUD-12) | P2 | C3 (autorização de aplicação) | Aplicar MIL-04 (níveis) e EF-01, EF-02 (núcleo), se autorizado | Autorizar a aplicação no Portal (hoje "sem autorização de desenvolvimento") |
| C-04 desenvolvimento docente fixo | B28-A09 | P3 | C2 | Correção localizada | Autorização |
| Foco inicial | B28-FOC | P3 | C2 | Avaliação manual com leitor de tela; correção só se indicada | Nenhuma |
| `qa_b2_1` | B28-B21 | P3 | C2, C3 | Preservar como registro histórico | Confirmar |
| Sementes com datas relativas | B28-SEM | P3 | C2, C3 | Sementes novas com datas fixas | Autorização, se for alterar sementes |
| Professor do Singular | B28-ESP | P3 | C3, C4 | Definição institucional do papel; perfil só no backend | Decidir se terá perfil |
| Concessões no protótipo | B28-CON | P2 | C3, C4 | Modelo conceitual (opcional antes do backend) | Decidir se o protótipo deve representá-lo |
| **Situações sensíveis S1 a S5** | B28-S01 | P2 | C1, C3, C4 | **Unidade própria** (abaixo) | Autorizar o bloco previsto pela DEC-04 |

## 2. Unidades de trabalho propostas

**A ordem é lógica, não cronograma.** Cada unidade depende de autorização própria.

| Unidade | Conteúdo | Pendências | Pré-condição | Independente do backend? |
| --- | --- | --- | --- | --- |
| **A-0 · Decisões de texto e nomenclatura** | Deliberação de P-13, P-03, C-11, D-04, AUD-10, AUD-21, termo "especialista"; autorização para aplicar MIL-04 e EF-01, EF-02 | P13, P03, C11, D04, NOM, ESP | Nenhuma | Sim |
| **A-1 · Ajustes de texto e apresentação** | Implementação das decisões da A-0, com testes novos e regressão visual | P13, P03, C11, D04 (nota), NOM | A-0 | Sim |
| **A-2 · Incorporação visual da C-05** | Composição da Jornada completa segundo o padrão Stitch; mantém funcionalidades | A14 | Decisão visual; referência de composição | Sim |
| **A-3 · Testes e ferramentas** | Ajuste do `qa_p04_06`; congelamento documentado do `qa_b2_1`; sementes novas com datas fixas | P04, B21, SEM | Autorização para alterar testes | Sim |
| **A-4 · Correções localizadas** | C-04 (AUD-09); avaliação manual de acessibilidade | A09, FOC | Autorização | Sim |
| **A-S · Situações sensíveis S1 a S5** | Planejamento institucional próprio | S01 | DEC-04 (aprovada); nova autorização | Planejamento sim; operação não |

**Separação obrigatória.** A unidade A-S **não** se mistura com os ajustes visuais (seção 6). Ela trata de regra institucional, informação restrita e comunicação com o professor, e sua restrição real depende da Frente B. Ver `PLANO_DIRETOR_SITUACOES_SENSIVEIS.md`.

## 3. Critérios de qualidade das unidades

- **Funcionalidades:** nenhuma funcionalidade aprovada é alterada sem decisão expressa.
- **Visual:** a composição do Stitch é preservada. Uma diferença nova só entra como V1, isto é, com decisão registrada.
- **Testes e regressão:** os testes existentes permanecem; a regressão pixel a pixel contra o último marco é obrigatória; diferenças só nas telas previstas.
- **Histórico:** registros históricos não são reescritos.

## 4. O que a Frente A não resolve

A Frente A não resolve:

- proteção efetiva;
- identidade;
- trilha imutável;
- persistência;
- Emusys;
- restrição real das situações sensíveis.

Mesmo com toda a Frente A concluída, **o protótipo continua não autorizado para dados reais.**
