# Bloco B3 · Registro das decisões da S5 e da D-PD-14 (E1)

**Data da decisão:** 17/11/2026. **Autoridade:** Direção da Escola de Música Larmonia, por ratificação expressa em três grupos. **Parecer institucional:** Lari, favorável, com condicionantes na PS-06 C2 e na RI-S4-02.

**Base preservada:** `B3_ANALISE_S5_DPD14.md` (pacote `Portal_Larmonia_B3_Rodada5_S4_S5_DPD14_2026-11`, SHA-256 `98ef964f…b123`).

## 1. Ratificação

| Grupo | Itens | Resposta da Direção |
| --- | --- | --- |
| 1 · Concessões e segregação | D14-2 e D14-3; D14-1; D14-4 | "Aprova as três" |
| 2 · Excepcionalidades e designações | PS-07; PS-06 C1; PS-06 C2 | "Aprova as três" (C2 como direcionamento condicionado) |
| 3 · Proteção institucional | RI-S4-02 | "Confirma a diretriz" |

Os grupos 2 (condicionantes da PS-06) e 3 estão detalhados em `B3_PS06_CONDICIONANTES_ATUALIZADAS.md` (E2) e `B3_RI_S4_02_DIRETRIZ_PRIORITARIA.md` (E3).

## 2. D-PD-14 · Concessões, segregação e conflito de interesse

### D14-2 e D14-3 · Segregação e conflito de interesse · **Aprovada (alternativa B)**

Princípio comum para concessões e situações institucionais sensíveis:

1. Ninguém aprova concessão da qual seja beneficiário.
2. Quem solicita não aprova a própria solicitação.
3. Pessoa formalmente impedida não decide.
4. Quando um integrante da Direção solicita uma concessão, delibera outro integrante competente e não impedido.
5. Solicitante, aprovador, impedimentos e decisões têm rastreabilidade.
6. As competências exclusivas da Direção permanecem protegidas.

Não há aprovação dupla obrigatória. A segunda autoridade só é necessária quando houver conflito ou impedimento. Esta decisão resolve a condicionante C3 da PS-06 (coerência entre impedimento, designação e segregação).

### D14-1 · Estados das concessões · **Aprovada (alternativa A)**

| Estado | Significado |
| --- | --- |
| Solicitada | Aguardando decisão |
| Aprovada | Autorização concedida, ainda não necessariamente vigente |
| Recusada | Solicitação não autorizada |
| Em vigor | Dentro do período aprovado |
| Encerrada | Período de vigência finalizado |
| Revogada | Interrompida antes do término |

Regras:

- início e término obrigatórios; nenhuma concessão vigente por tempo indefinido;
- alterações preservam versões e histórico;
- revogação antecipada com motivo e autoria;
- sem estado de suspensão nesta versão;
- sem revisão periódica obrigatória;
- distinção preservada entre autorização concedida ("Aprovada") e autorização vigente ("Em vigor").

### D14-4 · Representação · **Aprovada (alternativa A)**

- O modelo definitivo será representado na plataforma, na etapa de implementação autorizada. O protótipo da Frente A não será reconstruído para isso.
- A documentação funcional preserva: estados, transições, competências, restrições, escopos, períodos, histórico, regras de concessão, critérios de aceite e testes negativos.
- Não alterar o protótipo **não autoriza divergência** entre o comportamento aprovado e a plataforma futura.
- **B28-CON permanece P2** e só se resolve depois da implementação e da validação.

## 3. S5 · PS-07 · Relação entre S5 e concessões · **Aprovada (alternativa B)**

| Registro | Regra |
| --- | --- |
| **Concessões (D-03)** | Concessões extraordinárias de acesso seguem o fluxo próprio (DI-06, DI-07). Não se abre S5 para cada concessão |
| **S5** | Autorizações institucionais extraordinárias que não se resumem a ampliação de acesso |
| **Vínculo** | Quando uma decisão de S5 exigir concessão: modelo da D-03; registros vinculados; origem institucional preservada; segregação e conflito de interesse aplicáveis |

Concessões administrativas habituais não se transformam em ocorrências sensíveis.

## 4. Efeito sobre pendências e decisões

| Item | Antes | Agora |
| --- | --- | --- |
| D14-1 a D14-4 | Em deliberação | **Aprovadas (17/11/2026)** |
| **D-PD-14** | Pendente de deliberação | **Aprovada (17/11/2026)**. Validação técnica pendente na implementação; B28-CON P2 |
| PS-07 | Em deliberação | **Aprovada (B)** |
| **S5** | Em análise | **Concluída documentalmente** |
| PS-06 | Aprovada com condicionantes | Continua **aprovada com condicionantes**. C3 resolvida; C1 com procedimento aprovado e ato pendente; C2 como direcionamento condicionado (E2) |
| **D-PD-13** | Dependente de outra decisão (faltava PS-07) | **Aprovada com condicionantes** (PS-01 a PS-08 deliberadas; condicionantes da PS-06 em aberto) |
| D-PD-12 | Em planejamento autorizado | **Concluída documentalmente** (planejamento das S1 a S5 realizado e deliberado) |

As mudanças de situação da D-PD-12, D-PD-13 e D-PD-14 estão justificadas na seção 3 de `PLANO_DIRETOR_MATRIZ_24_CONSOLIDADA.md`.

**Não mudam:** B28-S01 e B28-CON em P2; inventário P0 = 0, P1 = 0, P2 = 9, P3 = 12. Conclusão documental não equivale a implementação.

## 5. Impactos futuros (as 38 entidades não foram alteradas)

| Entidade | Impacto a considerar na modelagem futura |
| --- | --- |
| **EN-22 · Concessão** | Os seis estados da D14-1; início e término obrigatórios; solicitante, aprovador e beneficiário distintos conforme o princípio comum; registro de impedimento; motivo e autoria da revogação; versões; vínculo opcional com decisão de S5 |
| **EN-23 · Designação formal** | Mecanismo prévio para impedimento de todos (PS-06 C2), versionado; designação "congelada" por situação aberta; competências e limites da designação; ato institucional de identificação (C1) como origem das competências |
| **EN-35 · Situação sensível** | Vínculo da decisão de S5 com a concessão gerada; marcação de tratamento prioritário quando a operacionalização da RI-S4-02 for decidida (nenhuma estrutura definida agora) |

Testes futuros a prever, sem criação agora: aprovação pelo próprio beneficiário recusada; aprovação pelo solicitante recusada; aprovação por impedido recusada; concessão sem término recusada; concessão "Aprovada" antes do início sem efeito de acesso; acesso cessado após "Encerrada" ou "Revogada".
