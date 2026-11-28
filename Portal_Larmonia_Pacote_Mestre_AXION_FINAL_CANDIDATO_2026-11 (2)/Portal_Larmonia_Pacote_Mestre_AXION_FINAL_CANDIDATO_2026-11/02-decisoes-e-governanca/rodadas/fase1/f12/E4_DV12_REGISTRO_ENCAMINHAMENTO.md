# Fase 1 · E4 · DV-12: registro e encaminhamento

Data: 23/11/2026.

## Registro

A Direção manifestou preferência expressa pela centralização e adotou como **diretriz institucional de fluxo a alternativa B ajustada**. A recomendação anterior da Lari (alternativa A) e o encaminhamento à Coordenação de 23/11/2026 (`docs/fase1/encerramento-f1.1/E4_DV12_ENCAMINHAMENTO_COORDENACAO.md`) ficam preservados como histórico.

| Tela                      | Fluxo definido                                                                                                                                                                                                          |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P-16                      | **Único ponto de criação e edição** das observações MISA. Preserva: referência oficial da etapa, como a criança se manifestou, mediação ou apoio, dimensões MISA, próximo convite, autoria, data e histórico de versões |
| P-08 (Jornadas IM1 a IM3) | Sem formulário próprio de edição MISA. Apresenta as observações autorizadas, oferece acesso direto à P-16 com o contexto (criança, Jornada, referência selecionada) e permite retorno contextual à P-08                 |

O professor registra cada observação uma única vez. Esse fluxo elimina os dois riscos identificados (informação invisível e perda histórica na edição cruzada).

## Validação pedagógica pendente

Para a Coordenação Pedagógica confirmar:

1. Aderência das dimensões MISA (Movimento, Interação, Som, Acolhimento) à MIL.
2. Coerência da finalidade das telas: P-16 registra, P-08 acompanha.
3. Preservação das informações pedagógicas, incluindo as observações já criadas pela P-08 sem dimensões, que permanecem como estão (nenhum registro ou versão é apagado).

## Execução

- Nada foi alterado na P-08 nem na P-16.
- Depois da validação, o ajuste da P-08 (retirar o formulário e incluir o acesso à P-16 com retorno) exige **validação visual específica** antes de entrar no código, porque as duas telas têm referências Stitch aprovadas.
- Na camada de serviços, a gravação MISA terá um único comando, chamado só pela P-16.
- O teste de equivalência da Fase 0 que cobre o caminho P-08 continua no histórico. Ele será substituído por um teste que comprove a ausência de gravação pela P-08 quando a mudança for autorizada.
