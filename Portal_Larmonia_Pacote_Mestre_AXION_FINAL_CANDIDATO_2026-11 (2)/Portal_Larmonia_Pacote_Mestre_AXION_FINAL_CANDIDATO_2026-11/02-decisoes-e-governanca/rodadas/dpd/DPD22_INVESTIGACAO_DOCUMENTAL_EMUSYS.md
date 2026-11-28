# D-PD-22 · Investigação documental do Emusys

Data: 16/11/2026. Autorização de continuidade, seção 9, e PDV-08.

**Método.** Consulta só a documentação pública do fornecedor, encontrada por busca na web. **Não houve credenciais, chamadas autenticadas, chamadas à API, acesso a dados reais nem contato com o fornecedor.**

**Registro preservado:** API ativada na conta da escola: informação declarada pela Direção, pendente de verificação documental e técnica. A documentação pública confirma que o recurso existe e como é ativado. Ela não confirma o estado da conta da escola.

## 1. Resultado em uma frase

**A documentação pública da API cobre só leads, cursos e disponibilidade de aula experimental. Nenhum dos dados cadastrais de que o Portal precisa está documentado publicamente.**

## 2. Fontes consultadas

| Id | Fonte | Endereço |
| --- | --- | --- |
| F1 | Introdução à API Emusys (GitBook oficial) | https://emusys.gitbook.io/emusys/api-emusys |
| F2 | Termos de uso da plataforma Emusys | https://emusys.com.br/politica_de_privacidade/termos_de_uso.html |
| F3 | Manual do sistema: Turmas | https://emusys.gitbook.io/emusys/menus/escola/turmas.md |
| F4 | Manual do sistema: Como adicionar um responsável para o aluno | https://emusys.gitbook.io/emusys/menus/tutoriais/matriculas-alunos/cadastro/como-adicionar-um-responsavel-para-o-aluno.md |
| F5 | Manual do sistema: Como trocar o aluno de turma | https://emusys.gitbook.io/emusys/menus/tutoriais/matriculas-alunos/matricula/como-trocar-o-aluno-de-turma.md |
| F6 | Índice da documentação (llms.txt) | https://emusys.gitbook.io/emusys/llms.txt |

Uma fonte não oficial foi encontrada: um repositório público de terceiros que menciona o Emusys. Ela não foi lida, porque a página não abriu, e não foi usada como evidência.

## 3. Achados confirmados (F1)

| Tema | Achado |
| --- | --- |
| Natureza | API REST para integrar sistemas externos ao ambiente de gestão da escola; versão v1.8.3 |
| Endereço | `https://api.emusys.com.br/v1/`, só HTTPS |
| Formato | JSON, UTF-8; métodos GET, POST e PATCH; resposta sempre com `status`; erro com `msg` |
| Autenticação | Token da escola no cabeçalho `token`, obtido no painel administrativo |
| Recursos públicos | Criar e atualizar leads; buscar cursos; consultar disponibilidade de aula experimental |
| Limite | 60 requisições por minuto por IP, em janela móvel; excesso pode gerar HTTP 429 |
| Acesso de parceiros | Usuário com permissão exclusiva "Integrador API": histórico de chamadas, webhooks, chave, documentação, suporte |
| Ativação e custo | Administração → Funcionalidades do Sistema → API Emusys; R$ 79 por mês; 15 dias de teste |
| Suporte | dev@emusys.com.br |

## 4. O que o sistema tem, sem prova de exposição pela API (F3 a F5)

- **Turma:** curso, professor ("o professor responsável"), dia e horário, sala, modalidade, número máximo de alunos, sigla, situação ativa. A fonte não confirma se a turma pode ter mais de um professor.
- **Responsável:** o aluno aparece como "dependente" de um responsável; o responsável pode ser novo ou já existente. Campos e distinção entre responsável legal e financeiro não estão no texto.
- **Troca de turma:** feita em "Alterar Matrícula" → "Alterar turma". Não há informação sobre histórico nem sobre data efetiva.

## 5. Termos de uso (F2), relevantes para proteção de dados

- **Papel no tratamento:** não aparece ("controlador" e "operador" não são citados). Há referência a uma política de privacidade, que não foi consultada.
- **Acesso do fornecedor:** pode acessar a conta e os dados para suporte (6.3).
- **Segurança, local dos dados, notificação de incidentes e portabilidade:** os termos não tratam desses pontos.
- **Integrações de terceiros:** o fornecedor exclui sua responsabilidade por perdas causadas por integração com outros softwares (8.2).

Esses pontos vão ao advogado da escola (VJ-08) e entram nos requisitos de fornecedores (H4-13).

## 6. Conclusão da etapa documental

- A investigação documental **pública** está concluída.
- Para decidir a integração, é **indispensável** obter documentação técnica do fornecedor: a lista de perguntas está em `DPD22_LACUNAS_E_DEPENDENCIAS.md`.
- Se o fornecedor não oferecer leitura de alunos, matrículas, turmas e responsáveis, a DO-03 continuará valendo como orientação institucional, mas o Portal precisará de outra forma de receber os dados cadastrais (a decidir; ver `DPD22_REQUISITOS_INTEGRACAO.md`, seção 4).
