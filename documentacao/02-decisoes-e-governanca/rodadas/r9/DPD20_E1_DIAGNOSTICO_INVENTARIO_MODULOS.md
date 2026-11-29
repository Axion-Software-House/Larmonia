# D-PD-20 · Etapa 1 · Diagnóstico, inventário e mapa de módulos (itens 1 a 3)

Data: 17/11/2026. **Levantamento; não escolhe arquitetura.** Fontes:

- código do protótipo no marco `71796a1`, só leitura, com árvore de trabalho limpa;
- `docs/transferencia/` do repositório;
- Requisitos de backend v1.1;
- Governança Oficial v1.1;
- modelo conceitual preliminar (38 entidades);
- requisitos da D-PD-16.

**Marcação:** [Fato] verificado no código ou em documento · [Inferência] conclusão técnica.

## 1. Diagnóstico da arquitetura existente

### 1.1 O que o Portal é hoje

| Aspecto | Situação | Evidência |
| --- | --- | --- |
| Natureza | Protótipo funcional de alta fidelidade | [Fato] `00-ESTADO-ATUAL-PORTAL-LARMONIA.md` |
| Tecnologia | Next.js 16.3.5, React 19.3, TypeScript 5.9; Node ≥ 22 | [Fato] `package.json` |
| Modo de publicação | **Exportação estática** (`output: "export"`, `basePath: "/nova"`): não há servidor de aplicação | [Fato] `next.config.ts` |
| Dados | Um único objeto `PortalState` (versão `schema: 1`) gravado em JSON na `sessionStorage` do navegador; cópia de segurança antes da primeira gravação | [Fato] `infrastructure/session-repository.ts` |
| Backend | **Não existe.** O que existe são regras de domínio no cliente e documentos de requisitos de backend | [Fato] `06-SEGURANCA-E-AMBIENTE.md`, item 5 |
| Autenticação | Telas A-01 a A-03 no padrão Stitch; "nenhuma senha é verificada, enviada ou guardada" | [Fato] `features/access/access.tsx` |
| Autorização | Só visibilidade na interface; nenhuma regra no servidor, registrada tela a tela (C-06 a C-14) | [Fato] `06-SEGURANCA-E-AMBIENTE.md` |
| Autoria | Rótulo de texto (por exemplo "Coordenação" ou "Priscilla · Direção (demonstração)") | [Fato] `use-acting-author.ts` |
| Data dos registros | Relógio do navegador (`new Date().toISOString()`) | [Fato] `domain/records.ts`, `stamp()` |
| Integração Emusys | Inexistente; `personRef` reservado para o identificador futuro | [Fato] `domain/models.ts` |
| Auditoria | Lista demonstrativa (`institutional.audit`) | [Fato] `features/institutional/shared.tsx` |
| Segredos e dados reais | Nenhum; dados fictícios | [Fato] auditoria de 27/09/2026 |

### 1.2 Pontos fortes reaproveitáveis

| Ponto | Por que importa | Evidência |
| --- | --- | --- |
| Regras de domínio isoladas em `src/domain` (25 arquivos, ≈ 4.900 linhas), em sua maioria só de leitura ("Nada aqui grava") | Podem migrar como regras de negócio do servidor (Requisitos de backend v1.1, seção 7) | [Fato] |
| Fontes únicas de verdade já implantadas: titular (`currentTeacher`), Momento Atual (`registeredMoment`), data de referência operacional | Evitam divergência entre telas; viram regras do servidor | [Fato] `00-ESTADO`, `records.ts`, `responsibility.ts` |
| Pessoa por identificador, nunca por nome (`personRef`) | Pronto para receber o identificador do Emusys | [Fato] `people.ts` |
| Versionamento com `previous` (Singular, relatórios, orientações, decisões) | Coerente com "nada se apaga" | [Fato] |
| Conferência de concorrência no histórico do pedido (B2.1) | Base do controle de concorrência exigido (RQ-15) | [Fato] `support.ts` |
| 15 arquivos de teste e 10 verificações no `npm test` | Especificação executável dos comportamentos aprovados | [Fato] `package.json`, `tests/` |
| Interfaces Stitch incorporadas: P (18 telas aprovadas), C (C-01 a C-14), D (D-01 a D-04) | Fonte de verdade visual já no código | [Fato] `docs/INCORPORACAO-STITCH-*.md` |

