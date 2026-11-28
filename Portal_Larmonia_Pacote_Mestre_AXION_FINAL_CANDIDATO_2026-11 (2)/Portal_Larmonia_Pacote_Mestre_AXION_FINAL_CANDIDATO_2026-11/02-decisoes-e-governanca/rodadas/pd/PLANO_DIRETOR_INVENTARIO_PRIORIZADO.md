# Plano Diretor · Inventário priorizado

**Data:** 16/11/2026.

**Referência obrigatória:** `B2_ENCERRAMENTO_INVENTARIO_CONSOLIDADO.md` e `B2_8_INVENTARIO_PENDENCIAS.md`.

**O que foi preservado:** identificadores, descrições, evidências, prioridades oficiais, decisões associadas e dependências. Nada foi reclassificado e nada foi dado como resolvido.

**Leitura das decisões associadas:**

- **B28-S01:** usa a DEC-04 aprovada (INC-01).
- **B28-NOM:** usa MIL-04, MIL-02 e MIL-12 (INC-02).

A redação dos documentos da B2 não muda. Ver `PLANO_DIRETOR_ERRATA_PROPOSTA.md`.

| Prioridade | Quantidade |
| --- | ---: |
| P0 | 0 |
| P1 | 0 |
| P2 | 9 |
| P3 | 12 |
| **Total** | **21** |

## 1. As 21 pendências com o enquadramento estratégico

**Colunas de enquadramento** (seção 6 da autorização do Plano Diretor):

- **Antes da homologação** = correção necessária antes da futura homologação;
- **Posterior** = melhoria que pode ser executada depois;
- **Decisão** = exige nova decisão institucional;
- **Backend** = depende da plataforma operacional.

| Id | Pendência | Prioridade | Frente | Antes da homologação | Posterior | Decisão | Backend |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B28-S01 | Situações sensíveis S1 a S5 (DI-05) | P2 | A (unidade própria) e B | Sim | | Sim (detalhamento da DI-05; sequência já decidida pela DEC-04) | Sim (restrição real) |
| B28-SEG | Proteção efetiva das informações | P2 | B | Sim | | Não (para o protótipo) | Sim |
| B28-ID | Identidade e autenticação | P2 | B | Sim | | Não | Sim |
| B28-TRI | Trilha de auditoria confiável | P2 | B | Sim | | Não | Sim |
| B28-CON | Concessões (`access:<nome>`) | P2 | B (modelo); A (se representado antes) | Sim | | Sim (modelo, segregação, conflito de interesse) | Sim |
| B28-EXP | Exportações sem autorização nem registro | P2 | B | Sim | | Sim (política) | Sim |
| B28-EMU | Integração Emusys | P2 | B | Sim | | Não (técnica, com informação externa) | Sim |
| B28-P13 | P-13: última movimentação (V3) | P2 | A | Sim | | Sim (texto) | Não |
| B28-NOM | AUD-10 e AUD-21 abertas; AUD-11 e AUD-12 já decididas (INC-02) | P2 | A | Sim (AUD-21) | | Sim (AUD-10, AUD-21; autorização para aplicar MIL-04, EF-01, EF-02) | Não |
| B28-D04 | D-04: limites do histórico | P3 | A | | Sim | Sim | Consolidação final na trilha (B28-TRI) |
| B28-C11 | C-11: legibilidade das versões | P3 | A | | Sim | Sim | Não |
| B28-P03 | P-03: nomenclaturas do Singular | P3 | A | | Sim | Sim | Não |
| B28-P04 | `qa_p04_06` | P3 | A (testes) | | Sim | Sim (autorizar ajuste de teste) | Não |
| B28-B21 | `qa_b2_1` como registro histórico | P3 | A (testes) | | Sim | Sim | Não |
| B28-SEM | Sementes com datas relativas | P3 | A (testes) | | Sim | Sim, se for alterar sementes | Não |
| B28-A09 | C-04 com desenvolvimento docente fixo | P3 | A | | Sim | Autorização | Não |
| B28-A14 | C-05 Jornada completa (V4 herdada) | P3 | A | | Sim | Sim (incorporação visual) | Não |
| B28-FOC | Foco inicial no título | P3 | A | | Sim | Não (avaliação manual) | Não |
| B28-ESP | Professor do Singular sem perfil próprio | P3 | B (perfil); A (texto) | | Sim | Sim | Sim (perfil real) |
| B28-ORI | Versões antigas sem origem (correto) | P3 | | | Manter | Não | Não |
| B28-BAT | Ferramenta da bateria | P3 | | | Encerrada na ferramenta | Não | Não |

**Leitura.** Antes de qualquer homologação operacional estão as 9 pendências P2. Delas, 6 dependem diretamente da plataforma: SEG, ID, TRI, CON, EXP e EMU. A S01 é mista. A P13 e a NOM resolvem-se no protótipo, depois de decisão.

As 12 pendências P3 podem ser executadas depois, sem afetar a homologação. As que pedem decisão devem ser decididas cedo, porque decisões tardias encarecem a migração para a plataforma.

## 2. Itens institucionais fora do inventário da B2 (referência)

As evoluções futuras da MIL-12 não fazem parte das 21 pendências da B2 e **não autorizam desenvolvimento**. Estão listadas aqui porque influenciam o planejamento da plataforma.

| Id | Evolução futura (MIL-12) | Relação com o Plano Diretor |
| --- | --- | --- |
| EF-01 | "Núcleo Kids" como nome do núcleo | Nomenclatura (B28-NOM, INC-02) |
| EF-02 | "Iniciação Musical" para IM1 a IM3 | Nomenclatura |
| EF-03 | Registro institucional de transições entre núcleos | Modelagem de entidades (Frente B) |
| EF-04 | Explicitar os campos do desenvolvimento | Apresentação pedagógica |
| EF-05 | Participação da Direção nas decisões colaborativas do Singular | Parcialmente atendida pela B2.7 (origem "Direção · participação plena"); a confirmar pela Direção |
| EF-06 | Matriz curricular de Canto no Portal | Dados curriculares (MIL-05) |
| EF-07 | Comunicação dos relatórios (adulto; Tom de Voz 2026) | Textos (MIL-07, MIL-11) |
| EF-08 | Harmonização terminológica dos níveis na MIL | Documentação MIL (fora do Portal) |
| EF-09 | Revisão ampliada da Parte 3 | Documentação MIL (fora do Portal) |
| EF-10 | Conferência da Parte 2 no Drive | Documentação MIL (fora do Portal) |

Também ficam como referência as pendências complementares 1 a 8 da Governança (seção 18), que já estão registradas e não constam do inventário da B2 com identificador próprio.

## 3. Propostas de alteração de prioridade

**Nenhuma.** A análise estratégica não identificou motivo para reclassificar. As inconsistências INC-01 e INC-02 alteram só o texto da decisão associada, não a prioridade.
