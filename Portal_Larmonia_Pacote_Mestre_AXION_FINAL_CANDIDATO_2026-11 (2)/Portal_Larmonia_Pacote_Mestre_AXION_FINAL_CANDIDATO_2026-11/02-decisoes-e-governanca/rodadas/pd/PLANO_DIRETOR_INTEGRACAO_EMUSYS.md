# Plano Diretor · Preparação para a integração Emusys

Data: 16/11/2026. **A integração não foi iniciada.**

**Nada foi presumido.** Este documento não presume a existência ou o funcionamento da API, as permissões, a estrutura de dados, a frequência de sincronização, os webhooks nem as condições contratuais. Esses temas ficam registrados como **pontos de investigação**.

## 1. Papel previsto do Emusys

Pelas fontes oficiais:

- **Governança v1.1, seção 16, item 9:** "Integração Emusys sem presumir recursos não confirmados".
- **`REQUISITOS_BACKEND_ATUALIZADOS.md`, seção 6:** o Emusys é a origem prevista da matrícula e possivelmente da agenda e do cadastro docente.
- **Telas T-01 e T-02:** só demonstrativas.
- **Faixa "Espelhado do Emusys" na C-05 Stitch:** referência visual, não regra (texto de demonstração do Stitch não cria regra).

**Informação declarada pela Direção fora do pacote oficial.** Registro de outubro de 2026, em outra conversa:

- a Larmonia usa o Emusys como sistema de gestão;
- a API do Emusys foi ativada na conta da escola;
- há interesse em consultar vagas por horário e instrumento e em ligar a área comercial aos leads do Emusys.

Essa informação **não está documentada no pacote nem foi verificada tecnicamente**. Ela indica que a investigação é viável, mas não confirma estrutura, permissões nem condições. Deve ser formalizada pela Direção.

## 2. Dados

| Pergunta | Situação |
| --- | --- |
| Quais dados o Emusys gerencia? | **A investigar.** Hipóteses dos requisitos: pessoas, matrículas, situação da matrícula, agenda e ocorrências, vínculo professor-turma, cadastro docente |
| Quais dados devem permanecer no Portal? | **Aprovado como natureza do Portal:** registros pedagógicos (aulas, Momento Atual, evolução, nivelamento, relatórios), pedidos e orientações, Núcleo Singular, decisões e encaminhamentos institucionais, situações sensíveis, concessões, planejamento privado, auditoria. São dados próprios da governança pedagógica e institucional |
| Quais entidades podem precisar de integração? | Pessoa, profissional, matrícula e Jornada, turma, agenda e ocorrência, titularidade |
| Quais identificadores serão necessários? | Identificador estável de pessoa e de matrícula; de profissional; de turma e ocorrência. **Disponibilidade não confirmada** (Requisitos, seção 6) |
| Quais fluxos dependem de atualização de dados? | Trocas e substituições programadas (PCD-17); titularidade; lista de alunos do professor (P-02); mural (público pelo cadastro, AUD-08); relatórios e ciclos |
| Quais permissões devem ser preservadas? | A titularidade e as categorias A a E não podem ser contornadas pela integração. O professor continua vendo só suas Jornadas (AUD-07); dados restritos do Portal não vão para o Emusys sem decisão |

## 3. Pontos de investigação (fase 3)

| # | Ponto | Como verificar | Quem fornece |
| --- | --- | --- | --- |
| E-01 | Existência e documentação da API | Documentação oficial do fornecedor | Emusys e Direção |
| E-02 | Permissões e escopos de acesso (leitura, escrita) | Painel da conta e documentação | Direção (conta) |
| E-03 | Estrutura de dados de pessoa, matrícula, turma e agenda | Documentação; consulta de teste **sem dados reais** ou com autorização específica | Emusys |
| E-04 | Identificadores estáveis | Documentação | Emusys |
| E-05 | Frequência de sincronização possível e limites de uso | Documentação e contrato | Emusys |
| E-06 | Webhooks ou notificações de mudança | Documentação | Emusys |
| E-07 | Condições contratuais e custos de uso da API | Contrato | Direção e Emusys |
| E-08 | Tratamento de dados pessoais pelo fornecedor (papel na proteção de dados) | Contrato e política | Direção, com assessoria jurídica |
| E-09 | Ambiente de teste (sandbox) | Fornecedor | Emusys |
| E-10 | Fonte oficial de cada dado (Portal ou Emusys) | Decisão institucional | Direção |

**Regras da investigação:**

- A análise não pode exigir acesso a dados pessoais reais (autorização, seção 22). Toda verificação usa documentação ou ambiente de teste.
- Se for indispensável, a consulta com dados reais depende de autorização específica.

## 4. Independência

A plataforma pode ser planejada para operar **sem** integração no início, com carga por cadastro. Isso é uma decisão a tomar. Assim, a indisponibilidade de informação externa não bloqueia o núcleo operacional; bloqueia só a fase 6.