### 1.3 Lacunas para chegar a uma plataforma operacional

| Id | Lacuna | Requisito afetado |
| --- | --- | --- |
| LA-01 | Sem servidor: toda regra roda no navegador | RQ-05 (autorização no servidor) |
| LA-02 | Dados por aba do navegador, perdidos ao fechar; sem uso por várias pessoas | Persistência, RQ-15 |
| LA-03 | Sem identidade; autoria em texto | RQ-02 a RQ-04, RQ-11 |
| LA-04 | Data do cliente | RQ-16 |
| LA-05 | Gravações feitas dentro dos componentes de tela (chamadas `update` e `saveRecord` em cerca de 12 componentes), sem camada de serviço | [Inferência] dificulta mover a escrita para o servidor |
| LA-06 | Estado com campos abertos (`[key: string]: unknown`) e chaves textuais (`decision:<id>`, `access:<nome>`) | [Inferência] exige modelagem lógica explícita (BD-02) |
| LA-07 | Auditoria demonstrativa | RQ-11 a RQ-14 |
| LA-08 | Uso direto de `sessionStorage` em 14 arquivos, para rascunhos, posição de rota e navegação | [Inferência] parte é preferência local legítima; parte precisa ir ao servidor |
| LA-09 | Telas S, A, T e F sem registro de incorporação Stitch | S-01 a S-10 são da V1.0; A, F e as telas T são POS-V1. Precisam de referência visual Stitch antes da implementação, sem restaurar o visual antigo |

**Conclusão [Inferência]:** a camada de interface e as regras de domínio são reaproveitáveis. Persistência, identidade, autorização, auditoria e tempo precisam ser construídos. O modo de exportação estática terá de ser revisto, qualquer que seja a alternativa da Etapa 2.

## 2. Inventário de componentes

### 2.1 Técnicos

| Camada | Arquivos | Linhas aprox. | Observação |
| --- | ---: | ---: | --- |
| Rotas (`src/app`) | 38 | 470 | Rotas próprias para P e C; rota genérica `[area]/[code]` para as demais |
| Telas do Professor (`features/professor`) | 21 | 12.500 | |
| Telas da Coordenação (`features/coordenacao`) | 23 | 13.700 | |
| Telas institucionais (`features/institutional`) | 12 | 4.300 | Direção, Formação, Técnico, operações |
| Acesso (`features/access`) | 1 | 570 | A-01 a A-03, sem autenticação |
| Componentes (atoms, molecules, organisms, templates) | 26 | 4.100 | Design system Stitch |
| Domínio (`src/domain`) | 25 | 4.900 | Regras e leituras |
| Infraestrutura (`src/infrastructure`) | 8 | 390 | Repositório de sessão, provedor de estado, rascunhos, exportação CSV |
| Dados demonstrativos (`src/data`) | 6 | 2.600 | Catálogo de 66 entradas de tela; MIL pedagógica (`pedagogy.json`) |
| Estilos | 33 | 25.300 | |
| Testes e verificações | 16 + 25 | 3.700 + 2.300 | |

### 2.2 Funcionais (catálogo de telas)

| Área | Entradas | Situação visual |
| --- | ---: | --- |
| P · Professor | 19 (P-17 sem tela própria) | Stitch aprovado |
| C · Coordenação | 14 | Stitch incorporado |
| D · Direção | 5 | D-01 a D-04 incorporadas; D-05 (configurações) adiada na V1.0 (PDV-06) |
| S · Compartilhadas | 11 | Composição anterior. S-01 a S-10 são estados e acessos comuns (acesso, notificações, sem acesso, recuperar acesso, carregamento, erro, conexão interrompida, conflito de versão, confirmação); S-11 é suporte técnico |
| F · Formação MIL | 12 | POS-V1 |
| T · Técnico | 4 | Telas POS-V1 (T-01 Integração Emusys, T-02 Matrículas e vínculos, T-03 Matrizes e versões, T-04 Recuperação e funcionamento); **os serviços que elas acompanham continuam MVP-DEPENDENCIA** |
| A · Atendimento | 1 | A-01 Fila do Atendimento (retorno das inconsistências); POS-V1 |

