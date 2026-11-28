# Fase 0 · E6 · Plano de regressão visual

Data: 17/11/2026. Plano preparado, **não executado** nesta fase. Nenhuma tela foi modificada e nenhuma tela S foi implementada.

## 1. Objetivo

Garantir que a Fase 1 (servidor, persistência, identidade) não altere a aparência aprovada das telas incorporadas do Stitch. O comparativo é sempre entre o protótipo no marco aprovado e o protótipo depois da mudança, com os mesmos dados fictícios.

## 2. Referências

- Linha de base: build do marco `71796a1` (e dos commits da Fase 0, que não mudam telas).
- Fidelidade ao Stitch: prática já usada nas incorporações (`docs/INCORPORACAO-STITCH-*.md`): renderização offline dos HTML do Stitch em 390 px e 1280 px, comparando estrutura, hierarquia, tipografia, cores, cartões, espaçamentos e estados.
- Referências aprovadas: `docs/referencias-aprovadas/` (17 arquivos).

## 3. Telas prioritárias

| Prioridade | Telas                                                                              | Motivo                                                                     |
| ---------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| 1          | P-01, P-04, P-06, P-09, C-01, C-03, C-07, C-14, D-01, D-02                         | Gravações institucionais e de maior uso; mudam de fonte de dados na Fase 1 |
| 2          | P-02, P-03, P-05, P-07, P-08, P-16, P-19, C-06, C-08, C-09, C-10, C-13, D-03, D-04 | Formulários versionados e listas                                           |
| 3          | Demais P, C e D; S-01 a S-04 (só depois de as telas S existirem, fora desta fase)  | Consulta e telas de sistema                                                |

## 4. Estados a capturar por tela

- Vazio (sem registros), com dados, com histórico de versões.
- Formulário aberto, erro de validação (E-VAL), conflito de versão (mensagem atual de "mudou").
- Confirmação (ConfirmDialog) e recusa.
- Perfil: Professor titular, Professor substituto, Coordenação, Direção.
- Na Fase 1, acrescentar E-VER (S-09), E-DUP (S-10), E-TMP (S-07, S-08), E-PERM (S-03).

## 5. Resoluções

- 390 x 844 (celular) e 1280 x 800 (computador), as mesmas da incorporação Stitch.
- 768 x 1024 como verificação secundária das telas de prioridade 1.
- Fator de escala 1 para a comparação automática; capturas para revisão humana em fator 2.

## 6. Critérios de fidelidade

| Critério            | Regra                                                                                                     |
| ------------------- | --------------------------------------------------------------------------------------------------------- |
| Diferença de pixels | Até 0,1% da área por captura, depois de mascarar data e hora geradas, identificadores e cursor            |
| Estrutura           | Mesma árvore de cabeçalhos, seções e botões (comparação do texto acessível de `read_page` ou equivalente) |
| Texto               | Nenhuma mudança de rótulo, mensagem ou ordem sem registro em documento de mudança                         |
| Estilo              | Tokens do `DESIGN-SYSTEM.md` inalterados                                                                  |
| Acima do limite     | Revisão humana obrigatória; aprovação da Direção quando a diferença for intencional                       |

## 7. Procedimento (ambiente de desenvolvimento, dados fictícios)

1. `npm ci` e `npm run build` no commit de referência; servir a pasta exportada localmente.
2. Carregar a fixture fictícia `src/data/legacy-v18.json` (já usada pelo protótipo); sessão do navegador limpa a cada tela.
3. Navegar por rota e parâmetros fixos, aplicar cada estado da seção 4 por roteiro (cliques e preenchimentos determinísticos), aguardar fontes e imagens.
4. Capturar com Playwright (Chromium) nas resoluções da seção 5; salvar como linha de base.
5. Repetir no commit candidato; comparar por diferença de pixels e de estrutura; gerar relatório com as diferenças e as capturas lado a lado.
6. Fixar a data de referência (`DEMO_REFERENCE_DATE`) e o fuso; desativar animações por CSS durante a captura.

Ferramentas: Playwright e Chromium já disponíveis no ambiente de desenvolvimento. Nenhum serviço externo, nenhum dado real, nenhuma credencial.

## 8. Riscos

- Falsos positivos por fontes e antisserrilhado: usar a mesma imagem de execução e fontes locais (`@fontsource`).
- Dados gerados com data e hora: mascarar ou fixar.
- Mudanças intencionais da Fase 1 (mensagens de erro do servidor): registrar antes da comparação.

## 9. Esforço

Estimativa da Etapa 4 mantida (C00.5: 16 a 24 h) para roteiros e primeira linha de base. A execução fica para o início da Fase 1, quando houver autorização.
