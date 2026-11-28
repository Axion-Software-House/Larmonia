# Plano Diretor · Diagnóstico atual

Data: 16/11/2026. Base: `Portal_Larmonia_B2_8_Encerramento_Administrativo_2026-11.zip` (SHA-256 `c9cf1cb9…d9c3`). Documento de planejamento: não altera código, testes, dados nem documentos oficiais.

## 1. Conferência inicial (autorização, seção 1)

| # | Verificação | Resultado |
| --- | --- | --- |
| 1 | SHA-256 do pacote | Conferido (`c9cf1cb931e8d6c783e218cb50a3638a1d0132f9925515629eebd7d9ee7fd9c3`) |
| 2 | Manifesto | 3.149 arquivos conferidos |
| 3 | Histórico | 80 commits; 70 tags; `git fsck` sem erro; nenhum remoto |
| 4 | Marco funcional | HEAD `71796a1`, branch `etapa-b2` |
| 5 | Tag B2.8 | `etapa-b2-b28-2026-11-15` (anotada) em `71796a1` |
| 6 | Árvore | Limpa |
| 7 | Inventário oficial | 21 pendências, identificadores únicos, P0 = 0, P1 = 0, P2 = 9, P3 = 12; coerente entre `B2_8_INVENTARIO_PENDENCIAS.md` e `B2_ENCERRAMENTO_INVENTARIO_CONSOLIDADO.md` |
| 8 | Classificações | Escalas oficiais P0 a P3 e V1 a V4 aplicadas |
| 9 | Decisões vigentes | Seção 5 deste documento |
| 10 | Limitações do protótipo | Seção 4 |

**Inconsistências documentais encontradas** (não afetam identificadores, prioridades nem contagens):

- **INC-01:** a DEC-04 está oficialmente aprovada, mas os documentos de encerramento a descrevem como pendente.
- **INC-02:** AUD-11 e AUD-12 estão descritas como pendentes de decisão, mas já foram tratadas por MIL-04, MIL-02 e MIL-12.

A Direção autorizou a continuidade com errata registrada. Detalhes em `PLANO_DIRETOR_ERRATA_PROPOSTA.md`. Neste Plano Diretor vale a **decisão oficial**.

## 2. O que o Portal é hoje

- **Protótipo:** estático (Next.js 16, exportação estática, `basePath` `/nova`), com dados fictícios e armazenamento na sessão do navegador.
- **Telas:** 66 telas inventariadas, nas áreas Professor (P), Coordenação (C), Direção (D), Formação MIL (F), Atendimento (A), Técnica (T) e estados de sistema (S).
- **Código:**
  - 25 módulos de domínio em TypeScript (cerca de 4.900 linhas);
  - camada de persistência com porta de armazenamento (`session-repository.ts`, interface `StoragePort`);
  - componentes por nível (atoms, molecules, organisms, templates).
- **Testes:**
  - 145 testes de domínio;
  - 17 verificações `verify_*`;
  - 4 grupos legados;
  - 78 roteiros de navegador;
  - 31 sementes fictícias.

## 3. Situação por categoria (autorização, seção 4)

### 3.1 Funcionalidade demonstrativa concluída (validada no protótipo)

| Área | Funcionalidades | Evidência |
| --- | --- | --- |
| Professor | Início e mural; Jornada (P-03 como hub); registro de aula com versões; Momento Atual; pedido de apoio; experiências; nivelamento; relatório semestral; substituição; pendências; orientações com finalidade e respostas vinculadas; histórico; inconsistências; evolução individual (IM); agenda; planejamento privado (P-19) | QA histórico 2.187/2.187; `qa_b2_8` 52/52 |
| Coordenação | Visão geral; central; condução de pedidos (orientar, complemento, encerrar, reabrir com pertinência); professores e alunos; ciclos; relatórios; nivelamentos; experiências; inconsistências; Núcleo Singular com versões; Recital; encontros e sessões; trocas e substituições | Idem; `qa_b2_7` 66/66 |
| Direção | Visão institucional; decisões versionadas e encaminhamentos (D-02); atuação transversal nas telas C; auditoria de consulta (D-04) com natureza, origem e competência | `qa_d01` a `qa_d04`; integração P + C + D 101/101 |
| Transversal | Titularidade única; referência temporal; identidade por identificador explícito; autoria preservada; histórico sem apagamento | `qa_titularidade` 474/474, `qa_temporal` 122/122, `qa_identidade` 94/94 |
| Formação MIL | F-01 a F-12 funcionais no protótipo | `qa_c09` e QA histórico |

### 3.2 Funcionalidade operacionalmente pronta

**Nenhuma.** Nenhuma funcionalidade está pronta para operação real: não há autenticação, autorização no servidor, persistência nem trilha imutável (Governança, seção 17). O funcionamento no protótipo não autoriza o uso operacional.

