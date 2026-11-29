# D-PD-20 · Etapa 3 · Transição, classificação da V1.0 e testes (E7)

Data: 17/11/2026. **Plano proposto. Nenhuma fase foi iniciada.**

## 1. Classificação da V1.0

**A** = obrigatório na V1.0 · **B** = dependência técnica indispensável, sem tela própria · **C** = posterior à V1.0. A classificação segue o escopo proposto da V1.0 (16/11/2026) e as decisões vigentes. Onde a decisão está pendente, aparece assim.

| Item | Classe | Observação |
| --- | --- | --- |
| M1 Identidade e acesso (S-01, S-04, perfil) | A | LF-01: gestão de contas a decidir |
| M2 Pessoas, Jornadas, titularidade (P-02, P-10, C-04, C-05, C-14) | A | |
| M3 Registro pedagógico (P-03, P-04, P-05, P-09, P-13, P-16, P-19, C-07) | A | |
| M4 Nivelamento e ciclos (P-08, C-06, C-08) | A | |
| M5 Apoio e orientação (P-06, P-11, P-12, C-02, C-03) | A | |
| M6 Núcleo Singular (C-11) | A | |
| M7 Experiências, Recital e Encontros (P-07, C-09, C-12, C-13) | A | Exportação CSV depende da D-PD-15 |
| M8 Institucional (D-01 a D-04; S1 a S5; R5) | A | Fluxos S1 a S5 indisponíveis até serem implementados (AV-01) |
| M9 Inconsistências (P-14, C-10) | A | A-01: C |
| M10 Mural e avisos (P-01, C-01, S-02) | A | Envio externo de avisos: C |
| Telas S-01 a S-10 | A | Referência visual pendente para S-02, S-03, S-05 a S-10 |
| Política de acesso, auditoria, versionamento, tempo, idempotência | B | |
| Conector Emusys e conciliação | B | Telas T-01 e T-02: C |
| Publicação de matrizes conferidas | B | Tela T-03: C |
| Cópias, restauração, monitoramento | B | Tela T-04: C |
| Configurações indispensáveis no servidor | B | Interface D-05: C (proposta, PDV-06) |
| M11 Formação MIL (F) | C | Proposta, PDV-04 pendente |
| S-11 Suporte técnico | C | Proposta; canal de suporte pode existir fora do Portal |
| A-01 Atendimento | C | Função fora da V1.0 |

**Operações (Etapa 2):**

| Classe | Operações |
| --- | --- |
| A | 38 das 42 operações institucionais |
| B (serviço) | Serviços das telas T (ESC-45 a ESC-47) |
| C | ESC-21 e ESC-22 (S-11); ESC-44 (A-01); ESC-48 e ESC-49 (Formação) |

## 2. Fases propostas (ordem revista)

A sequência sugerida na autorização foi revista em três pontos:

1. **Cópias e monitoramento** entram nas fundações, porque são exigidos antes de homologar (RQ-22, RQ-23) e é mais seguro nascerem com o banco.
2. **O conector é preparado junto com Pessoas e Jornadas**, porque titularidade e vínculos dependem dele.
3. **O modelo de concessões, designações e impedimentos** entra na política de acesso desde as fundações. Sem ele, substituições com acesso extraordinário não funcionam. As telas D-03 vêm depois.

| Fase | Conteúdo | Saída verificável | Depende de |
| --- | --- | --- | --- |
| **0 · Preparação** | Matriz de testes negativos (RQ-29, RQ-30); extração e teste das regras sem cobertura (28 operações); contrato de erros; dados fictícios de teste | Testes escritos e aprovados como especificação | Autorização de implementação |
| **1 · Fundações** | Servidor de aplicação; identidade; política de acesso, **incluindo dados de concessões, designações e impedimentos**; persistência; auditoria; versionamento; tempo; idempotência; ambientes; segredos; **cópias e monitoramento básicos** | Testes negativos passando; trilha sem conteúdo restrito; primeiro ensaio de restauração | VJ-14 e VJ-07 (infraestrutura); PS-06 C1 (configuração de competências) |
| **2 · Pessoas e Jornadas** | M2; titularidade e substituições (com versão esperada); **preparação do conector** contra um simulador construído só com a documentação pública, sem credenciais | Titularidade por período testada; conciliação simulada | D-PD-18; D-PD-04, 19 (atributos) |
| **3 · Núcleo pedagógico** | M3, M4, M5, M6 | As 28 regras antes sem teste agora cobertas; telas Stitch sem regressão | Fase 2 |
| **4 · Experiências e governança** | M7, M8 (decisões, encaminhamentos, situações sensíveis, R5, telas de concessões), M9, M10 | Testes de inferência e de impedimento passando | D-PD-15, PDV-03 (antes da aprovação); canais da R5 |
| **5a · Integração em homologação** | Conector contra ambiente de testes do Emusys, ou plano de validação autorizado | Conciliação com estrutura real, sem dados reais fora do autorizado | Respostas do Emusys; autorização expressa |
| **5b · Homologação e ativação** | Ensaio de restauração cronometrado; testes completos; H1 a H5; ativação operacional do conector | Critérios H1 a H5 atendidos | Decisões da Direção; P2 = 0 (RQ-33) |

**Se as respostas do Emusys chegarem cedo, a fase 5a pode correr em paralelo à fase 3.** Ela não fica artificialmente no fim.

## 3. Estratégia de testes

| Nível | Conteúdo | Base existente |
| --- | --- | --- |
| Domínio | Regras portadas; as 28 operações sem cobertura ganham testes antes de migrar | 15 arquivos de `tests/`; verificações de `tools/` |
| Autorização | Negativos por endereço, API, exportação e busca; impedimento prevalecendo; concessão fora do período | Requisitos de backend, seção 3, item 8 |
| Concorrência | Versão esperada em todas as atualizações, incluindo ESC-36 | Mensagens de conflito existentes |
| Idempotência | Repetição da chave devolve o mesmo resultado | (nova) |
| Auditoria | Evento para cada operação; nenhum conteúdo restrito na trilha; trilha imutável | (nova) |
| Versionamento | Versões preservadas; autoria por versão; correção como nova versão | Testes de Singular e de pedidos |
| Integração | Paginação, limite, descarte de campos, conciliação, divergência | Simulador baseado na documentação pública |
| Falha do Emusys | Indisponível, lento, resposta inválida, token revogado | (nova) |
| Restauração | Ensaio cronometrado; conferência de perda máxima | (nova) |
| Regressão de interface | Comparação das telas com as referências Stitch aprovadas | Prática de regressão visual já usada na incorporação Stitch |

**Critério de aceite por operação:** contrato do E2 + testes de domínio, autorização, concorrência e auditoria passando. Nenhuma regra migra sem isso.

## 4. Telas compartilhadas

- **S-01 e S-04** usam as telas de acesso no padrão Stitch A01 a A03. **Pede-se confirmação documental** de que essas telas são as referências visuais aprovadas.
- **S-02, S-03 e S-05 a S-10:** o mapa funcional da Etapa 2 continua valendo. Os componentes reutilizáveis estão identificados. **É necessária referência visual aprovada antes da implementação**, que acontece na fase 1 (erros padronizados) e na fase 3.
