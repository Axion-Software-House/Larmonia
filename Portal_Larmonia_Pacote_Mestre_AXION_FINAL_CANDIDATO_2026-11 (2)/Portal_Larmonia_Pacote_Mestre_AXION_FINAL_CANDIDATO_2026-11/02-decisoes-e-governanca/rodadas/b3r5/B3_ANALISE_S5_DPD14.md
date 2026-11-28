# Bloco B3 · Análise conjunta S5 + D-PD-14 (E5)

Data: 17/11/2026. **Para avaliação da Lari e deliberação da Direção. Nada está aprovado.** As decisões são apresentadas separadamente, sem aprovação global da D-PD-14.

**Marcação usada:** [Regra] já aprovada · [Inferência] conclusão técnica · [Proposta] nova.

## 0. Definições exatas

- **S5 · Excepcionalidade:** "autorização institucional extraordinária" (DI-05). No `DPD12_MATRIZ_S1_S5.md`:
  - finalidade: "Decidir autorização institucional extraordinária";
  - ativação: "Pedido de exceção às regras ordinárias";
  - restrição: "Exceção decidida só pela Direção; não transfere competência exclusiva sem designação formal (DI-07)";
  - pendência: **PS-07** (relação com concessões).
- **D-PD-14 · "Modelo de concessões, segregação e conflito de interesse"** (Fase 0 e Plano Diretor):
  - base: DI-06, DI-07, PCD-08, pendências complementares 2 e 3;
  - "definir regras antes da arquitetura";
  - representação no protótipo é opcional;
  - relacionada a B28-CON (P2).

## A. Regras já aprovadas (não precisam de nova decisão)

| Regra | Fonte |
| --- | --- |
| Acesso além da função, da Jornada ou do período exige **concessão extraordinária aprovada pela Direção**. A solicitação pode partir da Coordenação ou da Direção | DI-06 |
| A duração da substituição, sozinha, não determina a necessidade de concessão; concessões não transferem titularidade | DI-06 |
| Campos da concessão: identificador, beneficiário, finalidade compartilhável, justificativa restrita, escopo, Jornadas ou áreas, operações, **início e término**, solicitante, aprovador, situação, versões e histórico | DI-07 |
| Concessões simultâneas permitidas; homônimos identificados separadamente | DI-07 |
| Competências exclusivas da Direção não se transferem por concessão comum, **só por designação formal** | DI-07; matriz de competências |
| O backend verifica e aplica; o registro da D-03 do protótipo não é autorização real | DI-07 |
| Solicitar: Coordenação e Direção. Decidir: **exclusivo da Direção**. Designação formal: decidida pela Direção | Matriz de competências |
| Impedimento: quem é parte não avalia nem decide; a pessoa impedida não escolhe quem decide; com duas ou mais pessoas na Direção, decide outro integrante não impedido | PS-06 (aprovada com condicionantes) |
| Justificativa da concessão em C2; finalidade compartilhável | DI-07; DI-08 |

## B. Pendências reais

| Id | Pendência | Origem |
| --- | --- | --- |
| **D14-1** | Estados e transições da concessão | Pendência complementar 5 |
| **D14-2** | Segregação entre solicitante e aprovador | Pendência complementar 2 |
| **D14-3** | Conflito de interesse nas concessões | Pendência complementar 3 |
| **D14-4** | Representar o novo modelo no protótipo (Frente A) ou só na plataforma | D-PD-14; B28-CON |
| **PS-07** | Relação entre a S5 e as concessões | D-PD-12 |
| **PS-06 · C1** | Identificação formal de quem tem autoridade decisória e de quem pode designar | Condicionante da PS-06 |
| **PS-06 · C2** | Procedimento quando todos os integrantes competentes estiverem impedidos | Condicionante da PS-06 |

A condicionante C3 da PS-06 (coerência entre impedimento, designação e segregação) **se resolve** se D14-2, D14-3 e C2 seguirem o mesmo princípio (seção D).

## C. Dependências

```
Princípio comum (D14-2, D14-3, PS-06 C2) ──► PS-07 ──► conclusão da D-PD-13 ──► EN-35 e EN-22 no BD-02
D14-1 (estados) ──► EN-22
D14-4 (representação) ──► Frente A, se escolhida
PS-06 C1 (identificação formal) ──► configuração de funções na plataforma
```

## D. Alternativas, impactos e recomendações

### D14-2 e D14-3 · Segregação e conflito de interesse nas concessões

| | Regra |
| --- | --- |
| **A** | Nenhuma restrição adicional; a Direção decide |
| **B** | **Princípio comum** aplicado a situações e concessões: (1) ninguém aprova concessão em que é beneficiário; (2) quem solicitou não aprova a própria solicitação; se a Coordenação solicitou, a segregação já existe porque a Direção decide; se um integrante da Direção solicitou, aprova outro integrante; (3) quem tem impedimento declarado ou registrado em relação ao beneficiário não aprova; (4) tudo com registro de quem solicitou, quem aprovou e de eventual impedimento |
| **C** | B e, além disso, aprovação dupla obrigatória em toda concessão |

| Impacto | A | B | C |
| --- | --- | --- | --- |
| Conflito de interesse | Não tratado | **Tratado** | Tratado |
| Competência da Direção | Preservada | Preservada | Mais pesada |
| Complexidade e burocracia | Baixa | Baixa a média | Alta, contra "institucional sem burocracia" |
| Rastreabilidade | Parcial | Completa | Completa |
| Coerência com a PS-06 | Não | **Sim** | Sim |

