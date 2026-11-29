# AFI-01 · E10 · Manifesto do pacote de transferência (versão 1.1)

Versão 1.1 (23/11/2026). A versão 1.0 (estrutura proposta) está preservada.

**Pacote:** `Portal_Larmonia_Pacote_Mestre_Axion_2026-11`, montado como **candidato**. A declaração como definitivo é da Direção.

O pacote contém:

- somente documentos já existentes e o código do repositório;
- nenhum segredo, credencial ou backup real;
- nenhum documento histórico excluído.

## 1. Estrutura final

| Pasta                                                   | Conteúdo                                                                                                                                 | Origem                    |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- |
| `00-LEIA.md`                                            | Guia de leitura, estado do projeto e regra de autonomia da Axion                                                                         | Novo                      |
| `01-auditoria-afi-01/v1.1`                              | E1 a E10 vigentes                                                                                                                        | `docs/afi-01/v1.1`        |
| `01-auditoria-afi-01/v1.0`                              | E1 a E10 da primeira entrega (histórico)                                                                                                 | `docs/afi-01`             |
| `02-decisoes-e-governanca/governanca-oficial-v1.1`      | Governança Oficial v1.1: guia funcional, matrizes de competências, visibilidade e decisões, requisitos de backend                        | Pacote B2.8               |
| `02-decisoes-e-governanca/referencias-oficiais-2026-11` | Decisões institucionais MIL, índice de fontes, matriz MIL × Portal                                                                       | Pacote B2.8               |
| `02-decisoes-e-governanca/rodadas`                      | Plano Diretor, D-PD (com a matriz das 24), B3 (S1 a S5, PS-06, D-PD-14), D-PD-20 Etapas 1 a 5, F1.1 e F1.2                               | Pacotes das rodadas       |
| `02-decisoes-e-governanca/etapa-b2-decisoes`            | Decisões e aprovações visuais da Etapa B2 (somente os registros, sem evidências)                                                         | Pacote B2.8               |
| `03-pedagogico-mil`                                     | MIL Parte 1 e Parte 2 (oficiais), Parte 3 (provisória aprovada), matrizes de níveis dos instrumentos, auditoria comparativa MIL × Portal | Pacote B2.8               |
| `04-institucional`                                      | Promessa, Missão, Visão e Valores; Posicionamento; Fundamentos da Experiência; Guia de Narrativa; Tom de Voz                             | Pacote B2.8               |
| `05-visual`                                             | Referências Stitch P, C e D; documentos de incorporação; referências aprovadas; DS-LARMONIA                                              | Pacote B2.8 e repositório |
| `06-codigo`                                             | Bundle git (todos os ramos, inclusive `71796a1`, `592f6ad` e `fase1-fundacoes`); retrato do código no último commit; `CLAUDE.md`         | Repositório               |
| `MANIFESTO-SHA256.txt`                                  | Soma de cada arquivo                                                                                                                     | Gerado                    |

## 2. Deixados de fora de propósito

| Item                                                           | Motivo                                                                                |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Evidências das Etapas A e B2 (capturas, logs; cerca de 350 MB) | Histórico volumoso. Permanece nos pacotes anteriores                                  |
| Documentos da Lari                                             | Avaliação institucional, não especificação de implementação                           |
| Materiais de apoio e encontros da formação MIL                 | Formação de professores (módulo F, fora da V1.0). Podem conter dados de participantes |
| "Escada de valor" e planejamentos comerciais                   | Fora do escopo do Portal                                                              |
| `.env` e qualquer segredo                                      | Proibido                                                                              |

## 3. Regra de autonomia da Axion

A Axion escolhe ferramentas, versões, migrações, ambiente, CI e infraestrutura de desenvolvimento. Ela **não altera**, sem autorização da Direção:

- funcionalidades;
- regras institucionais ou pedagógicas;
- permissões e competências;
- segurança obrigatória;
- identidade visual;
- escopo;
- custos.
