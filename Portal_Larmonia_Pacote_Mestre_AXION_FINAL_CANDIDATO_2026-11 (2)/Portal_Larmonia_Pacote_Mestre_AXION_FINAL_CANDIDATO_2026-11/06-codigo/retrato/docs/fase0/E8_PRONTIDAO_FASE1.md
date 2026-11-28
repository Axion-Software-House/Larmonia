# Fase 0 · E8 · Relatório de prontidão para a Fase 1

Data: 17/11/2026. Este relatório informa se as condições técnicas da Fase 0 foram atingidas. **Não é homologação institucional** e não inicia a Fase 1.

## 1. Conferência por etapa e frente

Quadro organizado pelas etapas de execução (A a G) e pelas seis frentes da autorização. A conferência final contra os critérios de aceite A a H cabe à Lari e à Direção.

| Etapa ou frente                               | Situação                                     | Evidência                                                                                                  |
| --------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Etapa A · Ambiente                            | Atingido                                     | Branch `fase0-preparacao-testes` a partir de `71796a1`; `71796a1` intacto; sem dados reais nem credenciais |
| Etapa B · Linha de base                       | Atingido                                     | 145 testes, ferramentas de verificação e `tsc` passando antes de qualquer mudança                          |
| Frente 1 · 28 operações                       | Atingido                                     | E2: 28 de 28 com teste de domínio                                                                          |
| Frente 2 · Matriz negativa                    | Atingido como matriz; segurança **Pendente** | E3: 10 executáveis, 10 pendentes de servidor; nenhuma linha declarada segura                               |
| Frente 3 · Concorrência, idempotência, ESC-36 | Atingido como especificação e evidência      | E4: DV-03 registrada, testada e com correção documentada; não implementada, conforme autorizado            |
| Frente 4 · Duplicidades                       | Atingido                                     | E5: três unificadas, uma preservada com diferença legítima (DV-12), ESC-51 corrigida (D1)                  |
| Frente 5 · Regressão visual                   | Atingido como plano                          | E6 (não executado)                                                                                         |
| Frente 6 · Contratos das 42                   | Atingido                                     | F6: rastreabilidade completa; divergências e itens de servidor pendentes                                   |
| Etapas F e G · Verificação e entrega          | Atingido                                     | Seção 2 e pacote E9                                                                                        |

## 2. Verificação final

- `npm test`: exit 0. Inclui 145 testes do marco, as ferramentas `tools/verify_*.cjs` e `test:fase0`.
- `npm run test:fase0`: 54 passando, 0 falhando, 14 pendentes (`todo`).
- `npx tsc --noEmit`: sem erros.
- Prettier: arquivos alterados conformes, exceto `access.tsx`, já fora do padrão no marco.

## 3. Divergências para a Direção e a Lari

| Id                    | Operação | Divergência                                                   | Encaminhamento sugerido                                                                      |
| --------------------- | -------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| DV-03                 | ESC-36   | C-14 sem conferência de versão                                | Correção na camada de serviços (E4); critério de aceite da Fase 1                            |
| DV-08                 | ESC-26   | Abertura de ciclo repetida duplica                            | Chave de operação na Fase 1                                                                  |
| DV-09                 | ESC-18   | Obrigatórios só na interface                                  | Validação no servidor na Fase 1                                                              |
| DV-02                 | ESC-61   | Auditoria copia conteúdo integral                             | Política de auditoria por categoria na Fase 1                                                |
| DV-10 (novo)          | ESC-04   | Relatório aprovado pode ser reenviado pela P-09               | **Precisa de manifestação:** recusar o reenvio ou permitir nova versão por decisão explícita |
| DV-11 (novo registro) | Rotas P  | Rota digitada para Jornada fora da carteira renderiza e grava | Política central de autorização na Fase 1 (RQ-29)                                            |
| DV-12 (novo)          | ESC-08   | P-08 para Jornadas IM não grava dimensões MISA                | **Precisa de manifestação:** unificar no formato da P-16 ou manter a diferença               |
| DV-13 (novo, menor)   | ESC-17   | Realização do Recital sem `assertVersion`                     | Versão esperada na camada de serviços                                                        |

Recomendações técnicas (não são decisões): remover na Fase 1 os dois ramos de código inalcançável (E5); corrigir a inferência da Etapa 2 sobre a ESC-10 nos documentos da Fase 1.

## 4. Itens preservados

`71796a1`; 38 entidades; 62 operações; D1 a D5; MFA obrigatório para Direção e Coordenação; RPO 1 h e RTO 4 h como metas; Governança v1.1; Requisitos de backend v1.1; MIL; telas Stitch; matriz das 24 D-PD; B28-S01 e B28-CON em P2; inventário P0 = 0, P1 = 0, P2 = 9, P3 = 12; parecer B; H1 a H5 não homologados.

## 5. Parecer técnico

A base de testes e as regras estão prontas para servir de critério de aceite da Fase 1. Duas divergências novas (DV-10 e DV-12) dependem de manifestação da Direção antes de a regra ser escrita no servidor. A Fase 1 não foi iniciada e depende de nova autorização.
