# AFI-01 · E10 · Manifesto dos documentos e artefatos disponíveis

Data: 23/11/2026. **Estrutura proposta do pacote mestre para a Axion. Não é definitiva:** depende das decisões bloqueantes (E8, itens 1 a 3) e da declaração da Direção.

## 1. Estrutura proposta

| Pasta           | Conteúdo                                                                                                                                                     | Fonte                                                                         |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| `00-leia`       | Guia de leitura; relatório executivo AFI-01 (E9); quadro de decisões vigentes                                                                                | `docs/afi-01`                                                                 |
| `01-decisoes`   | E1 (decisões recentes); Governança Oficial v1.1 e adendo; matriz das 24 D-PD (Rodada 6); registros S1 a S5, PS-06 e D-PD-14; Etapa 5 (D1 a D5); F1.1 e DV-10 | Pacote B2.8 (`governanca-oficial-v1.1`), rodadas B3, `r13/docs`, `docs/fase1` |
| `02-funcional`  | Guia funcional atualizado; inventário V1.0 (E3); matriz mestre (E4); contratos das 42 operações; inventário das 62 operações                                 | Governança v1.1; `r11/docs`; `r10/gen`                                        |
| `03-pedagogico` | MIL Partes 1 a 3 (oficiais e provisória aprovada); matriz MIL × Portal; auditoria E5                                                                         | Pacote B2.8 (`referencias-oficiais-2026-11`)                                  |
| `04-seguranca`  | Matriz de permissões (E5); matriz de conflitos (E2); requisitos de backend v1.1; matriz negativa (Fase 0)                                                    | Idem                                                                          |
| `05-visual`     | Referências Stitch aprovadas; documentos de incorporação; DS-LARMONIA; auditoria E6                                                                          | `docs/INCORPORACAO-STITCH-*`, `docs/design-system`                            |
| `06-tecnico`    | Arquitetura A+C e modelo lógico (Etapa 3); dimensionamento (Etapa 4); F1.2 (E1 a E8); pendências e modelo de devolutiva da Axion                             | `r11`, `r12`, `docs/fase1`                                                    |
| `07-codigo`     | Bundle git do ramo `fase1-fundacoes` (com `71796a1` e `592f6ad`); patches; `CLAUDE.md`                                                                       | Repositório                                                                   |
| `08-pendencias` | E8 e controles de continuidade                                                                                                                               | `docs/afi-01`, `docs/fase1`                                                   |

## 2. Artefatos desta auditoria

| Arquivo                                     | Conteúdo                                                       |
| ------------------------------------------- | -------------------------------------------------------------- |
| `E1_REGISTRO_DECISOES_RECENTES.md`          | 17 decisões registradas                                        |
| `E2_MATRIZ_COMPATIBILIDADE_CONFLITOS.md`    | 14 conflitos ou lacunas; 4 decisões para a Direção             |
| `E3_INVENTARIO_FUNCIONALIDADES_V1.md`       | 65 telas e 11 serviços, com cor e implementação                |
| `E4_MATRIZ_MESTRE_RASTREABILIDADE.md`       | 21 requisitos rastreados                                       |
| `E5_AUDITORIA_PEDAGOGICA_INSTITUCIONAL.md`  | MIL conferida no texto; matriz de permissões                   |
| `E6_AUDITORIA_VISUAL_DESIGN_SYSTEM.md`      | Referências, mudanças visuais exigidas, D-PD visuais pendentes |
| `E7_AUDITORIA_CODIGO_TESTES_ARQUITETURA.md` | Protótipo × implementado; testes; varredura de segredos        |
| `E8_PENDENCIAS_RESPONSAVEIS.md`             | 21 pendências por responsável                                  |
| `E9_RELATORIO_EXECUTIVO_PRONTIDAO.md`       | Parecer e suficiência para a Axion                             |
| `E10_MANIFESTO_DOCUMENTOS_ARTEFATOS.md`     | Este documento                                                 |

## 3. Documentos citados e não incluídos neste pacote

- MIL em formato original (.docx).
- Telas Stitch originais.
- Pacotes completos anteriores.

Estão nos pacotes já entregues e devem entrar no pacote mestre quando ele for montado.

**Ausência documental já registrada:** o `MANIFESTO_DOCUMENTOS_AUSENTES.md` do pacote B2.8 aponta:

- "Hierarquia Institucional" sem documento próprio;
- origem da matriz de Canto não localizada (EF-06);
- MIL Parte 3 ainda provisória aprovada (EF-09).

Essas ausências seguem no E8 (item 15a).
