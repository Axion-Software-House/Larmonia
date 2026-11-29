# Fase 1 · E2 · Requisitos de governança e autorização por núcleos

Data: 23/11/2026. Atualiza os requisitos de M1, M2 e M6 sem apagar os anteriores. A F1.2 implementou só a estrutura de dados mínima. A autorização efetiva é da F1.4, com sessão (F1.3).

## 1. Política de autorização (M1): entradas

A política central passa a decidir sobre:

- usuário autenticado;
- função institucional;
- **núcleos atribuídos vigentes**;
- Jornada solicitada **e o núcleo dela**;
- competência;
- operação;
- período;
- categoria da informação (A, B, C1, C2, C3, D, E);
- concessões;
- designações;
- impedimentos.

Ela nega por padrão. Um pedido sem regra explícita que o autorize é recusado com E-PERM, ou com E-AUT quando não há sessão.

| Perfil                         | Escopo ordinário                                      | Limites que continuam valendo                                                                   |
| ------------------------------ | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Professor                      | Jornadas sob sua titularidade ou substituição vigente | DV-11; categoria E (planejamento) só do autor                                                   |
| Coordenação                    | Jornadas dos núcleos com atribuição vigente           | Categorias, impedimentos e finalidade; sem acesso automático aos outros núcleos                 |
| Direção                        | Visão consolidada dos três núcleos                    | Registros privados, C2 e C3 com finalidade, impedimentos e registro de leitura restrita (EN-33) |
| Coordenador no espaço Singular | Ver E3                                                | Sem acesso indiscriminado ao histórico de outras Jornadas                                       |

## 2. Pessoas e Jornadas (M2)

- O núcleo é atributo **da Jornada** (EN-02). A mesma pessoa pode ter Jornadas em núcleos diferentes.
- Mudança de núcleo de uma Jornada é operação institucional, versionada e auditada. Não foi implementada nesta fase.

## 3. Modelo de dados: o que muda e por quê

As 38 entidades preliminares continuam como referência histórica. As propostas abaixo **não modificam silenciosamente o modelo oficial** e ficam para registro na próxima revisão dele.

| Item                                                               | Proposta                                                                              | Justificativa                                                     | Na F1.2                                                                                                                                                                       |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| EN-39 Núcleo de formação                                           | Entidade de referência com 3 registros institucionais                                 | Diretriz da Direção; evita texto livre no lugar de relacionamento | Implementada (`nucleo_formacao`, com os 3 núcleos na migração)                                                                                                                |
| EN-02 Jornada                                                      | Relacionamento obrigatório N : 1 com EN-39                                            | O escopo do coordenador depende dele                              | Implementado (`jornada.nucleo_id`)                                                                                                                                            |
| EN-07 Atribuição de função                                         | Especialização: atribuição de coordenador a núcleo, com decisor, vigência e histórico | Um coordenador pode ter um, dois ou três núcleos; uma só conta    | Implementada como `atribuicao_nucleo`, ligada a profissional (a ligação com usuário vem na F1.3). Proíbe autoatribuição e atribuição aberta duplicada; histórico não apagável |
| Participação no Conselho, contribuição, encaminhamento do Conselho | Ver E3                                                                                | Dependem das decisões reservadas para a Fase 3                    | Não implementadas                                                                                                                                                             |

## 4. Impacto nos módulos

A interface continua única. **Não há versões de C-01 a C-14 por núcleo.** O servidor aplica o escopo.

| Módulo ou tela                              | Impacto                                                                                                                                |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Listagens da Coordenação (C-01, C-04, C-05) | Listam só Jornadas dos núcleos vigentes do coordenador; contagens também (RQ-30, sem inferência)                                       |
| Pedidos de apoio (C-02, C-03)               | Fila e detalhe filtrados pelo núcleo da Jornada do pedido                                                                              |
| Relatórios (C-07)                           | Revisão por núcleo; a regra da DV-10 continua igual                                                                                    |
| Ciclos (C-06)                               | Abertura "todas as Jornadas" passa a significar todas as Jornadas do escopo; a Direção decide se um ciclo pode abranger vários núcleos |
| Nivelamento (C-08)                          | Fila por núcleo; MISA apenas em KIDS (premissa a validar)                                                                              |
| Experiências (C-09, C-12, C-13)             | Indicações filtradas por núcleo; ofertas podem ser comuns (a definir)                                                                  |
| Indicadores (D-01, C-01)                    | Agregados por núcleo para a Coordenação e consolidados para a Direção, sem expor casos individuais restritos                           |
| Encaminhamentos (C-10, D-02)                | Seguem o núcleo da Jornada; a competência da Direção não muda                                                                          |

## 5. Verificações desta etapa

- Testes `tests/fase1/nucleos.test.ts`:
  - coordenador com dois núcleos acessa só esses;
  - coordenador com três núcleos;
  - vigência e histórico preservados;
  - autoatribuição recusada;
  - Singular recusado como núcleo.
- Pendente na F1.4: aplicar o escopo nas rotas, com testes negativos por URL e por identificador (DV-11 e os 10 casos pendentes da matriz negativa).
