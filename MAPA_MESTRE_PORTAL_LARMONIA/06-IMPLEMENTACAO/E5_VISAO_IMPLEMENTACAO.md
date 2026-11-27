# MMA-01 · E5 · Visão de implementação

Data: 23/11/2026. Base: `Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11` (ramo `fase1-fundacoes`, commit `29ae7e3`). Instrumento de leitura: não altera o Portal, não cria regra e não declara a V1.0 operacional. Em divergência, vale o documento citado.

## 1. Indicadores separados por tela

Cinco indicadores independentes. Documentado não significa implementado; prototipado não significa operacional. Nenhuma tela está homologada.

| Tela | Nome | Cor | Documentado | Prototipado | Implementado no servidor | Testado | Homologado | Fase prevista |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P-01 | Início | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 4 (derivada do módulo M10 no E3 v1.2 e das entregas do plano r13) |
| P-02 | Meus alunos | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 2 (tela listada no plano r13) |
| P-03 | Ficha do aluno | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |
| P-04 | Registrar aula | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |
| P-05 | Revisar Momento Atual | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |
| P-06 | Pedir apoio | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M5 no E3 v1.2 e das entregas do plano r13) |
| P-07 | Indicar uma experiência | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 4 (derivada do módulo M7 no E3 v1.2 e das entregas do plano r13) |
| P-08 | Nivelamento MIL | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M4 no E3 v1.2 e das entregas do plano r13) |
| P-09 | Relatório semestral | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |
| P-10 | Aula de substituição | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 2 (tela listada no plano r13) |
| P-11 | Pendências | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M5 no E3 v1.2 e das entregas do plano r13) |
| P-12 | Orientações | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M5 no E3 v1.2 e das entregas do plano r13) |
| P-13 | Histórico do aluno | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |
| P-14 | Informar inconsistência | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 4 (derivada do módulo M9 no E3 v1.2 e das entregas do plano r13) |
| P-15 | Perfil e suporte | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) |  |
| P-16 | Evolução individual · Iniciação Musical | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |
| C-01 | Visão geral | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 4 (derivada do módulo M10 no E3 v1.2 e das entregas do plano r13) |
| C-02 | Central de acompanhamento | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M5 no E3 v1.2 e das entregas do plano r13) |
| C-03 | Detalhe da situação | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M5 no E3 v1.2 e das entregas do plano r13) |
| C-04 | Professores | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 2 (tela listada no plano r13) |
| C-05 | Alunos | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 2 (tela listada no plano r13) |
| C-06 | Ciclos pedagógicos | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M4 no E3 v1.2 e das entregas do plano r13) |
| C-07 | Revisão de relatórios | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |
| C-08 | Acompanhamento de nivelamentos | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M4 no E3 v1.2 e das entregas do plano r13) |
| C-09 | Experiências musicais | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 4 (derivada do módulo M7 no E3 v1.2 e das entregas do plano r13) |
| C-10 | Inconsistências | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 4 (derivada do módulo M9 no E3 v1.2 e das entregas do plano r13) |
| C-11 | Núcleo Singular | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M6 no E3 v1.2 e das entregas do plano r13) |
| C-12 | Recital Larmonia | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 4 (derivada do módulo M7 no E3 v1.2 e das entregas do plano r13) |
| C-13 | Encontros e Sessões | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 4 (derivada do módulo M7 no E3 v1.2 e das entregas do plano r13) |
| C-14 | Trocas e substituições | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não operacional: operação de referência ESC-36 na camada de serviços da F1.2, tecnicamente pendente de validação da AXION | Pendente de validação: testes de servidor da F1.2 para a ESC-36 entregues; validação da AXION pendente | Não: homologação não declarada (só a Direção homologa) | Fase 2 (tela listada no plano r13) |
| D-01 | Visão institucional | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 4 (tela listada no plano r13) |
| D-02 | Situações sensíveis | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 4 (derivada do módulo M8 no E3 v1.2 e das entregas do plano r13) |
| D-03 | Governança de acessos | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 4 (derivada do módulo M8 no E3 v1.2 e das entregas do plano r13) |
| D-04 | Auditoria | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 4 (tela listada no plano r13) |
| S-01 | Acesso ao Portal | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| S-02 | Notificações | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 4 (tela listada no plano r13) |
| S-03 | Sem acesso | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| S-04 | Recuperar acesso | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| S-05 | Tudo em dia | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| S-06 | Carregamento | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| S-07 | Erro recuperável | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| S-08 | Conexão interrompida | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| S-09 | Conflito de versão | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| S-10 | Confirmação e próximo passo | Amarelo | Sim, com condições: especificação com dependência identificada (amarelo) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (telas S aprovadas, plano r13); S-01 e S-04 verificadas antes da Fase 1 (condição D4) |
| P-18 | Agenda | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 2 (derivada do módulo M2 no E3 v1.2 e das entregas do plano r13) |
| P-19 | Planejar aula | Verde | Sim: especificação, regras, contratos e referência visual suficientes (verde) | Sim: rota e componente no protótipo do navegador (sessionStorage, sem servidor) | Não | Não no servidor: os testes do repositório executam regras do protótipo e a especificação da Fase 0; nenhum teste de servidor desta tela | Não: homologação não declarada (só a Direção homologa) | Fase 3 (derivada do módulo M3 no E3 v1.2 e das entregas do plano r13) |