Perfis previstos no código: professor, coordenação, direção, atendimento, técnico, formação, ministrante e compartilhado. Na V1.0 entram Professor, Coordenação e Direção (PDV-07).

## 3. Mapa de módulos

| Módulo | Regras (`src/domain`) | Telas | Entidades preliminares | V1.0 |
| --- | --- | --- | --- | --- |
| M1 · Identidade e acesso | `areas` | Telas de acesso do Stitch (`access.tsx`); S-01, S-03, S-04 | EN-05, EN-06, EN-07 | Essencial (inexistente) |
| M2 · Pessoas, Jornadas e titularidade | `people`, `responsibility`, `transitions` | P-02, P-10, C-04, C-05, C-14 | EN-01, 02, 03, 04, 08, 09 | Essencial |
| M3 · Registro pedagógico | `records`, `selectors` | P-03, P-04, P-05, P-09, P-13, P-16, P-19, C-07 | EN-10, 11, 12, 14, 15, 24 | Essencial |
| M4 · Nivelamento e ciclos | `levelings`, `cycles`, `closure` | P-08, C-06, C-08 | EN-13, EN-27 | Essencial |
| M5 · Apoio e orientação | `support`, `orientation`, `guidance`, `singular-emission` | P-06, P-11, P-12, C-02, C-03 | EN-16, 17, 31 | Essencial |
| M6 · Núcleo Singular | `singular` | C-11 (e retornos na P-03) | EN-21 | Essencial |
| M7 · Experiências, Recital e Encontros | `experiences`, `recital`, `encounters` | P-07, C-09, C-12, C-13 | EN-25, 26, 28 | Essencial |
| M8 · Institucional da Direção | `forwarding`, `act-nature`, `institutional-overview` | D-01 a D-04 | EN-18, 19, 20, 22, 23, 32, 33, 35 | Essencial |
| M9 · Inconsistências | `inconsistencies` | P-14, C-10; A-01 (POS-V1) | EN-29 | Essencial |
| M10 · Mural e avisos | `mural` | P-01, C-01 | EN-30 | Essencial |
| M11 · Formação MIL | (em `features/institutional/formation`) | F-01 a F-12 | EN-36 | POS-V1 |
| M12 · Suporte técnico e configurações | (em `features/institutional`) | S-11, D-05 | EN-37, EN-38 | POS-V1 (configurações indispensáveis no servidor: PDV-06) |
| M13 · Integração Emusys e operação técnica | (inexistente) | T-01 a T-04 (telas POS-V1) | EN-34 | Serviços MVP-DEPENDENCIA: integração, vínculo pessoa-matrícula-Jornada, publicação de matrizes, backup e recuperação |
| Transversal · Estados comuns | (componentes) | S-02, S-05 a S-10 (inclui S-09 Conflito de versão) | (nenhuma) | Essencial |

### Relacionamentos principais

```
M1 Identidade ──► autoriza todos os módulos (função, operação, objeto, categoria)
M2 Pessoas/Jornadas/Titularidade ──► M3, M4, M5, M6, M7, M9 (quem pode ver e registrar)
M3 Registro ◄── M4 Nivelamento (leituras e ciclos)
M5 Apoio ──► M6 Singular (pedido vinculado) ──► M5 (orientações emitidas)
M5 Apoio ──► M8 Institucional (encaminhamento, situações sensíveis S1 a S5)
M8 ──► concessões e designações ──► M1 (amplia acesso com vigência)
M13 Emusys ──► M2 (cadastro, matrícula, vínculos) e M9 (divergências)
Transversais: referência temporal (records), auditoria (M8/EN-32), versionamento
```

[Inferência] Os módulos M1 e M2 são a base de tudo: sem identidade e sem titularidade confiáveis, nenhuma regra de acesso funciona. Eles também são os mais dependentes do Emusys.
