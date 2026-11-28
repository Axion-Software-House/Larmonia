# Encaminhamento jurídico ao advogado da escola · versão final 3 (com VJ-07, VJ-13 e VJ-14)

Data: 17/11/2026. **Versão final 3 para encaminhamento.** O texto é o da versão final 2 (`DPD16_ENCAMINHAMENTO_ADVOGADO_FINAL_V2.md`, pacote `Portal_Larmonia_B3_Rodada5_S4_S5_DPD14_2026-11`), preservado sem exclusão nem reformulação, acrescido de três questões já registradas na matriz jurídica da D-PD-16 (`DPD16_MATRIZ_VALIDACAO_JURIDICA.md`), com o texto da questão mantido: **VJ-07, VJ-13 e VJ-14**. Inclusão determinada na autorização da Rodada 8. **Não enviado:** aguarda autorização de envio da Direção.

**Natureza.** Questões objetivas para o advogado que já atende a Larmonia. **Não é parecer jurídico.** Nenhuma questão é dada como resolvida, e nenhuma função legal formal é atribuída ao advogado.

## 0. Quadro de impactos (para leitura rápida)

| Tema | O que está em jogo | Questões |
| --- | --- | --- |
| Dados pessoais de alunos | Inclui crianças e adolescentes; base legal e participação dos responsáveis | VJ-01, VJ-02 |
| Contatos dos responsáveis | Nome e telefone consultados pela Coordenação e pela Direção; professor sem acesso | VJ-17 |
| Envio de relatórios | Uso do e-mail do responsável; aluno adulto como destinatário prioritário (MIL-11) | VJ-18 |
| Dados excedentes recebidos da API | CPF, endereço, observações, campos personalizados, que o Portal não usa | VJ-19 |
| Informações financeiras e de saúde | Valores, descontos, inadimplência e data de questionário de saúde chegam junto com a matrícula; o Singular pode conter dado sensível | VJ-19, VJ-03 |
| Retenção e descarte | "Nada se apaga" × eliminação e anonimização | VJ-05 |
| Permissões de acesso | Adequação das categorias A a E; dados de profissionais na trilha | VJ-04, VJ-12 |
| Responsabilidades institucionais | Papel do Emusys no tratamento; segurança; token com poder de escrita | VJ-08 |
| Registros de conduta de profissionais | Comunicações institucionais sobre ética, conduta e relações institucionais; proteção de quem comunica e de quem é citado; risco de retaliação | VJ-16 |
| Fornecedores de tecnologia | Papel no tratamento, cláusulas e eventual transferência internacional | VJ-07 |
| Localização dos dados | Hospedagem e cópias de segurança podem ficar em outro país | VJ-14 |
| Exportações | Que dados podem sair do Portal, para quem e com que registro | VJ-13 |

## 1. Contexto em uma página

- **O que é o Portal.** O Portal Larmonia acompanha as Jornadas Musicais dos alunos. É um protótipo com dados fictícios e não está autorizado para dados reais.
- **Quem são os alunos.** Crianças a partir da Iniciação Musical, adolescentes e adultos.
- **Divisão entre os sistemas.** O Emusys guarda o cadastro e a parte administrativa. O Portal guarda os registros pedagógicos e institucionais.
- **Fato novo (documentação pública do Emusys).** A listagem de matrículas da API entrega, junto com o necessário, dados que o Portal não precisa:
  - do aluno: CPF, endereço, observações, data do questionário de saúde (anamnese), campos personalizados;
  - do responsável: CPF e data de nascimento;
  - do contrato: valores, descontos, bolsa, inadimplência.
- **Seleção de campos.** Não há como pedir menos campos, segundo a documentação.
- **Responsável.** A API traz um "responsável" por matrícula, sem dizer se é o legal ou o financeiro.
- **Lembrete da Direção:** o fato de o dado existir no Emusys não valida automaticamente seu uso no Portal.

## 2. Questões por tema

### Dados dos responsáveis legais

| Id | Questão |
| --- | --- |
| VJ-17 | Coordenação e Direção consultarão no Portal o nome e o telefone do responsável legal, com o cadastro mantido no Emusys e sem acesso do professor. Qual a finalidade e a base adequadas? A exigência de finalidade declarada na consulta da Direção, com leitura registrada, é adequada? |
| VJ-18 | O e-mail do responsável poderá ser usado para enviar relatórios, sem aparecer nas telas. Que autorização é necessária? Para alunos adultos, o relatório pode ir a familiares, e em que condições (a MIL-11 prioriza o próprio aluno adulto)? |

### Finalidade de tratamento

| Id | Questão |
| --- | --- |
| VJ-01 | Para cada finalidade do Portal (FT-01 a FT-08: acompanhamento pedagógico, gestão institucional, organização operacional, formação docente, comunicação com famílias, acesso dos profissionais, segurança e auditoria, integração administrativa), qual base legal se aplica? Alguma exige consentimento? De quem, no caso de menores? O contrato de matrícula cobre o uso no Portal? |
| VJ-02 | Que requisitos específicos se aplicam a dados de crianças e adolescentes no Portal? Como deve ser a participação dos responsáveis? |

### Minimização e recebimento de dados de saúde e financeiros