Testes: o repositório tem 145 testes de base, 54 da Fase 0 e 14 pendentes (todo), todos passando com `npm test`; eles verificam regras do protótipo e a especificação, não telas ligadas a servidor. Os testes históricos de navegador são referência, não executados nesta entrega.

## 2. Ordem recomendada (Documento Mestre v5, seção 7)

1. **Direção:** Conferir e aprovar ou não o pacote; assinar o A-01
2. **AXION:** Recebimento (Checklist v5) e validação da F1.2
3. **Direção:** Autorizar a F1.3
4. **AXION:** F1.3; F1.4 (política de acesso, impedimento, designação excepcional); F2; Fase 3 (Singular e Conselho) depois da validação pedagógica
5. **Em paralelo:** Validações jurídica, pedagógica e visual; Emusys; anexo A-01.1 quando a Direção decidir
6. **Homologação:** Só a Direção homologa

## 3. Fases (plano progressivo r13)

A associação de telas às Fases 3 e 4 é derivada do módulo da tela (E3 v1.2) e das entregas do plano; P-02, P-10, C-04, C-05, C-14, D-01, D-04 e S-02 estão listadas nominalmente. Os valores de esforço são referência de 17/11/2026, não recalculados.

### Fase 0 · Preparação e testes

| Item | Conteúdo |
| --- | --- |
| Situação | Concluída (marco 592f6ad) (CKv5 item 5; F12VAL §2) |
| Objetivo | Transformar regras e contratos em especificação executável antes de mover qualquer regra para o servidor |
| Entregas | Testes das 28 operações sem cobertura; matriz de testes negativos de autorização e inferência (RQ-29, RQ-30); testes de concorrência e idempotência especificados; consolidação das 4 regras duplicadas; estratégia de regressão visual; contratos das 42 operações conferidos |
| Dependências | Nenhuma institucional |
| Critérios de aceite | Testes revisados e aprovados como especificação; regras duplicadas com uma definição única; matriz negativa cobrindo funções × operações × categorias |
| Decisões institucionais | Nenhuma |
| Condição para autorizar | Autorização da Direção; conferência da cobertura pelo contrato de desenvolvimento |
| Referência de esforço (r13) | 179 a 296 h |
| Telas previstas | Nenhuma tela associada |

### Fase 1 · Fundações da plataforma

