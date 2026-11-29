# Portal Larmonia · V1.0 · Revisão do escopo

Data: 16/11/2026. Autorização de continuidade, seção 5 (PDV-07).

**Deliberação recebida:** a Direção aprova o **direcionamento estratégico** de priorizar Professor, Coordenação e Direção. **A aprovação definitiva do inventário funcional depende desta conferência.** Nenhuma funcionalidade foi excluída automaticamente.

## 1. Conferência

Feita sobre `PORTAL_V1_ESCOPO_FUNCIONAL.md` (adendo 1) e o catálogo de telas do protótipo (`screen-catalog.json`, 66 telas, commit `71796a1`).

| Grupo | Telas | Classificação revisada | Mudança em relação ao adendo 1 |
| --- | --- | --- | --- |
| Professor | P-01 a P-19 | MVP-ESSENCIAL | P-06 e P-12 passam a depender também de S1 a S5 (PDV-01) |
| Coordenação | C-01 a C-14 | MVP-ESSENCIAL | C-03 recebe o contrato CF-S02 (avaliar e encaminhar); C-04 tem ligação para a F-10 (ver seção 2) |
| Direção | D-01 a D-04 | MVP-ESSENCIAL | **D-02 passa a incluir os fluxos S1 a S5** (CF-S03 a CF-S05), por PDV-01 |
| Direção | D-05 | Interface: POS-V1 proposto; **configurações indispensáveis: MVP-DEPENDENCIA** | Distinção nova (`PORTAL_V1_FORMACAO_CONFIGURACOES.md`) |
| Compartilhado | S-01, S-03 a S-10 | MVP-DEPENDENCIA | Sem mudança |
| Compartilhado | S-02 | MVP-ESSENCIAL (avisos internos); envio externo POS-V1 | Sem mudança |
| Equipe interna | S-11 | POS-V1 proposto | Sem mudança |
| Atendimento, Técnico | A-01, T-01 a T-04 | POS-V1 (telas); serviços MVP-DEPENDENCIA | Sem mudança |
| Formação | F-01 a F-11 | POS-V1 proposto, **com condições** | Condições novas (ligações em P e C) |
| Formação (ministrante) | F-12 | POS-V1 | Sem mudança |
| Nova funcionalidade sem tela | Consulta do contato dos responsáveis por C e D | MVP-ESSENCIAL; tela a definir (Frente A) | Depende de LQ-07 e PDV-03 |

## 2. Dependências examinadas antes de propor POS-V1

| Proposta | Dependência encontrada no código | Tratamento recomendado |
| --- | --- | --- |
| F-01 a F-11 | Menu do professor com a entrada "Formação MIL" (`portal-shell.tsx`); C-04 com ligação "Consultar síntese" para a F-10 (`teachers-view.tsx`) | Ocultar as entradas ou indicar "disponível em versão posterior", por decisão de apresentação na Frente A; nenhuma regra pedagógica é perdida |
| D-05 | Registros `settings:` versionados e auditados (`institutional-overview.ts`); data de referência operacional, hoje fixa (`DEMO_REFERENCE_DATE`) e que "passa a ser fornecida pelo servidor" (`records.ts`) | A interface pode esperar; as configurações indispensáveis não |
| S-11 | Nenhuma tela essencial depende dela | Canal de suporte do H5-04 pode existir fora do Portal |
| A-01, T-01 a T-04 | Serviços de integração, matrizes e recuperação são necessários | Serviços mantidos como MVP-DEPENDENCIA |

## 3. O que passa a fazer parte do caminho da V1.0

| Item | Por quê |
| --- | --- |
| S1 a S5 (fluxos e restrição real) | PDV-01; B28-S01 é P2 |
| Concessões no modelo DI-07 | B28-CON (P2) |
| Política de exportações | B28-EXP (P2) |
| Frente A: B28-P13 e B28-NOM | P2 |
| Leitura cadastral do Emusys, ou alternativa decidida | DO-03; B28-EMU (P2) |
| Configurações indispensáveis (sem a interface D-05) | Operação |

## 4. Situação do inventário funcional

**Pronto para aprovação definitiva, com três decisões prévias:** PDV-04 (Formação), PDV-06 (D-05) e PDV-02 (titularidade, que afeta P-02 e C-14). Nenhuma funcionalidade aprovada foi retirada.
