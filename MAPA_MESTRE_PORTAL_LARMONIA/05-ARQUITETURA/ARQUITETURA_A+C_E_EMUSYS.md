# MMA-01 · Arquitetura A+C e Emusys

Data: 23/11/2026. Base: `Portal_Larmonia_Pacote_Mestre_AXION_FINAL_CANDIDATO_2026-11` (ramo `fase1-fundacoes`, commit `29ae7e3`). Instrumento de leitura: não altera o Portal, não cria regra e não declara a V1.0 operacional. Em divergência, vale o documento citado.

Arquitetura proposta A+C (`rodadas/r11/DPD20_E3_ARQUITETURA_PROPOSTA.md`): o Portal tem servidor próprio, persistência relacional, política de acesso única e auditoria; o Emusys continua sendo o sistema administrativo e é lido por um conector isolado. Diagramas: `DIAGRAMA_GERAL.svg` e `ARQUITETURA_A+C.svg`.

> **Integração Emusys não implementada.** O conector INT-01 está especificado; testes com simulador e dados sintéticos. Nenhuma escrita no Emusys. Nenhuma credencial real no pacote.

## 1. Componentes e situação

| Componente | Situação documentada | Fonte |
| --- | --- | --- |
| Interface (Next.js, telas Stitch) | Protótipo no navegador (sessionStorage); sem servidor | E3v12; DMv5 §3 |
| Camada de serviços (src/server) | F1.2 entregue: transação, erros padronizados, operação de referência ESC-36, consultas de escopo por núcleo. Validação da AXION pendente | F12VAL §3 |
| Persistência (PostgreSQL, Prisma) | Schema com 8 modelos e 2 migrações; não validados pelo Prisma no ambiente isolado | F12VAL §3 |
| Identidade, MFA, contas (AU-1, LF-01B) | Não implementada (F1.3, não autorizada) | E3v12 (serviços); DMv5 §3 |
| Política central de acesso | Não implementada (F1.4) | E3v12 (serviços); E3v14 |
| Auditoria referencial | Estrutura na F1.2 (validação pendente) | E3v12 (serviços) |
| Conector Emusys (INT-01) | Não implementado. Somente leitura por restrição da aplicação | E3v12 (serviços); EMUSYS-A |
| Emusys (sistema administrativo externo) | Externo. Fonte de matrícula, agenda e cadastro; nenhuma escrita a partir do Portal | EMUSYS-R; D-PD-18 |

## 2. Limitações do Emusys (resposta oficial)

| Limitação | Fonte |
| --- | --- |
| Token único por escola, com acesso a todos os endpoints; não existe token só de leitura | EMUSYS-R §5 |
| Sem consulta incremental (sem filtro por data de alteração) | EMUSYS-R §5 |
| Sem histórico estruturado de vínculos; só os vigentes | EMUSYS-R §4 |
| Sem ambiente de homologação com dados fictícios | EMUSYS-R §5 |
| Limite de 120 requisições por minuto por escola e por IP; excesso devolve HTTP 429 | EMUSYS-R §5 |
| Responsável da matrícula é o contratante (financeiro), não o responsável legal | EMUSYS-R §3; PDV-03 |
| Instrumento da disciplina não exposto pela API (futuro, indisponível) | EMUSYS-R §2 |
| GET /matriculas retorna o objeto completo, inclusive CPF, endereço e dados financeiros | EMUSYS-R §5 |
| Autenticação ou assinatura dos webhooks não informada | EMUSYS-R §5; E-01 |
| Registro de chamadas no fornecedor sem rotina de expurgo; mascaramento não informado | EMUSYS-R §5; E-02 |

## 3. Requisitos do conector (adendo técnico v1.6)

- Serviço isolado no servidor, único ponto de contato com a API; só consultas expostas; nenhuma função de escrita no código do conector.
- Credencial em cofre do servidor, enviada no cabeçalho `token`; nunca no navegador, em código, em log ou em pacote. Rotação planejada com procedimento autorizado.
- Minimização antes de persistir: CPF, endereço e dados financeiros descartados, salvo o mínimo autorizado (contatos de responsáveis, PDV-03).
- Sem consulta incremental: reconciliação por releitura agendada dentro de 120 requisições por minuto; webhooks como gatilho; idempotência; HTTP 429 com espera pelo `X-RateLimit-Reset`.
- Divergências para conferência na C-10. O professor da disciplina no Emusys é só indício; titularidade oficial pela C-14 e pela carga inicial conferida.
- Esses controles **não equivalem** a um token limitado pelo fornecedor: o risco residual fica registrado (E8 v1.6, C-03).

## 4. Pontos a confirmar com o fornecedor

| Id | Ponto | Tratamento |
| --- | --- | --- |
| E-01 | Autenticação ou assinatura dos webhooks | Conferir a documentação oficial; não presumir |
| E-02 | Mascaramento da credencial e de dados pessoais no registro de chamadas; política de retenção | Perguntar ao fornecedor antes do uso operacional |
| E-03 | Tratamento de dados, hospedagem, segurança, incidentes, exportação ao fim do contrato | Encaminhar ao suporte |
| E-04 | Instrumento da disciplina e curso e módulo em `GET /matriculas` | Futuro, indisponível. O Portal funciona sem eles, pelo mapeamento institucional |
| E-05 | Correção da documentação sobre `Authorization: Bearer` | Anunciada pelo fornecedor; usar `token` |

## 5. Dados e estados