| Item | Conteúdo |
| --- | --- |
| Situação | F1.1 encerrada; F1.2 entregue e tecnicamente pendente de validação da AXION; F1.3 não autorizada (F12VAL; DMv5 §3) |
| Objetivo | Servidor, persistência, identidade e segurança sobre os quais tudo se apoia |
| Entregas | Aplicação com servidor (fim da exportação estática); persistência relacional com versões e auditoria só por inclusão; identidade com segundo fator para Direção e Coordenação (D5); gestão de contas LF-01B (D2); política de acesso única; auditoria transversal sem conteúdo restrito; versão esperada, chave da operação, data do servidor; mecanismo de configurações; ambientes; segredos; monitoramento; cópias com roteiro e primeiro ensaio |
| Dependências | Escolha de AU e da infraestrutura com o desenvolvedor (para desenvolvimento e testes com dados fictícios; VJ-07 e VJ-14 só para serviços que guardarão dados reais) |
| Critérios de aceite | Testes negativos passando; nenhuma permissão sem regra explícita; trilha sem C1, C2 ou C3; segundo fator obrigatório para Direção e Coordenação; nenhuma competência atribuída sem pedido registrado da Direção; versão e auditoria impossíveis de alterar pela credencial da aplicação |
| Decisões institucionais | PS-06 C1 para configurar competências reais (o mecanismo pode ser feito antes, com dados fictícios); PDV-06 para os valores das configurações |
| Condição para autorizar | Fase 0 aceita; escolhas técnicas mínimas feitas com o desenvolvedor; telas S-01 e S-04 verificadas (D4); referências Stitch das telas de erro (S-03, S-07 a S-10) ao menos em produção |
| Referência de esforço (r13) | 412 a 672 h |
| Telas previstas | Nenhuma tela associada |

| Etapa | Conteúdo | Situação | Fonte |
| --- | --- | --- | --- |
| F1.1 | Ambiente e decisões técnicas mínimas | Encerrada | F12VAL §2 (marcos da F1.1) |
| F1.2 | Servidor e persistência básica | Entregue; tecnicamente pendente de validação da AXION | F12VAL §1 |
| F1.3 | Identidade e sessões | Não autorizada | F1DIV; DMv5 §3 |
| F1.4 | Política de acesso, impedimento e designação excepcional | Não iniciada | DMv5 §7; F1DIV |
| F1.5 | Nome não documentado; divergências atribuídas: DV-02, DV-03, DV-08, DV-13 | Não iniciada | F1DIV |

### Fase 2 · Pessoas, Jornadas e titularidade

| Item | Conteúdo |
| --- | --- |
| Situação | Não iniciada (DMv5 §3 e §7) |
| Objetivo | Base de autorização pedagógica: quem é titular ou substituto de qual Jornada, em qual período |
| Entregas | Serviços de M2; titularidade e substituição por período, com versão esperada (corrige DV-03); conector Emusys com estrutura básica e simulador baseado só na documentação pública, sem credenciais; telas P-02, P-10, C-04, C-05 e C-14 ligadas ao servidor |
| Dependências | Fase 1 |
| Critérios de aceite | Nenhuma sobreposição de períodos; troca definitiva preserva o histórico; professor acessa só o que a titularidade ou a substituição permitem; conciliação simulada gera divergências na C-10 |
| Decisões institucionais | D-PD-04 e D-PD-19 para atributos finais; D-PD-18 e respostas do Emusys para vínculos reais (não bloqueiam o restante da fase) |
| Condição para autorizar | Fase 1 aceita |
| Referência de esforço (r13) | 148 a 237 h |
| Telas previstas | P-02, P-10, C-04, C-05, C-14, P-18 |

### Fase 3 · Núcleo pedagógico

