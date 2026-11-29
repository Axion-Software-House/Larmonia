# D-PD-22 · Lacunas e dependências

Data: 16/11/2026.

## 1. Informações a solicitar ao fornecedor

**Este pedido não foi enviado.** O envio depende de autorização da Direção, porque é contato externo em nome da escola. Canal documentado: dev@emusys.com.br, ou o próprio usuário "Integrador API", que tem acesso à documentação completa.

| Id | Pergunta | Por que o Portal precisa |
| --- | --- | --- |
| LQ-01 | Documentação completa da API v1 (lista de recursos, campos, métodos) acessível ao integrador | Base de toda a integração |
| LQ-02 | Há leitura de alunos (pessoas), com identificador estável que distinga homônimos? | EN-01; DI-09 |
| LQ-03 | Há leitura de matrículas, com curso, modalidade, instrumento, turma, situação e datas? | EN-02, EN-03 |
| LQ-04 | Há leitura de turmas e do professor responsável? Uma turma pode ter mais de um professor? | Titularidade (DPD18) |
| LQ-05 | A troca de professor ou de turma guarda histórico com data efetiva? A API o expõe? | Titularidade por período; autoria histórica |
| LQ-06 | Há registro de substituição de professor em aulas específicas? | EN-09 |
| LQ-07 | Há leitura de responsáveis (nome, telefone, e-mail) e do vínculo responsável-dependente? Há distinção entre responsável legal e financeiro? | DO-04, DO-05 |
| LQ-08 | Há leitura de agenda e ocorrências de aula? | P-01, P-04, P-18 |
| LQ-09 | O token tem escopos? É possível um token só de leitura, restrito aos recursos necessários? | Minimização; segurança |
| LQ-10 | Quais eventos de webhook existem e com que conteúdo? | Sincronização |
| LQ-11 | Paginação, filtros por data de alteração e consulta incremental | Atualização sem estourar 60 requisições por minuto |
| LQ-12 | Códigos de erro e comportamento em indisponibilidade | Tratamento de falhas |
| LQ-13 | Existe ambiente de testes sem dados reais? | Testes autorizados sem dados reais |
| LQ-14 | Papel do Emusys no tratamento de dados; local de hospedagem; medidas de segurança; notificação de incidentes; exportação ao fim do contrato | VJ-08; H4-13 |
| LQ-15 | Registro de acessos à API (histórico de chamadas): por quanto tempo e com que detalhe | Auditoria |

## 2. Lacunas e seu efeito

| Lacuna | Afeta | Pode avançar sem ela? |
| --- | --- | --- |
| Leitura de alunos e matrículas | EN-01 a EN-03; carga inicial (BD-07) | Modelagem sim, com o vínculo externo como atributo opcional; integração não |
| Turma e professor | Titularidade (PDV-02) | Não para decidir a fonte; sim para modelar a titularidade institucional |
| Responsáveis | DO-04, DO-05 | Não para a consulta por C e D |
| Agenda | P-01, P-04, P-18 | Não para a agenda automática |
| Escopos do token | Segurança | Não para a arquitetura da integração |
| Termos de proteção de dados | H4-13; VJ-08 | Não para produção |

## 3. Dependências

| Dependência | Situação |
| --- | --- |
| Autorização para contatar o fornecedor | Pendente (PDV-09, nova) |
| Teste técnico com credenciais, em ambiente sem dados reais | Não autorizado; exigirá autorização própria |
| Decisão de titularidade (PDV-02) | Depende de LQ-04 e LQ-05 |
| Arquitetura (D-PD-20) | Depende das respostas, ou de decisão de seguir sem integração na V1.0 |
