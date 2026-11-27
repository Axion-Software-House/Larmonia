# MMA-01 · E6 · Relatório de validação

Data: 23/11/2026. Base: `Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11` (ramo `fase1-fundacoes`, commit `29ae7e3`). Situação: **candidato**, para conferência da Direção. Este relatório não aprova nem homologa nada.

## 1. Cobertura

| Camada pedida | Cobertura | Observação |
| --- | --- | --- |
| 1. Visão geral (Professor, Coordenação, Direção, serviços compartilhados, acesso, serviços e regras, banco, Emusys) | Completa | Diagrama geral e cartões; `02-MAPA-DOCUMENTAL/01-VISAO-GERAL.md` |
| 2. Perfis P-01 a P-19, C-01 a C-14, D-01 a D-04, S-01 a S-10, A01 a A03 | 46 telas da V1.0 com ficha; P-17 sem tela própria (fora da V1.0); A01 a A03 **não localizados** | A ausência de A01 a A03 está sinalizada no mapa e nas fichas S-01 e S-04 |
| 3. Ficha de cada tela (7 partes) | 66 fichas (46 da V1.0, 19 fora, S-11 não inventariada) | Campo sem fonte aparece como "não documentado" |
| 4. Fluxos com raias (12 temas pedidos) | 12 fluxos, 90 passos, 5 raias | Só passos com fonte; cada passo cita contrato, operação ou documento |
| 5. Matriz de permissões filtrável | 43 linhas do E5 v1.6; filtros por perfil, núcleo, tela, operação ou contrato, categoria, ação, funcionalidade ou competência; operações filtráveis por vínculo | Ações derivadas do texto das células; a célula original prevalece |
| 6. Arquitetura A+C e Emusys | Completa | Integração mostrada como **não implementada**, somente leitura |
| 7. Estado de desenvolvimento | 5 indicadores separados por tela | Nenhuma tela homologada; nenhuma implementada no servidor (C-14: operação de referência da F1.2 não validada) |
| 8. Plano de implementação | Fases 0 a 5, etapas F1.1 a F1.5, ordem recomendada, VT-01 a VT-20, pendências E8 | Telas das Fases 3 e 4 associadas por derivação do módulo, indicada |
| E4 Matriz de navegação e relações | 121 relações (70 documentadas, 51 do código), menus, fluxo × tela, tela × contrato × operação | CSV em `04-PERMISSOES` |

## 2. Verificações automáticas de rastreabilidade (no gerador)

| Verificação | Resultado |
| --- | --- |
| Totais de cor recalculados das fontes (E3 v1.2, v1.3, v1.4) iguais ao E9 v1.6 (17, 29, 0, 19) | Conferido |
| 65 telas no inventário E3; 66 no catálogo; 46 da V1.0 | Conferido |
| 23 contratos no CT v1.6 | Conferido |
| Entidades EN-01 a EN-38 lidas em sequência do modelo lógico | Conferido |
| Toda tela citada num fluxo existe no catálogo | Conferido |
| Toda operação ou contrato citado num fluxo existe no inventário ou no CT v1.6 | Conferido |
| Fontes Mermaid dos 12 fluxos compilam (mmdc) | Conferido |
| Nenhum travessão nos arquivos produzidos | Conferido (2 ocorrências nas fontes normalizadas: C-05 no catálogo e o CSS da P-17 no TR01) |
| Código do Portal inalterado (`git status` sem mudanças) | Conferido |
| Amostra de ligações do código conferida linha a linha (D-01 → C-06, C-10 → A-01, C-11 → C-14, S-01 → S-04) | Conferido |

## 3. Testes de interatividade

Executados com Playwright (Chromium) sobre o `index.html`, com o navegador **em modo sem rede**: 59 de 59 aprovados.

