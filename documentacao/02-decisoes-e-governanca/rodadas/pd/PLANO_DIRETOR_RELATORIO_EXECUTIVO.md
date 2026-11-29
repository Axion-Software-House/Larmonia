# Plano Diretor da Próxima Fase · Relatório executivo

Data: 16/11/2026.

- **Base:** `Portal_Larmonia_B2_8_Encerramento_Administrativo_2026-11.zip` (SHA-256 `c9cf1cb9…d9c3`).
- **Marcos:** commit `71796a1`; tag `etapa-b2-b28-2026-11-15`.
- **Natureza:** planejamento apenas. Nada foi implementado. Código, testes, dados e documentos oficiais estão inalterados.

## 1. Situação atual

- **Estado da Etapa B2:** tecnicamente encerrada, com ressalvas. **Parecer B, conforme com ressalvas.**
- **O que o protótipo validou:** a governança integrada Professor, Coordenação e Direção funciona no protótipo. Foram 66 telas inventariadas, 145 testes de domínio, 2.187 verificações de navegador e integração P + C + D 101/101.
- **Limites de uso:** nenhuma funcionalidade está pronta para operação real. Não há autenticação, autorização no servidor, persistência nem trilha imutável. **O Portal não está homologado para produção e não está autorizado para dados pessoais reais.**

## 2. Principais conquistas

- **Fluxos institucionais completos:**
  - pedidos e orientações com finalidade;
  - respostas vinculadas;
  - complementos;
  - encaminhamentos da Direção com confirmação pela Coordenação;
  - reabertura com avaliação de pertinência;
  - natureza e competência dos atos.
- **Núcleo Singular** integrado à Jornada, com versões, origem e continuidade.
- **Autoria e titularidade** preservadas; planejamento privado protegido na interface.
- **Composição visual Stitch** incorporada, sem regressão.
- **Requisitos de backend** já escritos e aprovados na Governança v1.1.
- **Testes reaproveitáveis** como especificação da plataforma.

## 3. Pendências críticas

| Item | Situação |
| --- | --- |
| Inventário oficial | 21 pendências: P0 = 0, P1 = 0, **P2 = 9**, P3 = 12. Prioridades preservadas |
| P2 que dependem da plataforma | Proteção das informações, identidade e autenticação, trilha de auditoria, concessões, exportações, Emusys |
| P2 de natureza mista | Situações sensíveis S1 a S5 |
| P2 que dependem de decisão no protótipo | P-13 (V3) e nomenclaturas (Recital fixo em 2026) |
| Visual | V4 herdada na Jornada completa da C-05 |

## 4. Transição: inconsistência documental registrada

Na conferência inicial foram identificadas duas inconsistências. A Direção autorizou seguir com errata registrada (16/11/2026).

| Id | Situação institucional aprovada | Classificação documental incorreta |
| --- | --- | --- |
| **INC-01** | **DEC-04 oficialmente aprovada** (12/11/2026, confirmada em 16/11/2026): S1 a S5 terão planejamento e implementação próprios depois da B2, mediante novas autorizações | Os documentos de encerramento da B2.8 a descrevem como "pendente de deliberação". Origem: o B2.8 usou o documento anterior à deliberação (`B2_DECISOES_PENDENTES_DIRECAO.md`) |
| **INC-02** | AUD-12 resolvida por MIL-04 e MIL-02; AUD-11 registrada como EF-01 e EF-02 | B28-NOM as descreve como pendentes de decisão |

**Efeitos:**

- Identificadores, prioridades e contagens **não mudam**.
- Nenhum documento histórico da B2 foi alterado.
- A DEC-04 não foi modificada.
- Redação atual e redação correta proposta: `PLANO_DIRETOR_ERRATA_PROPOSTA.md`.
- **Recomendação:** regularização documental posterior (decisão D-PD-01).

## 5. As sete perguntas do Plano Diretor

| Pergunta | Resposta | Documento |
| --- | --- | --- |
| 1. O que já está efetivamente concluído? | Validação funcional do protótipo; nenhuma funcionalidade operacionalmente pronta | `PLANO_DIRETOR_DIAGNOSTICO_ATUAL.md` |
| 2. O que ainda precisa ser corrigido ou desenvolvido? | Frente A (P-13, P-03, C-11, D-04, C-05, nomenclaturas, testes) e Frente B (24 itens da plataforma) | `PLANO_DIRETOR_FRENTE_A_PROTO_TIPO.md`, `PLANO_DIRETOR_FRENTE_B_OPERACIONAL.md` |
| 3. O que depende de decisões institucionais? | 24 decisões identificadas (D-PD-01 a D-PD-24) | `PLANO_DIRETOR_DECISOES_DIRECAO.md` |
| 4. O que depende da arquitetura operacional? | Identidade, autorização, persistência, auditoria, concessões, exportações, restrição real de S1 a S5, Emusys | `PLANO_DIRETOR_FRENTE_B_OPERACIONAL.md` |
| 5. Qual a sequência mais adequada? | Alternativa C, frentes coordenadas, começando pelas decisões | `PLANO_DIRETOR_ALTERNATIVAS_SEQUENCIA.md`, `PLANO_DIRETOR_ROADMAP_PROPOSTO.md` |
| 6. Como preservar os investimentos? | Regras, estados, telas e testes como especificação; nada aprovado é descartado | `PLANO_DIRETOR_FRENTE_B_OPERACIONAL.md`, seção 3 |
| 7. Quais critérios para a homologação futura? | Cinco marcos distintos: validação funcional, validação operacional, homologação institucional, homologação de segurança, autorização de produção | `PLANO_DIRETOR_ESTRATEGIA_TESTES.md` |

## 6. Alternativas

| Alternativa | Avaliação |
| --- | --- |
| A · Consolidação visual primeiro | Segura, mas adia o caminho para o uso real |
| B · Arquitetura operacional primeiro | Antecipa riscos de retrabalho e de custo |
| **C · Frentes coordenadas** | Decisões, depois consolidação e preparação técnica em paralelo, depois plataforma |

## 7. Recomendação

**Alternativa C**, começando pela **fase 0, Decisões fundamentais e regularização documental**. Depois, em paralelo:

- consolidação do protótipo;
- planejamento institucional de S1 a S5, como unidade própria;
- levantamento operacional e definição de arquitetura, sem contratação até autorização.

Detalhes em `PLANO_DIRETOR_RECOMENDACAO_FINAL.md`.

## 8. Próximas decisões da Direção

1. Errata INC-01 e INC-02 (D-PD-01).
2. Sequência do próximo ciclo (D-PD-02).
3. Decisões de texto, nomenclatura e visual da Frente A (D-PD-03 a D-PD-11).
4. Autorização do planejamento detalhado da DI-05 (D-PD-12).
5. Proteção de dados pessoais, com assessoria jurídica (D-PD-16).
6. Critérios de homologação institucional definitiva do protótipo (D-PD-17).
7. Investigação documental do Emusys, sem dados reais (D-PD-22).

**Nenhuma implementação ou nova etapa foi iniciada. A próxima fase depende de autorização expressa da Direção.**