| Id | Entidade | Finalidade | Situação |
| --- | --- | --- | --- |
| EN-01 | Pessoa | Identificar a pessoa (aluno, profissional, responsável) por identificador interno | Modelo lógico (r11) |
| EN-02 | Jornada Musical | Unidade central: matrícula numa modalidade e núcleo | Modelo lógico (r11) |
| EN-03 | Matrícula | Referência administrativa da Jornada no Emusys | Modelo lógico (r11) |
| EN-04 | Responsável legal (referência) | Contato do responsável para Coordenação e Direção | Modelo lógico (r11) |
| EN-05 | Profissional | Pessoa com vínculo de trabalho; base do cadastro docente | Modelo lógico (r11) |
| EN-06 | Usuário | Conta individual autenticada | Modelo lógico (r11) |
| EN-07 | Atribuição de função | Funções e competências da pessoa | Modelo lógico (r11) |
| EN-08 | Titularidade | Professor titular por Jornada e período | Modelo lógico (r11) |
| EN-09 | Substituição | Professor substituto por Jornada, período e aulas; não transfere titularidade | Modelo lógico (r11) |
| EN-10 | Ocorrência de aula | Aula na agenda, com participantes | Modelo lógico (r11) |
| EN-11 | Registro de aula | Registro pedagógico da aula, com participação por aluno | Modelo lógico (r11) |
| EN-12 | Momento Atual | Leitura vigente do momento do aluno | Modelo lógico (r11) |
| EN-13 | Leitura de nivelamento | Mapa por critério, duas dimensões; exceção Não aplicável | Modelo lógico (r11) |
| EN-14 | Evolução da criança (MISA) | Observações MISA (IM1 a IM3) | Modelo lógico (r11) |
| EN-15 | Relatório semestral | Relatório versionado com revisão, aprovação e entrega | Modelo lógico (r11) |
| EN-16 | Pedido de apoio | Pedido do professor e sua condução | Modelo lógico (r11) |
| EN-17 | Entrada do histórico do pedido | Orientações, respostas, complementos, entradas internas | Modelo lógico (r11) |
| EN-18 | Encaminhamento institucional | Encaminhamento da Direção à Coordenação | Modelo lógico (r11) |
| EN-19 | Evento de encaminhamento | Envio, recebimento, providência, conclusão, devolução | Modelo lógico (r11) |
| EN-20 | Decisão institucional | Decisão versionada com fundamentação restrita e decisão compartilhável | Modelo lógico (r11) |
| EN-21 | Acompanhamento Singular | Plano do Núcleo Singular, versionado | Modelo lógico (r11) |
| EN-22 | Concessão extraordinária | Acesso além da função, Jornada ou período | Modelo lógico (r11) |
| EN-23 | Designação formal | Transferência temporária de competência | Modelo lógico (r11) |
| EN-24 | Planejamento privado | Planejamento da aula pelo professor | Modelo lógico (r11) |
| EN-25 | Indicação de experiência | Indicação, decisão, confirmação e presença | Modelo lógico (r11) |
| EN-26 | Apresentação no Recital | Apresentação por edição, repertório e realização | Modelo lógico (r11) |
| EN-27 | Ciclo pedagógico | Ciclo e tarefas por Jornada elegível | Modelo lógico (r11) |
| EN-28 | Encontro ou sessão | Oferta com condição de acesso, vagas e presença | Modelo lógico (r11) |
| EN-29 | Inconsistência cadastral | Relato de divergência com o Emusys e seu tratamento | Modelo lógico (r11) |
| EN-30 | Aviso, evento e mural | Publicações institucionais e avisos | Modelo lógico (r11) |
| EN-31 | Leitura de orientação | Registro de que o destinatário leu a orientação | Modelo lógico (r11) |
| EN-32 | Evento de auditoria | Trilha imutável de atos | Modelo lógico (r11) |
| EN-33 | Registro de leitura de restritos | Leitura de C1, C3 e D | Modelo lógico (r11) |
| EN-34 | Vínculo de integração | Identificadores externos e situação da sincronização | Modelo lógico (r11) |
| EN-35 | Situação sensível | Registro próprio de situação S1 a S5 e da comunicação institucional | Modelo lógico (r11) |
| EN-36 | Formação MIL | Ofertas, reflexões, evidências e validações | Modelo lógico (r11) |
| EN-37 | Configuração institucional | Data de referência operacional, fuso e regras configuráveis | Modelo lógico (r11) |
| EN-38 | Chamado de suporte técnico | Chamado, retorno e confirmação | Modelo lógico (r11) |
| EN-39 | Núcleo de formação | Proposta de ajuste (a confirmar pela AXION na modelagem) | Proposta |
| EN-40 | Disponibilidade e confirmação de participação em Encontro | Proposta de ajuste (a confirmar pela AXION na modelagem) | Proposta |
| EN-41 | Edição do Recital | Proposta de ajuste (a confirmar pela AXION na modelagem) | Proposta |
| EN-42 | Vínculo do professor especializado | Retirada: D4 substituída (Nível 3 com troca pela C-14) | Retirada |

| Objeto | Estados e transições (E7A v1.6) |
| --- | --- |
| Nível 3 do Singular | Registro do nível na C-11 (ESC-35) → troca efetiva formalizada pela Coordenação na C-14 (ESC-36) → novo titular registra na P-04 → C-11 acompanha. O registro do nível não troca o titular por si |
| Matrícula (administrativo) | Ativa → inativa (interrompida ou concluída). A Jornada não é apagada |
| Evento de webhook | Recebido → processado, descartado por duplicidade ou com falha reprocessável |
| Sincronização | Em dia → em reconciliação → limitada (HTTP 429) → em dia |
| Discussão do Conselho | Em discussão → encerrada (CT-20). Reabertura: fora da V1.0, sem proibição institucional |
