# Emusys · Adendo técnico de integração (versão 1.6)

Data: 23/11/2026. Atualiza os requisitos do conector da arquitetura A+C (`rodadas/r11/DPD20_E3_INTEGRACAO_INFRA_RECUPERACAO.md`; `rodadas/r12/DPD20_E4_INTEGRACAO_EMUSYS.md`) com a resposta oficial do fornecedor (`INT_EMUSYS_RESPOSTA_OFICIAL.md`). O contrato operacional é o **INT-01** (CT v1.6). A forma de implementar é da AXION; as regras abaixo não.

## 1. Arquitetura do conector

| Requisito                                                                                                         | Motivo                                               |
| ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Serviço isolado no servidor, único ponto de contato com a API                                                     | Token com acesso total (resposta, item 5)            |
| Só operações de consulta expostas; nenhuma função de escrita no código do conector de leitura                     | D-PD-18; restrição é da aplicação, não da credencial |
| Credencial em cofre do servidor, enviada no cabeçalho `token`; nunca no navegador, em código, em log ou em pacote | Resposta, item 5                                     |
| Nenhum outro módulo chama a API; acesso aos dados só pelo modelo minimizado do Portal                             | Redução da superfície de exposição                   |
| Auditoria das execuções do conector (sem conteúdo pessoal)                                                        | EN-32; DV-02                                         |
| Rotação planejada do token (gerar novo invalida o anterior) com procedimento autorizado                           | Resposta, item 5                                     |

**Esses controles não equivalem a um token limitado pelo fornecedor.** O risco residual de uma credencial com acesso total fica registrado (E8 v1.6, C-03).

## 2. Mapeamento de dados

| Dado do Emusys                                     | Uso no Portal                                                                             | Regra                                                                                                                                      |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| id da pessoa (`aluno.id`, `id_aluno`, `pessoa_id`) | Vínculo de integração da Pessoa (EN-01, EN-34)                                            | Nunca como id de matrícula, contrato ou Jornada. Exclusão no Emusys: o vínculo fica sem correspondente; o histórico do Portal é preservado |
| `lead_id`                                          | Não usado                                                                                 | É do CRM                                                                                                                                   |
| id do professor                                    | Vínculo de integração do Profissional (EN-05)                                             | Professores também são pessoas                                                                                                             |
| Matrícula vigente e `contrato_atual`               | Matrícula (EN-03)                                                                         | Só o contrato vigente; `qtd_contratos` como contagem                                                                                       |
| `disciplina_id`, `tipo`                            | Entrada do mapeamento disciplina → núcleo e etapa                                         | Mapeamento institucional controlado (PDV-06); nunca por idade ou nome informal                                                             |
| `contrato_atual.disciplinas[].id_professor`        | Indício para a titularidade                                                               | Titularidade oficial só pela C-14 e pela carga inicial controlada                                                                          |
| Professor da aula (`professores[0]`)               | Ocorrência de aula (EN-10)                                                                | Não define titularidade; diferença com o professor da disciplina é indício para conferência (C-10)                                         |
| `responsavel`                                      | Responsável financeiro (contratante)                                                      | Nunca rotulado como responsável legal (PDV-03)                                                                                             |
| `motivo_inativa`, webhook `matricula_finalizacao`  | Encerramento administrativo da matrícula                                                  | Data efetiva só do webhook; `data_original_ultima_aula` é prevista. A Jornada e seu histórico são preservados                              |
| Webhook `matricula_alterada`                       | Sinal de mudança para conferência                                                         | Descrição textual não altera titularidade nem dado pedagógico                                                                              |
| Webhook `matricula_renovacao`                      | Atualiza a contagem de contratos                                                          | Sem consulta a contratos anteriores                                                                                                        |
| CPF, endereço, dados financeiros                   | **Descartados** no conector, salvo o mínimo autorizado (contatos de responsáveis, PDV-03) | Minimização antes de persistir; payload completo fora dos registros técnicos                                                               |
| Curso e módulo                                     | Só via webhooks de matrícula                                                              | Indisponíveis em `GET /matriculas`                                                                                                         |
| Instrumento da disciplina                          | **Indisponível**                                                                          | Não presumir. `GET /instrumentos` é só a lista da escola                                                                                   |

## 3. Carga inicial de titularidade

A titularidade oficial é do Portal (PDV-02 verificada; E1 v1.6). A carga inicial segue o padrão de procedimento controlado (D7, LF-01B): proposta a partir do professor da disciplina no contrato vigente; conferência e registro autorizados; origem registrada como "carga inicial conferida". Divergências depois da carga vão para a C-10. Nenhuma troca automática.

## 4. Sincronização e reconciliação

- Sem consulta incremental: reconciliação por releitura agendada, dentro de 120 requisições por minuto, compartilhadas com o uso administrativo da escola e contadas por IP.
- Webhooks como gatilho; a consulta como verdade de reconciliação.
- Idempotência por chave do evento; deduplicação; eventos fora de ordem resolvidos pela consulta.
- HTTP 429: espera pelo `X-RateLimit-Reset`, nova tentativa limitada, sem rajadas.
- Falhas registradas com segurança e reprocessáveis.
- Origem e autenticidade dos webhooks conforme o que a documentação oficial oferecer. Sem assinatura documentada, usar URL secreta, restrições de rede possíveis e validação do conteúdo pela consulta, **sem presumir** mecanismo inexistente.

## 5. Testes e ambientes

- Sem ambiente de homologação no Emusys: testes de contrato e integração com **simulador e dados sintéticos**.
- Nenhuma credencial real em ambiente de desenvolvimento com IA.
- Nenhum dado real em experimentação.
- Validação com o ambiente real só por procedimento institucional e técnico autorizado pela Direção.

## 6. Pontos a confirmar com o fornecedor (antes do uso operacional)

| Nº   | Ponto                                                                                                                         |
| ---- | ----------------------------------------------------------------------------------------------------------------------------- |
| E-01 | Autenticação ou assinatura dos webhooks (conferir a documentação oficial de cada evento)                                      |
| E-02 | Mascaramento da credencial e de dados pessoais no registro de chamadas do fornecedor; política de retenção (hoje sem expurgo) |
| E-03 | Tratamento de dados, hospedagem, segurança, incidentes e exportação ao fim do contrato (suporte)                              |
| E-04 | Futuro: instrumento da disciplina e curso e módulo em `GET /matriculas` (só depois de disponíveis)                            |
| E-05 | Correção da menção a `Authorization: Bearer` na documentação de aulas (anunciada pelo fornecedor)                             |
