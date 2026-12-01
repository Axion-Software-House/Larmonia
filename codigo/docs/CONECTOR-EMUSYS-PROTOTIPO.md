# Conector Emusys (INT-01) · protótipo com simulador

Situação em 01/12/2026: **trabalho preparatório (E8 v1.6, F-06), sem autorização de fase.** Não declara fase nem homologação. **Não conecta ao Emusys**, não usa credencial real e não processa dado real (AGENTS.md, regra 6; INT-01 §14). Todos os testes usam o simulador com dados sintéticos.

Fontes: `CT_CONTRATOS_FUNCIONAIS_V1.6.md` (INT-01), `INT_EMUSYS_ADENDO_TECNICO_V1.6.md`, `INT_EMUSYS_RESPOSTA_OFICIAL.md`, `E5_MATRIZ_PERMISSOES_V1.6.md`, `E7A_MODELO_DADOS_ESTADOS_V1.6.md` e `CA_CRITERIOS_ACEITE_V1.6.md`.

## Arquivos

| Arquivo | Papel |
| --- | --- |
| `src/server/servicos/emusys/tipos.ts` | Modelo minimizado e estados (evento: recebido, processado, duplicado, falha reprocessável; sincronização: em dia, em reconciliação, limitada por 429) |
| `src/server/servicos/emusys/minimizacao.ts` | Lista de permissão de campos. CPF, endereço, financeiro, contatos, `lead_id` e campos desconhecidos são descartados |
| `src/server/servicos/emusys/cliente.ts` | Único ponto de contato. Só consultas, cabeçalho `token`, tratamento de 429 e `X-RateLimit-*`. Exige transporte injetado: não existe transporte real |
| `src/server/servicos/emusys/webhooks.ts` | URL secreta comparada em tempo constante, idempotência por hash, efeitos minimizados, reprocessamento |
| `src/server/servicos/emusys/reconciliacao.ts` | Releitura e divergências para a C-10. Não grava nada |
| `tests/fixtures/emusys-simulador.ts` | Simulador sintético |
| `tests/emusys-conector.test.ts` | Testes de contrato (critério de aceite do INT-01) |

## Decisões de implementação (técnicas, da AXION)

- O transporte não recebe método nem corpo, então não há como fazer escrita por ele.
- O registro técnico de eventos guarda o hash do corpo, o tipo, a situação e o efeito minimizado, **sem payload**. Observações em texto livre são descartadas.
- O responsável da matrícula sai só com papel e nome (`responsavel_financeiro_contratante`). **Contatos ficam fora** até a análise jurídica (C-02, D-PD-16).
- O registro de eventos é uma porta com implementação em memória. A persistência em banco exige nova migração (eventos de integração e EN-34) e fica para fase autorizada.
- Nenhuma rota HTTP foi criada para receber webhooks.

## Itens a conferir antes de qualquer uso real

Os nomes de campos que a resposta oficial não detalha estão marcados com `CONFERIR` no código: o envelope e a paginação das coleções, o caminho de aulas, o campo de data da aula e os campos dos webhooks. Também continuam abertas as pendências do fornecedor E-01 a E-05 e a obrigação jurídica C-03.
