# D-PD-20 · Etapa 3 · Tratamento dos 14 casos pendentes (E6)

Data: 17/11/2026. **Recomendações, não decisões.** Os 14 casos da classe C da Etapa 2 foram organizados em quatro grupos, para evitar 14 aprovações independentes.

## 1. Matriz

| Grupo | Casos | Recomendação | Fundamento | Impacto | Autoridade |
| --- | --- | --- | --- | --- | --- |
| **1 · Técnicas sem impacto institucional adicional** | ESC-12, ESC-24, ESC-50 (marcas de leitura) | Persistir por usuário no servidor, como estado de leitura; não é confirmação de recebimento nem ato auditável | DI-02 distingue leitura de confirmação | Baixo | Ratificação em bloco pela Direção |
| | ESC-20 (preferências de avisos) | Persistir por usuário no servidor | Valem em qualquer dispositivo | Baixo | Idem |
| | ESC-51 (recuperação de acesso) | Não gravar como registro institucional; fluxo do serviço de identidade, com resposta genérica | Regra já aprovada da S-04 | Baixo | Idem |
| | ESC-55 (marca de rascunho legado) | Descartar na migração | Não há dados reais a migrar (Requisitos de backend, seção 7) | Nenhum | Idem |
| | ESC-59 (estado inteiro na sessão) | Substituir por comandos no servidor | Arquitetura A+C | Nenhum adicional | Idem |
| **2 · Exigem manifestação da Direção** | ESC-43 (configurações institucionais) | Valores indispensáveis (data de referência operacional, fuso) no servidor, versionados e auditados, alterados só pela Direção; interface D-05 conforme a PDV-06 | PDV-06 pendente | Médio | Direção (PDV-06) |
| **3 · Condicionadas à D-PD-15 ou à D-PD-16** | ESC-62 (exportação CSV) | Exportação gerada no servidor, autorizada e auditada; nada exportado do navegador | RQ-28 | Médio | Direção (D-PD-15); VJ-13 |
| | ESC-19 (foto do perfil) | Manter só se a minimização admitir; senão, iniciais | RQ-17 | Baixo | Direção (D-PD-16) |
| **4 · Posteriores à V1.0** | ESC-45, ESC-46, ESC-47 (telas técnicas T-01, T-03, T-04) | Telas ficam para depois; os **serviços** (sincronização, publicação de matrizes, cópias e restauração) entram na V1.0 como dependência técnica | Escopo V1.0 (T: tela POS-V1, serviço MVP-DEPENDENCIA) | Serviços no esforço da V1.0 | Já coberto pelo escopo proposto |
| | ESC-49 (anexos da Formação) | Só com política de anexos (VJ-15) e armazenamento próprio | Formação proposta como POS-V1 (PDV-04) | Nenhum na V1.0 | Direção (PDV-04), depois VJ-15 |

## 2. Decisões consolidadas a pedir

| # | Decisão | Casos |
| --- | --- | --- |
| 1 | **Ratificar em bloco** o tratamento técnico do grupo 1 | 7 casos |
| 2 | Decidir a PDV-06 (já pendente) | ESC-43 |
| 3 | Incluir a exportação na deliberação da D-PD-15 e a foto do perfil na da D-PD-16 (já pendentes) | ESC-62, ESC-19 |
| 4 | Confirmar a PDV-04 (Formação POS-V1, já pendente) | ESC-49; telas T já seguem o escopo |

**Resultado:** só **uma** manifestação nova (item 1). As demais entram em decisões que já estavam pendentes.