| Id | Questão |
| --- | --- |
| **VJ-19 (nova)** | A API entrega dados que o Portal não usará: CPF, endereço, data de anamnese, observações, campos personalizados e dados financeiros. A estratégia técnica prevista é descartá-los na entrada e não gravá-los em banco, logs, arquivos temporários, cache, filas, registros de erro, backups ou monitoramento. (a) Essa estratégia é suficiente? (b) O recebimento transitório exige algum cuidado ou registro adicional? (c) Convém pedir formalmente ao fornecedor uma forma de receber só os campos necessários? |
| VJ-03 | O Núcleo Singular é exclusivamente pedagógico (DO-06). Algum de seus registros pode constituir dado pessoal sensível? Os campos são barreira observada, decisão conjunta, comunicação à família, nível de suporte, plano e foco. |

### Retenção

| Id | Questão |
| --- | --- |
| VJ-05 | Que prazos se aplicam aos registros pedagógicos, institucionais, de autenticação e à trilha de auditoria? Como conciliar o princípio institucional "nada se apaga" com a eliminação ou a anonimização? O que fazer com os registros de quem deixa a escola? |

### Rastreabilidade e acesso por perfil

| Id | Questão |
| --- | --- |
| VJ-04 | As categorias institucionais de acesso (A, B, C1, C2, C3, D, E) atendem às exigências legais? Algum dado precisa de proteção adicional? |
| VJ-12 | Autoria, leituras de informação restrita e trilha de auditoria identificam professores e equipe, e o uso para rankings é vedado. Que requisitos se aplicam? É preciso informar os profissionais de forma específica? |

### Registros de conduta (situações institucionais restritas)

| Id | Questão |
| --- | --- |
| **VJ-16** | O Portal terá um canal de "comunicação institucional" para situações de ética, conduta e relações institucionais, que podem envolver professores e equipe (S4). Regras já aprovadas pela Direção: registro com autoria, sem anonimato; acesso restrito desde a origem (só a Coordenação não envolvida ou só a Direção); pessoas mencionadas sem acesso; leitura registrada; nada se apaga; mínimo indispensável, sem anexos. Pedimos avaliação sobre: **(a)** finalidade e base do tratamento desses registros; **(b)** confidencialidade e proteção da identidade de quem comunica; **(c)** acesso das pessoas citadas aos registros que lhes dizem respeito (direitos dos envolvidos) e como conciliar isso com a proteção de quem comunica; **(d)** prazo de retenção; **(e)** cuidados contra retaliação; **(f)** situações com risco à integridade, à segurança ou a direitos das pessoas: há dever de encaminhamento a autoridades ou de tratamento prioritário que a escola deva prever? |

Fato posterior à versão 2 (17/11/2026): a Direção aprovou como diretriz que, diante de sinais de risco (MIL, Parte 3, 16.5 e 16.8), o professor aciona a Direção imediatamente por meio institucional fora do Portal e registra depois, em acesso restrito, quando houver condições seguras. Isso complementa o item (f); a questão não muda.

### Responsabilidades entre a Larmonia e o Emusys

| Id | Questão |
| --- | --- |
| VJ-08 | Os termos de uso públicos do Emusys não definem o papel do fornecedor no tratamento, o local de hospedagem, as medidas de segurança, a notificação de incidentes nem a exportação ao fim do contrato. O token da API dá acesso também a operações de escrita. Que cláusulas ou garantias a escola deve buscar? A pergunta 14 da mensagem ao fornecedor (`PDV09_MENSAGEM_EMUSYS.md`) é suficiente como primeiro passo? |

### Fornecedores, localização dos dados e exportações (incluídas na versão 3)

Contexto: a Direção aprovou, em 17/11/2026, como **referência preliminar** para o estudo da arquitetura, um cenário de serviços gerenciados. Nesse cenário, o banco de dados ficaria em São Paulo, mas outros serviços (hospedagem da aplicação, monitoramento, cópias externas) podem ser de empresas com sede ou servidores no exterior. **Nenhum fornecedor foi escolhido ou contratado.**

| Id | Questão |
| --- | --- |
| **VJ-07** | Qual o papel de cada fornecedor no tratamento? Que cláusulas são necessárias? Há transferência internacional? (Fornecedores possíveis: hospedagem, banco, autenticação, backup, monitoramento, Emusys.) |
| **VJ-14** | A localização dos dados e das cópias impõe condições? (Hospedagem e backup podem estar em outro país.) |
| **VJ-13** | Que exportações são admissíveis, com que registro e para quem? (Hoje o protótipo tem uma lista do Recital em CSV na área da Coordenação; a política de exportações, D-PD-15, ainda será decidida.) |

## 3. Ordem sugerida de análise

1. VJ-19 e VJ-17, que afetam o desenho da integração.
2. VJ-16, que afeta o canal de comunicação institucional e o tratamento prioritário de riscos.
3. VJ-01 e VJ-02, base de tudo.
4. VJ-08, antes de qualquer teste com o Emusys.
5. VJ-14 e VJ-07, antes da escolha de infraestrutura e da contratação de qualquer fornecedor.
6. VJ-03, VJ-05, VJ-04 e VJ-12.
7. VJ-13, antes da decisão da política de exportações.
8. VJ-18, antes de qualquer envio de relatório.

**Ficam para depois** as questões já registradas: VJ-06, VJ-09 a VJ-11 e VJ-15.

## 4. Registro das respostas

| Questão | Resposta | Data | Documento do advogado | Decisão decorrente da Direção |
| --- | --- | --- | --- | --- |
| (a preencher) | | | | |