| Item | Conteúdo |
| --- | --- |
| Situação | Não iniciada (DMv5 §3 e §7) |
| Objetivo | Registros pedagógicos persistentes, com autoria, versões e continuidade |
| Entregas | M3 (aula, Momento, MISA, planejamento privado, relatórios com aprovação e entrega); M4 (nivelamento, exceções, ciclos); M5 (pedidos, orientações, leituras conforme D1); M6 (Singular com C1 separado); linha do tempo LT-1 ampliada (D3); telas S aprovadas implementadas |
| Dependências | Fase 2 |
| Critérios de aceite | As 28 regras antes sem teste agora cobertas; planejamento só do autor; C1 do Singular sem acesso indevido; versões preservadas com autoria; sem regressão visual |
| Decisões institucionais | Lista da linha do tempo avaliada pela Coordenação (D3); D-PD-19 (Singular); referências Stitch aprovadas para as telas S |
| Condição para autorizar | Fase 2 aceita |
| Referência de esforço (r13) | 551 a 887 h |
| Telas previstas | P-03, P-04, P-05, P-06, P-08, P-09, P-11, P-12, P-13, P-16, C-02, C-03, C-06, C-07, C-08, C-11, S-01, S-03, S-04, S-05, S-06, S-07, S-08, S-09, S-10, P-19 |

### Fase 4 · Experiências e governança

| Item | Conteúdo |
| --- | --- |
| Situação | Não iniciada (DMv5 §3 e §7) |
| Objetivo | Experiências musicais e funções institucionais da Direção |
| Entregas | M7 (indicações, ofertas, presença, Recital); M8 (decisões com C2 separado, encaminhamentos, situações sensíveis S1 a S5, comunicação institucional, R5, concessões no modelo D14-1 com segregação, designações); M9 (C-10); M10 (mural, avisos, S-02); D-01 e D-04 |
| Dependências | Fase 3 |
| Critérios de aceite | Impedimento prevalece; C2 só para a Direção não impedida; reclassificação nunca rebaixa; nenhuma marca ao professor da Jornada; concessões só em vigor dentro do período; testes de inferência passando |
| Decisões institucionais | D-PD-08, D-PD-09 (experiências e Recital); D-PD-15 (exportações; sem ela, a exportação fica desativada); PDV-03; PS-06 C2; canais da R5 e H3-06 para os textos finais (antes da implantação) |
| Condição para autorizar | Fase 3 aceita |
| Referência de esforço (r13) | 417 a 668 h |
| Telas previstas | P-01, P-07, P-14, C-01, C-09, C-10, C-12, C-13, D-01, D-02, D-03, D-04, S-02 |

### Fase 5 · Integração, ensaios e homologação técnica

| Item | Conteúdo |
| --- | --- |
| Situação | Não iniciada (DMv5 §3 e §7) |
| Objetivo | Integração real com o Emusys e prova técnica de prontidão |
| Entregas | 5a: correspondência de identificadores e sincronização com a estrutura real (ambiente de testes do fornecedor ou plano autorizado). 5b: execução completa dos testes; ensaios cronometrados de restauração; apoio técnico à homologação institucional; preparação da implantação |
| Dependências | Respostas do Emusys; autorização de uso de credenciais e do ambiente de testes |
| Critérios de aceite | Conciliação sem sobrescrever registros pedagógicos; descarte de campos excedentes comprovado; três ensaios consecutivos dentro das metas de RPO 1 h e RTO 4 h; testes negativos completos |
| Decisões institucionais | D-PD-16 e VJ pendentes que afetem o tratamento real; VJ-07 e VJ-14 para os serviços de produção; avaliação de segurança independente (RQ-31); autorização de produção (H5) |
| Condição para autorizar | Fase 4 aceita; respostas do Emusys. A 5a pode correr em paralelo à fase 3 se as respostas chegarem antes |
| Referência de esforço (r13) | 170 a 358 h |
| Telas previstas | Nenhuma tela associada |

## 4. Tarefas visuais da AXION (VT-01 a VT-20)

