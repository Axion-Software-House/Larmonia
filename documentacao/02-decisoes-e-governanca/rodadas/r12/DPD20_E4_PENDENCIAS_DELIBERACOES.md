# D-PD-20 · Etapa 4 · Pendências e deliberações (E8)

Data: 17/11/2026. **Só as decisões que exigem manifestação institucional.** Nada aqui está aprovado.

## 1. Linha do tempo da Jornada (análise pedida na seção 16)

### 1.1 Correção da Etapa 3

A Etapa 3 (E3, seção 7) disse que os eventos de atividade do protótipo (`events`, gravados por `event()`) apareciam na linha do tempo. **Estava incorreto.**

- A **P-13** monta a linha do tempo **diretamente dos registros persistentes** (`features/professor/timeline-view.tsx`, função `useTimeline`).
- Os `events` alimentam a **D-04 Auditoria** (`domain/institutional-overview.ts`, fonte "evento"). Na plataforma, eles passam a ser cobertos pela auditoria transversal (EN-32).

O documento anterior fica preservado.

### 1.2 Inventário

| Tipo exibido na P-13 | Fonte no protótipo | Entidade | Derivável |
| --- | --- | --- | --- |
| Aulas | `lessons` | EN-11 | Sim |
| Momento Atual | `moments`, `momentHistory` | EN-12 | Sim |
| Apoios | `supports` | EN-16, EN-17 | Sim (sem entradas internas C1 para o professor) |
| Nivelamento | versões de `maps` | EN-13 | Sim |
| Relatórios | `professor.reports` | EN-15 | Sim |
| Evolução individual (MISA) | `evolution` | EN-14 | Sim |
| Experiências | `indications` | EN-25 | Sim |

| Acontecimento significativo hoje fora da P-13 | Fonte persistente | Observação |
| --- | --- | --- |
| Troca de professor e substituições | EN-08, EN-09 | Derivável; exibir exige decisão |
| Apresentação realizada no Recital | EN-26 | Derivável; exige decisão |
| Presença em Encontros e Sessões | EN-25, EN-28 | Derivável; exige decisão |
| Início e encerramento da Jornada | EN-02 | Derivável; exige decisão |
| Validações de nivelamento | EN-13, EN-27 | Derivável; exige decisão |
| Situações sensíveis e comunicações institucionais | EN-35 | **Nunca exibir** (Q4, comunicação neutra) |

**Nenhum acontecimento significativo ficou sem fonte persistente adequada.**

### 1.3 Alternativas

| Alternativa | Descrição | Esforço | Observação |
| --- | --- | --- | --- |
| LT-1 | Derivada das fontes persistentes, com os 7 tipos atuais | 16 a 24 h | Preserva o comportamento aprovado |
| **LT-1 ampliada** | LT-1 + acontecimentos da tabela acima que a Direção e a Coordenação aprovarem | 24 a 40 h | Alinhada à recomendação da Lari; sem entidade nova; sem mudar a EN-30 |
| LT-2 | Registro próprio de eventos | 32 a 56 h | Exige entidade nova ou mudança da finalidade da EN-30; risco de duplicar fontes |

## 2. Deliberações necessárias

| # | Deliberação | Recomendação | Autoridade | Afeta |
| --- | --- | --- | --- | --- |
| **1** | **Ratificar em bloco o tratamento técnico dos 7 casos:** ESC-12, ESC-24 e ESC-50 (leitura por usuário no servidor, sem valor de confirmação); ESC-20 (preferências por usuário); ESC-51 (recuperação como fluxo de identidade, com resposta genérica); ESC-55 (descartar); ESC-59 (substituir por comandos no servidor) | Ratificar (Lari) | Direção | Fases 1 e 3 |
| 2 | Gestão de contas: LF-01A (na D-03) ou **LF-01B** (procedimento administrativo) | LF-01B (Lari) | Direção | Fase 1; 32 a 48 h de diferença |
| 3 | Linha do tempo: **LT-1 ampliada**, com a lista de acontecimentos a incluir | LT-1 ampliada | Direção, ouvida a Coordenação | Fase 3 |
| 4 | Telas: confirmar A01 a A03 como referência de S-01 e S-04; autorizar a produção das referências Stitch de S-02, S-03 e S-05 a S-10 | Confirmar e autorizar | Direção | Fases 1 e 3 |
| 5 | Segundo fator de autenticação para a Direção | Aprovar (Lari e proposta técnica) | Direção | Fase 1 |
| 6 | Cenário de referência para a Etapa 5 | **Cenário 2** | Direção | Tudo |
| 7 | Modelo de manutenção | **M3** | Direção | Recorrente |
| 8 | RPO e RTO | RR-2 (1 h e 4 h), a comprovar | Direção | Fase 1 e homologação |
| 9 | Autorizar o envio das comunicações ao Emusys e ao advogado (já preparadas; VJ-07 e VJ-14 incluídas) | Autorizar | Direção | Integração; infraestrutura |

**Podem esperar para depois da Etapa 5:**

- AU-1 ou AU-2: depende da VJ-14; AU-1 é a referência.
- IN-1 ou IN-2: depende da VJ-14 e da pergunta 12; IN-2 é a referência.
- Tetos definitivos: depois de cotações.

## 3. Pendências já existentes (sem nova manifestação agora)

D-PD-15; PDV-03; D-PD-16; D-PD-18; D-PD-04, 08, 09 e 19; PS-06 C1 e C2; PDV-04; PDV-06; canais da R5; respostas do Emusys; VJ-07, VJ-14 e demais validações jurídicas específicas.