**Recomendação: B.** Usa a mesma regra já aprovada na PS-06 e só exige um segundo integrante quando há conflito real. É viável porque a Direção tem duas ou mais pessoas.

### D14-1 · Estados da concessão

| | Estados |
| --- | --- |
| **A** | Solicitada, Aprovada, Recusada, Em vigor, Encerrada (término), Revogada (antes do término, com motivo) |
| **B** | A, com Suspensa |
| **C** | A, com revisão periódica obrigatória |

**Recomendação: A.**

- Os estados correspondem aos atos já aprovados (solicitar, decidir, início e término, revogação prevista nos Requisitos de backend).
- "Em vigor" e "Encerrada" são calculados pelas datas, como a situação do encaminhamento já é calculada pelos eventos.
- Alterações são feitas por nova versão (DI-07).
- Sem suspensão nem revisão obrigatória, que não têm fundamento aprovado.
- Término sempre obrigatório (campo aprovado).

### D14-4 · Representação no protótipo

| | Descrição |
| --- | --- |
| **A** | Só na plataforma: o modelo `access:<nome>` do protótipo não migra (já decidido nos Requisitos de backend) |
| **B** | Representar o novo modelo no protótipo antes (Frente A) |

**Recomendação: A**, para acelerar a V1.0 sem retrabalho no protótipo. B28-CON (P2) se resolve na implementação da plataforma, com testes.

### PS-07 · S5 e concessões

| | Descrição |
| --- | --- |
| **A** | Toda concessão passa por S5 |
| **B** | **Separação:** concessões de acesso seguem o fluxo próprio da D-03, sem S5 (DI-06, DI-07). A S5 serve a excepcionalidades que **não se resumem a acesso**. Quando a exceção decidida em S5 incluir acesso, gera concessão **vinculada** à decisão, com o modelo DI-07 e os princípios da D14-2 e D14-3 |
| **C** | S5 e concessão sem nenhum vínculo |

| Impacto | A | B | C |
| --- | --- | --- | --- |
| Burocracia | Alta: toda substituição ampliada viraria situação sensível | **Baixa** | Baixa |
| Rastreabilidade | Alta | **Alta** (vínculo quando houver) | Perde a ligação entre exceção e acesso |
| Coerência | Transforma rotina em ocorrência sensível, o que a autorização veda | **Coerente** com DI-06 e DI-07 | Lacuna |

**Recomendação: B.**

### PS-06 · C1 · Identificação formal da Direção

[Inferência] Não é decisão de modelo. É um **ato institucional**: a Direção registra formalmente quem tem autoridade decisória e quem pode designar. Os dados entram depois na configuração das funções (DI-01).

**Recomendação:** fazer o registro por ato próprio da Direção, fora deste pacote, que não registra nomes.

### PS-06 · C2 · Todos os integrantes competentes impedidos

| | Descrição |
| --- | --- |
| **A** | **Regra de designação prévia:** a Direção aprova antecipadamente, por ato formal versionado, quem assume nesse caso, com autoridade e limites definidos. A regra fica "congelada" para cada situação já aberta: quem está impedido não a altera para aquele caso |
| **B** | Decidir caso a caso, quando ocorrer |
| **C** | Encaminhar a instância externa ao Portal |

| Impacto | A | B | C |
| --- | --- | --- | --- |
| Pessoa impedida escolhe quem decide? | **Não** | **Sim**: só restam impedidos para escolher | Não |
| Cria autoridade sem decisão válida? | Não: decisão prévia da Direção | Risco | Depende de instância não documentada |
| Complexidade | Baixa | Baixa | Indefinida |

**Recomendação: A.** É a única que cumpre a regra "a pessoa impedida não escolhe unilateralmente quem decide" sem inventar autoridade. **Quem será designado é decisão da Direção.** Não há proposta de nome ou instância aqui.

## E. Impactos na modelagem (sem alteração)

- **EN-22 (concessão):** estados D14-1, solicitante, aprovador, vínculo opcional com a decisão de S5, registro de impedimento.
- **EN-23 (designação formal):** regra prévia de designação para o caso de impedimento de todos, versionada.
- **EN-35:** vínculo de S5 com a concessão gerada.

## F. Decisões solicitadas à Direção (para depois da avaliação da Lari)

1. **D14-2 e D14-3:** aprova a alternativa B? O princípio comum diz que ninguém aprova concessão em que é beneficiário, solicitante ou impedido; se o solicitante é da Direção, aprova outro integrante.
2. **D14-1:** aprova os estados da alternativa A, com término obrigatório e sem suspensão nem revisão obrigatória?
3. **D14-4:** aprova representar o novo modelo só na plataforma (alternativa A)?
4. **PS-07:** aprova a separação da alternativa B? Concessões seguem a D-03; S5 é para exceções que não se resumem a acesso; concessão gerada por S5 fica vinculada.
5. **PS-06 · C2:** aprova a regra de designação prévia (alternativa A)? Em caso afirmativo, quem a Direção pretende designar?
6. **PS-06 · C1:** a Direção fará o registro formal de quem tem autoridade decisória e de designação por ato próprio?
7. **RI-S4-02 (tratamento prioritário):** a Direção quer definir uma regra de tratamento prioritário para situações com risco à integridade ou à segurança, depois da análise jurídica (VJ-16)? Hoje não há regra.
