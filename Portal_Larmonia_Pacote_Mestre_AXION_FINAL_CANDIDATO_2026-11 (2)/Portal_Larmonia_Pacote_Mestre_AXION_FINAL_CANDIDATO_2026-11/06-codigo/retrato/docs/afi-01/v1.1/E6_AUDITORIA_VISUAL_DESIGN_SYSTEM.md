# AFI-01 · E6 · Auditoria visual e do Design System (versão 1.1)

Versão 1.1 (23/11/2026). Seções 1 a 5 conforme a versão 1.0, com a seção 6 incluída. Nada foi alterado no Stitch nem nas telas.

Data: 23/11/2026. Usar um componente do Stitch não basta para considerar uma tela aprovada.

## 1. Situação das referências

| Conjunto                                   | Referência aprovada                                                                   | Incorporação no código         | Evidência                                                                                              |
| ------------------------------------------ | ------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------ |
| P-01 a P-16, P-18, P-19                    | Conjunto P aprovado e encerrado em 27/09/2026                                         | Incorporadas                   | `docs/INCORPORACAO-STITCH-P*.md`; pacote `Portal_Larmonia_Professor_P_Completo_2026-09-27` (histórico) |
| P-17                                       | Sem tela própria                                                                      | Não se aplica                  | Catálogo                                                                                               |
| C-01 a C-14                                | Incorporadas no padrão Stitch; aprovações visuais localizadas da B2 (VIS-01 a VIS-04) | Incorporadas                   | `docs/INCORPORACAO-STITCH-C*.md`; `etapa-b2/APROVACOES_VISUAIS_B2_2026-11-12.md`                       |
| D-01 a D-04                                | Incorporadas no padrão Stitch                                                         | Incorporadas                   | `docs/INCORPORACAO-STITCH-D*.md`                                                                       |
| S-01 e S-04                                | A01 a A03 confirmadas (D4), **condicionadas à conferência das versões finais**        | Telas existem no protótipo     | Conferência **não feita**                                                                              |
| S-02, S-03, S-05 a S-10                    | **Pendentes.** A D4 autorizou produzir as referências; nenhuma foi recebida           | Protótipo sem referência final | Sem arquivo de referência no pacote                                                                    |
| D-05, S-11, A-01, T-01 a T-04, F-01 a F-12 | Fora da V1.0                                                                          | Não se aplica                  | Classificação da V1.0                                                                                  |

**Observação:** a linha "Situação" de vários documentos de incorporação continua como "aguardando revisão" (texto de setembro e outubro). As aprovações posteriores estão nos registros de decisão. **Recomendação:** o pacote mestre deve trazer um quadro único de aprovação visual por tela, com data e fonte. Hoje essa informação está espalhada.

## 2. Mudanças visuais exigidas por decisões já aprovadas (não executadas)

| Tela                | Decisão                  | Mudança                                                                     | Exige validação visual antes do código |
| ------------------- | ------------------------ | --------------------------------------------------------------------------- | -------------------------------------- |
| P-03 e C-11 (CF-10) | D-PD-04                  | Textos "Nível de suporte e responsável" e "Responsável pelo acompanhamento" | Baixa: só texto                        |
| P-07, C-09, C-13    | D-PD-08                  | Rótulos Incluída / Inscrição específica / Exceção autorizada                | Baixa: só texto                        |
| P-08                | DV-12                    | Sai o formulário; entra a navegação contextual para a P-16                  | **Sim**                                |
| P-09, C-07          | DV-10                    | Ação "Solicitar retificação" e decisão da Coordenação                       | **Sim**                                |
| C-12, P-13          | D-PD-09, LT-1            | Seleção de edição; novos acontecimentos na linha do tempo                   | **Sim**                                |
| D-02                | Histórico de Ocorrências | Nova seção ou área                                                          | **Sim** (depois do CF-01)              |
| C-01 a C-14         | GOV-03                   | Nenhuma tela nova; só o escopo dos dados                                    | Não                                    |
| C-11                | GOV-04                   | Conselho (futuro)                                                           | **Sim**, na Fase 3                     |

## 3. Decisões visuais ainda pendentes da matriz das 24 D-PD

| Decisão | Conteúdo                                                     |
| ------- | ------------------------------------------------------------ |
| D-PD-03 | Texto do cartão da P-13 (V3)                                 |
| D-PD-05 | Apresentação das versões da C-11                             |
| D-PD-06 | Limites do histórico na D-04                                 |
| D-PD-07 | Incorporação visual da Jornada completa da C-05 (V4 herdada) |

A situação registrada é a da Rodada 6. **Não há registro de deliberação posterior** nos documentos disponíveis.

## 4. Design System

- DS-LARMONIA v0.1 (`docs/design-system/`): tokens, 50 componentes, regras e plano de consolidação em 7 passos (nenhum executado).
- Verificações automáticas:
  - catraca de tokens em `npm test`;
  - regressão visual com 13 telas × 2 larguras, 26/26 sem diferença entre `592f6ad` e a F1.2.
- Lacunas:
  - telas S sem referência;
  - ícones em duas bibliotecas (Lucide em 17 arquivos);
  - a regressão cobre 13 telas prioritárias, não as 38 da V1.0 com tela aprovada. Ampliar antes da homologação.

## 5. Resultado

**AMARELO.** As telas P, C e D estão incorporadas, e o Design System preserva o visual aprovado. Pendências:

- referências das telas S;
- conferência das telas A01 a A03;
- quatro decisões visuais da matriz das 24 D-PD;
- validação visual das mudanças decorrentes de decisões recentes;
- quadro único de aprovação visual por tela.

## 6. Impactos visuais das decisões da atualização final

| Tela             | Decisão      | Mudança documental                                                                                                                                                       | Validação visual antes do código                         |
| ---------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| D-02             | GOV-06       | Controle "Identificar a diretora responsável: Sim / Não" (padrão Não) em cada resposta; pré-visualização da assinatura ("Direção Larmonia" ou o nome)                    | **Sim**: o Stitch aprovado da D-02 não tem esse controle |
| P-06, P-12, C-03 | GOV-06       | Assinatura exibida da resposta da Direção                                                                                                                                | Baixa: só o texto da assinatura                          |
| D-02, C-03       | CF-01/02 (B) | Ocultação da identidade de quem comunicou para a diretora mencionada, sem indício visual que a revele (nenhum rótulo do tipo "identidade oculta" que permita inferência) | **Sim**, junto com a validação jurídica                  |
| C-02, C-03       | CF-04        | Ação "Assumir" e identificação do responsável pela condução, com histórico                                                                                               | **Sim**, se a tela aprovada não tiver equivalente        |
| C-11             | CF-10        | Termo "Responsável pelo acompanhamento" no campo de quem conduz; "Professor especializado" mantido onde for a função da MIL                                              | Baixa: só texto                                          |
| Protótipo        | CF-16        | Rótulo demonstrativo da Direção com identificador funcional                                                                                                              | Baixa: só texto                                          |

Continuam pendentes:

- referências das telas S-02, S-03 e S-05 a S-10;
- conferência das telas A01 a A03;
- D-PD-03, D-PD-05, D-PD-06 e D-PD-07;
- quadro único de aprovação visual por tela.
