# Requisitos para o backend · atualizados v1.1

Data: 11/11/2026. Requisitos derivados da Governança Oficial v1.1 e do protótipo `e099e59`.

Esta versão não define:

- schema SQL;
- tecnologia;
- formato final de API.

Também não presume recursos da API do Emusys.

## Legenda

| Marca | Significado |
| --- | --- |
| **APROVADO** | Conceito decorrente de decisão expressa da Direção |
| **PENDENTE** | Detalhe ainda a definir (pendências complementares da v1.1) |
| **REFERÊNCIA DO PROTÓTIPO** | Comportamento existente no código, útil como especificação |

## 1. Conceitos

| Conceito | Requisito | Situação |
| --- | --- | --- |
| Pessoa | Identificador interno estável, nunca o nome; homônimos coexistem | APROVADO (DI-07, DI-09); vínculo com o Emusys PENDENTE |
| Profissional | Pessoa com vínculo de trabalho; base do cadastro docente (AUD-20) | APROVADO |
| Usuário | Conta individual autenticada, ligada a uma pessoa | APROVADO (DI-10) |
| Função | Professor, Coordenação, Direção, Atendimento, Técnico, Formação (ministrante); várias por pessoa | APROVADO (DI-01) |
| Competência | Própria da função; transversal da Direção sobre as funcionalidades da Coordenação e áreas institucionais; designação formal | APROVADO (DI-01, DI-07) |
| Natureza do ato | Decisão institucional, acompanhamento pedagógico, execução operacional, consulta, supervisão | APROVADO (DI-01) |
| Jornada | Matrícula numa modalidade e núcleo; unidade central | APROVADO (princípio I); REFERÊNCIA DO PROTÓTIPO (`people`, `personKey`, `personRef`) |
| Matrícula | Origem no Emusys | PENDENTE (contrato Emusys) |
| Titularidade | Professor titular por Jornada e período; troca definitiva a partir da data efetiva | REFERÊNCIA DO PROTÓTIPO (`currentTeacher`, `teacherOn`, `responsibility.ts`) |
| Substituição | Professor substituto por Jornada, período e aulas; não transfere titularidade | APROVADO (DI-06); REFERÊNCIA DO PROTÓTIPO (C-14) |
| Pedido de apoio | Pedido, condução, retornos, reabertura com motivo | REFERÊNCIA DO PROTÓTIPO (`supports`); APROVADO (DI-04) |
| Orientação | Autoria, origem institucional ("Orientação da Direção" ou da Coordenação), data, situação, responsável pelo próximo passo, destinatário da resposta | APROVADO (DI-03); orientações simultâneas PENDENTE |
| Decisão institucional | Versionada; fundamentação restrita (C2); decisão compartilhável | APROVADO (DI-02, DI-08); REFERÊNCIA DO PROTÓTIPO (`decision:<id>`) |
| Encaminhamento institucional | Pedido ou situação, Jornada, decisão compartilhável, responsável, prazo, situação, autoria, providências | APROVADO (DI-02) |
| Confirmação de recebimento | Ato explícito com quem e quando; não é leitura | APROVADO (DI-02) |
| Providência | Registro da área responsável no encaminhamento | APROVADO (DI-02) |
| Situação sensível | Critério S1 a S5; atribuída à situação; abertura pela Coordenação (encaminhamento) ou pela Direção; encerramento institucional | APROVADO (DI-05) |
| Visibilidade ao professor | "Em acompanhamento institucional" ou comunicação neutra | APROVADO (DI-05) |
| Concessão | Identificador, beneficiário, finalidade compartilhável, justificativa restrita, escopo, Jornadas ou áreas, operações permitidas, início, término, solicitante, aprovador, situação, versões, histórico; simultâneas | APROVADO (DI-07); segregação e conflito de interesse PENDENTE |
| Designação formal | Transferência temporária de competência exclusiva da Direção ou de responsabilidade | APROVADO (DI-01, DI-07); detalhes PENDENTE |
| Evento de auditoria | Imutável; usuário, função, competência, ação, objeto, data do servidor, versões | APROVADO (DI-10) |

## 2. Estados de referência

| Objeto | Estados | Situação |
| --- | --- | --- |
| Encaminhamento institucional | Enviado · Recebido · Em andamento · Concluído · Devolvido à Direção | APROVADO (DI-02) |
| Pedido de apoio | Estados atuais (Aguardando orientação, Em acompanhamento, Orientação disponível, Precisa de complemento, Reaberto, Concluído, Cancelado) mais a marca "Em acompanhamento institucional" | REFERÊNCIA DO PROTÓTIPO + APROVADO (DI-05) |
| Concessão | A definir (solicitada, aprovada, recusada, em vigor, encerrada, revogada) | PENDENTE (pendência 5) |
| Situação sensível | A definir | PENDENTE (pendência 5) |

## 3. Autorização (regras do servidor)

