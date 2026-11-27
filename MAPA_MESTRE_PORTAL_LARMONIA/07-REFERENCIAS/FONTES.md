# MMA-01 · Fontes e rastreabilidade

Data: 23/11/2026. Base: `Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11` (ramo `fase1-fundacoes`, commit `29ae7e3`). Instrumento de leitura: não altera o Portal, não cria regra e não declara a V1.0 operacional. Em divergência, vale o documento citado.

Todas as informações do Mapa vêm destas fontes. Caminhos `codigo/...` estão em `06-codigo/retrato` do Pacote Mestre; caminhos `docs/...` estão no código e na pasta `01-auditoria-afi-01`; caminhos `rodadas/...` estão em `02-decisoes-e-governanca/rodadas`.

| Sigla | Fonte | Conteúdo usado |
| --- | --- | --- |
| CAT | codigo/src/data/screen-catalog.json | Catálogo funcional das 66 telas do protótipo |
| NAV | codigo/src/domain/navigation.ts | Rotas das telas (screenRoutes); basePath /nova |
| SP | codigo/src/components/templates/screen-page.tsx | Despacho das telas no protótipo |
| SHELL | codigo/src/components/templates/portal-shell.tsx | Menus de navegação por perfil |
| TR01 | codigo/docs/transferencia/01-MAPA-DE-ROTAS-E-TELAS.md | Mapa de rotas e telas do perfil Professor (entradas e saídas) |
| E3v12 | docs/afi-01/v1.2/E3_INVENTARIO_FUNCIONALIDADES_V1.md | Inventário integral das telas e serviços (classe, operações, referência visual, implementação, cor) |
| E3v13 | docs/afi-01/v1.3/E3_TELAS_AFETADAS_V1.3.md | Reclassificação de telas v1.3 |
| E3v14 | docs/afi-01/v1.4/E3_TELAS_V1.4.md | Reclassificação de telas v1.4 e condições das telas amarelas |
| E9v16 | docs/afi-01/v1.6/E9_RELATORIO_PRONTIDAO_V1.6.md | Relatório de prontidão v1.6 (totais de telas; condições de implementação e ativação) |
| E5v16 | docs/afi-01/v1.6/E5_MATRIZ_PERMISSOES_V1.6.md | Matriz de permissões v1.6 (prevalece) |
| CTv16 | docs/afi-01/v1.6/CT_CONTRATOS_FUNCIONAIS_V1.6.md | Contratos funcionais v1.6 (CT-01 a CT-21, PROC-01, INT-01) |
| DPD20E2 | rodadas/r10/DPD20_E2_INVENTARIO_ESCRITAS.md | Inventário das 62 operações de escrita do protótipo (ESC-01 a ESC-62) |
| VISv16 | docs/afi-01/v1.6/VIS_TAREFAS_AXION_V1.6.md | Inventário visual e tarefas VT-01 a VT-20 |
| E8v16 | docs/afi-01/v1.6/E8_PENDENCIAS_V1.6.md | Classificação final das pendências v1.6 |
| E7Av16 | docs/afi-01/v1.6/E7A_MODELO_DADOS_ESTADOS_V1.6.md | Modelo de dados e estados v1.6 |
| R11ML | rodadas/r11/DPD20_E3_MODELO_LOGICO.md | Modelo lógico (EN-01 a EN-38) |
| E1v12 | docs/afi-01/v1.2/E1_REGISTRO_CONSOLIDADO_DECISOES.md | Registro consolidado de decisões v1.2 (entidades propostas EN-39 a EN-42) |
| R13PL | rodadas/r13/DPD20_E5_PLANO_IMPLEMENTACAO.md | Plano progressivo de implementação (Fases 0 a 5) |
| DMv5 | docs/continuidade/DOCUMENTO_MESTRE_CONTINUIDADE.md | Documento Mestre de Continuidade v5 (estado atual, decisões vigentes, ordem recomendada) |
| EMUSYS-R | docs/afi-01/v1.6/INT_EMUSYS_RESPOSTA_OFICIAL.md | Registro documental da resposta oficial do Emusys |
| EMUSYS-A | docs/afi-01/v1.6/INT_EMUSYS_ADENDO_TECNICO_V1.6.md | Adendo técnico de integração Emusys v1.6 |
| R11ARQ | rodadas/r11/DPD20_E3_ARQUITETURA_PROPOSTA.md | Arquitetura proposta (A+C) |
| F12VAL | rodadas/fase1/validacao-f12-axion/01_TRANSFERENCIA_E_SITUACAO_F12.md | Situação da F1.2 e transferência da validação à AXION |
| F1DIV | rodadas/fase1/F1_CONTROLE_DIVERGENCIAS_PENDENTES.md | Controle das divergências pendentes da Fase 1 (etapas F1.3 a F1.5) |
| CKv5 | docs/continuidade/CHECKLIST_RECEBIMENTO_AXION.md | Checklist de recebimento da AXION v5 |
| CAv16 | docs/afi-01/v1.6/CA_CRITERIOS_ACEITE_V1.6.md | Critérios de aceite v1.6 |
| E1v16 | docs/afi-01/v1.6/E1_REGISTRO_DECISOES_V1.6.md | Registro de decisões v1.6 (Singular final, MISA, Emusys, CT-20, VIS-AX) |
| TESTES | codigo/tests e codigo/tools | Testes do repositório: 145 de base, 54 da Fase 0 e 14 pendentes (todo), executados com npm test |

## Dados extraídos

`dados/mapa-dados.json` contém os dados exatos usados pelo mapa interativo e pelo mapa documental. `gerador/` contém os scripts de extração e montagem, para conferência; eles leem o repositório e o pacote nos caminhos do ambiente onde foram executados.
