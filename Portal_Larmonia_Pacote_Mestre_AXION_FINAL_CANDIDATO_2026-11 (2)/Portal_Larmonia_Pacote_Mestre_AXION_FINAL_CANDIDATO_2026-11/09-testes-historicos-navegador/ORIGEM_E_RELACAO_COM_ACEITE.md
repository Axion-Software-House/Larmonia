# Testes históricos de navegador · Origem e relação com os critérios de aceite

Data: 23/11/2026. Correção documental G-08 da RFD-01.

## 1. Origem

| Campo                          | Valor                                                                                                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Pacote de origem               | `Portal_Larmonia_B2_8_Encerramento_Administrativo_2026-11.zip`, SHA-256 `c9cf1cb931e8d6c783e218cb50a3638a1d0132f9925515629eebd7d9ee7fd9c3` (citado no Plano Diretor como base) |
| Pasta copiada                  | `qa-navegador/` (118 arquivos), **sem alteração**                                                                                                                              |
| Conferência de integridade     | As 118 somas da pasta conferem com o `MANIFESTO-SHA256.txt` do pacote de origem                                                                                                |
| Documentos de análise copiados | `etapa-b2/B2_8_ANALISE_QA_P04_06.md`, `etapa-b2/B2_8_ANALISE_QA_B2_1.md`, `etapa-b2/B2_7_RESULTADOS_TESTES.md`                                                                 |
| Local no Pacote Mestre         | `09-testes-historicos-navegador/` (fora do repositório de código)                                                                                                              |

## 2. Conteúdo

| Grupo                                              | Quantidade                                          |
| -------------------------------------------------- | --------------------------------------------------- |
| Roteiros e utilitários Python (raiz)               | 52 (qa*\*, mk*_*seed, shot*_, regress, render_refs) |
| Sementes fictícias `qa-state-*.json`               | 31                                                  |
| Testes das Etapas A e B2 (`etapa-a/`, `etapa-b2/`) | 25 roteiros, 1 biblioteca e 2 guias de leitura      |
| Roteiros de análise do B2.8 (`auditoria-b2-8/`)    | 3                                                   |
| Outros                                             | `LEIA.md`, scripts de execução, rascunhos de estado |

O Plano Diretor (`rodadas/pd/PLANO_DIRETOR_ESTRATEGIA_TESTES.md`) conta "78 roteiros, 31 sementes". As 31 sementes conferem. A contagem de roteiros depende do que se conta como roteiro; os arquivos estão todos presentes, como na origem.

## 3. Situação

- **Testes históricos. Não fazem parte do `npm test` e não foram executados nesta execução.**
- **Último resultado registrado** (B2.7, `71796a1`, em `B2_7_RESULTADOS_TESTES.md`):
  - QA completo com 2.187 de 2.187 sem o `qa_p04_06`;
  - `qa_p04_06` com 23 aprovações e a falha histórica conhecida (texto em maiúsculas por CSS; análise em `B2_8_ANALISE_QA_P04_06.md`);
  - `qa_b2_1` com 35 de 54, com as 19 diferenças previstas em relação à referência `95e2d34`.
- **Testes executados atualmente no repositório:** marco (145), Fase 0 (54, mais 14 pendentes), Fase 1 (17, com PostgreSQL) e verificações `tools/verify_*`.
- **Dados:** as sementes usam a mesma fixture do protótipo. Vale o alerta do E7 v1.2: os nomes não têm comprovação independente de serem fictícios, e há rótulo com o primeiro nome de uma diretora (CF-16). Não podem ir para ambiente compartilhado antes da substituição autorizada (F-02).

## 4. Relação com os critérios de aceite

1. Os roteiros afirmam o comportamento **do protótipo** na data de cada etapa. São referência histórica de aceite, para a AXION reaproveitar asserções sobre o registro gravado.
2. **Onde uma decisão posterior mudou o comportamento, prevalece o CT v1.5.** Os roteiros afetados por decisões posteriores esperam o comportamento antigo:

| Roteiro                                   | Decisão posterior que prevalece                                                                                          |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `qa_c09`, `qa_c12`, `qa_c13`, `qa_p07_09` | D1 (dois campos), D-PD-26 (rótulos), D2 e P-R3 (disponibilidade e confirmação), D5 e P-R1 (edições), D6 e P-R2 (núcleos) |
| `qa_c02_c03`                              | D3 e P-R4 (responsável vinculado à conta; transferir e devolver)                                                         |
| `qa_c11`, `qa_dn03_singular`              | D-PD-19, D4, P-R8, A-02                                                                                                  |
| `qa_p13_15`                               | LT-1 e CF-23 (marco consolidado)                                                                                         |
| `qa_p07_09` (P-08, P-09)                  | DV-12 e 3.4 (P-08 sem formulário MISA); DV-10 e P-R7 (sem reenvio comum; retificação)                                    |
| `qa_d02`, `qa_d03`, `qa_d04`              | GOV-02, A-01                                                                                                             |

3. A falha conhecida do `qa_p04_06` e as diferenças do `qa_b2_1` **não foram corrigidas**: a D-PD-11 está fora da V1.0 e os testes históricos não são alterados.