1. Identidade e funções só pela sessão autenticada. Parâmetros de endereço não têm autoridade (fecha PCD-07).
2. Autorização por (função, operação, objeto), com as operações consultar, registrar, decidir, aprovar, executar e supervisionar, sem equivalência entre elas.
3. Direção:
   - todas as operações da Coordenação e das áreas institucionais, sem justificativa (DI-01);
   - competências exclusivas: decisão institucional, decisão de concessão, consulta da auditoria, configurações;
   - participação plena no Singular.
4. Exclusões fixas:
   - impersonação de professor;
   - planejamento privado, para todos exceto o próprio professor;
   - competências exclusivas da Direção para a Coordenação.
5. Professor: só Jornadas em que é titular ou substituto no período e escopo (fecha AUD-07).
6. Categorias de informação (DI-08):
   - A e B livres para a Direção;
   - C1 com registro técnico de leitura;
   - C2 exclusiva da Direção;
   - C3 com finalidade declarada;
   - D livre nas ofertas ministradas e com finalidade nas demais;
   - E sem acesso.
7. Concessões aplicadas pelo servidor, com escopo, operações e vigência (DI-07).
8. Testes negativos obrigatórios:
   - P → C e D;
   - C → competências exclusivas D;
   - D → planejamento privado;
   - D → categoria D sem finalidade;
   - todos por URL, API, exportação e busca.

## 4. Grupos de operações de API (conceituais)

| Grupo | Operações |
| --- | --- |
| Pedidos | registrar; conduzir; reabrir com motivo; orientar com origem |
| Situações sensíveis | sinalizar; encaminhar com critério; abrir diretamente; decidir; encerrar |
| Decisões e encaminhamentos | registrar decisão (versão); criar encaminhamento; confirmar recebimento; registrar providência; concluir ou devolver |
| Titularidade e substituições | registrar substituição; registrar troca definitiva |
| Concessões | solicitar; aprovar ou recusar; alterar (versão); encerrar; revogar |
| Designação formal | iniciar; encerrar |
| Informação restrita | ler com evento; ler com finalidade |
| Auditoria | consultar (só leitura) |
| Exportações | conforme política (PENDENTE) |

## 5. Trilha de auditoria

- Eventos para:
  - decisões, encaminhamentos e confirmações;
  - alterações de titularidade;
  - concessões e revogações;
  - consultas a informações restritas;
  - exportações;
  - operações institucionais relevantes.
- Registro pedagógico distinto do evento técnico. Correções como novos registros.
- **Uso vedado** a rankings, comparações individuais de produtividade e fiscalização descontextualizada (DI-10).

## 6. Integração Emusys

| Necessidade | Situação |
| --- | --- |
| Identificador de pessoa e de matrícula | Necessário; disponibilidade **não confirmada** |
| Agenda e ocorrências | Necessário para substituições e trocas programadas (PCD-17); não confirmado |
| Vínculo professor-turma, cadastro docente | Necessário (AUD-20); não confirmado |
| Situação da matrícula | Desejável; não confirmado |
| Direção e frequência da sincronização | PENDENTE (contrato técnico, AUD-19) |

## 7. Migração do protótipo

| Item | Tratamento |
| --- | --- |
| Dados da sessão demonstrativa | Não migram; são fictícios |
| Autoria em texto | Não é identidade; registros reais começam com usuários autenticados |
| `access:<nome>` | Sem migração; o modelo de concessão nasce no backend |
| `decision:<id>` | Referência de campos e comportamento |
| Regras de domínio (titularidade, referência temporal, identidade, experiências, nivelamento, Singular) | Migram como regras de negócio; os testes do protótipo servem de especificação |
| QA do protótipo | Base dos critérios de aceite funcionais |

## 8. Matriz de requisitos por decisão

| Decisão | Entidades | Autorização | Auditoria | Emusys |
| --- | --- | --- | --- | --- |
| DI-01 | Usuário, função, competência, natureza, designação | Transversal da Direção; exclusões | Todos os atos | Não |
| DI-02 | Decisão, encaminhamento, confirmação, providência | Coordenação registra; Direção acompanha | Confirmação, providência | Não |
| DI-03 | Orientação com origem | Direção orienta diretamente | Orientação | Não |
| DI-04 | Decisão histórica, reabertura, encaminhamento vinculado | Direção e Coordenação reabrem | Reabertura | Não |
| DI-05 | Situação sensível, critério, visibilidade | Professor sinaliza; Coordenação encaminha; Direção abre, decide e encerra | Classificação | Não |
| DI-06 | Substituição, troca, solicitação de concessão | Coordenação e Direção | Titularidade | Agenda |
| DI-07 | Concessão, designação | Direção decide; servidor aplica | Concessão, revogação | Cadastro docente |
| DI-08 | Categorias A a E | Por categoria | Leituras C1, C3, D | Não |
| DI-09 | Papéis de autoria e responsabilidade | Autoria só do servidor | Autor em todo evento | Cadastro docente |
| DI-10 | Evento de auditoria | Consulta da Direção | Todos | Não |
| Singular | Plano versionado com autoria | Participação plena da Direção | Versões | Não |