| Nº | Tela | Tarefa | Fonte funcional | Situação da referência |
| --- | --- | --- | --- | --- |
| VT-01 | S-02 Notificações | Criar a interface | Guia S-02; ESC-50 | Sem referência; criar no padrão aprovado |
| VT-02 | S-03 Sem acesso | Criar | RQ-30; Guia S-03 | Idem |
| VT-03 | S-05 Tudo em dia | Criar | Guia S-05 | Idem |
| VT-04 | S-06 Carregamento | Criar | Guia S-06 | Idem |
| VT-05 | S-07 Erro recuperável | Criar | E-TMP; Guia S-07 | Idem |
| VT-06 | S-08 Conexão interrompida | Criar | Guia S-08 | Idem |
| VT-07 | S-09 Conflito de versão | Criar | E-VER; Guia S-09 | Idem |
| VT-08 | S-10 Confirmação e próximo passo | Criar | E-DUP; Guia S-10 | Idem |
| VT-09 | S-01, S-04 (A01 a A03) | (1) Verificar nos materiais recebidos; (2) recuperar as referências originais, se existirem; (3) se não, reconstruir pelos padrões aprovados e pelo DS; (4) identificar expressamente qualquer reconstrução | D4 (aprovação condicionada às versões finais) | Arquivos não localizados no pacote nem nas fontes desta consolidação. Não declarar recuperado o que não estiver presente |
| VT-10 | C-13 | Disponibilidade e confirmação dos professores; proposta e resposta dos núcleos; sinalização e decisão | CT-02 a CT-05, CT-16, CT-17 | Composição nova dentro da C-13 |
| VT-11 | C-11 | Conselho Pedagógico Singular (abrir, contribuir, síntese, encaminhamentos, encerrar) e efeitos do Nível 3 (acompanhamento do caso depois da troca pela C-14) | CT-20, CT-10 | Composição nova dentro da C-11 |
| VT-12 | C-12 | Edições do Recital, encerramento e retificação | CT-11 | Composição nova dentro da C-12 |
| VT-13 | P-13 | Marco consolidado de evolução | CT-12 | Variação de cartão da linha do tempo |
| VT-14 | C-05 | Vista "Jornada completa" (D-PD-07) | ESC-37; regras da C-05 | Composição sobre a lista e o detalhe aprovados |
| VT-15 | P-04 | Registro do titular no Nível 3 com natureza "Atendimento Singular" e nível de suporte | CT-09 | Campos de componentes existentes |
| VT-16 | Telas P, C e D | Controles das decisões recentes, reaproveitando componentes institucionais: VC-01, 02, 04, 05, 06, 08 (titular único depois da troca), 12 a 18 (RFD-01.4) | CT v1.6 | Reuso de componentes |
| VT-17 | P-13 | Rótulo do cartão (D-PD-03): manter o texto da tela aprovada | Regra vigente | Nenhuma composição nova |
| VT-18 | C-11 | Versões (D-PD-05): manter o bloco recolhível atual | Regra vigente | Nenhuma composição nova |
| VT-19 | D-04 | Eventos do Singular e da C-03 vindos da auditoria central (D-PD-06): apresentação na D-04 | EN-32 | Composição dentro da D-04 |
| VT-20 | P-09, C-07 | Estados e mensagens da retificação (textos da P-R7) | CT-19 | Reuso de componentes |

Critério de aceite visual: VIS v1.6, seção 3 (tokens do DS-LARMONIA, todos os estados do contrato, acessibilidade, 1280 px e 390 px, identificação de reconstrução).

## 5. Pendências (E8 v1.6)