| Teste | Resultado | Detalhe |
| --- | --- | --- |
| menu #/visao | Aprovado | #/visao |
| menu #/perfis | Aprovado | #/perfis |
| menu #/fluxos | Aprovado | #/fluxos |
| menu #/navegacao | Aprovado | #/navegacao |
| menu #/permissoes | Aprovado | #/permissoes |
| menu #/operacoes | Aprovado | #/operacoes |
| menu #/contratos | Aprovado | #/contratos |
| menu #/arquitetura | Aprovado | #/arquitetura |
| menu #/dados | Aprovado | #/dados |
| menu #/estado | Aprovado | #/estado |
| menu #/plano | Aprovado | #/plano |
| menu #/fontes | Aprovado | #/fontes |
| menu #/legenda | Aprovado | #/legenda |
| busca "conselho" retorna resultados | Aprovado | 6 |
| busca Enter abre ESC-36 | Aprovado |  |
| busca sem acento "nivel 3" | Aprovado | 18 |
| busca sem resultado mostra aviso | Aprovado |  |
| Escape limpa busca | Aprovado |  |
| filtro perfil Direção = 4 telas | Aprovado | 4 |
| Direção + amarelo = 2 (D-02, D-03) | Aprovado | 2 |
| limpar = 46 telas V1.0 | Aprovado | 46 |
| incluir fora = 66 | Aprovado | 66 |
| texto "recital" filtra | Aprovado | 3 |
| foco mantido no campo de texto | Aprovado |  |
| 66 fichas com 7 seções e 5 indicadores | Aprovado |  |
| details abre ao clicar | Aprovado |  |
| links internos das fichas (178) resolvem | Aprovado |  |
| 12 fluxos desenham todos os passos | Aprovado |  |
| clique no passo abre C-14 | Aprovado |  |
| aba de fluxo navega | Aprovado |  |
| filtro perfil reduz colunas a 1 perfil | Aprovado | 3 |
| perfil + ação criar filtra | Aprovado | 7 |
| filtro tela C-11 | Aprovado | 4 linha(s) de 43 |
| filtro categoria C2 | Aprovado | 1 linha(s) de 43 |
| filtro núcleo Singular | Aprovado | 5 linha(s) de 43 |
| filtro núcleo KIDS mostra nota | Aprovado |  |
| filtro operação CT-10 | Aprovado | 1 linha(s) de 43 |
| filtro competência texto | Aprovado | 1 linha(s) de 43 |
| mostrar substituídos acrescenta linha | Aprovado | 42 linha(s) de 43 -> 43 linha(s) de 43 |
| operações 84 | Aprovado | 84 operação(ões) |
| operações da C-13 | Aprovado | 6 operação(ões) |
| filtro vínculo titularidade | Aprovado | 9 operação(ões) |
| origem propostas = 22 | Aprovado | 22 operação(ões) |
| ação encerrar | Aprovado | 7 operação(ões) |
| relações com origem D-01 | Aprovado | 6 relação(ões) |
| D-01 documentada = 0 (só código) | Aprovado | 0 relação(ões) |
| contratos da C-13 | Aprovado | 5 contrato(s) |
| estado Direção 4 telas | Aprovado | 4 tela(s) |
| destacar indicador mostra 1 coluna | Aprovado | 2 |
| nenhuma tela homologada | Aprovado |  |
| dados destaca EN-21 | Aprovado |  |
| plano 6 fases | Aprovado | 6 |
| fase expande | Aprovado |  |
| menu móvel abre | Aprovado |  |
| menu móvel navega e fecha | Aprovado |  |
| sem rolagem horizontal em 390 px | Aprovado | 390 |
| navegação por teclado alcança elementos | Aprovado |  |
| sem erros de JavaScript | Aprovado |  |
| sem requisições externas (contexto offline) | Aprovado |  |

Também conferido: 22 rotas sem erro; nenhuma requisição externa; largura de 390 px sem rolagem horizontal nas 15 vistas principais; leitura visual de capturas em 1280 px e 390 px.

## 4. Limitações