### 3.3 Funcionalidade dependente de backend

Toda funcionalidade que grava ou protege dados. Em especial:

- identidade e autoria (B28-ID);
- proteção das categorias C1, C2, C3 e E (B28-SEG);
- trilha imutável (B28-TRI);
- concessões aplicadas (B28-CON);
- exportações controladas (B28-EXP);
- restrição real das situações sensíveis (B28-S01, parte técnica);
- integração Emusys (B28-EMU).

### 3.4 Funcionalidade dependente de nova decisão

- Textos da P-13 (B28-P13) e da P-03 (B28-P03).
- Apresentação das versões na C-11 (B28-C11).
- Limites da D-04 (B28-D04).
- Incorporação visual da Jornada completa da C-05 (B28-A14).
- Nomenclaturas ainda abertas: AUD-10 e AUD-21 (B28-NOM).
- Perfil do professor do Núcleo Singular (B28-ESP).
- Modelo de concessões (B28-CON).
- Política de exportações (B28-EXP).
- Detalhamento da DI-05.
- Ajuste do `qa_p04_06` (B28-P04).

### 3.5 Funcionalidade ainda não implementada

- **Situações sensíveis S1 a S5 (DI-05):** sinalização, encaminhamento formal da Coordenação à Direção, critério, "Em acompanhamento institucional", comunicação neutra, encerramento institucional.
- **Solicitação de concessão** pela C-14 ou pela Direção (DI-06).
- **Telas apenas demonstrativas:**
  - acesso e recuperação (S-01, S-04);
  - notificações (S-02);
  - estados de sistema (S-03, S-05 a S-10);
  - área técnica e Emusys (T-01 a T-04).
- **Evoluções futuras registradas pela MIL-12** (EF-01 a EF-10), sem autorização de desenvolvimento.

## 4. Limitações declaradas do protótipo

| Limitação | Fonte |
| --- | --- |
| Armazenamento na sessão do navegador, em texto simples | Governança, seção 17; AUD-15 |
| Identidade e perfil pelo endereço (`/direcao/`, `acting=direcao`) | PCD-07 |
| Professor identificado pelo nome | AUD-20 |
| Carimbos pelo relógio do navegador | PCD-16 |
| Proteção de informações só na interface | AUD-07, AUD-15 |
| Concessões demonstrativas, sem aplicação | PCD-08 |
| Calendário fictício; sem Emusys | PCD-17, AUD-19 |
| Sem dados reais | Governança, seção 17; autorizações B2.8 e encerramento |

## 5. Decisões institucionais vigentes

| Conjunto | Situação |
| --- | --- |
| Governança Oficial v1.1 (DI-01 a DI-10, seções 14 a 19) | Aprovada; inalterada |
| Adendo à Governança (11/11/2026) | Aprovado |
| MIL-01 a MIL-12 | Aprovadas: Partes 1 e 2 oficiais; Parte 3 provisória (MIL-03); níveis (MIL-04); Canto (MIL-05); Base Musical (MIL-06); Tom de Voz (MIL-07); Guia de Narrativa (MIL-08); hierarquia (MIL-09); planejamento privado (MIL-10); relatórios semestrais (MIL-11); evoluções futuras EF-01 a EF-10 sem autorização de desenvolvimento (MIL-12) |
| DEC-01 a DEC-04 | **Aprovadas (alternativa A).** A DEC-04 prevê planejamento e implementação próprios para S1 a S5 depois da B2 (ver INC-01) |
| VIS-01 a VIS-04 | Aprovadas |
| DV-01 a DV-08, DN-03 ampliada | Aprovadas |
| DB25-01 a DB25-05, DB26-01 a DB26-04 | Aprovadas |
| DB28-REG-01 | Aprovada (revisão documental) |
| Encerramento administrativo da B2 | Aprovado; parecer B mantido |
| Pendências complementares 1 a 8 (Governança, seção 18) | Registradas como pendentes |

## 6. Pendências por natureza

| Natureza | Itens |
| --- | --- |
| Visuais | V3 na P-13 (B28-P13); V4 herdada na C-05 (B28-A14); rótulos P-03 e C-11 |
| Segurança | B28-SEG, B28-ID, B28-TRI, B28-EXP |
| Infraestrutura | Não há; inexistente por definição do protótipo |
| Institucionais | DI-05, concessões, nomenclaturas abertas, perfil do professor do Singular |
| Testes | B28-P04, B28-B21, B28-SEM |

## 7. Riscos operacionais principais

- Uso indevido do protótipo com dados reais.
- Leitura equivocada de autoria na P-13.
- Início do backend antes das decisões que definem entidades (S1 a S5, concessões).
- Dependência de pessoas específicas para conhecer o sistema.
- Edição do Recital fixa em 2026.

Lista completa em `PLANO_DIRETOR_MATRIZ_RISCOS.md`.