| Id | Classe | Pendência | Detalhe |
| --- | --- | --- | --- |
| B-01 | Validação formal da Coordenação | Homologação formal pela Coordenação da aderência do Nível 3 à MIL | 3.1 (E1 v1.2): "A Coordenação Pedagógica deverá validar" A definição final coincide com a MIL 10.3 (E2 v1.6). Falta só a manifestação formal da Coordenação, sem nova escolha |
| B-02 | Validação formal da Coordenação | Homologação formal pela Coordenação dos campos MISA | 3.4 (E1 v1.2): "A Coordenação deverá validar" Decisão confirmada pela Direção (MISA-C). Falta só a manifestação formal da Coordenação, sem nova escolha |
| C-01 | Jurídica e de dados | Adequação dos fluxos sensíveis (S4, Histórico de Ocorrências, impedimento, restrições de acesso), sem reabrir o acesso das diretoras | Antes da ativação |
| C-02 | Jurídica e de dados | D-PD-16: retenção, minimização, contatos de responsáveis, exportações | Antes da homologação |
| C-03 | Jurídica e de dados | Integração Emusys: credencial com acesso total (risco residual), minimização no conector, registro de chamadas do fornecedor sem expurgo e com mascaramento não confirmado, contrato (tratamento, hospedagem, segurança, incidentes, exportação) | Antes do uso operacional da integração |
| E-01 | Emusys e fornecedores | Autenticação ou assinatura dos webhooks | Conferir a documentação oficial; não presumir |
| E-02 | Emusys e fornecedores | Mascaramento da credencial e de dados pessoais no registro de chamadas; política de retenção | Perguntar ao fornecedor antes do uso operacional |
| E-03 | Emusys e fornecedores | Tratamento de dados, hospedagem, segurança, incidentes, exportação ao fim do contrato | Encaminhar ao suporte |
| E-04 | Emusys e fornecedores | Instrumento da disciplina e curso e módulo em `GET /matriculas` | Futuro, indisponível. O Portal funciona sem eles, pelo mapeamento institucional |
| E-05 | Emusys e fornecedores | Correção da documentação sobre `Authorization: Bearer` | Anunciada pelo fornecedor; usar `token` |
| F-01 | Técnica da AXION | Validar a F1.2. Não validada |  |
| F-02 | Técnica da AXION | Substituir dados demonstrativos de origem incerta por sintéticos, mediante alteração autorizada pela Direção |  |
| F-03 | Técnica da AXION | Ampliar a regressão visual às telas da V1.0 |  |
| F-04 | Técnica da AXION | Segredos do CI (opcional) |  |
| F-05 | Técnica da AXION | Implementar o CT v1.6 e os modelos E7A v1.4, v1.5 e v1.6, nas fases autorizadas |  |
| F-06 | Técnica da AXION | Conector Emusys (INT-01) e testes de contrato e integração por simulação |  |
| F-07 | Técnica da AXION | Segurança operacional, identidade, MFA, persistência, concorrência, auditoria, migrações, infraestrutura |  |
| G-01 | Ato da Larmonia | Assinar o Ato A-01/2026 (versão final v2, reservada) |  |
| G-02 | Ato da Larmonia | Preencher o anexo reservado A-01.1, quando houver designação |  |
| G-03 | Ato da Larmonia | Autorizar a configuração inicial do mapeamento disciplina → núcleo e etapa e a carga inicial de titularidade (procedimentos controlados) |  |
| G-04 | Ato da Larmonia | Encaminhar ao Emusys as perguntas E-02 e E-03 |  |
| G-05 | Ato da Larmonia | Aprovar o Pacote Mestre e autorizar a transferência e a F1.3 |  |

E8 v1.6: 0 decisões funcionais pendentes; as 20 tarefas visuais (classe D) estão na seção 4.

## 6. Condições para implementação e ativação (E9 v1.6, seção 2)

| Situação | Itens |
| --- | --- |
| Implementar, na fase autorizada | Regras dos contratos das 42 operações e do CT v1.6 |
| Uso definitivo depois da homologação formal da Coordenação | Nível 3 (B-01) e MISA (B-02) |
| Ativar só depois da validação jurídica | Fluxos sensíveis (C-01) |
| Uso operacional da integração | Depois de C-03, E-01 a E-03 e de procedimento autorizado com o ambiente real |
| Uso real da designação excepcional | Depois do A-01 assinado e do anexo A-01.1 |
| Homologação de cada tela | Conferência visual e funcional |
