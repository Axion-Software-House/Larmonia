# AFI-01 · E10 · Manifesto de transferência (versão 1.2)

Versão 1.2 (23/11/2026). As versões 1.0 e 1.1 estão preservadas.

**Pacote:** `Portal_Larmonia_Pacote_Mestre_Axion_2026-11_FINAL_CANDIDATO`. A documentação foi consolidada, mas o pacote depende da conferência e da aprovação expressa da Direção. **O sistema não está homologado.**

O pacote contém somente documentos já existentes, os documentos desta consolidação e o código do repositório. **Não contém** segredo, credencial, backup real nem documento histórico excluído.

## 1. Estrutura

| Pasta                              | Conteúdo                                                                                                                            | Origem                               |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| `00-LEIA.md`                       | Guia de leitura, estado e autonomia da AXION                                                                                        | Novo                                 |
| `00-continuidade`                  | Documento Mestre de Continuidade; Checklist de Recebimento da AXION                                                                 | Novo (`docs/continuidade`)           |
| `01-auditoria-afi-01/v1.2`         | E1 a E10 vigentes, E4A (incorporação das 12 decisões) e CT (contratos suplementares)                                                | `docs/afi-01/v1.2`                   |
| `01-auditoria-afi-01/v1.1`, `v1.0` | Versões anteriores (histórico)                                                                                                      | `docs/afi-01`                        |
| `02-decisoes-e-governanca`         | Governança Oficial v1.1, referências oficiais, rodadas (Plano Diretor, D-PD, B3, D-PD-20, Fase 0, F1.1, F1.2), decisões da Etapa B2 | Pacote anterior                      |
| `03-pedagogico-mil`                | MIL Partes 1, 2 e 3; níveis dos instrumentos; auditoria MIL × Portal                                                                | Pacote anterior (nomes normalizados) |
| `04-institucional`                 | Documentos de identidade institucional                                                                                              | Pacote anterior (nomes normalizados) |
| `05-visual`                        | Stitch P, C e D; incorporação; referências aprovadas; DS-LARMONIA                                                                   | Pacote anterior                      |
| `06-codigo`                        | Bundle Git com todos os ramos; retrato do último commit; `CLAUDE.md`                                                                | Repositório                          |
| `07-conferencia-cff-01`            | CFF-01.1 a CFF-01.5 (original, preservada) e CFF-01.6 (atualização)                                                                 | `docs/cff-01`                        |
| `MAPA-NOMES-ARQUIVOS.md`           | Nomes originais e nomes normalizados                                                                                                | Novo                                 |
| `MANIFESTO-SHA256.txt`             | Soma de cada arquivo                                                                                                                | Gerado                               |

## 2. Codificação dos nomes dos arquivos

O pacote anterior gravou no `.zip` nomes com acentos, travessão e espaço duplo sem a marca de codificação UTF-8. Alguns programas de descompactação do Windows os exibem corrompidos. Nesta versão:

- os nomes com caracteres fora do ASCII foram **normalizados** (sem acento, sem travessão, sem espaço duplo);
- o conteúdo dos arquivos não mudou;
- a correspondência entre nome original e nome normalizado está em `MAPA-NOMES-ARQUIVOS.md`;
- o `.zip` foi gerado com nomes só em ASCII, e a abertura foi verificada.

## 3. Deixados de fora de propósito

Mantidos os critérios da v1.1:

- evidências volumosas das Etapas A e B2;
- documentos da Lari;
- materiais da formação MIL (podem conter dados de participantes);
- planejamentos comerciais;
- `.env` e qualquer segredo.

## 4. Inventário e somas

O inventário completo, com a soma SHA-256 de cada arquivo, está em `MANIFESTO-SHA256.txt`, na raiz do pacote. A soma do arquivo final `.zip` acompanha a entrega em arquivo `.sha256` próprio.