1. **Navegação das telas C, D e S:** não há documento equivalente ao mapa de rotas do Professor (TR01). As 51 ligações vêm dos links do protótipo (arquivo e linha) e indicam navegação existente, não regra funcional. Links do Professor no código não foram reextraídos: vale o TR01.
2. **Códigos de fluxo F01 a F10** do catálogo funcional: sem definição documental localizada. Exibidos como estão, com a ressalva.
3. **Catálogo funcional** (`screen-catalog.json`): descreve o protótipo; alguns textos podem ser anteriores às decisões v1.2 a v1.6. Exibido como "catálogo do protótipo", com a regra de prevalência do CT v1.6 e do E5 v1.6.
4. **E5 v1.6, seções 3 e 4:** conservam textos anteriores sobre o professor especializado e o "atendimento adicional". O Mapa segue a definição final do Nível 3 (E1 v1.6; Documento Mestre v5) e marca a coluna como substituída.
5. **Rótulos de ação na matriz de permissões:** derivados por palavras das células; podem simplificar a regra. A célula original sempre aparece.
6. **Permissões por núcleo:** a matriz não diferencia KIDS, Base Musical e Formação Musical 7+; o filtro de núcleo informa isso e, para o Singular, mostra as linhas do Singular, do Nível 3 e do Conselho.
7. **Fases 3 e 4:** só 8 telas são citadas nominalmente no plano r13; as demais foram associadas pelo módulo (E3 v1.2), com indicação.
8. **F1.5:** nome não documentado; só as divergências atribuídas (DV-02, DV-03, DV-08, DV-13).
9. **A01 a A03:** não localizados. **S-11:** existe no protótipo e não consta no inventário E3.
10. **Condições das telas amarelas:** o E3 v1.4 registra a condição por grupo de telas, não por tela.
11. **Fonte de interface:** a fonte Nunito Sans não é embutida (exigiria arquivo externo); o mapa usa a fonte do sistema como alternativa prevista nos tokens.
12. O mapa é uma **fotografia** do pacote FINAL_CANDIDATO e do commit 29ae7e3. Mudanças posteriores exigem nova geração (`07-REFERENCIAS/gerador`).

## 5. Informações sem evidência suficiente

- Definição dos códigos de fluxo F01 a F10.
- Documento de navegação das telas C, D e S.
- Arquivos A01 a A03.
- Nome da etapa F1.5.
- Local exato da exibição de demandas pendentes de atribuição (D-01 ou D-02): "escolha de referência visual, não regra" (E3 v1.3).
- Autenticação dos webhooks do Emusys e mascaramento no registro de chamadas do fornecedor (E-01, E-02).
- Fase específica de cada tela fora das 8 citadas no plano.

## 6. Respostas do relatório final

| Nº | Pergunta | Resposta |
| --- | --- | --- |
| 1 | Telas mapeadas | 66 telas do catálogo: 46 da V1.0 com ficha completa (18 P, 14 C, 4 D, 10 S), 19 fora da V1.0 e a S-11 não inventariada. A01 a A03 não localizados |
| 2 | Funcionalidades identificadas | 121 itens funcionais descritos no catálogo para as 46 telas; 62 operações de escrita do protótipo (48 em telas da V1.0); 19 operações propostas vigentes (3 retiradas); 16 serviços compartilhados sem tela |
| 3 | Fluxos representados | 12 fluxos com raias, 90 passos |
| 4 | Conexões documentadas | 121 relações de navegação (70 documentadas e 51 do código); 20 itens de menu; 32 ligações tela × contrato; 58 tela × operação; 30 tela × operação proposta; 46 permissão × tela; 77 passos de fluxo em telas |
| 5 | Regras e contratos referenciados | 23 contratos; 43 linhas de permissão; 42 entidades; 5 objetos com estados (E7A v1.6); 20 tarefas visuais; 22 pendências; 28 fontes |
| 6 | Áreas mais interligadas | D-02 (29), P-03 (28), C-13 (25), C-11 (24), C-12 (24), C-03 (23), P-07 (21) |
| 7 | Funcionalidades que exigem mais atenção | Nível 3 do Singular (C-11, C-14, P-04; B-01); fluxos sensíveis (D-02, C-03, P-06; C-01); Encontros entre núcleos (C-13, P-07; 5 contratos e 4 operações propostas); ESC-42 diverge do modelo aprovado; ESC-05, ESC-08, ESC-15 e ESC-51 com duas implementações; S-01 e S-04 sem A01 a A03; conector Emusys; MISA (P-16; B-02) |
| 8 | Informações sem evidência suficiente | Seção 5 |
| 9 | Como abrir | Extrair o `.zip` e abrir `01-MAPA-INTERATIVO/index.html` com dois cliques, em navegador atual. Funciona sem internet, sem instalação e sem credenciais |
| 10 | Prontidão para acompanhar o Pacote Mestre | Pronto como instrumento complementar de leitura, na condição de candidato. Não substitui nem altera os documentos de origem; depende da conferência e da aprovação da Direção |
