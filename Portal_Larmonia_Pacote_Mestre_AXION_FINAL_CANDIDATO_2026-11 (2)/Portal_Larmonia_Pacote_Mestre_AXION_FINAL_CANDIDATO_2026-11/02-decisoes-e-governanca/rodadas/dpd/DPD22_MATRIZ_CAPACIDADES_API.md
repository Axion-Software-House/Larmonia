# D-PD-22 · Matriz de capacidades da API Emusys

Data da consulta: 16/11/2026. Só documentação pública, sem credenciais, sem chamadas à API, sem dados reais. **Nenhum endpoint foi presumido ou inventado.**

**Fontes:** ver `DPD22_INVESTIGACAO_DOCUMENTAL_EMUSYS.md`, seção 2 (F1 a F6). O manual do sistema (F3 a F5) descreve **telas do Emusys**, não a API: o que ele mostra existe no sistema, mas **não prova** que a API o fornece.

| Classificação | Quantidade |
| --- | ---: |
| Confirmado documentalmente | 9 |
| Não confirmado | 19 |
| Não disponível | 0 |
| Dependente de teste técnico autorizado | 1 |
| **Total** | **29** |

| Item | O que a fonte diz | Classificação | Fonte |
| --- | --- | --- | --- |
| Documentação oficial | Existe página pública "Introdução à API Emusys" (versão v1.8.3); não há lista pública de endpoints | Confirmado documentalmente | F1 |
| Recursos disponíveis | Criar e atualizar leads; buscar cursos; consultar disponibilidade de aula experimental | Confirmado documentalmente | F1 |
| Alunos (pessoas cadastradas) | Nenhum recurso público documentado | Não confirmado | F1 |
| Matrículas | Nenhum recurso público documentado | Não confirmado | F1 |
| Professores | Nenhum recurso público documentado | Não confirmado | F1 |
| Turmas e vínculo turma-professor | Nenhum recurso público documentado; no sistema (não na API), a turma tem professor, curso, dia, horário, sala e modalidade | Não confirmado | F1; F3 |
| Modalidades e instrumentos | Só "buscar cursos" documentado; não se sabe se curso corresponde a modalidade ou instrumento | Não confirmado | F1 |
| Responsáveis legais | Nenhum recurso público documentado; no sistema, o aluno é "dependente" vinculado a um responsável | Não confirmado | F1; F4 |
| Agenda e ocorrências de aula | Nenhum recurso público documentado | Não confirmado | F1 |
| Identificadores | Exemplo de resposta com `lead_id`; nada sobre identificadores de aluno, matrícula ou professor | Não confirmado | F1 |
| Relacionamentos | Nenhum documentado | Não confirmado | F1 |
| Base, protocolo e formato | `https://api.emusys.com.br/v1/`; só HTTPS; JSON; UTF-8; métodos GET, POST e PATCH | Confirmado documentalmente | F1 |
| Autenticação | Token da escola no cabeçalho HTTP `token`; o token identifica a escola; obtido no painel administrativo | Confirmado documentalmente | F1 |
| Escopos ou permissões do token | Não documentado se o token tem escopos ou é único para toda a escola | Não confirmado | F1 |
| Usuário integrador | A escola pode criar usuário só com a permissão "Integrador API" (histórico de chamadas, webhooks, chave, documentação, suporte) | Confirmado documentalmente | F1 |
| Webhooks (notificações de eventos) | Existem (o integrador cria e edita), mas eventos e formato não estão documentados publicamente | Não confirmado | F1 |
| Paginação | Não documentada | Não confirmado | F1 |
| Filtros e consultas | Não documentados | Não confirmado | F1 |
| Atualização e sincronização | Métodos POST e PATCH existem; recursos alteráveis além de leads não documentados | Não confirmado | F1 |
| Histórico de vínculos | Não documentado na API; no sistema, a troca de turma é feita em "Alterar Matrícula", sem informação pública sobre histórico | Não confirmado | F1; F5 |
| Tratamento de erros | Resposta sempre com `status`; erros com `msg` (exemplo: "Lead não encontrado"); outros códigos não listados | Confirmado documentalmente | F1 |
| Limites de acesso | 60 requisições por minuto por IP, janela móvel de 60 segundos; excesso pode gerar HTTP 429 | Confirmado documentalmente | F1 |
| Segurança no fornecedor | Termos de uso: o fornecedor pode acessar a conta para suporte (6.3); não citam medidas de segurança, local dos dados nem notificação de incidentes | Não confirmado | F2 |
| Papel no tratamento de dados (LGPD) | Termos de uso não usam "controlador" nem "operador"; remetem a política de privacidade não consultada | Não confirmado | F2 |
| Portabilidade e saída | Termos de uso não preveem exportação de dados ao fim do contrato (silêncio não prova inexistência) | Não confirmado | F2 |
| Ambiente de testes sem dados reais | Não documentado | Não confirmado | F1 |
| Custo | R$ 79 por mês, com 15 dias de teste gratuito; ativação em Administração → Funcionalidades do Sistema → API Emusys | Confirmado documentalmente | F1 |
| Suporte técnico | dev@emusys.com.br | Confirmado documentalmente | F1 |
| Comportamento real dos recursos não documentados | Só verificável com documentação do fornecedor ou teste técnico autorizado | Dependente de teste técnico autorizado |  |

## Leitura

- **Confirmado:** a API existe, é REST com token da escola, tem limite de 60 requisições por minuto e oferece publicamente leads, cursos e disponibilidade de aula experimental.
- **Não confirmado:** **todos os dados de que o Portal precisa** (alunos, matrículas, professores, turmas, responsáveis, agenda, identificadores e histórico).
- **Consequência:** a DO-03 (Emusys como referência cadastral) continua válida como orientação, mas **não há base documental pública para afirmar que a integração cadastral é possível** pela API. É preciso obter documentação do fornecedor (`DPD22_LACUNAS_E_DEPENDENCIAS.md`).
